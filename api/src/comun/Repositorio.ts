import type { SQLInputValue } from "node:sqlite";
import { db } from "../db/conexion.js";

type Datos = Record<string, SQLInputValue>;

// Acceso a datos genérico para una tabla: solo hace SQL, sin validar nada.
// Los nombres de columna salen de las claves de los datos, que ya vienen
// validadas por Zod (solo campos conocidos), así que no hay riesgo de inyección SQL.
export class Repositorio<Fila> {
  constructor(private readonly tabla: string) {}

  // Ejemplo: listar({ activo: 1 }) -> SELECT * FROM tabla WHERE activo = :activo
  // Con búsqueda, añade: AND (nombre LIKE '%ana%' OR email LIKE '%ana%' ...)
  listar(filtros: object = {}, busqueda?: { campos: string[]; texto: string }): Fila[] {
    const condiciones = Object.keys(filtros).map((campo) => `${campo} = :${campo}`);
    const parametros: Datos = { ...(filtros as Datos) };
    if (busqueda) {
      condiciones.push(`(${busqueda.campos.map((campo) => `${campo} LIKE :buscar`).join(" OR ")})`);
      parametros.buscar = `%${busqueda.texto}%`; // % = cualquier texto delante o detrás
    }
    const where = condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "";
    return db.prepare(`SELECT * FROM ${this.tabla} ${where} ORDER BY id`).all(parametros) as Fila[];
  }

  buscar(id: number): Fila | undefined {
    return db.prepare(`SELECT * FROM ${this.tabla} WHERE id = ?`).get(id) as Fila | undefined;
  }

  // RETURNING * devuelve la fila tal como ha quedado guardada
  crear(datos: object): Fila {
    const campos = Object.keys(datos);
    const valores = campos.map((campo) => `:${campo}`);
    const sql = `INSERT INTO ${this.tabla} (${campos.join(", ")}) VALUES (${valores.join(", ")}) RETURNING *`;
    return db.prepare(sql).get(datos as Datos) as Fila;
  }

  // Devuelve undefined si no existe ninguna fila con ese id
  actualizar(id: number, cambios: object): Fila | undefined {
    const asignaciones = Object.keys(cambios).map((campo) => `${campo} = :${campo}`);
    const sql = `UPDATE ${this.tabla} SET ${asignaciones.join(", ")} WHERE id = :id RETURNING *`;
    return db.prepare(sql).get({ ...cambios, id } as Datos) as Fila | undefined;
  }

  // Devuelve false si no existía
  borrar(id: number): boolean {
    return db.prepare(`DELETE FROM ${this.tabla} WHERE id = ?`).run(id).changes > 0;
  }
}
