import { existsSync } from "node:fs";
import { join } from "node:path";
import { hoy } from "../comun/fechas.js";
import { db } from "./conexion.js";

// Copia de seguridad de la base de datos, como mucho una al día (tienda-2026-11-13.db).
// Va a la carpeta CARPETA_COPIAS del archivo .env (pensada para una carpeta en la nube).
// Si algo falla, solo avisa: la API sigue funcionando.
export function copiaDelDia(): void {
  const carpeta = process.env.CARPETA_COPIAS;
  if (!carpeta) return console.warn("Aviso: no se hace copia de seguridad (falta CARPETA_COPIAS en api/.env)");
  if (!existsSync(carpeta)) return console.warn(`Aviso: no se hace copia de seguridad (no existe la carpeta ${carpeta})`);

  const archivo = join(carpeta, `tienda-${hoy()}.db`);
  if (existsSync(archivo)) return; // ya hay copia de hoy

  try {
    // VACUUM INTO hace una copia completa y segura, aunque la API esté guardando algo
    db.prepare("VACUUM INTO ?").run(archivo);
    console.log(`Copia de seguridad: ${archivo}`);
  } catch (error) {
    console.error(`Error al hacer la copia de seguridad: ${(error as Error).message}`);
  }
}
