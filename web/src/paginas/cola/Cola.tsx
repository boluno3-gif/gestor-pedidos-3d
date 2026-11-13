import { useNavigate } from "react-router";
import AvisoEntrega from "../../componentes/AvisoEntrega";
import CampoAjuste from "../../componentes/CampoAjuste";
import ConDatos from "../../componentes/ConDatos";
import EstadoPedido from "../../componentes/EstadoPedido";
import { duracion, fecha } from "../../formato";
import type { ColaImpresion } from "../../tipos";
import { useDatos } from "../../useDatos";
import estilos from "./Cola.module.css";

// Lo que queda por imprimir, por fecha de entrega, con el día en que se acabaría cada pedido
export default function Cola() {
  const navegar = useNavigate();
  const cola = useDatos<ColaImpresion>("/pedidos/cola");

  return (
    <>
      <h1>Cola de impresión</h1>

      <ConDatos estado={cola}>
        {(c) => (
          <>
            <div className={estilos.cabecera}>
              <p>
                Quedan <strong>{duracion(c.minutos)}</strong> de impresión en {c.pedidos.length} pedidos.
              </p>
              <CampoAjuste etiqueta="Horas de impresión al día" nombre="horas_impresion_dia"
                valor={c.horas_impresion_dia} min={1} max={24} alGuardar={cola.recargar} />
            </div>

            {c.pedidos.length === 0 ? (
              <p className="aviso">No hay nada por imprimir.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Nº</th>
                    <th>Cliente</th>
                    <th>Piezas</th>
                    <th className="numero">Impresión</th>
                    <th>Entrega</th>
                    <th>Acabaría</th>
                  </tr>
                </thead>
                <tbody>
                  {c.pedidos.map((p) => (
                    // Al pulsar se abre el pedido en la lista de pedidos
                    <tr key={p.pedido_id} className={estilos.fila}
                      onClick={() => navegar("/pedidos", { state: { abierto: p.pedido_id } })}>
                      <td>{p.pedido_id}</td>
                      <td>{p.cliente_nombre} <EstadoPedido estado={p.estado} /></td>
                      <td>
                        <ul className={estilos.piezas}>
                          {p.piezas.map((pieza, i) => (
                            <li key={i}>
                              {pieza.cantidad} × {pieza.producto_nombre} · {pieza.material_nombre} {pieza.color}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="numero">{duracion(p.minutos)}</td>
                      <td>{fecha(p.fecha_entrega)} <AvisoEntrega fechaEntrega={p.fecha_entrega} estado={p.estado} /></td>
                      <td>
                        {fecha(p.fin_estimado)}
                        {!p.a_tiempo && <strong className={estilos.noLlega}> · No llega</strong>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <p className="aviso">
              "Acabaría" es una estimación: imprimiendo en este orden, {c.horas_impresion_dia} h al día y sin fallos.
              No sabe qué piezas de un pedido "imprimiendo" ya están hechas.
            </p>
          </>
        )}
      </ConDatos>
    </>
  );
}
