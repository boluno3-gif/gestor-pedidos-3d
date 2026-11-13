import type { Ajustes } from "../ajustes/AjustesFacade.js";
import type { TipoDescuento } from "./esquemas.js";

interface Producto {
  gramos: number;
  minutos: number; // de impresión
  minutos_trabajo?: number; // míos
}

interface Material {
  precio_kilo_cent: number;
}

export interface Desglose {
  material_cent: number;
  maquina_cent: number;
  mano_obra_cent: number;
  coste_cent: number;
  margen_cent: number;
  precio_unidad_cent: number;
}

// Precio de una pieza:
//   material     = gramos × precio por gramo
//   máquina      = horas de impresión × coste por hora
//   mano de obra = horas de mi trabajo × precio por hora
//   precio       = coste + margen % sobre el coste
// Cada parte se redondea al céntimo para que el desglose sume exacto.
export function calcularPrecio(producto: Producto, material: Material, ajustes: Ajustes): Desglose {
  const material_cent = Math.round((producto.gramos * material.precio_kilo_cent) / 1000);
  const maquina_cent = Math.round((producto.minutos / 60) * ajustes.maquina_hora_cent);
  const mano_obra_cent = Math.round(((producto.minutos_trabajo ?? 0) / 60) * ajustes.mano_obra_hora_cent);
  const coste_cent = material_cent + maquina_cent + mano_obra_cent;
  const margen_cent = Math.round((coste_cent * ajustes.margen_pct) / 100);

  return {
    material_cent,
    maquina_cent,
    mano_obra_cent,
    coste_cent,
    margen_cent,
    precio_unidad_cent: coste_cent + margen_cent,
  };
}

// Descuento en céntimos: un % de las piezas o una cantidad fija
export const calcularDescuento = (subtotal_cent: number, tipo: TipoDescuento, valor: number) =>
  tipo === "porcentaje" ? Math.round((subtotal_cent * valor) / 100) : valor;

// Total de un pedido. El descuento se aplica solo a las piezas, no al envío.
export function calcularTotales(subtotal_cent: number, tipo: TipoDescuento, valor: number, envio_cent: number) {
  const descuento_cent = calcularDescuento(subtotal_cent, tipo, valor);
  return { subtotal_cent, descuento_cent, total_cent: subtotal_cent - descuento_cent + envio_cent };
}
