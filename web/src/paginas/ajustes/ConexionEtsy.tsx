import { useState } from "react";
import { pedir } from "../../api";
import ConDatos from "../../componentes/ConDatos";
import type { EstadoEtsy } from "../../tipos";
import { useAccion } from "../../useAccion";
import { useDatos } from "../../useDatos";
import estilos from "./Ajustes.module.css";

// Conectar la app con mi tienda de Etsy. Etsy vuelve a https://localhost/etsy, que no existe:
// el navegador dirá "no se puede conectar", y la dirección de la barra se copia y se pega aquí.
export default function ConexionEtsy() {
  const estado = useDatos<EstadoEtsy>("/etsy");
  const [url, setUrl] = useState<string>(); // la página de Etsy donde se da el permiso
  const [direccion, setDireccion] = useState(""); // la que se pega al volver
  const [prueba, setPrueba] = useState<string>();
  const { aviso, ejecutar } = useAccion(estado.recargar);

  const conectar = () => ejecutar(async () => setUrl((await pedir<{ url: string }>("/etsy/conectar", { metodo: "POST" })).url));
  const completar = () =>
    ejecutar(async () => {
      await pedir("/etsy/completar", { metodo: "POST", datos: { direccion } });
      setUrl(undefined);
      setDireccion("");
    });
  const probar = () =>
    ejecutar(async () => {
      const r = await pedir<{ tienda: string; pedidos: number }>("/etsy/probar", { metodo: "POST" });
      setPrueba(`Funciona: la tienda ${r.tienda} tiene ${r.pedidos} pedidos en Etsy.`);
    });
  function desconectar() {
    if (!confirm("¿Desconectar de Etsy? Para volver a importar tendrás que conectar otra vez.")) return;
    setPrueba(undefined);
    ejecutar(() => pedir("/etsy", { metodo: "DELETE" }));
  }

  return (
    <section className={`${estilos.seccion} ${estilos.etsy}`}>
      <h2>Etsy</h2>
      {aviso && <p className="error">{aviso}</p>}
      <ConDatos estado={estado}>
        {(e) =>
          !e.configurada ? (
            <p className="aviso">
              Faltan las claves de tu app de Etsy: ponlas en <code>api/.env</code> (ETSY_KEYSTRING y ETSY_SHARED_SECRET,
              las tienes en etsy.com/developers/your-apps) y reinicia la API.
            </p>
          ) : e.conectada ? (
            <>
              <p>Conectada a la tienda <strong>{e.tienda}</strong>.</p>
              <div className={estilos.botones}>
                <button className="secundario" onClick={probar}>Probar conexión</button>
                <button className="enlace" onClick={desconectar}>Desconectar</button>
              </div>
              {prueba && <p className={estilos.ok}>{prueba}</p>}
            </>
          ) : (
            <ol className={estilos.pasos}>
              <li>
                <button onClick={conectar}>Conectar con Etsy</button>
                {url && (
                  <> {" "}<a href={url} target="_blank" rel="noreferrer">Abrir Etsy y dar permiso →</a></>
                )}
              </li>
              <li>
                En Etsy, pulsa <strong>Permitir</strong>. Después el navegador dirá que no puede abrir la página: es normal.
                Copia la dirección entera de la barra (empieza por <code>https://localhost/etsy?code=</code>).
              </li>
              <li>
                <div className={estilos.botones}>
                  <input className={estilos.direccion} placeholder="https://localhost/etsy?code=..."
                    value={direccion} onChange={(ev) => setDireccion(ev.target.value)} />
                  <button disabled={!direccion.trim()} onClick={completar}>Terminar</button>
                </div>
              </li>
            </ol>
          )
        }
      </ConDatos>
    </section>
  );
}
