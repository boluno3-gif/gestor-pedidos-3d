import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Rutas a partir de la carpeta api/ (funciona igual desde src/ que desde dist/)
const RAIZ_API = join(import.meta.dirname, "..", "..");
const CARPETA_DATOS = join(RAIZ_API, "data");
const CARPETA_MIGRACIONES = join(RAIZ_API, "migraciones");

// Abre (o crea) el archivo de la base de datos
mkdirSync(CARPETA_DATOS, { recursive: true });
export const db = new DatabaseSync(join(CARPETA_DATOS, "tienda.db"));

// SQLite no comprueba las claves foráneas si no se activa en cada conexión
db.exec("PRAGMA foreign_keys = ON");

migrar();

// Transacción: o se hace todo lo de dentro, o nada (si algo falla, se deshace)
export function transaccion<R>(operacion: () => R): R {
  db.exec("BEGIN");
  try {
    const resultado = operacion();
    db.exec("COMMIT");
    return resultado;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

// Aplica, en orden, las migraciones que aún no se han ejecutado.
// La versión actual se guarda en la propia base de datos (PRAGMA user_version).
function migrar(): void {
  const { user_version } = db.prepare("PRAGMA user_version").get() as { user_version: number };

  const pendientes = readdirSync(CARPETA_MIGRACIONES)
    .filter((archivo) => archivo.endsWith(".sql"))
    .map((archivo) => ({ archivo, version: parseInt(archivo) })) // "001_inicial.sql" -> 1
    .filter(({ version }) => version > user_version)
    .sort((a, b) => a.version - b.version);

  for (const { archivo, version } of pendientes) {
    transaccion(() => {
      db.exec(readFileSync(join(CARPETA_MIGRACIONES, archivo), "utf8"));
      db.exec(`PRAGMA user_version = ${version}`);
    });
    console.log(`Migración aplicada: ${archivo}`);
  }
}
