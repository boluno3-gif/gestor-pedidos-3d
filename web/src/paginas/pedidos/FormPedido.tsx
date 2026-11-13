import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { guardar, pedir } from "../../api";
import Formulario, { Campo, Fila } from "../../componentes/Formulario";
import Modal from "../../componentes/Modal";
import { aCentimos, aEuros, euros, hoy, textoDescuento } from "../../formato";
import type { Cliente, Desglose, Material, PedidoDetalle, Producto } from "../../tipos";
import { useCampos } from "../../useCampos";
import { useDatos } from "../../useDatos";
import FormCliente from "../clientes/FormCliente";
import estilos from "./FormPedido.module.css";

// Una pieza del pedido, tal como se escribe en el formulario
interface LineaForm {
  clave: string; // identificador para React (las líneas nuevas aún no tienen id)
  producto_id: string;
  material_id: string;
  color: string;
  cantidad: string;
  precio: string; // precio a mano en euros; vacío = usar el sugerido
  sugerido?: number; // precio sugerido por la API, en céntimos
}

const lineaVacia = (): LineaForm => ({
  clave: crypto.randomUUID(),
  producto_id: "",
  material_id: "",
  color: "",
  cantidad: "1",
  precio: "",
});

// Precio por unidad de una línea: el escrito a mano o, si no hay, el sugerido
const precioUnidad = (l: LineaForm) => (l.precio !== "" ? aCentimos(l.precio) : (l.sugerido ?? 0));

// Lo que necesita un <select>: el id y el nombre de cada opción
type Opcion = { id: number; nombre: string };

// Añade a una lista (de productos o materiales) los que usa el pedido y ya no están activos,
// para que sus <select> no salgan vacíos al editar
function conLosDelPedido(lista: Opcion[], usados: Opcion[]): Opcion[] {
  const faltan = usados.filter((u) => !lista.some((x) => x.id === u.id));
  return [...lista, ...new Map(faltan.map((u) => [u.id, u])).values()]; // el Map quita repetidos
}

// Carga lo necesario y muestra el formulario: vacío (/pedidos/nuevo) o con el pedido (/pedidos/:id/editar)
export default function FormPedido() {
  const { id } = useParams();
  const clientes = useDatos<Cliente[]>("/clientes");
  const productos = useDatos<Producto[]>("/productos?activo=1"); // solo lo que está en el catálogo
  const materiales = useDatos<Material[]>("/materiales?activo=1");
  const pedido = useDatos<PedidoDetalle>(id ? `/pedidos/${id}` : undefined); // solo al editar

  const error = clientes.error ?? productos.error ?? materiales.error ?? pedido.error;
  if (error) return <p className="error">{error}</p>;
  if (!clientes.datos || !productos.datos || !materiales.datos || (id && !pedido.datos)) {
    return <p className="aviso">Cargando…</p>;
  }

  const lineas = pedido.datos?.lineas ?? [];
  return (
    <Contenido
      pedido={pedido.datos}
      clientes={clientes.datos}
      recargarClientes={clientes.recargar}
      productos={conLosDelPedido(productos.datos, lineas.map((l) => ({ id: l.producto_id, nombre: l.producto_nombre })))}
      materiales={conLosDelPedido(materiales.datos, lineas.map((l) => ({ id: l.material_id, nombre: l.material_nombre })))}
    />
  );
}

interface Props {
  pedido?: PedidoDetalle; // sin pedido = nuevo
  clientes: Cliente[];
  recargarClientes: () => void;
  productos: Opcion[];
  materiales: Opcion[];
}

