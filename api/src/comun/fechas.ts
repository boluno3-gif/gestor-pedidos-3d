// Fecha como "2026-11-13" (hora local)
const formatear = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Fecha de hoy en formato AAAA-MM-DD
export const hoy = (): string => formatear(new Date());

// Suma días a una fecha AAAA-MM-DD: sumarDias("2026-11-30", 2) -> "2026-12-02"
export function sumarDias(fecha: string, dias: number): string {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return formatear(new Date(anio, mes - 1, dia + dias));
}
