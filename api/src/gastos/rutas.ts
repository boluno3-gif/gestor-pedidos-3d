import { Router } from "express";
import { CajaFacade as fachada } from "./CajaFacade.js";

export const rutasCaja = Router()
  .get("/", (req, res) => { res.json(fachada.mes(req.query)); })
  .get("/inversion", (_req, res) => { res.json(fachada.inversion()); });
