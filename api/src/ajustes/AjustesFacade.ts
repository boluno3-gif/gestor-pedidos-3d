import { z } from "zod";
import { Repositorio } from "../comun/Repositorio.js";
import { campo, esquemaCambios, validar } from "../comun/validacion.js";
import { MaterialesFacade } from "../materiales/MaterialesFacade.js";
import { calcularPrecio } from "../pedidos/precio.js";
import { ProductosFacade } from "../productos/ProductosFacade.js";

// Lo que se puede cambiar. El coste de la máquina por hora no: se calcula con la luz, el consumo y la amortización.
const esquema = z.strictObject({
  luz_kwh_cent: campo.entero(0), // 28 = 0,28 €/kWh
  consumo_w: campo.entero(0), // 105 = 105 W (0,105 kW)
  amortizacion_hora_cent: campo.entero(0), // 16 = 0,16 €/h (lo que pago la impresora y su mantenimiento)
  mano_obra_hora_cent: campo.entero(0), // 1000 = 10,00 €/h
  margen_pct: campo.entero(0), // 40 = 40 %
  horas_impresion_dia: campo.entero(1).max(24, "debe ser 24 o menos"), // para la cola de impresión
  stock_minimo_g: campo.entero(0), // avisar si quedarían menos gramos
  stock_desde: campo.fecha(), // solo restan del stock los pedidos desde esta fecha
});

type Editables = z.output<typeof esquema>;
export type Ajustes = Editables & { maquina_hora_cent: number };

// Coste de la máquina por hora, en céntimos: luz × consumo en kW + amortización
export const costeMaquinaHora = ({ luz_kwh_cent, consumo_w, amortizacion_hora_cent }: Editables) =>
  Math.round((luz_kwh_cent * consumo_w) / 1000 + amortizacion_hora_cent);

// La tabla ajustes solo tiene una fila, con id = 1
const ID = 1;
const repo = new Repositorio<Ajustes>("ajustes");
const esquemaActualizar = esquemaCambios(esquema); // al menos un campo
const esquemaSimulacion = esquema.partial(); // puede venir vacío: entonces, los de ahora

// Los ajustes guardados con unos cambios encima, y el coste de máquina recalculado
function conCambios(cambios: Partial<Editables>): Ajustes {
  const nuevos = { ...AjustesFacade.obtener(), ...cambios };
  return { ...nuevos, maquina_hora_cent: costeMaquinaHora(nuevos) };
}

export const AjustesFacade = {
  obtener(): Ajustes {
    return repo.buscar(ID)!; // la crea la migración 002, así que siempre existe
  },

  actualizar(datos: unknown): Ajustes {
    const cambios = validar(esquemaActualizar, datos);
    return repo.actualizar(ID, { ...cambios, maquina_hora_cent: conCambios(cambios).maquina_hora_cent })!;
  },

  // Vista previa: cómo quedaría el precio de cada producto en cada material con otros ajustes, sin guardarlos
  simular(datos: unknown) {
    const actuales = AjustesFacade.obtener();
    const nuevos = conCambios(validar(esquemaSimulacion, datos));
    const materiales = MaterialesFacade.listar({ activo: "1" });
    const precios = ProductosFacade.listar({ activo: "1" }).flatMap((producto) =>
      materiales.map((material) => ({
        producto_id: producto.id,
        producto_nombre: producto.nombre,
        material_id: material.id,
        material_nombre: material.nombre,
        actual_cent: calcularPrecio(producto, material, actuales).precio_unidad_cent,
        nuevo_cent: calcularPrecio(producto, material, nuevos).precio_unidad_cent,
      })),
    );
    return { maquina_hora_cent: nuevos.maquina_hora_cent, precios };
  },
};
