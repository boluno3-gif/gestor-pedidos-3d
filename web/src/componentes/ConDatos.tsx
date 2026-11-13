import type { ReactNode } from "react";

interface Props<T> {
  estado: { datos?: T; error?: string }; // lo que devuelve useDatos()
  children: (datos: T) => ReactNode; // qué mostrar cuando ya han llegado los datos
}

// Muestra el error, "Cargando…" la primera vez, o el contenido.
// Al recargar se siguen viendo los datos anteriores hasta que llegan los nuevos (sin parpadeos).
export default function ConDatos<T>({ estado, children }: Props<T>) {
  if (estado.error) return <p className="error">{estado.error}</p>;
  if (estado.datos === undefined) return <p className="aviso">Cargando…</p>;
  return children(estado.datos);
}
