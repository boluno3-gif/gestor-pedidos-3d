// Funciones para mostrar los datos de la API de forma legible

const formatoEuros = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });

// 1169 -> "11,69 €"
export const euros = (centimos: number) => formatoEuros.format(centimos / 100);

// Conversiones para los formularios (lo que escribes <-> lo que guarda la API)
export const aCentimos = (euros: string) => Math.round(Number(euros) * 100); // "11.69" -> 1169
export const aEuros = (centimos: number) => String(centimos / 100); // 1169 -> "11.69"
export const aMinutos = (horas: string, minutos: string) => Number(horas) * 60 + Number(minutos);
export const enHorasYMinutos = (total = 0) => [String(Math.floor(total / 60)), String(total % 60)]; // 198 -> ["3", "18"]

// Fecha de hoy como "2026-11-13" (el formato de los <input type="date"> y de la API)
export function hoy(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Días que faltan hasta una fecha (negativo si ya ha pasado): mañana -> 1
export const diasHasta = (fecha: string) =>
  Math.round((new Date(`${fecha}T00:00`).getTime() - new Date(`${hoy()}T00:00`).getTime()) / 86_400_000);

// Meses ("2026-11"): sumar o restar meses, y mostrarlos como "noviembre de 2026"
export function sumarMeses(mes: string, cuantos: number): string {
  const [anio, numero] = mes.split("-").map(Number);
  const d = new Date(anio, numero - 1 + cuantos);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
const formatoMes = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" });
export const nombreMes = (mes: string) => formatoMes.format(new Date(`${mes}-01T00:00`));

// Texto del descuento en los totales: "Descuento (10 %)", o solo "Descuento" si es en euros
export const textoDescuento = (tipo: string, valor: number | string) =>
  tipo === "porcentaje" ? `Descuento (${valor} %)` : "Descuento";

// "2026-11-30" -> "30/11/2026" (y nada si no hay fecha)
export const fecha = (texto: string | null) => (texto ? texto.split("-").reverse().join("/") : "—");

// 12500 -> "12.500 g" (en español, los números de 4 cifras no llevan punto: 1250 -> "1250 g")
export const gramos = (g: number) => `${g.toLocaleString("es-ES")} g`;

// 198 -> "3 h 18 min"
export function duracion(minutos: number): string {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (!horas) return `${resto} min`;
  return resto ? `${horas} h ${resto} min` : `${horas} h`;
}
