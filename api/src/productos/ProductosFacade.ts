import { z } from "zod";
import { FachadaCrud } from "../comun/FachadaCrud.js";
import { campo, filtroActivo } from "../comun/validacion.js";

export const ProductosFacade = new FachadaCrud({
  tabla: "productos",
  nombre: "producto",
  usadoEn: "algún pedido o anuncio de Etsy",
  esquema: z.strictObject({
    nombre: campo.texto(),
    gramos: campo.entero(1),
    minutos: campo.entero(1), // tiempo de impresión: 150 = 2 h 30 min
    minutos_trabajo: campo.entero(0).optional(), // mi trabajo por pieza; si no se indica, 0
    activo: campo.activo(),
  }),
  esquemaFiltro: filtroActivo,
});
