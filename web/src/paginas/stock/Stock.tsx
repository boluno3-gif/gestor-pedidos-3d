import { useState } from "react";
import { pedir } from "../../api";
import CampoAjuste from "../../componentes/CampoAjuste";
import ConDatos from "../../componentes/ConDatos";
import Etiqueta from "../../componentes/Etiqueta";
import Modal from "../../componentes/Modal";
import { euros, fecha, gramos } from "../../formato";
import type { EstadoStock, Movimiento } from "../../tipos";
import { useAccion } from "../../useAccion";
import { useDatos } from "../../useDatos";
import FormMovimiento from "./FormMovimiento";
import estilos from "./Stock.module.css";

// Stock de filamento por material y color, y la lista de compras y ajustes
export default function Stock() {
  const stock = useDatos<EstadoStock>("/stock");
  const movimientos = useDatos<Movimiento[]>("/stock/movimientos");
  const [nuevo, setNuevo] = useState<Movimiento["tipo"]>(); // qué se está apuntando en la ventana
  const recargar = () => {
    stock.recargar();
    movimientos.recargar();
  };
  const { aviso, ejecutar } = useAccion(recargar);

  function borrar(m: Movimiento) {
    if (!confirm(`¿Borrar este movimiento (${gramos(m.gramos)} de ${m.material_nombre} ${m.color})?`)) return;
    ejecutar(() => pedir(`/stock/movimientos/${m.id}`, { metodo: "DELETE" }));
  }

  return (
    <>
      <div className={estilos.cabecera}>
        <h1>Filamento</h1>
        <div className={estilos.botones}>
          <button onClick={() => setNuevo("compra")}>+ Apuntar bobina</button>
          <button className="secundario" onClick={() => setNuevo("ajuste")}>+ Ajuste</button>
        </div>
      </div>

      <ConDatos estado={stock}>
        {(s) => (
          <>
            <CampoAjuste etiqueta="Avisar si quedarían menos de (g)" nombre="stock_minimo_g"
              valor={s.stock_minimo_g} min={0} alGuardar={stock.recargar} />

            {s.filamentos.length === 0 ? (
              <p className="aviso">Aún no has apuntado ninguna bobina.</p>
            ) : (
              <table className={estilos.tabla}>
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Color</th>
                    <th className="numero">Disponible</th>
                    <th className="numero">Para la cola</th>
                    <th className="numero">Quedaría</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {s.filamentos.map((f) => (
                    <tr key={`${f.material_id}-${f.color}`}>
                      <td>{f.material_nombre}</td>
                      <td>{f.color}</td>
                      <td className="numero">{gramos(f.disponible_g)}</td>
                      <td className="numero">{gramos(f.necesario_g)}</td>
                      <td className="numero">{gramos(f.queda_g)}</td>
                      <td>
                        {f.aviso === "no_llega" && <Etiqueta color="rojo">No llega para la cola</Etiqueta>}
                        {f.aviso === "poco" && <Etiqueta color="naranja">Queda poco</Etiqueta>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <p className="aviso">
              El stock cuenta desde el {fecha(s.stock_desde)}: las bobinas y ajustes de esa fecha en adelante, menos
              los pedidos ya impresos (acabado, enviado o entregado). Las compras de antes solo cuentan como gasto.
              Para fallos, pruebas o si al pesar una bobina no cuadra, apunta un ajuste.
            </p>
          </>
        )}
      </ConDatos>

      <h2>Compras y ajustes</h2>
      {aviso && <p className="error">{aviso}</p>}
      <ConDatos estado={movimientos}>
        {(lista) =>
          lista.length === 0 ? (
            <p className="aviso">Todavía no hay compras ni ajustes.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tipo</th>
                  <th>Material</th>
                  <th>Color</th>
                  <th className="numero">Gramos</th>
                  <th className="numero">Precio</th>
                  <th>Nota</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {lista.map((m) => (
                  <tr key={m.id}>
                    <td>{fecha(m.fecha)}</td>
                    <td>{m.tipo === "compra" ? "Compra" : "Ajuste"}</td>
                    <td>{m.material_nombre}</td>
                    <td>{m.color}</td>
                    <td className="numero">{gramos(m.gramos)}</td>
                    <td className="numero">{m.precio_cent !== null && euros(m.precio_cent)}</td>
                    <td>{m.nota}</td>
                    <td><button className="enlace" onClick={() => borrar(m)}>Borrar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        }
      </ConDatos>

      {nuevo && (
        <Modal titulo={nuevo === "compra" ? "Apuntar bobina" : "Ajuste de stock"} alCerrar={() => setNuevo(undefined)}>
          <FormMovimiento
            tipo={nuevo}
            // Los colores que ya existen, para elegirlos y escribirlos siempre igual
            colores={[...new Set(stock.datos?.filamentos.map((f) => f.color))]}
            alTerminar={(guardado) => {
              setNuevo(undefined);
              if (guardado) recargar();
            }}
          />
        </Modal>
      )}
    </>
  );
}
