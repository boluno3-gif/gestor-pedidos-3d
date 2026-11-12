import { Router } from "express";
import { PedidosFacade } from "./PedidosFacade.js";

export const rutasPedidos = Router()
  .get("/precio", (req, res) => { res.json(PedidosFacade.calcularPrecio(req.query)); });
