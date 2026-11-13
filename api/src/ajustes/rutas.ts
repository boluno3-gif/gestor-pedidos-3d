import { Router } from "express";
import { AjustesFacade } from "./AjustesFacade.js";

export const rutasAjustes = Router()
  .get("/", (_req, res) => { res.json(AjustesFacade.obtener()); })
  .patch("/", (req, res) => { res.json(AjustesFacade.actualizar(req.body)); })
  .post("/simulacion", (req, res) => { res.json(AjustesFacade.simular(req.body)); }); // vista previa, no guarda
