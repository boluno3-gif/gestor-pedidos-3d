// Funciones para mostrar los datos de la API de forma legible

const formatoEuros = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });

// 1169 -> "11,69 €"
export const euros = (centimos: number) => formatoEuros.format(centimos / 100);

// 198 -> "3 h 18 min"
export function duracion(minutos: number): string {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (!horas) return `${resto} min`;
  return resto ? `${horas} h ${resto} min` : `${horas} h`;
}
