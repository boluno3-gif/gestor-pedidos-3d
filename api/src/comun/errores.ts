import type { ErrorRequestHandler, RequestHandler } from "express";

// Error con código HTTP y mensaje para el usuario (404, 409...)
export class ErrorApi extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

// Códigos de error de SQLite que traducimos a mensajes claros
export const SQLITE_UNIQUE = [2067];
// 787 = clave foránea; 1811 = la que da ON DELETE RESTRICT al impedir un borrado
export const SQLITE_FOREIGN_KEY = [787, 1811];

export function esErrorSqlite(error: unknown, codigos: number[]): boolean {
  return error instanceof Error && "errcode" in error && codigos.includes(error.errcode as number);
}

// Responde a las rutas que no existen
export const rutaNoEncontrada: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
};

// Gestor único de errores: todas las respuestas de error tienen la forma { error: "mensaje" }
export const gestorErrores: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ErrorApi) {
    res.status(error.status).json({ error: error.message });
  } else if (error.type === "entity.parse.failed") {
    res.status(400).json({ error: "El cuerpo de la petición no es un JSON válido" });
  } else {
    console.error(error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
};
