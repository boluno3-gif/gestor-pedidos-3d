import { z } from "zod";
import { FachadaCrud } from "../comun/FachadaCrud.js";
import { campo } from "../comun/validacion.js";

// Categorías que se apuntan a mano. "filamento" y "envios" no están: salen solas
// de las bobinas del stock y de lo que pago de envío en cada pedido.
export const CATEGORIAS = ["embalaje", "luz", "comisiones", "recambios", "software", "marketing", "otros", "inversion"] as const;
const categoria = z.enum(CATEGORIAS, `debe ser una de: ${CATEGORIAS.join(", ")}`);

// Los gastos son un CRUD normal: se reutiliza la fachada genérica
export const GastosFacade = new FachadaCrud({
  tabla: "gastos",
  nombre: "gasto",
  esquema: z.strictObject({
    fecha: campo.fecha().optional(), // si no se indica, hoy
    categoria,
    concepto: campo.texto(),
    importe_cent: campo.entero(1),
  }),
  esquemaFiltro: z.strictObject({ categoria: categoria.optional() }),
});
