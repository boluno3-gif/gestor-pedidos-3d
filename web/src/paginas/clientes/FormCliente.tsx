import { guardar } from "../../api";
import Formulario, { Campo } from "../../componentes/Formulario";
import { ORIGENES, type Cliente } from "../../tipos";
import { useCampos } from "../../useCampos";

interface Props {
  cliente?: Cliente; // si viene, se edita; si no, se crea uno nuevo
  alTerminar: (guardado?: Cliente) => void; // recibe el cliente guardado, o nada si se cancela
}

const TEXTO_ORIGEN = { etsy: "Etsy", instagram: "Instagram", persona: "En persona" };

export default function FormCliente({ cliente, alTerminar }: Props) {
  const { valores, campo } = useCampos({
    nombre: cliente?.nombre ?? "",
    origen: cliente?.origen ?? "persona",
    email: cliente?.email ?? "",
    telefono: cliente?.telefono ?? "",
    usuario: cliente?.usuario ?? "",
  });

  async function alGuardar() {
    const opcional = (texto: string) => texto.trim() || null; // vacío = sin dato
    const guardado = await guardar<Cliente>("/clientes", cliente?.id, {
      nombre: valores.nombre,
      origen: valores.origen,
      email: opcional(valores.email),
      telefono: opcional(valores.telefono),
      usuario: opcional(valores.usuario),
    });
    alTerminar(guardado);
  }

  return (
    <Formulario alGuardar={alGuardar} alCancelar={() => alTerminar()}>
      <Campo etiqueta="Nombre">
        <input required autoFocus {...campo("nombre")} />
      </Campo>
      <Campo etiqueta="Origen">
        <select {...campo("origen")}>
          {ORIGENES.map((o) => <option key={o} value={o}>{TEXTO_ORIGEN[o]}</option>)}
        </select>
      </Campo>
      <Campo etiqueta="Usuario de Etsy o Instagram (opcional)">
        <input {...campo("usuario")} />
      </Campo>
      <Campo etiqueta="Email (opcional)">
        <input type="email" {...campo("email")} />
      </Campo>
      <Campo etiqueta="Teléfono (opcional)">
        <input type="tel" {...campo("telefono")} />
      </Campo>
    </Formulario>
  );
}
