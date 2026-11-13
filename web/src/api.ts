// Llamadas a la API. Todas pasan por aquí para tratar los errores igual en toda la app.

export async function pedir<T>(ruta: string, opciones: { metodo?: string; datos?: unknown } = {}): Promise<T> {
  const respuesta = await fetch(`/api${ruta}`, {
    method: opciones.metodo ?? "GET",
    headers: opciones.datos ? { "Content-Type": "application/json" } : undefined,
    body: opciones.datos ? JSON.stringify(opciones.datos) : undefined,
  });

  if (respuesta.status === 204) return undefined as T; // DELETE: sin contenido

  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    // La API siempre responde { error: "mensaje" } cuando algo va mal
    throw new Error(cuerpo?.error ?? "No se ha podido conectar con la API. ¿Está arrancada?");
  }
  return cuerpo as T;
}

// Crear (POST) si no hay id, o cambiar (PATCH) si lo hay
// Devuelve lo que ha quedado guardado (con su id, si es nuevo)
export const guardar = <T = unknown>(ruta: string, id: number | undefined, datos: unknown) =>
  id ? pedir<T>(`${ruta}/${id}`, { metodo: "PATCH", datos }) : pedir<T>(ruta, { metodo: "POST", datos });
