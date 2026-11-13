import { useState } from "react";
import { pedir } from "../../api";
import ConDatos from "../../componentes/ConDatos";
import Modal from "../../componentes/Modal";
import { euros, fecha } from "../../formato";
import { TEXTO_CATEGORIA, type Gasto, type Inversion } from "../../tipos";
import { useAccion } from "../../useAccion";
import { useDatos } from "../../useDatos";
import FormGasto from "./FormGasto";
import estilos from "./Gastos.module.css";

// Gastos apuntados a mano e inversión, con cuánto llevo recuperado
export default function Gastos() {
  const gastos = useDatos<Gasto[]>("/gastos");
  const inversion = useDatos<Inversion>("/caja/inversion");
  const [apuntando, setApuntando] = useState(false);
  const recargar = () => {
    gastos.recargar();
    inversion.recargar();
  };
  const { aviso, ejecutar } = useAccion(recargar);

  function borrar(g: Gasto) {
    if (!confirm(`¿Borrar el gasto "${g.concepto}" (${euros(g.importe_cent)})?`)) return;
    ejecutar(() => pedir(`/gastos/${g.id}`, { metodo: "DELETE" }));
  }

  return (
    <>
      <div className={estilos.cabecera}>
        <h1>Gastos</h1>
        <button onClick={() => setApuntando(true)}>+ Apuntar gasto</button>
      </div>

      <ConDatos estado={inversion}>{(i) => <Recuperacion {...i} />}</ConDatos>

      <h2>Gastos apuntados</h2>
      <p className="aviso">Las bobinas (en Filamento) y lo que pagas de envío (en cada pedido) se cuentan solos: no hace falta apuntarlos aquí.</p>
      {aviso && <p className="error">{aviso}</p>}
      <ConDatos estado={gastos}>
        {(lista) =>
          lista.length === 0 ? (
            <p className="aviso">Todavía no has apuntado ningún gasto.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Categoría</th>
                  <th>Concepto</th>
                  <th className="numero">Importe</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {/* Los más recientes primero (la API los da en el orden en que se apuntaron) */}
                {lista.toSorted((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id).map((g) => (
                  <tr key={g.id}>
                    <td>{fecha(g.fecha)}</td>
                    <td>{TEXTO_CATEGORIA[g.categoria]}</td>
                    <td>{g.concepto}</td>
                    <td className="numero">{euros(g.importe_cent)}</td>
                    <td><button className="enlace" onClick={() => borrar(g)}>Borrar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        }
      </ConDatos>

      {apuntando && (
        <Modal titulo="Apuntar gasto" alCerrar={() => setApuntando(false)}>
          <FormGasto
            alTerminar={(guardado) => {
              setApuntando(false);
              if (guardado) recargar();
            }}
          />
        </Modal>
      )}
    </>
  );
}

// Barra con lo recuperado de la inversión (la caja real acumulada desde el principio)
function Recuperacion({ inversion_cent, recuperado_cent }: Inversion) {
  if (inversion_cent === 0) {
    return <p className="aviso">Apunta la impresora y otras compras grandes con la categoría "Inversión" para ver cuánto llevas recuperado.</p>;
  }
  // Si la caja acumulada es negativa, aún no se ha recuperado nada: los gastos superan a los ingresos
  if (recuperado_cent < 0) {
    return (
      <section className={estilos.recuperacion}>
        <div className={estilos.textos}>
          <span>Inversión recuperada</span>
          <strong>0 € de {euros(inversion_cent)}</strong>
        </div>
        <div className={estilos.barra} />
        <p className="aviso">
          Aún no has empezado a recuperarla: los gastos superan a los ingresos en {euros(-recuperado_cent)} (sin contar la inversión).
        </p>
      </section>
    );
  }
  const parte = Math.min(recuperado_cent / inversion_cent, 1); // entre 0 y 1
  return (
    <section className={estilos.recuperacion}>
      <div className={estilos.textos}>
        <span>Inversión recuperada</span>
        <strong>
          {parte === 1 ? "¡Recuperada del todo!" : `${euros(recuperado_cent)} de ${euros(inversion_cent)} (${Math.round(parte * 100)} %)`}
        </strong>
      </div>
      <div className={estilos.barra}>
        <div className={estilos.relleno} style={{ width: `${parte * 100}%` }} />
      </div>
      {parte < 1 && <p className="aviso">Te faltan {euros(inversion_cent - recuperado_cent)}.</p>}
    </section>
  );
}
