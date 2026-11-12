import { z } from "zod";
import { AjustesFacade } from "../ajustes/AjustesFacade.js";
import { esquemaId, validar } from "../comun/validacion.js";
import { MaterialesFacade } from "../materiales/MaterialesFacade.js";
import { ProductosFacade } from "../productos/ProductosFacade.js";
import { calcularPrecio, type Desglose } from "./precio.js";

const esquemaPrecio = z.strictObject({
  producto_id: esquemaId,
  material_id: esquemaId,
});

// La fachada de pedidos coordina a las demás: productos, materiales y ajustes
export const PedidosFacade = {
  // Precio sugerido de una pieza, con su desglose (para el formulario de nuevo pedido)
  calcularPrecio(datos: unknown): Desglose {
    const { producto_id, material_id } = validar(esquemaPrecio, datos);
    return calcularPrecio(
      ProductosFacade.obtenerPorId(producto_id),
      MaterialesFacade.obtenerPorId(material_id),
      AjustesFacade.obtener(),
    );
  },
};
