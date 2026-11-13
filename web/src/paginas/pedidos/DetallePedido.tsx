import { useNavigate } from "react-router";
import { pedir } from "../../api";
import ConDatos from "../../componentes/ConDatos";
import EstadoPedido from "../../componentes/EstadoPedido";
import Modal from "../../componentes/Modal";
import { euros, fecha, textoDescuento } from "../../formato";
import { ESTADOS, type PedidoDetalle } from "../../tipos";
import { useAccion } from "../../useAccion";
import { useDatos } from "../../useDatos";
import { cambiarEstado, estadosPermitidos } from "./estados";
import estilos from "./Pedidos.module.css";

interface Props {
  id: number;
  alCambiar: () => void; // para que la lista se actualice
  alCerrar: () => void;
}

// Ventana con todo el pedido: datos, piezas, totales y botones de estado
export default function DetallePedido({ id, alCambiar, alCerrar }: Props) {
  const navegar = useNavigate();
  const pedido = useDatos<PedidoDetalle>(`/pedidos/${id}`);
  const { aviso, ejecutar } = useAccion(() => {
    pedido.recargar();
    alCambiar();
  });

  async function borrar() {
    if (!confirm(`¿Seguro que quieres borrar el pedido nº ${id}?`)) return;
    // Solo se cierra la ventana si se ha borrado; si no, se queda abierta mostrando el error
    if (await ejecutar(() => pedir(`/pedidos/${id}`, { metodo: "DELETE" }))) alCerrar();
  }

  return (
    <Modal titulo={`Pedido nº ${id}`} alCerrar={alCerrar} ancha>
      {aviso && <p className="error">{aviso}</p>}
      <ConDatos estado={pedido}>
        {(p) => (
          <>
            <dl className={estilos.datos}>
              <dt>Cliente</dt><dd>{p.cliente_nombre}</dd>
              <dt>Fecha</dt><dd>{fecha(p.fecha)}</dd>
              <dt>Entrega</dt><dd>{fecha(p.fecha_entrega)}</dd>
              <dt>Estado</dt><dd><EstadoPedido estado={p.estado} /></dd>
              {p.notas && (<><dt>Notas</dt><dd>{p.notas}</dd></>)}
            </dl>

            <table>
              <thead>
                <tr>
                  <th>Pieza</th>
                  <th>Material</th>
                  <th>Color</th>
                  <th className="numero">Cant.</th>
                  <th className="numero">Precio/u</th>
                  <th className="numero">Importe</th>
                </tr>
              </thead>
              <tbody>
                {p.lineas.map((l) => (
                  <tr key={l.id}>
                    <td>{l.producto_nombre}</td>
                    <td>{l.material_nombre}</td>
                    <td>{l.color}</td>
                    <td className="numero">{l.cantidad}</td>
                    <td className="numero">{euros(l.precio_unidad_cent)}</td>
                    <td className="numero">{euros(l.importe_cent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <dl className={estilos.totales}>
              <dt>Subtotal</dt><dd>{euros(p.subtotal_cent)}</dd>
              {p.descuento_cent > 0 && (<><dt>{textoDescuento(p.descuento_tipo, p.descuento_valor)}</dt><dd>−{euros(p.descuento_cent)}</dd></>)}
              <dt>Envío</dt><dd>{euros(p.envio_cent)}</dd>
              <dt className={estilos.total}>Total</dt><dd className={estilos.total}>{euros(p.total_cent)}</dd>
              {/* Lo que gano: se resta el coste de las piezas y lo que pago por enviarlo */}
              <dt className={estilos.separado}>Coste de las piezas</dt><dd className={estilos.separado}>−{euros(p.coste_cent)}</dd>
              <dt>Envío pagado</dt><dd>−{euros(p.envio_coste_cent)}</dd>
              <dt className={estilos.total}>Beneficio</dt><dd className={estilos.total}>{euros(p.beneficio_cent)}</dd>
            </dl>

            <div className={estilos.estados}>
              <span>Cambiar estado:</span>
              {estadosPermitidos(p.estado).map((e) => (
                <button key={e} className="secundario" onClick={() => ejecutar(() => cambiarEstado(id, e))}>
                  {ESTADOS.indexOf(e) < ESTADOS.indexOf(p.estado) ? `← ${e}` : `→ ${e}`}
                </button>
              ))}
            </div>
          </>
        )}
      </ConDatos>

      <div className={estilos.pie}>
        <button className="enlace" onClick={borrar}>Borrar pedido</button>
        <div className={estilos.botones}>
          <button className="secundario" onClick={() => navegar(`/pedidos/${id}/editar`)}>Editar</button>
          <button onClick={alCerrar}>Cerrar</button>
        </div>
      </div>
    </Modal>
  );
}
