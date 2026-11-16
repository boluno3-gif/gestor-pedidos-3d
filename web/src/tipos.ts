// Forma de los datos que devuelve la API

export interface Material {
  id: number;
  nombre: string;
  precio_kilo_cent: number;
  activo: 0 | 1;
}

export interface Producto {
  id: number;
  nombre: string;
  gramos: number;
  minutos: number;
  minutos_trabajo: number;
  activo: 0 | 1;
}

export const ORIGENES = ["etsy", "instagram", "persona"] as const;
export const TEXTO_ORIGEN = { etsy: "Etsy", instagram: "Instagram", persona: "En persona" };

export interface Cliente {
  id: number;
  nombre: string;
  email: string | null;
  telefono: string | null;
  usuario: string | null;
  origen: (typeof ORIGENES)[number];
}

// Precio sugerido de una pieza (GET /pedidos/precio)
export interface Desglose {
  material_cent: number;
  maquina_cent: number;
  mano_obra_cent: number;
  coste_cent: number;
  margen_cent: number;
  precio_unidad_cent: number;
}

// En orden: un pedido avanza de izquierda a derecha
export const ESTADOS = ["pendiente", "imprimiendo", "acabado", "enviado", "entregado"] as const;
export type Estado = (typeof ESTADOS)[number];

// El descuento puede ser un % de las piezas o una cantidad fija en euros
export type TipoDescuento = "porcentaje" | "euros";

// Pedido tal como sale en la lista (GET /pedidos)
export interface Pedido {
  id: number;
  cliente_id: number;
  cliente_nombre: string;
  fecha: string; // "2026-11-13"
  fecha_entrega: string | null;
  estado: Estado;
  envio_cent: number; // lo que cobro
  envio_coste_cent: number; // lo que pago
  descuento_tipo: TipoDescuento;
  descuento_valor: number; // % o céntimos, según el tipo
  notas: string | null;
  subtotal_cent: number;
  descuento_cent: number;
  total_cent: number;
  coste_cent: number; // de las piezas, el día que se guardaron
  beneficio_cent: number; // total − coste de las piezas − envío pagado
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
  importe_cent: number;
}

// Resumen de un mes (GET /pedidos/resumen?mes=2026-11)
export interface Resumen {
  mes: string;
  pedidos: number;
  ingresos_cent: number;
  beneficio_cent: number;
  ticket_medio_cent: number;
  piezas: number;
  por_estado: Record<Estado, number>;
  por_origen: { origen: Cliente["origen"]; pedidos: number; ingresos_cent: number; beneficio_cent: number }[];
  productos: { producto_nombre: string; unidades: number; importe_cent: number; coste_cent: number }[];
}

// Cola de impresión (GET /pedidos/cola)
export interface ColaImpresion {
  horas_impresion_dia: number;
  minutos: number; // total por imprimir
  pedidos: {
    pedido_id: number;
    cliente_nombre: string;
    estado: Estado;
    fecha_entrega: string | null;
    minutos: number;
    piezas: { producto_nombre: string; material_nombre: string; color: string; cantidad: number; minutos: number }[];
    fin_estimado: string; // día en que se acabaría de imprimir
    a_tiempo: boolean;
  }[];
}

// Stock de filamento (GET /stock)
export interface EstadoStock {
  stock_minimo_g: number;
  stock_desde: string; // solo restan los pedidos desde esta fecha
  filamentos: {
    material_id: number;
    material_nombre: string;
    color: string;
    disponible_g: number; // comprado y ajustado, menos lo gastado en pedidos impresos
    necesario_g: number; // para los pedidos pendientes e imprimiendo
    queda_g: number; // lo que quedaría después de la cola
    aviso: "no_llega" | "poco" | null;
  }[];
}

// Compra de una bobina o ajuste a mano (GET /stock/movimientos)
export interface Movimiento {
  id: number;
  fecha: string;
  tipo: "compra" | "ajuste";
  material_id: number;
  material_nombre: string;
  color: string;
  gramos: number; // negativo = se quitó
  precio_cent: number | null; // solo en las compras
  nota: string | null;
}

// Categorías de gastos que se apuntan a mano
export const CATEGORIAS = ["embalaje", "luz", "comisiones", "recambios", "software", "marketing", "otros", "inversion"] as const;
// Texto de cada categoría (filamento y envíos no se apuntan: salen solos en la caja)
export const TEXTO_CATEGORIA: Record<string, string> = {
  filamento: "Filamento (bobinas)",
  envios: "Envíos pagados",
  embalaje: "Embalaje",
  luz: "Luz",
  comisiones: "Comisiones",
  recambios: "Recambios y herramientas",
  software: "Software y web",
  marketing: "Marketing",
  otros: "Otros",
  inversion: "Inversión",
};

export interface Gasto {
  id: number;
  fecha: string;
  categoria: (typeof CATEGORIAS)[number];
  concepto: string;
  importe_cent: number;
}

// Caja real de un mes (GET /caja?mes=2026-11): lo cobrado menos lo pagado de verdad
export interface Caja {
  mes: string;
  ingresos_cent: number;
  gastos: { categoria: string; importe_cent: number }[];
  gastos_cent: number;
  caja_cent: number;
}

// GET /caja/inversion
export interface Inversion {
  inversion_cent: number;
  recuperado_cent: number; // caja real acumulada desde el principio
}

// Ajustes (GET /ajustes). maquina_hora_cent lo calcula la API con la luz, el consumo y la amortización.
export interface Ajustes {
  luz_kwh_cent: number;
  consumo_w: number;
  amortizacion_hora_cent: number;
  maquina_hora_cent: number;
  mano_obra_hora_cent: number;
  margen_pct: number;
  horas_impresion_dia: number;
  stock_minimo_g: number;
  stock_desde: string;
}

// Vista previa de precios con otros ajustes (POST /ajustes/simulacion)
export interface Simulacion {
  maquina_hora_cent: number;
  precios: {
    producto_id: number;
    producto_nombre: string;
    material_id: number;
    material_nombre: string;
    actual_cent: number; // con los ajustes guardados
    nuevo_cent: number; // con los ajustes escritos
  }[];
}

// Conexión con Etsy (GET /etsy)
export interface EstadoEtsy {
  configurada: boolean; // están las claves en api/.env
  conectada: boolean; // se ha dado permiso
  tienda: string | null;
}

// Pedido completo (GET /pedidos/:id)
export interface PedidoDetalle extends Pedido {
  lineas: Linea[];
}
