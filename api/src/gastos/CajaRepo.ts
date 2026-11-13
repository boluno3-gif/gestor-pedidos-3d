import { db } from "../db/conexion.js";

// Sumas de la tabla gastos. Sin mes, de todos los meses.
export const CajaRepo = {
  // Gastos apuntados a mano (sin la inversión), sumados por categoría
  gastosPorCategoria(mes?: string): { categoria: string; importe_cent: number }[] {
    const sql = `
      SELECT categoria, SUM(importe_cent) AS importe_cent
      FROM gastos
      WHERE categoria <> 'inversion' AND (:mes IS NULL OR substr(fecha, 1, 7) = :mes)
      GROUP BY categoria`;
    return db.prepare(sql).all({ mes: mes ?? null }) as unknown as { categoria: string; importe_cent: number }[];
  },

  totalInversion(): number {
    const fila = db.prepare("SELECT COALESCE(SUM(importe_cent), 0) AS total FROM gastos WHERE categoria = 'inversion'").get();
    return (fila as { total: number }).total;
  },
};
