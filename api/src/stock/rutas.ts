import { Router } from "express";
import { StockFacade as fachada } from "./StockFacade.js";

export const rutasStock = Router()
  .get("/", (_req, res) => { res.json(fachada.estado()); })
  .get("/movimientos", (_req, res) => { res.json(fachada.movimientos()); })
  .post("/movimientos", (req, res) => { res.status(201).json(fachada.crearMovimiento(req.body)); })
  .delete("/movimientos/:id", (req, res) => { fachada.borrarMovimiento(req.params.id); res.status(204).end(); });
