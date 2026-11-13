import { db } from "../db/conexion.js";
import { Repositorio } from "../comun/Repositorio.js";

// Stock de un material y color
export interface FilaStock {
  material_id: number;
  material_nombre: string;
  color: string;
  disponible_g: number; // lo que entró (compras y ajustes) menos lo gastado en pedidos ya impresos
  necesario_g: number; // lo que hace falta para los pedidos pendientes e imprimiendo
}

export interface Movimiento {
  id: number;
  fecha: string;
  tipo: "compra" | "ajuste";
  material_id: number;
  material_nombre: string;
  color: string;
  gramos: number;
  precio_cent: number | null;
  nota: string | null;
}

const movimientos = new Repositorio<{ id: number }>("movimientos_filamento");

export const StockRepo = {
  // Junta en una lista los movimientos (lo que entra) y las piezas de los pedidos (lo que se gasta
  // o se necesitará), y suma por material y color. El color se compara sin mayúsculas ni espacios
  // de más: "Rojo " y "rojo" son el mismo. Se muestra como se escribió en las bobinas.
  estado(desde: string): FilaStock[] {
    const sql = `
      SELECT t.material_id, m.nombre AS material_nombre, COALESCE(MIN(t.color_bobina), MIN(t.color)) AS color,
             SUM(t.entra - t.gastado) AS disponible_g, SUM(t.necesario) AS necesario_g
      FROM (
        SELECT material_id, trim(color) AS color, trim(color) AS color_bobina, gramos AS entra, 0 AS gastado, 0 AS necesario
        FROM movimientos_filamento
        WHERE fecha >= :desde -- las compras de antes son historia (cuentan en la caja, no en el stock)
        UNION ALL
        SELECT l.material_id, trim(l.color), NULL, 0,
               -- gastado: pedidos ya impresos desde la fecha de inicio del stock
               CASE WHEN p.estado IN ('acabado', 'enviado', 'entregado') AND p.fecha >= :desde
                    THEN l.cantidad * pr.gramos ELSE 0 END,
               -- necesario: pedidos por imprimir (de cualquier fecha)
               CASE WHEN p.estado IN ('pendiente', 'imprimiendo') THEN l.cantidad * pr.gramos ELSE 0 END
        FROM lineas_pedido l
        JOIN pedidos p ON p.id = l.pedido_id
        JOIN productos pr ON pr.id = l.producto_id
      ) t
      JOIN materiales m ON m.id = t.material_id
      GROUP BY t.material_id, lower(t.color)
      HAVING SUM(t.entra) <> 0 OR SUM(t.necesario) <> 0 -- sin compras ni pedidos por hacer, no sale
      ORDER BY m.nombre, lower(t.color)`;
    return db.prepare(sql).all({ desde }) as unknown as FilaStock[];
  },

  // Compras y ajustes, los más recientes primero
  movimientos(): Movimiento[] {
    const sql = `
      SELECT mf.*, m.nombre AS material_nombre
      FROM movimientos_filamento mf
      JOIN materiales m ON m.id = mf.material_id
      ORDER BY mf.fecha DESC, mf.id DESC`;
    return db.prepare(sql).all() as unknown as Movimiento[];
  },

  // Lo pagado en bobinas (sin mes, de todos los meses)
  gastoEnBobinas(mes?: string): number {
    const sql = `
      SELECT COALESCE(SUM(precio_cent), 0) AS total FROM movimientos_filamento
      WHERE tipo = 'compra' AND (:mes IS NULL OR substr(fecha, 1, 7) = :mes)`;
    return (db.prepare(sql).get({ mes: mes ?? null }) as { total: number }).total;
  },

  crearMovimiento: (datos: object): number => movimientos.crear(datos).id,
  borrarMovimiento: (id: number): boolean => movimientos.borrar(id),
};
