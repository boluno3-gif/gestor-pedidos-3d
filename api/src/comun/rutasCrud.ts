import { Router } from "express";
import type { FachadaCrud } from "./FachadaCrud.js";

// Rutas CRUD estándar: cada una solo llama a la fachada y envía la respuesta.
// Si una fachada lanza un error, Express 5 lo pasa solo al gestor de errores.
export function rutasCrud(fachada: FachadaCrud<any>): Router {
  return Router()
    .get("/", (req, res) => { res.json(fachada.listar(req.query)); })
    .get("/:id", (req, res) => { res.json(fachada.obtener(req.params.id)); })
    .post("/", (req, res) => { res.status(201).json(fachada.crear(req.body)); })
    .patch("/:id", (req, res) => { res.json(fachada.actualizar(req.params.id, req.body)); })
    .delete("/:id", (req, res) => { fachada.borrar(req.params.id); res.status(204).end(); });
}
