import { guardar } from "../../api";
import Formulario, { Campo, Fila } from "../../componentes/Formulario";
import { aMinutos, enHorasYMinutos } from "../../formato";
import type { Producto } from "../../tipos";
import { useCampos } from "../../useCampos";

interface Props {
  producto?: Producto; // si viene, se edita; si no, se crea uno nuevo
  alTerminar: (guardado: boolean) => void;
}

export default function FormProducto({ producto, alTerminar }: Props) {
  const [impresionH, impresionM] = enHorasYMinutos(producto?.minutos);
  const [trabajoH, trabajoM] = enHorasYMinutos(producto?.minutos_trabajo ?? 10);
  const { valores, campo } = useCampos({
    nombre: producto?.nombre ?? "",
    gramos: producto ? String(producto.gramos) : "",
    impresionH, impresionM, trabajoH, trabajoM,
  });

  async function alGuardar() {
    await guardar("/productos", producto?.id, {
      nombre: valores.nombre,
      gramos: Number(valores.gramos),
      minutos: aMinutos(valores.impresionH, valores.impresionM),
      minutos_trabajo: aMinutos(valores.trabajoH, valores.trabajoM),
    });
    alTerminar(true);
  }

  // Casillas para horas y minutos (se usan dos veces)
  const horasYMinutos = (horas: "impresionH" | "trabajoH", minutos: "impresionM" | "trabajoM") => (
    <Fila>
      <input type="number" required min="0" aria-label="horas" {...campo(horas)} /> h
      <input type="number" required min="0" max="59" aria-label="minutos" {...campo(minutos)} /> min
    </Fila>
  );

  return (
    <Formulario alGuardar={alGuardar} alCancelar={() => alTerminar(false)}>
      <Campo etiqueta="Nombre">
        <input required autoFocus placeholder="Jarrón Cuerdecita" {...campo("nombre")} />
      </Campo>
      <Campo etiqueta="Gramos de filamento">
        <input type="number" required min="1" {...campo("gramos")} />
      </Campo>
      <Campo etiqueta="Tiempo de impresión">{horasYMinutos("impresionH", "impresionM")}</Campo>
      <Campo etiqueta="Mi tiempo de trabajo (preparar, soportes, acabado)">
        {horasYMinutos("trabajoH", "trabajoM")}
      </Campo>
    </Formulario>
  );
}
