import { z } from "zod";
import { FachadaCrud } from "../comun/FachadaCrud.js";
import { campoActivo, filtroActivo } from "../comun/validacion.js";

export const ProductosFacade = new FachadaCrud({
  tabla: "productos",
  nombre: "producto",
  esquema: z.strictObject({
    nombre: z.string().trim().min(1),
    gramos: z.int().min(1),
    minutos: z.int().min(1), // tiempo de impresión: 150 = 2 h 30 min
    activo: campoActivo,
  }),
  esquemaFiltro: filtroActivo,
});
