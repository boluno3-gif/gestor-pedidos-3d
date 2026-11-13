import { pedir } from "../../api";
import ConDatos from "../../componentes/ConDatos";
import Formulario, { Campo } from "../../componentes/Formulario";
import { aCentimos, hoy } from "../../formato";
import type { Material, Movimiento } from "../../tipos";
import { useCampos } from "../../useCampos";
import { useDatos } from "../../useDatos";

interface Props {
  tipo: Movimiento["tipo"]; // compra de una bobina o ajuste a mano
  colores: string[]; // sugerencias para la casilla de color
  alTerminar: (guardado: boolean) => void;
}

export default function FormMovimiento({ tipo, colores, alTerminar }: Props) {
  const compra = tipo === "compra";
  const materiales = useDatos<Material[]>("/materiales?activo=1");
  const { valores, campo } = useCampos({
    fecha: hoy(),
    material_id: "",
    color: "",
    gramos: compra ? "1000" : "", // lo normal es una bobina de 1 kg
    precio: "",
    nota: "",
  });

  async function alGuardar() {
    await pedir("/stock/movimientos", {
      metodo: "POST",
      datos: {
        tipo,
        fecha: valores.fecha,
        material_id: Number(valores.material_id),
        color: valores.color,
        gramos: Number(valores.gramos),
        nota: valores.nota.trim() || null,
        ...(compra && { precio_cent: aCentimos(valores.precio) }), // el precio solo en las compras
      },
    });
    alTerminar(true);
  }

  return (
    <ConDatos estado={materiales}>
      {(lista) => (
        <Formulario alGuardar={alGuardar} alCancelar={() => alTerminar(false)} textoGuardar="Apuntar">
          <Campo etiqueta="Fecha"><input type="date" required {...campo("fecha")} /></Campo>
          <Campo etiqueta="Material">
            <select required autoFocus {...campo("material_id")}>
              <option value="">Elige…</option>
              {lista.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Color (escríbelo igual que en los pedidos)">
            {/* list + datalist: al escribir, sugiere los colores que ya existen */}
            <input required placeholder="rojo" list="colores" {...campo("color")} />
            <datalist id="colores">{colores.map((c) => <option key={c} value={c} />)}</datalist>
          </Campo>
          <Campo etiqueta={compra ? "Gramos de la bobina" : "Gramos (en negativo para quitar: -150)"}>
            <input type="number" required step="1" min={compra ? 1 : undefined} {...campo("gramos")} />
          </Campo>
          {compra && (
            <Campo etiqueta="Precio (€)">
              <input type="number" required min="0" step="0.01" placeholder="11,69" {...campo("precio")} />
            </Campo>
          )}
          <Campo etiqueta="Nota (opcional)">
            <input placeholder={compra ? "Tienda de Bambu Lab" : "Impresión fallida"} {...campo("nota")} />
          </Campo>
        </Formulario>
      )}
    </ConDatos>
  );
}
