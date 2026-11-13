import { useState } from "react";
import { useNavigate } from "react-router";
import { pedir } from "../../api";
import Formulario, { Campo } from "../../componentes/Formulario";
import Modal from "../../componentes/Modal";
import { aCentimos, aEuros, euros, hoy } from "../../formato";
import type { Cliente, Desglose, Material, Producto } from "../../tipos";
import { useCampos } from "../../useCampos";
import { useDatos } from "../../useDatos";
import FormCliente from "../clientes/FormCliente";
import estilos from "./NuevoPedido.module.css";

// Una pieza del pedido, tal como se escribe en el formulario
interface LineaForm {
  clave: string; // identificador para React (las líneas aún no tienen id)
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

export default function NuevoPedido() {
  const navegar = useNavigate();
  const clientes = useDatos<Cliente[]>("/clientes");
  const productos = useDatos<Producto[]>("/productos?activo=1"); // solo lo que está en el catálogo
  const materiales = useDatos<Material[]>("/materiales?activo=1");

  const { valores, campo, setValores } = useCampos({
    cliente_id: "",
    fecha: hoy(),
    fecha_entrega: "",
    envio: "0",
    descuento: "0",
    notas: "",
  });
  const [lineas, setLineas] = useState<LineaForm[]>([lineaVacia()]);
  const [creandoCliente, setCreandoCliente] = useState(false);

  // Cambia una línea. Si cambia el producto o el material, pide a la API el precio sugerido.
  function cambiarLinea(clave: string, cambios: Partial<LineaForm>) {
    const nueva = { ...lineas.find((l) => l.clave === clave)!, ...cambios };
    const pidePrecio = "producto_id" in cambios || "material_id" in cambios;
    if (pidePrecio) nueva.sugerido = undefined;
    setLineas((ls) => ls.map((l) => (l.clave === clave ? nueva : l)));

    if (pidePrecio && nueva.producto_id && nueva.material_id) {
      pedir<Desglose>(`/pedidos/precio?producto_id=${nueva.producto_id}&material_id=${nueva.material_id}`).then((d) =>
        // Solo si la línea sigue teniendo ese producto y material (por si se ha cambiado mientras tanto)
        setLineas((ls) =>
          ls.map((l) =>
            l.clave === clave && l.producto_id === nueva.producto_id && l.material_id === nueva.material_id
              ? { ...l, sugerido: d.precio_unidad_cent }
              : l,
          ),
        ),
      );
    }
  }

  // Totales en vivo (la misma fórmula que la API; al guardar, manda la de la API)
  const subtotal = lineas.reduce((suma, l) => suma + Number(l.cantidad) * precioUnidad(l), 0);
  const descuento = Math.round((subtotal * Number(valores.descuento)) / 100);
  const envio = aCentimos(valores.envio);
  const total = subtotal - descuento + envio;

  async function alGuardar() {
    const creado = await pedir<{ id: number }>("/pedidos", {
      metodo: "POST",
      datos: {
        cliente_id: Number(valores.cliente_id),
        fecha: valores.fecha,
        fecha_entrega: valores.fecha_entrega || null,
        envio_cent: envio,
        descuento_pct: Number(valores.descuento),
        notas: valores.notas.trim() || null,
        lineas: lineas.map((l) => ({
          producto_id: Number(l.producto_id),
          material_id: Number(l.material_id),
          color: l.color,
          cantidad: Number(l.cantidad),
          // Solo se envía el precio si se ha escrito a mano; si no, lo calcula la API
          ...(l.precio !== "" && { precio_unidad_cent: aCentimos(l.precio) }),
        })),
      },
    });
    // Vuelve a la lista y abre el pedido recién creado
    navegar("/pedidos", { state: { abierto: creado.id } });
  }

  function clienteCreado(cliente?: Cliente) {
    setCreandoCliente(false);
    if (!cliente) return;
    clientes.recargar();
    setValores((v) => ({ ...v, cliente_id: String(cliente.id) }));
  }

  const error = clientes.error ?? productos.error ?? materiales.error;
  if (error) return <p className="error">{error}</p>;
  if (!clientes.datos || !productos.datos || !materiales.datos) return <p className="aviso">Cargando…</p>;

  return (
    <>
      <h1>Nuevo pedido</h1>

      <Formulario alGuardar={alGuardar} alCancelar={() => navegar("/pedidos")} textoGuardar="Crear pedido">
        <section className={estilos.seccion}>
          <h2>Cliente</h2>
          <div className={estilos.cliente}>
            <select required {...campo("cliente_id")}>
              <option value="">Elige un cliente…</option>
              {clientes.datos.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
            <button type="button" className="secundario" onClick={() => setCreandoCliente(true)}>
              + Nuevo cliente
            </button>
          </div>
        </section>

        <section className={estilos.seccion}>
          <h2>Piezas</h2>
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
                      {productos.datos!.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                    </select>
                  </td>
                  <td>
                    <select required value={l.material_id} onChange={(e) => cambiarLinea(l.clave, { material_id: e.target.value })}>
                      <option value="">Elige…</option>
                      {materiales.datos!.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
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
            Deja el precio vacío para usar el sugerido (en gris), o escribe otro para este pedido.
          </p>
          <button type="button" className="secundario" onClick={() => setLineas((ls) => [...ls, lineaVacia()])}>
            + Añadir pieza
          </button>
        </section>

        <section className={estilos.seccion}>
          <h2>Detalles</h2>
          <div className={estilos.rejilla}>
            <Campo etiqueta="Fecha del pedido"><input type="date" required {...campo("fecha")} /></Campo>
            <Campo etiqueta="Fecha de entrega (opcional)"><input type="date" min={valores.fecha} {...campo("fecha_entrega")} /></Campo>
            <Campo etiqueta="Envío (€)"><input type="number" min="0" step="0.01" {...campo("envio")} /></Campo>
            <Campo etiqueta="Descuento (%)"><input type="number" min="0" max="100" {...campo("descuento")} /></Campo>
          </div>
          <Campo etiqueta="Notas (opcional)"><textarea rows={2} {...campo("notas")} /></Campo>
        </section>

        <dl className={estilos.totales}>
          <dt>Subtotal</dt><dd>{euros(subtotal)}</dd>
          {descuento > 0 && (<><dt>Descuento ({valores.descuento} %)</dt><dd>−{euros(descuento)}</dd></>)}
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
