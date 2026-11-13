import { z } from "zod";
import { FachadaCrud } from "../comun/FachadaCrud.js";
import { campo, filtroActivo } from "../comun/validacion.js";

export const MaterialesFacade = new FachadaCrud({
  tabla: "materiales",
  nombre: "material",
  usadoEn: "algún pedido, anuncio de Etsy o movimiento de filamento",
  esquema: z.strictObject({
    nombre: campo.texto(),
    precio_kilo_cent: campo.entero(0), // 2000 = 20,00 €/kg
    activo: campo.activo(),
  }),
  esquemaFiltro: filtroActivo,
});
