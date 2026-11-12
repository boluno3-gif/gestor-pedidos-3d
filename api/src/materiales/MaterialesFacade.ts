import { z } from "zod";
import { FachadaCrud } from "../comun/FachadaCrud.js";
import { campoActivo, filtroActivo } from "../comun/validacion.js";

export const MaterialesFacade = new FachadaCrud({
  tabla: "materiales",
  nombre: "material",
  esquema: z.strictObject({
    nombre: z.string().trim().min(1),
    precio_kilo_cent: z.int().min(0), // 2000 = 20,00 €/kg
    activo: campoActivo,
  }),
  esquemaFiltro: filtroActivo,
});
