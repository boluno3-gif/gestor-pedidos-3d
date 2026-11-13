import { useState, type FormEvent } from "react";
import { pedir } from "../api";
import { useAccion } from "../useAccion";
import estilos from "./CampoAjuste.module.css";

interface Props {
  etiqueta: string;
  nombre: string; // campo de los ajustes en la API, por ejemplo "horas_impresion_dia"
  valor: number; // el guardado ahora
  min?: number;
  max?: number;
  alGuardar: () => void; // por ejemplo, recargar la pantalla
}

// Casilla con botón Guardar para cambiar un número de los ajustes (horas al día, stock mínimo...)
export default function CampoAjuste({ etiqueta, nombre, valor, min, max, alGuardar }: Props) {
  const [texto, setTexto] = useState(String(valor));
  const { aviso, ejecutar } = useAccion(alGuardar);

  function guardar(evento: FormEvent) {
    evento.preventDefault();
    ejecutar(() => pedir("/ajustes", { metodo: "PATCH", datos: { [nombre]: Number(texto) } }));
  }

  return (
    <form className={estilos.ajuste} onSubmit={guardar}>
      <label>
        {etiqueta}{" "}
        <input type="number" min={min} max={max} required value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <button className="secundario" disabled={texto === String(valor)}>Guardar</button>
      {aviso && <span className="error">{aviso}</span>}
    </form>
  );
}
