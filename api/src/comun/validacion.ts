import { z } from "zod";
import { ErrorApi } from "./errores.js";

// Mensajes de error de Zod en español
z.config(z.locales.es());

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

// Piezas reutilizables
// El :id de la URL llega como texto: se comprueba que sean solo cifras y se convierte a número
export const esquemaId = z
  .string()
  .regex(/^[1-9]\d*$/, "El id debe ser un número entero positivo")
  .transform(Number);
export const campoActivo = z.literal([0, 1]).optional(); // si no se indica, la base de datos pone 1
export const filtroActivo = z.strictObject({
  activo: z.enum(["0", "1"]).transform(Number).optional(), // ?activo=1 en la URL
});
