import { z } from "zod";
import { FachadaCrud } from "../comun/FachadaCrud.js";
import { campo } from "../comun/validacion.js";

export const ORIGENES = ["etsy", "instagram", "persona"] as const;
export type Origen = (typeof ORIGENES)[number];

const origen = z.enum(ORIGENES, "debe ser etsy, instagram o persona");

// Campo que se puede omitir, o enviar como null para dejarlo vacío
const opcional = <E extends z.ZodType>(esquema: E) => esquema.nullable().optional();

export const ClientesFacade = new FachadaCrud({
  tabla: "clientes",
  nombre: "cliente",
  esquema: z.strictObject({
    nombre: campo.texto(),
    email: opcional(z.email("no es un email válido")),
    telefono: opcional(
      z.string().trim().regex(/^\+?[\d ]{6,}$/, "solo puede tener números y espacios (y + al principio)"),
    ),
    usuario: opcional(campo.texto()), // usuario de Etsy o Instagram
    origen,
  }),
  esquemaFiltro: z.strictObject({
    origen: origen.optional(), // ?origen=etsy
    buscar: z.string().trim().min(1, "no puede estar vacío").optional(), // ?buscar=ana
  }),
  camposBusqueda: ["nombre", "email", "telefono", "usuario"],
});
