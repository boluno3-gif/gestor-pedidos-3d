import { z } from "zod";
import { ErrorApi } from "./errores.js";

// Mensajes de Zod en español, y uno propio para los campos que no existen
z.config(z.locales.es());
z.config({
  customError: (problema) =>
    problema.code === "unrecognized_keys" ? `Campo no permitido: ${problema.keys.join(", ")}` : undefined,
});

// Comprueba los datos con un esquema de Zod; si no son válidos, lanza un error 400
export function validar<E extends z.ZodType>(esquema: E, datos: unknown): z.output<E> {
  const resultado = esquema.safeParse(datos);
  if (!resultado.success) {
    const mensaje = resultado.error.issues
      .map(({ path, message }) => (path.length ? `${path.join(".")}: ${message}` : message))
      .join("; ");
    throw new ErrorApi(400, mensaje);
  }
  return resultado.data;
}

// Mensaje cuando falta el campo o tiene un tipo equivocado (texto en vez de número...)
const obligatorio = (tipo: string) => (problema: { input: unknown }) =>
  problema.input === undefined ? "es obligatorio" : `debe ser ${tipo}`;

// Campos reutilizables con mensajes claros (validar() añade delante el nombre del campo)
export const campo = {
  texto: () => z.string({ error: obligatorio("un texto") }).trim().min(1, "no puede estar vacío"),
  entero: (minimo: number) =>
    z.int({ error: obligatorio("un número entero") }).min(minimo, `debe ser ${minimo} o más`),
  activo: () => z.literal([0, 1], "debe ser 0 o 1").optional(), // si no se indica, la base de datos pone 1
  fecha: () => z.iso.date("debe ser una fecha AAAA-MM-DD"),
};

// Para PATCH: los mismos campos, todos opcionales, pero al menos uno
export const esquemaCambios = <E extends z.ZodObject>(esquema: E) =>
  esquema
    .partial()
    .refine((cambios) => Object.keys(cambios).length > 0, "No se ha indicado ningún campo para cambiar");

// Los id de la URL llegan como texto: se comprueba que sean solo cifras y se convierte a número
export const esquemaId = z
  .string({ error: obligatorio("un número entero positivo") })
  .regex(/^[1-9]\d*$/, "El id debe ser un número entero positivo")
  .transform(Number);

// ?activo=1 en la URL
export const filtroActivo = z.strictObject({
  activo: z.enum(["0", "1"], "debe ser 0 o 1").transform(Number).optional(),
});
