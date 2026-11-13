import { z } from "zod";
import { campo, esquemaCambios, esquemaId } from "../comun/validacion.js";

// En orden: un pedido avanza de izquierda a derecha
export const ESTADOS = ["pendiente", "imprimiendo", "acabado", "enviado", "entregado"] as const;
export type Estado = (typeof ESTADOS)[number];

const estado = z.enum(ESTADOS, `debe ser uno de: ${ESTADOS.join(", ")}`);

const linea = z.strictObject({
  producto_id: campo.entero(1),
  material_id: campo.entero(1),
  color: campo.texto(),
  cantidad: campo.entero(1),
  precio_unidad_cent: campo.entero(0).optional(), // si no se indica, se calcula
});

export type LineaNueva = z.output<typeof linea>;

export const esquemaPedido = z.strictObject({
  cliente_id: campo.entero(1),
  fecha: campo.fecha().optional(), // si no se indica, hoy
  fecha_entrega: campo.fecha().nullable().optional(),
  envio_cent: campo.entero(0).optional(),
  descuento_pct: campo.entero(0).max(100, "debe ser 100 o menos").optional(),
  notas: campo.texto().nullable().optional(),
  lineas: z.array(linea, "debe ser una lista de líneas").min(1, "el pedido debe tener al menos una línea"),
});

export const esquemaCambiosPedido = esquemaCambios(esquemaPedido);

export const esquemaEstado = z.strictObject({ estado });

// Un mes, como "2026-11"
const mes = z.string("es obligatorio").regex(/^\d{4}-(0[1-9]|1[0-2])$/, "debe ser un mes AAAA-MM");

// Filtros de GET /pedidos?estado=pendiente&cliente_id=1&mes=2026-11
export const esquemaFiltroPedidos = z.strictObject({
  estado: estado.optional(),
  cliente_id: esquemaId.optional(),
  mes: mes.optional(),
});

export type FiltroPedidos = z.output<typeof esquemaFiltroPedidos>;

// GET /pedidos/resumen?mes=2026-11
export const esquemaResumen = z.strictObject({
  mes, // aquí es obligatorio
});

// GET /pedidos/precio?producto_id=1&material_id=1
export const esquemaPrecio = z.strictObject({
  producto_id: esquemaId,
  material_id: esquemaId,
});
