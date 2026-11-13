import { guardar } from "../../api";
import Formulario, { Campo } from "../../componentes/Formulario";
import { aCentimos, aEuros } from "../../formato";
import type { Material } from "../../tipos";
import { useCampos } from "../../useCampos";

interface Props {
  material?: Material; // si viene, se edita; si no, se crea uno nuevo
  alTerminar: (guardado: boolean) => void;
}

export default function FormMaterial({ material, alTerminar }: Props) {
  const { valores, campo } = useCampos({
    nombre: material?.nombre ?? "",
    precio: material ? aEuros(material.precio_kilo_cent) : "",
  });

  async function alGuardar() {
    await guardar("/materiales", material?.id, {
      nombre: valores.nombre,
      precio_kilo_cent: aCentimos(valores.precio),
    });
    alTerminar(true);
  }

  return (
    <Formulario alGuardar={alGuardar} alCancelar={() => alTerminar(false)}>
      <Campo etiqueta="Nombre">
        <input required autoFocus placeholder="PLA Basic" {...campo("nombre")} />
      </Campo>
      <Campo etiqueta="Precio por kilo (€)">
        <input type="number" required min="0" step="0.01" placeholder="11,69" {...campo("precio")} />
      </Campo>
    </Formulario>
  );
}
