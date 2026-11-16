import { Router } from "express";
import { EtsyFacade as fachada } from "./EtsyFacade.js";

// Las que hablan con Etsy son async: Express 5 pasa solo sus errores al gestor de errores
export const rutasEtsy = Router()
  .get("/", (_req, res) => { res.json(fachada.estado()); })
  .post("/conectar", (_req, res) => { res.json(fachada.iniciarConexion()); })
  .post("/completar", async (req, res) => { res.json(await fachada.completarConexion(req.body)); })
  .post("/probar", async (_req, res) => { res.json(await fachada.probar()); })
  .delete("/", (_req, res) => { fachada.desconectar(); res.status(204).end(); });
