import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import AvisoEntrega from "../../componentes/AvisoEntrega";
import ConDatos from "../../componentes/ConDatos";
import EstadoPedido from "../../componentes/EstadoPedido";
import { euros, fecha } from "../../formato";
import { ESTADOS, type Estado, type Pedido } from "../../tipos";
import { useAccion } from "../../useAccion";
import { useDatos } from "../../useDatos";
import DetallePedido from "./DetallePedido";
import { cambiarEstado, siguienteEstado } from "./estados";
import estilos from "./Pedidos.module.css";

export default function Pedidos() {
  const [estado, setEstado] = useState<Estado | "">(""); // "" = todos
  const [mes, setMes] = useState(""); // "2026-11", o "" = todos los meses
  // id del pedido que se ve en detalle (al venir de "Nuevo pedido", el recién creado)
  const [abierto, setAbierto] = useState<number | undefined>(useLocation().state?.abierto);
  const navegar = useNavigate();

  // Solo se envían los filtros que tienen valor: /pedidos?estado=pendiente&mes=2026-11
  const filtros = new URLSearchParams(Object.entries({ estado, mes }).filter(([, valor]) => valor));
  const pedidos = useDatos<Pedido[]>(`/pedidos?${filtros}`);
  const { aviso, ejecutar } = useAccion(pedidos.recargar);

  return (
    <>
      <h1>Pedidos</h1>

      <div className={estilos.filtros}>
        <div className={estilos.pestanas}>
          {(["", ...ESTADOS] as const).map((e) => (
            <button key={e} className={e === estado ? "" : "secundario"} onClick={() => setEstado(e)}>
              {e || "Todos"}
            </button>
          ))}
        </div>
        <label className={estilos.mes}>
          Mes <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
          {mes && <button className="enlace" onClick={() => setMes("")}>Todos</button>}
        </label>
      </div>

      {aviso && <p className="error">{aviso}</p>}

      <ConDatos estado={pedidos}>
        {(lista) =>
          lista.length === 0 ? (
            <p className="aviso">
              No hay pedidos con estos filtros. <Link to="/pedidos/nuevo">Crear un pedido</Link>
            </p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Nº</th>
                  <th>Fecha</th>
                  <th>Cliente</th>
                  <th>Entrega</th>
                  <th>Estado</th>
                  <th className="numero">Total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {lista.map((p) => {
                  const siguiente = siguienteEstado(p.estado);
                  return (
                    // Al pulsar la fila se abre el detalle
                    <tr key={p.id} className={estilos.fila} onClick={() => setAbierto(p.id)}>
                      <td>{p.id}</td>
                      <td>{fecha(p.fecha)}</td>
                      <td>{p.cliente_nombre}</td>
                      <td>{fecha(p.fecha_entrega)} <AvisoEntrega fechaEntrega={p.fecha_entrega} estado={p.estado} /></td>
                      <td><EstadoPedido estado={p.estado} /></td>
                      <td className="numero">{euros(p.total_cent)}</td>
                      <td className={estilos.accion}>
                        {siguiente && (
                          <button
                            className="enlace"
                            // stopPropagation: que el clic no abra también el detalle
                            onClick={(e) => {
                              e.stopPropagation();
                              ejecutar(() => cambiarEstado(p.id, siguiente));
                            }}
                          >
                            → {siguiente}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )
        }
      </ConDatos>

      {abierto && (
        <DetallePedido
          id={abierto}
          alCambiar={pedidos.recargar}
          alCerrar={() => {
            setAbierto(undefined);
            navegar("/pedidos", { replace: true }); // olvida el pedido recién creado, para que no se abra al recargar
          }}
        />
      )}
    </>
  );
}
