import { AjustesFacade } from "../ajustes/AjustesFacade.js";
import { ClientesFacade, ORIGENES } from "../clientes/ClientesFacade.js";
import { ErrorApi } from "../comun/errores.js";
import { hoy, sumarDias } from "../comun/fechas.js";
import { esquemaId, validar } from "../comun/validacion.js";
import { transaccion } from "../db/conexion.js";
import { MaterialesFacade } from "../materiales/MaterialesFacade.js";
import { ProductosFacade } from "../productos/ProductosFacade.js";
import {
  ESTADOS,
  esquemaCambiosPedido,
  esquemaEstado,
  esquemaFiltroPedidos,
  esquemaPedido,
  esquemaPrecio,
  esquemaResumen,
  type LineaNueva,
  type TipoDescuento,
} from "./esquemas.js";
import { calcularDescuento, calcularPrecio, calcularTotales, type Desglose } from "./precio.js";
import { PedidosRepo as repo, type Pedido, type PiezaCola, type PiezaPorImprimir } from "./PedidosRepo.js";

// La fachada de pedidos coordina a las demás: clientes, productos, materiales y ajustes.
// Las rutas solo llaman a estas funciones.
export const PedidosFacade = {
  // Precio sugerido de una pieza, con su desglose (para el formulario de nuevo pedido)
  calcularPrecio(datos: unknown): Desglose {
    const { producto_id, material_id } = validar(esquemaPrecio, datos);
    return calcularPrecio(
      ProductosFacade.obtenerPorId(producto_id),
      MaterialesFacade.obtenerPorId(material_id),
      AjustesFacade.obtener(),
    );
  },

  listar(filtros: unknown) {
    return repo.listar(validar(esquemaFiltroPedidos, filtros)).map(conTotales);
  },

  obtener(id: unknown) {
    return detalle(validar(esquemaId, id));
  },

  // Resumen de un mes para el panel: cifras, pedidos por estado, ventas por origen y lo más vendido.
  // Cuenta los pedidos por su fecha de pedido.
  resumen(datos: unknown) {
    const { mes } = validar(esquemaResumen, datos);
    const pedidos = repo.listar({ mes }).map(conTotales);
    const ventas = repo.ventasPorProducto(mes);
    const ingresos_cent = suma(pedidos, (p) => p.total_cent);

    return {
      mes,
      pedidos: pedidos.length,
      ingresos_cent,
      beneficio_cent: suma(pedidos, (p) => p.beneficio_cent),
      ticket_medio_cent: pedidos.length ? Math.round(ingresos_cent / pedidos.length) : 0,
      piezas: suma(ventas, (v) => v.unidades),
      por_estado: Object.fromEntries(ESTADOS.map((e) => [e, pedidos.filter((p) => p.estado === e).length])),
      por_origen: ORIGENES.map((origen) => {
        const delOrigen = pedidos.filter((p) => p.cliente_origen === origen);
        return {
          origen,
          pedidos: delOrigen.length,
          ingresos_cent: suma(delOrigen, (p) => p.total_cent),
          beneficio_cent: suma(delOrigen, (p) => p.beneficio_cent),
        };
      }),
      productos: ventas.slice(0, 5), // los 5 más vendidos
    };
  },

  // Cola de impresión: los pedidos pendientes e imprimiendo con sus piezas, por fecha de entrega.
  // Estima qué día se acaba cada uno si se imprime en este orden, con las horas al día de los ajustes
  // (es una estimación: no sabe qué piezas de un pedido "imprimiendo" ya están hechas).
  cola() {
    const { horas_impresion_dia } = AjustesFacade.obtener();
    const pedidos = agruparPorPedido(repo.piezasPorImprimir());
    let acumulado = 0; // minutos de impresión hasta acabar este pedido

    return {
      horas_impresion_dia,
      minutos: suma(pedidos, (p) => p.minutos),
      pedidos: pedidos.map((pedido) => {
        acumulado += pedido.minutos;
        // Día 0 = hoy: lo que cabe en las horas de hoy se acaba hoy
        const fin_estimado = sumarDias(hoy(), Math.ceil(acumulado / (horas_impresion_dia * 60)) - 1);
        const a_tiempo = !pedido.fecha_entrega || fin_estimado <= pedido.fecha_entrega;
        return { ...pedido, fin_estimado, a_tiempo };
      }),
    };
  },

  crear(datos: unknown) {
    const { lineas, ...pedido } = validar(esquemaPedido, datos);
    const fecha = pedido.fecha ?? hoy();
    ClientesFacade.obtenerPorId(pedido.cliente_id); // 404 si no existe
    comprobarFechas(fecha, pedido.fecha_entrega ?? null);
    const nuevas = prepararLineas(lineas);
    comprobarDescuento(pedido.descuento_tipo ?? "porcentaje", pedido.descuento_valor ?? 0, subtotal(nuevas));

    const envio_coste_cent = pedido.envio_coste_cent ?? pedido.envio_cent ?? 0;

    const id = transaccion(() => {
      const id = repo.crear({ ...pedido, fecha, envio_coste_cent });
      repo.guardarLineas(id, nuevas);
      return id;
    });
    return detalle(id);
  },

  // Las notas, fechas, envío y descuento se pueden cambiar siempre;
  // las líneas solo mientras el pedido está pendiente (se sustituyen todas)
  actualizar(id: unknown, datos: unknown) {
    const idValido = validar(esquemaId, id);
    const actual = buscar(idValido);
    const { lineas, ...cambios } = validar(esquemaCambiosPedido, datos);

    if (cambios.cliente_id) ClientesFacade.obtenerPorId(cambios.cliente_id);
    comprobarFechas(
      cambios.fecha ?? actual.fecha,
      cambios.fecha_entrega === undefined ? actual.fecha_entrega : cambios.fecha_entrega,
    );
    if (lineas && actual.estado !== "pendiente") {
      throw new ErrorApi(409, "Las líneas solo se pueden cambiar mientras el pedido está pendiente");
    }
    const nuevas = lineas && prepararLineas(lineas);
    comprobarDescuento(
      cambios.descuento_tipo ?? actual.descuento_tipo,
      cambios.descuento_valor ?? actual.descuento_valor,
      nuevas ? subtotal(nuevas) : actual.subtotal_cent,
    );

    transaccion(() => {
      if (Object.keys(cambios).length) repo.actualizar(idValido, cambios);
      if (nuevas) {
        repo.borrarLineas(idValido);
        repo.guardarLineas(idValido, nuevas);
      }
    });
    return detalle(idValido);
  },

  // Se puede avanzar a cualquier estado posterior, o volver solo un paso atrás
  cambiarEstado(id: unknown, datos: unknown) {
    const idValido = validar(esquemaId, id);
    const { estado } = validar(esquemaEstado, datos);
    const desde = ESTADOS.indexOf(buscar(idValido).estado);
    const hasta = ESTADOS.indexOf(estado);

    if (hasta === desde) throw new ErrorApi(409, `El pedido ya está en estado "${estado}"`);
    if (hasta < desde - 1) {
      throw new ErrorApi(409, `Solo se puede volver un paso atrás, a "${ESTADOS[desde - 1]}"`);
    }
    repo.actualizar(idValido, { estado });
    return detalle(idValido);
  },

  // Con RESTRICT hay que borrar primero las líneas y después el pedido
  borrar(id: unknown): void {
    const idValido = validar(esquemaId, id);
    buscar(idValido); // 404 si no existe
    transaccion(() => {
      repo.borrarLineas(idValido);
      repo.borrar(idValido);
    });
  },
};

