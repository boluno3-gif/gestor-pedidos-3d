import { guardar } from "../../api";
import Formulario, { Campo } from "../../componentes/Formulario";
import { aCentimos, hoy } from "../../formato";
import { CATEGORIAS, TEXTO_CATEGORIA } from "../../tipos";
import { useCampos } from "../../useCampos";

export default function FormGasto({ alTerminar }: { alTerminar: (guardado: boolean) => void }) {
  const { valores, campo } = useCampos({ fecha: hoy(), categoria: "", concepto: "", importe: "" });

  async function alGuardar() {
    await guardar("/gastos", undefined, {
      fecha: valores.fecha,
      categoria: valores.categoria,
      concepto: valores.concepto,
      importe_cent: aCentimos(valores.importe),
    });
    alTerminar(true);
  }

  return (
    <Formulario alGuardar={alGuardar} alCancelar={() => alTerminar(false)} textoGuardar="Apuntar">
      <Campo etiqueta="Fecha"><input type="date" required {...campo("fecha")} /></Campo>
      <Campo etiqueta="Categoría">
        <select required autoFocus {...campo("categoria")}>
          <option value="">Elige…</option>
          {CATEGORIAS.map((c) => <option key={c} value={c}>{TEXTO_CATEGORIA[c]}</option>)}
        </select>
      </Campo>
      <Campo etiqueta="Concepto"><input required placeholder="Cajas de cartón" {...campo("concepto")} /></Campo>
      <Campo etiqueta="Importe (€)">
        <input type="number" required min="0.01" step="0.01" placeholder="12,50" {...campo("importe")} />
      </Campo>
    </Formulario>
  );
}
