import { db } from "../db/conexion.js";
import { Repositorio } from "../comun/Repositorio.js";
import type { Origen } from "../clientes/ClientesFacade.js";
import type { Estado, FiltroPedidos, TipoDescuento } from "./esquemas.js";

export interface Pedido {
  id: number;
  cliente_id: number;
  cliente_nombre: string;
  cliente_origen: Origen;
  fecha: string;
  fecha_entrega: string | null;
  estado: Estado;
  envio_cent: number; // lo que cobro
  envio_coste_cent: number; // lo que pago
  descuento_tipo: TipoDescuento;
  descuento_valor: number; // % o céntimos, según el tipo
  notas: string | null;
  subtotal_cent: number; // suma de cantidad × precio de sus líneas
  coste_cent: number; // suma de cantidad × coste de sus líneas
}

export interface Linea {
  id: number;
  producto_id: number;
  producto_nombre: string;
  material_id: number;
  material_nombre: string;
  color: string;
  cantidad: number;
  precio_unidad_cent: number;
  importe_cent: number; // cantidad × precio por unidad
}

export interface VentaProducto {
  producto_nombre: string;
  unidades: number;
  importe_cent: number; // antes de descuentos
  coste_cent: number;
}

// Una pieza de la cola de impresión
export interface PiezaCola {
  producto_nombre: string;
  material_nombre: string;
  color: string;
  cantidad: number;
  minutos: number; // de impresión, de todas las unidades
}

// La misma pieza con los datos de su pedido, tal como sale de la consulta
export interface PiezaPorImprimir extends PiezaCola {
  pedido_id: number;
  cliente_nombre: string;
  estado: Estado;
  fecha_entrega: string | null;
}

// Para crear, cambiar y borrar se reutiliza el repositorio genérico
const pedidos = new Repositorio<{ id: number }>("pedidos");
const lineas = new Repositorio("lineas_pedido");

// Pedido con el nombre y origen del cliente, y el subtotal y el coste sumando sus líneas
const SELECT_PEDIDOS = `
  SELECT p.*, c.nombre AS cliente_nombre, c.origen AS cliente_origen,
    COALESCE(l.subtotal_cent, 0) AS subtotal_cent, COALESCE(l.coste_cent, 0) AS coste_cent
  FROM pedidos p
  JOIN clientes c ON c.id = p.cliente_id
  LEFT JOIN (
    SELECT pedido_id, SUM(cantidad * precio_unidad_cent) AS subtotal_cent, SUM(cantidad * coste_unidad_cent) AS coste_cent
    FROM lineas_pedido GROUP BY pedido_id
  ) l ON l.pedido_id = p.id`;

export const PedidosRepo = {
  // Cada filtro solo se aplica si tiene valor ("x IS NULL OR ..." lo ignora si no)
  listar({ estado, cliente_id, mes }: FiltroPedidos): Pedido[] {
    const sql = `${SELECT_PEDIDOS}
      WHERE (:estado IS NULL OR p.estado = :estado)
        AND (:cliente_id IS NULL OR p.cliente_id = :cliente_id)
        AND (:mes IS NULL OR substr(p.fecha, 1, 7) = :mes)
      ORDER BY p.fecha DESC, p.id DESC`;
    const parametros = { estado: estado ?? null, cliente_id: cliente_id ?? null, mes: mes ?? null };
    return db.prepare(sql).all(parametros) as unknown as Pedido[];
  },

  buscar(id: number): Pedido | undefined {
    return db.prepare(`${SELECT_PEDIDOS} WHERE p.id = ?`).get(id) as unknown as Pedido | undefined;
  },

  lineas(pedidoId: number): Linea[] {
    const sql = `
      SELECT l.id, l.producto_id, pr.nombre AS producto_nombre, l.material_id, m.nombre AS material_nombre,
             l.color, l.cantidad, l.precio_unidad_cent, l.cantidad * l.precio_unidad_cent AS importe_cent
      FROM lineas_pedido l
      JOIN productos pr ON pr.id = l.producto_id
      JOIN materiales m ON m.id = l.material_id
      WHERE l.pedido_id = ?
      ORDER BY l.id`;
    return db.prepare(sql).all(pedidoId) as unknown as Linea[];
  },

  // Unidades e importe vendidos de cada producto en un mes ("2026-11"), de más a menos
  ventasPorProducto(mes: string): VentaProducto[] {
    const sql = `
      SELECT pr.nombre AS producto_nombre, SUM(l.cantidad) AS unidades,
             SUM(l.cantidad * l.precio_unidad_cent) AS importe_cent,
             SUM(l.cantidad * l.coste_unidad_cent) AS coste_cent
      FROM lineas_pedido l
      JOIN pedidos p ON p.id = l.pedido_id
      JOIN productos pr ON pr.id = l.producto_id
      WHERE substr(p.fecha, 1, 7) = ?
      GROUP BY pr.id
      ORDER BY unidades DESC, importe_cent DESC`;
    return db.prepare(sql).all(mes) as unknown as VentaProducto[];
  },

  // Piezas de los pedidos pendientes e imprimiendo, por fecha de entrega (sin fecha, al final)
  piezasPorImprimir(): PiezaPorImprimir[] {
    const sql = `
      SELECT l.pedido_id, c.nombre AS cliente_nombre, p.estado, p.fecha_entrega,
             pr.nombre AS producto_nombre, m.nombre AS material_nombre, l.color, l.cantidad,
             l.cantidad * pr.minutos AS minutos
      FROM lineas_pedido l
      JOIN pedidos p ON p.id = l.pedido_id
      JOIN clientes c ON c.id = p.cliente_id
      JOIN productos pr ON pr.id = l.producto_id
      JOIN materiales m ON m.id = l.material_id
      WHERE p.estado IN ('pendiente', 'imprimiendo')
      ORDER BY p.fecha_entrega IS NULL, p.fecha_entrega, p.fecha, p.id, l.id`;
    return db.prepare(sql).all() as unknown as PiezaPorImprimir[];
  },

  crear: (datos: object): number => pedidos.crear(datos).id,
  actualizar: (id: number, cambios: object) => pedidos.actualizar(id, cambios),
  borrar: (id: number) => pedidos.borrar(id),

  guardarLineas(pedidoId: number, nuevas: object[]): void {
    for (const linea of nuevas) lineas.crear({ ...linea, pedido_id: pedidoId });
  },

  borrarLineas(pedidoId: number): void {
    db.prepare("DELETE FROM lineas_pedido WHERE pedido_id = ?").run(pedidoId);
  },
};
