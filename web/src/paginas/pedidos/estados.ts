import { pedir } from "../../api";
import { ESTADOS, type Estado } from "../../tipos";

// Misma regla que la API: se puede avanzar a cualquier estado posterior, o volver un paso atrás
export function estadosPermitidos(actual: Estado): Estado[] {
  const posicion = ESTADOS.indexOf(actual);
  return ESTADOS.filter((_, i) => i > posicion || i === posicion - 1);
}

// El siguiente estado (o nada si ya está entregado)
export const siguienteEstado = (actual: Estado): Estado | undefined => ESTADOS[ESTADOS.indexOf(actual) + 1];

export const cambiarEstado = (id: number, estado: Estado) =>
  pedir(`/pedidos/${id}/estado`, { metodo: "PATCH", datos: { estado } });