// --- Funciones de ayuda (solo se usan aquí) ---

function buscar(id: number): Pedido {
  const pedido = repo.buscar(id);
  if (!pedido) throw new ErrorApi(404, "No existe ningún pedido con ese id");
  return pedido;
}

// Añade al pedido su descuento, su total y su beneficio
// (beneficio = lo cobrado − el coste de las piezas − lo que pago por enviarlo)
function conTotales(pedido: Pedido) {
  const { subtotal_cent, descuento_tipo, descuento_valor, envio_cent, coste_cent, envio_coste_cent } = pedido;
  const totales = calcularTotales(subtotal_cent, descuento_tipo, descuento_valor, envio_cent);
  return { ...pedido, ...totales, beneficio_cent: totales.total_cent - coste_cent - envio_coste_cent };
}

// Pedido completo: datos, totales y líneas
function detalle(id: number) {
  return { ...conTotales(buscar(id)), lineas: repo.lineas(id) };
}

// Comprueba los productos y materiales, pone el precio calculado si no se indicó uno
// y apunta el coste de hoy de cada pieza
function prepararLineas(lineas: LineaNueva[]) {
  const ajustes = AjustesFacade.obtener();
  return lineas.map((linea) => {
    const producto = ProductosFacade.obtenerPorId(linea.producto_id);
    const material = MaterialesFacade.obtenerPorId(linea.material_id);
    if (producto.activo === 0) throw new ErrorApi(400, `El producto "${producto.nombre}" no está activo`);
    if (material.activo === 0) throw new ErrorApi(400, `El material "${material.nombre}" no está activo`);
    const desglose = calcularPrecio(producto, material, ajustes);
    return {
      ...linea,
      precio_unidad_cent: linea.precio_unidad_cent ?? desglose.precio_unidad_cent,
      coste_unidad_cent: desglose.coste_cent,
    };
  });
}

