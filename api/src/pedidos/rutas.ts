import { Router } from "express";
import { PedidosFacade as fachada } from "./PedidosFacade.js";

export const rutasPedidos = Router()
  // /precio, /resumen y /cola van antes que /:id; si no, Express los tomaría como un id
  .get("/precio", (req, res) => { res.json(fachada.calcularPrecio(req.query)); })
  .get("/cola", (_req, res) => { res.json(fachada.cola()); })
  .get("/resumen", (req, res) => { res.json(fachada.resumen(req.query)); })
  .get("/", (req, res) => { res.json(fachada.listar(req.query)); })
  .get("/:id", (req, res) => { res.json(fachada.obtener(req.params.id)); })
  .post("/", (req, res) => { res.status(201).json(fachada.crear(req.body)); })
  .patch("/:id", (req, res) => { res.json(fachada.actualizar(req.params.id, req.body)); })
  .patch("/:id/estado", (req, res) => { res.json(fachada.cambiarEstado(req.params.id, req.body)); })
  .delete("/:id", (req, res) => { fachada.borrar(req.params.id); res.status(204).end(); });
