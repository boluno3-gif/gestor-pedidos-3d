import { useEffect, useState } from "react";
import { pedir } from "../../api";
import ConDatos from "../../componentes/ConDatos";
import Formulario, { Campo } from "../../componentes/Formulario";
import { aCentimos, aEuros, euros } from "../../formato";
import type { Ajustes as TipoAjustes, Simulacion } from "../../tipos";
import { useCampos } from "../../useCampos";
import { useDatos } from "../../useDatos";
import estilos from "./Ajustes.module.css";
import ConexionEtsy from "./ConexionEtsy";

// Los ajustes tal como se escriben en el formulario (euros en vez de céntimos)
const comoTexto = (a: TipoAjustes) => ({
  luz: aEuros(a.luz_kwh_cent),
  consumo: String(a.consumo_w),
  amortizacion: aEuros(a.amortizacion_hora_cent),
  mano_obra: aEuros(a.mano_obra_hora_cent),
  margen: String(a.margen_pct),
  horas: String(a.horas_impresion_dia),
  minimo: String(a.stock_minimo_g),
  desde: a.stock_desde,
});

// Y al revés: lo escrito, como lo guarda la API
const paraLaApi = (v: ReturnType<typeof comoTexto>) => ({
  luz_kwh_cent: aCentimos(v.luz),
  consumo_w: Number(v.consumo),
  amortizacion_hora_cent: aCentimos(v.amortizacion),
  mano_obra_hora_cent: aCentimos(v.mano_obra),
  margen_pct: Number(v.margen),
  horas_impresion_dia: Number(v.horas),
  stock_minimo_g: Number(v.minimo),
  stock_desde: v.desde,
});

export default function Ajustes() {
  const ajustes = useDatos<TipoAjustes>("/ajustes");
  return (
    <>
      <h1>Ajustes</h1>
      {/* El formulario va aparte para que empiece ya con los ajustes cargados */}
      <ConDatos estado={ajustes}>{(a) => <Contenido guardados={a} alGuardar={ajustes.recargar} />}</ConDatos>
      <ConexionEtsy />
    </>
  );
}

function Contenido({ guardados, alGuardar }: { guardados: TipoAjustes; alGuardar: () => void }) {
  const { valores, campo, setValores } = useCampos(comoTexto(guardados));
  const [guardado, setGuardado] = useState(false);
  const vista = useVistaPrevia(paraLaApi(valores), guardados);

  async function guardar() {
    await pedir("/ajustes", { metodo: "PATCH", datos: paraLaApi(valores) });
    setGuardado(true);
    alGuardar();
  }

  return (
    <>
      <Formulario alGuardar={guardar} alCancelar={() => setValores(comoTexto(guardados))} textoGuardar="Guardar ajustes">
        <section className={estilos.seccion}>
          <h2>Máquina</h2>
          <div className={estilos.rejilla}>
            <Campo etiqueta="Precio de la luz (€/kWh)"><input type="number" required min="0" step="0.01" {...campo("luz")} /></Campo>
            <Campo etiqueta="Consumo de la impresora (W)"><input type="number" required min="0" step="1" {...campo("consumo")} /></Campo>
            <Campo etiqueta="Amortización y mantenimiento (€/h)">
              <input type="number" required min="0" step="0.01" {...campo("amortizacion")} />
            </Campo>
          </div>
          <p className="aviso">
            Coste de la máquina: <strong>{vista ? `${euros(vista.maquina_hora_cent)} por hora` : "…"}</strong>{" "}
            (luz × consumo en kW + amortización). Amortización: por ejemplo, lo que costó la impresora entre las horas
            que esperas que dure (558 € entre 5.000 h ≈ 0,11 €/h), más lo que gastas en recambios.
          </p>
        </section>

        <section className={estilos.seccion}>
          <h2>Mano de obra y margen</h2>
          <div className={estilos.rejilla}>
            <Campo etiqueta="Mano de obra (€/h)"><input type="number" required min="0" step="0.01" {...campo("mano_obra")} /></Campo>
            <Campo etiqueta="Margen sobre el coste (%)"><input type="number" required min="0" step="1" {...campo("margen")} /></Campo>
          </div>
        </section>

        <section className={estilos.seccion}>
          <h2>Cola y stock</h2>
          <div className={estilos.rejilla}>
            <Campo etiqueta="Horas de impresión al día"><input type="number" required min="1" max="24" {...campo("horas")} /></Campo>
            <Campo etiqueta="Avisar si quedarían menos de (g)"><input type="number" required min="0" {...campo("minimo")} /></Campo>
            <Campo etiqueta="El stock cuenta desde"><input type="date" required {...campo("desde")} /></Campo>
          </div>
        </section>

        <p className="aviso">Los pedidos ya hechos no cambian: cada pieza guarda su precio y su coste del día en que se pidió.</p>
        {guardado && <p className={estilos.ok}>Ajustes guardados.</p>}
      </Formulario>

      <h2>Vista previa de precios</h2>
      <p className="aviso">Precio sugerido por unidad con lo que has escrito arriba (aún sin guardar). En gris, el precio de ahora.</p>
      {vista && <TablaPrecios precios={vista.precios} />}
    </>
  );
}

// Pide a la API los precios con los ajustes escritos. Espera a que dejes de escribir (0,3 s) para no
// hacer una petición por tecla. Se repite también al guardar, para comparar con los nuevos guardados.
function useVistaPrevia(datos: object, guardados: TipoAjustes) {
  const [vista, setVista] = useState<Simulacion>();
  const cuerpo = JSON.stringify(datos);

  useEffect(() => {
    let vigente = true;
    const espera = setTimeout(() => {
      pedir<Simulacion>("/ajustes/simulacion", { metodo: "POST", datos: JSON.parse(cuerpo) }).then(
        (s) => vigente && setVista(s),
        () => {}, // si una casilla está mal escrita, se deja la vista anterior
      );
    }, 300);
    return () => {
      vigente = false;
      clearTimeout(espera);
    };
  }, [cuerpo, guardados]);

  return vista;
}

// Tabla con una fila por producto y una columna por material
function TablaPrecios({ precios }: { precios: Simulacion["precios"] }) {
  const productos = [...new Map(precios.map((p) => [p.producto_id, p.producto_nombre]))];
  const materiales = [...new Map(precios.map((p) => [p.material_id, p.material_nombre]))];
  const precio = (producto: number, material: number) =>
    precios.find((p) => p.producto_id === producto && p.material_id === material)!;

  return (
    <div className={estilos.desplazable}>
      <table>
        <thead>
          <tr>
            <th>Producto</th>
            {materiales.map(([id, nombre]) => <th key={id} className="numero">{nombre}</th>)}
          </tr>
        </thead>
        <tbody>
          {productos.map(([idProducto, nombre]) => (
            <tr key={idProducto}>
              <td>{nombre}</td>
              {materiales.map(([idMaterial]) => {
                const { actual_cent, nuevo_cent } = precio(idProducto, idMaterial);
                return (
                  <td key={idMaterial} className="numero">
                    <strong>{euros(nuevo_cent)}</strong>
                    {nuevo_cent !== actual_cent && <span className={estilos.antes}>{euros(actual_cent)}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
