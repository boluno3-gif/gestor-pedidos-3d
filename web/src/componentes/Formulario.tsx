import { useState, type FormEvent, type ReactNode } from "react";
import estilos from "./Formulario.module.css";

interface Props {
  alGuardar: () => Promise<void>; // envía los datos; si la API da error, lo muestra arriba
  alCancelar: () => void;
  textoGuardar?: string; // por defecto, "Guardar"
  children: ReactNode; // los campos
}

// Formulario con mensaje de error y botones Cancelar / Guardar
export default function Formulario({ alGuardar, alCancelar, textoGuardar = "Guardar", children }: Props) {
  const [error, setError] = useState<string>();
  const [guardando, setGuardando] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault(); // evita que el navegador recargue la página
    setGuardando(true);
    setError(undefined);
    try {
      await alGuardar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={enviar} className={estilos.formulario}>
      {children}
      {error && <p className="error">{error}</p>}
      <div className={estilos.botones}>
        <button type="button" className="secundario" onClick={alCancelar}>Cancelar</button>
        <button type="submit" disabled={guardando}>{guardando ? "Guardando…" : textoGuardar}</button>
      </div>
    </form>
  );
}

// Un campo con su etiqueta encima
export const Campo = ({ etiqueta, children }: { etiqueta: string; children: ReactNode }) => (
  <label className={estilos.campo}>
    <span>{etiqueta}</span>
    {children}
  </label>
);

// Dos casillas en la misma fila (por ejemplo, horas y minutos)
export const Fila = ({ children }: { children: ReactNode }) => <div className={estilos.fila}>{children}</div>;