// El formulario en sí. Va aparte para que empiece ya con los datos del pedido cargados.
function Contenido({ pedido, clientes, recargarClientes, productos, materiales }: Props) {
  const navegar = useNavigate();
  // Las piezas solo se pueden cambiar mientras el pedido está pendiente (igual que en la API)
  const piezasEditables = !pedido || pedido.estado === "pendiente";

  const { valores, campo, setValores } = useCampos({
    cliente_id: pedido ? String(pedido.cliente_id) : "",
    fecha: pedido?.fecha ?? hoy(),
    fecha_entrega: pedido?.fecha_entrega ?? "",
    envio: pedido ? aEuros(pedido.envio_cent) : "0",
    // Vacío = lo mismo que se cobra (así no hay que escribirlo casi nunca)
    envio_coste: pedido && pedido.envio_coste_cent !== pedido.envio_cent ? aEuros(pedido.envio_coste_cent) : "",
    descuento_tipo: pedido?.descuento_tipo ?? "porcentaje",
    // Se escribe en % o en euros, según el tipo (en la API, los euros van en céntimos)
    descuento: !pedido ? "0" : pedido.descuento_tipo === "euros" ? aEuros(pedido.descuento_valor) : String(pedido.descuento_valor),
    notas: pedido?.notas ?? "",
  });
  const [lineas, setLineas] = useState<LineaForm[]>(() =>
    pedido
      ? pedido.lineas.map((l) => ({
          clave: String(l.id),
          producto_id: String(l.producto_id),
          material_id: String(l.material_id),
          color: l.color,
          cantidad: String(l.cantidad),
          // Pendiente: precio vacío, se recalcula con el sugerido de hoy. Si no, se ve el guardado.
          precio: piezasEditables ? "" : aEuros(l.precio_unidad_cent),
        }))
      : [lineaVacia()],
  );
  const [creandoCliente, setCreandoCliente] = useState(false);

  // Pide a la API el precio sugerido de una línea y lo guarda en ella
  function pedirSugerido({ clave, producto_id, material_id }: LineaForm) {
    pedir<Desglose>(`/pedidos/precio?producto_id=${producto_id}&material_id=${material_id}`).then((d) =>
      // Solo si la línea sigue teniendo ese producto y material (por si se ha cambiado mientras tanto)
      setLineas((ls) =>
        ls.map((l) =>
          l.clave === clave && l.producto_id === producto_id && l.material_id === material_id
            ? { ...l, sugerido: d.precio_unidad_cent }
            : l,
        ),
      ),
    );
  }

  // Al abrir un pedido pendiente para editarlo, pide el precio sugerido de todas sus piezas
  useEffect(() => {
    if (pedido && piezasEditables) lineas.forEach(pedirSugerido);
  }, []); // [] = solo una vez, al abrir

  // Cambia una línea. Si cambia el producto o el material, pide el nuevo precio sugerido.
  function cambiarLinea(clave: string, cambios: Partial<LineaForm>) {
    const nueva = { ...lineas.find((l) => l.clave === clave)!, ...cambios };
    const pidePrecio = "producto_id" in cambios || "material_id" in cambios;
    if (pidePrecio) nueva.sugerido = undefined;
    setLineas((ls) => ls.map((l) => (l.clave === clave ? nueva : l)));
    if (pidePrecio && nueva.producto_id && nueva.material_id) pedirSugerido(nueva);
  }

  // Totales en vivo (la misma fórmula que la API; al guardar, manda la de la API)
  const subtotal = lineas.reduce((suma, l) => suma + Number(l.cantidad) * precioUnidad(l), 0);
  const enEuros = valores.descuento_tipo === "euros";
  const descuentoValor = enEuros ? aCentimos(valores.descuento) : Number(valores.descuento); // como lo guarda la API
  const descuento = enEuros ? descuentoValor : Math.round((subtotal * descuentoValor) / 100);
  const envio = aCentimos(valores.envio);
  const total = subtotal - descuento + envio;

  async function alGuardar() {
    const guardado = await guardar<{ id: number }>("/pedidos", pedido?.id, {
      cliente_id: Number(valores.cliente_id),
      fecha: valores.fecha,
      fecha_entrega: valores.fecha_entrega || null,
      envio_cent: envio,
      envio_coste_cent: valores.envio_coste !== "" ? aCentimos(valores.envio_coste) : envio,
      descuento_tipo: valores.descuento_tipo,
      descuento_valor: descuentoValor,
      notas: valores.notas.trim() || null,
      // Las piezas solo se envían si se pueden cambiar (la API las rechaza si no está pendiente)
      ...(piezasEditables && {
        lineas: lineas.map((l) => ({
          producto_id: Number(l.producto_id),
          material_id: Number(l.material_id),
          color: l.color,
          cantidad: Number(l.cantidad),
          // Solo se envía el precio si se ha escrito a mano; si no, lo calcula la API
          ...(l.precio !== "" && { precio_unidad_cent: aCentimos(l.precio) }),
        })),
      }),
    });
    volver(guardado.id);
  }

  // Vuelve a la lista; si hay pedido, lo deja abierto
  const volver = (abierto = pedido?.id) => navegar("/pedidos", { state: { abierto } });

  function clienteCreado(cliente?: Cliente) {
    setCreandoCliente(false);
    if (!cliente) return;
    recargarClientes();
    setValores((v) => ({ ...v, cliente_id: String(cliente.id) }));
  }

  return (
    <>
      <h1>{pedido ? `Editar pedido #${pedido.id}` : "Nuevo pedido"}</h1>

      <Formulario alGuardar={alGuardar} alCancelar={() => volver()} textoGuardar={pedido ? "Guardar cambios" : "Crear pedido"}>
        <section className={estilos.seccion}>
          <h2>Cliente</h2>
          <div className={estilos.cliente}>
            <select required {...campo("cliente_id")}>
              <option value="">Elige un cliente…</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
            <button type="button" className="secundario" onClick={() => setCreandoCliente(true)}>
              + Nuevo cliente
            </button>
          </div>
        </section>

        <section className={estilos.seccion}>
          <h2>Piezas</h2>
          {/* disabled en el fieldset bloquea de golpe todas las casillas y botones de dentro */}
          <fieldset className={estilos.piezas} disabled={!piezasEditables}>
            <table className={estilos.lineas}>
              <thead>
                <tr>
                  <th>Pieza</th>
                  <th>Material</th>
                  <th>Color</th>
                  <th className="numero">Cant.</th>
                  <th className="numero">Precio/u (€)</th>
                  <th className="numero">Importe</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {lineas.map((l) => (
                  <tr key={l.clave}>
                    <td>
                      <select required value={l.producto_id} onChange={(e) => cambiarLinea(l.clave, { producto_id: e.target.value })}>
                        <option value="">Elige…</option>
                        {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                      </select>
                    </td>
                    <td>
                      <select required value={l.material_id} onChange={(e) => cambiarLinea(l.clave, { material_id: e.target.value })}>
                        <option value="">Elige…</option>
                        {materiales.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
                      </select>
                    </td>
                    <td>
                      <input required placeholder="rojo" value={l.color} onChange={(e) => cambiarLinea(l.clave, { color: e.target.value })} />
                    </td>
                    <td className="numero">
                      <input type="number" required min="1" className={estilos.corto} value={l.cantidad}
                        onChange={(e) => cambiarLinea(l.clave, { cantidad: e.target.value })} />
                    </td>
                    <td className="numero">
                      {/* Vacío = se usa el sugerido, que aparece en gris */}
                      <input type="number" min="0" step="0.01" className={estilos.corto} value={l.precio}
                        placeholder={l.sugerido !== undefined ? aEuros(l.sugerido) : ""}
                        onChange={(e) => cambiarLinea(l.clave, { precio: e.target.value })} />
                    </td>
                    <td className="numero">{euros(Number(l.cantidad) * precioUnidad(l))}</td>
                    <td>
                      {lineas.length > 1 && (
                        <button type="button" className="enlace" onClick={() => setLineas((ls) => ls.filter((x) => x.clave !== l.clave))}>
                          Quitar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={estilos.ayuda}>
              {piezasEditables
                ? "Deja el precio vacío para usar el sugerido (en gris), o escribe otro para este pedido."
                : "Este pedido ya no está pendiente: las piezas no se pueden cambiar."}
            </p>
            <button type="button" className="secundario" onClick={() => setLineas((ls) => [...ls, lineaVacia()])}>
              + Añadir pieza
            </button>
          </fieldset>
        </section>

        <section className={estilos.seccion}>
          <h2>Detalles</h2>
          <div className={estilos.rejilla}>
            <Campo etiqueta="Fecha del pedido"><input type="date" required {...campo("fecha")} /></Campo>
            <Campo etiqueta="Fecha de entrega (opcional)"><input type="date" min={valores.fecha} {...campo("fecha_entrega")} /></Campo>
            <Campo etiqueta="Envío que cobro (€)"><input type="number" min="0" step="0.01" {...campo("envio")} /></Campo>
            <Campo etiqueta="Envío que pago (€)">
              <input type="number" min="0" step="0.01" placeholder={valores.envio} {...campo("envio_coste")} />
            </Campo>
            <Campo etiqueta="Descuento">
              <Fila>
                <input type="number" min="0" {...(enEuros ? { step: "0.01" } : { max: "100" })} {...campo("descuento")} />
                <select {...campo("descuento_tipo")}>
                  <option value="porcentaje">%</option>
                  <option value="euros">€</option>
                </select>
              </Fila>
            </Campo>
          </div>
          <Campo etiqueta="Notas (opcional)"><textarea rows={2} {...campo("notas")} /></Campo>
        </section>

        <dl className={estilos.totales}>
          <dt>Subtotal</dt><dd>{euros(subtotal)}</dd>
          {descuento > 0 && (<><dt>{textoDescuento(valores.descuento_tipo, valores.descuento)}</dt><dd>−{euros(descuento)}</dd></>)}
          <dt>Envío</dt><dd>{euros(envio)}</dd>
          <dt className={estilos.total}>Total</dt><dd className={estilos.total}>{euros(total)}</dd>
        </dl>
      </Formulario>

      {/* Fuera del <form>: un formulario no puede ir dentro de otro */}
      {creandoCliente && (
        <Modal titulo="Nuevo cliente" alCerrar={() => setCreandoCliente(false)}>
          <FormCliente alTerminar={clienteCreado} />
        </Modal>
      )}
    </>
  );
}