// Un pedido de la cola: sus datos, sus piezas y el total de minutos
type PedidoEnCola = Omit<PiezaPorImprimir, keyof PiezaCola> & { minutos: number; piezas: PiezaCola[] };

// Junta las piezas de cada pedido (ya llegan ordenadas) y suma sus minutos
function agruparPorPedido(filas: PiezaPorImprimir[]): PedidoEnCola[] {
  const pedidos = new Map<number, PedidoEnCola>();
  for (const { pedido_id, cliente_nombre, estado, fecha_entrega, ...pieza } of filas) {
    const pedido = pedidos.get(pedido_id) ?? { pedido_id, cliente_nombre, estado, fecha_entrega, minutos: 0, piezas: [] };
    pedido.minutos += pieza.minutos;
    pedido.piezas.push(pieza);
    pedidos.set(pedido_id, pedido);
  }
  return [...pedidos.values()]; // un Map recuerda el orden en que se añadió cada pedido
}

// Suma de cantidad × precio de unas líneas
const subtotal = (lineas: { cantidad: number; precio_unidad_cent: number }[]) =>
  suma(lineas, (l) => l.cantidad * l.precio_unidad_cent);

// Un % no puede pasar de 100, y un descuento en euros no puede ser mayor que el precio de las piezas
function comprobarDescuento(tipo: TipoDescuento, valor: number, subtotal_cent: number): void {
  if (tipo === "porcentaje" && valor > 100) {
    throw new ErrorApi(400, "descuento_valor: un descuento en % debe ser 100 o menos");
  }
  if (calcularDescuento(subtotal_cent, tipo, valor) > subtotal_cent) {
    throw new ErrorApi(400, "descuento_valor: el descuento no puede ser mayor que el precio de las piezas");
  }
}

// Las fechas AAAA-MM-DD se pueden comparar como texto
function comprobarFechas(fecha: string, fechaEntrega: string | null): void {
  if (fechaEntrega && fechaEntrega < fecha) {
    throw new ErrorApi(400, "fecha_entrega no puede ser anterior a la fecha del pedido");
  }
}

// Suma un valor de cada elemento de una lista
function suma<T>(lista: T[], valor: (elemento: T) => number): number {
  return lista.reduce((total, elemento) => total + valor(elemento), 0);
}
