import { useState } from "react";
import ConDatos from "../../componentes/ConDatos";
import EstadoPedido from "../../componentes/EstadoPedido";
import { euros, hoy, nombreMes, sumarMeses } from "../../formato";
import { ESTADOS, TEXTO_CATEGORIA, TEXTO_ORIGEN, type Caja, type Resumen } from "../../tipos";
import { useDatos } from "../../useDatos";
import estilos from "./Panel.module.css";

export default function Panel() {
  const [mes, setMes] = useState(hoy().slice(0, 7)); // "2026-11": el mes actual
  const resumen = useDatos<Resumen>(`/pedidos/resumen?mes=${mes}`);
  const caja = useDatos<Caja>(`/caja?mes=${mes}`);

  return (
    <>
      <div className={estilos.cabecera}>
        <h1>Resumen de {nombreMes(mes)}</h1>
        <div className={estilos.meses}>
          <button className="secundario" onClick={() => setMes(sumarMeses(mes, -1))}>← Anterior</button>
          <input type="month" required value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} />
          <button className="secundario" onClick={() => setMes(sumarMeses(mes, 1))}>Siguiente →</button>
        </div>
      </div>

      <ConDatos estado={resumen}>
        {(r) => (
          <>
            <div className={estilos.cifras}>
              <Cifra titulo="Ingresos" valor={euros(r.ingresos_cent)} />
              <Cifra titulo="Beneficio" valor={euros(r.beneficio_cent)} />
              <Cifra titulo="Pedidos" valor={r.pedidos} />
              <Cifra titulo="Ticket medio" valor={euros(r.ticket_medio_cent)} />
              <Cifra titulo="Piezas vendidas" valor={r.piezas} />
            </div>

            <div className={estilos.columnas}>
              <section>
                <h2>Pedidos por estado</h2>
                <table>
                  <tbody>
                    {ESTADOS.map((e) => (
                      <tr key={e}>
                        <td><EstadoPedido estado={e} /></td>
                        <td className="numero">{r.por_estado[e]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section>
                <h2>Ventas por origen</h2>
                <table>
                  <thead>
                    <tr>
                      <th>Origen</th>
                      <th className="numero">Pedidos</th>
                      <th className="numero">Ingresos</th>
                      <th className="numero">Beneficio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.por_origen.map((o) => (
                      <tr key={o.origen}>
                        <td>{TEXTO_ORIGEN[o.origen]}</td>
                        <td className="numero">{o.pedidos}</td>
                        <td className="numero">{euros(o.ingresos_cent)}</td>
                        <td className="numero">{euros(o.beneficio_cent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </div>

            <h2>Caja real</h2>
            <ConDatos estado={caja}>
              {(c) => (
                <table className={estilos.caja}>
                  <tbody>
                    <tr><td>Cobrado en pedidos</td><td className="numero">{euros(c.ingresos_cent)}</td></tr>
                    {c.gastos.map((g) => (
                      <tr key={g.categoria}>
                        <td>{TEXTO_CATEGORIA[g.categoria]}</td>
                        <td className="numero">−{euros(g.importe_cent)}</td>
                      </tr>
                    ))}
                    <tr className={estilos.totalCaja}><td>Caja del mes</td><td className="numero">{euros(c.caja_cent)}</td></tr>
                  </tbody>
                </table>
              )}
            </ConDatos>
            <p className="aviso">
              Lo que has cobrado menos lo que has pagado de verdad este mes (sin la inversión, que va en Gastos).
              El beneficio de arriba es una estimación con los costes calculados de cada pieza.
            </p>

            <h2>Productos más vendidos</h2>
            {r.productos.length === 0 ? (
              <p className="aviso">Este mes no hay ventas.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th className="numero">Unidades</th>
                    <th className="numero">Importe</th>
                    <th className="numero">Beneficio</th>
                  </tr>
                </thead>
                <tbody>
                  {r.productos.map((p) => (
                    <tr key={p.producto_nombre}>
                      <td>{p.producto_nombre}</td>
                      <td className="numero">{p.unidades}</td>
                      <td className="numero">{euros(p.importe_cent)}</td>
                      <td className="numero">{euros(p.importe_cent - p.coste_cent)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {r.productos.length > 0 && <p className="aviso">Por producto, sin contar descuentos ni envíos.</p>}
          </>
        )}
      </ConDatos>
    </>
  );
}

// Tarjeta con una cifra grande
const Cifra = ({ titulo, valor }: { titulo: string; valor: string | number }) => (
  <div className={estilos.cifra}>
    <span>{titulo}</span>
    <strong>{valor}</strong>
  </div>
);
