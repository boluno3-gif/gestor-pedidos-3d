import { suma } from "../comun/suma.js";
import { validar } from "../comun/validacion.js";
import { esquemaResumen } from "../pedidos/esquemas.js";
import { PedidosFacade } from "../pedidos/PedidosFacade.js";
import { StockFacade } from "../stock/StockFacade.js";
import { CajaRepo as repo } from "./CajaRepo.js";

// Caja real: lo que cobro en los pedidos menos lo que pago de verdad.
// Coordina tres áreas: pedidos (ingresos y envíos pagados), stock (bobinas) y gastos (lo demás).
// Es distinto del beneficio estimado de cada pedido, que usa costes calculados.
function calcular(mes?: string) {
  const pedidos = PedidosFacade.listar(mes ? { mes } : {});
  const ingresos_cent = suma(pedidos, (p) => p.total_cent);

  const gastos = [
    { categoria: "filamento", importe_cent: StockFacade.gastoEnBobinas(mes) },
    { categoria: "envios", importe_cent: suma(pedidos, (p) => p.envio_coste_cent) },
    ...repo.gastosPorCategoria(mes),
  ].filter((g) => g.importe_cent > 0);
  const gastos_cent = suma(gastos, (g) => g.importe_cent);

  return { ingresos_cent, gastos, gastos_cent, caja_cent: ingresos_cent - gastos_cent };
}

export const CajaFacade = {
  // Caja de un mes (?mes=2026-11), con los gastos por categoría
  mes(datos: unknown) {
    const { mes } = validar(esquemaResumen, datos);
    return { mes, ...calcular(mes) };
  },

  // Cuánto llevo recuperado de la inversión: la caja acumulada desde el principio
  inversion() {
    return { inversion_cent: repo.totalInversion(), recuperado_cent: calcular().caja_cent };
  },
};
