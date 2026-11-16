import express from "express";
import "./db/conexion.js"; // abre la base de datos y aplica las migraciones
import { gestorErrores, rutaNoEncontrada } from "./comun/errores.js";
import { rutasCrud } from "./comun/rutasCrud.js";
import { rutasAjustes } from "./ajustes/rutas.js";
import { ClientesFacade } from "./clientes/ClientesFacade.js";
import { rutasEtsy } from "./etsy/rutas.js";
import { GastosFacade } from "./gastos/GastosFacade.js";
import { rutasCaja } from "./gastos/rutas.js";
import { MaterialesFacade } from "./materiales/MaterialesFacade.js";
import { rutasPedidos } from "./pedidos/rutas.js";
import { ProductosFacade } from "./productos/ProductosFacade.js";
import { rutasStock } from "./stock/rutas.js";

// La aplicación con todas sus rutas, sin arrancarla (así los tests pueden usarla en otro puerto)
export const app = express();

// Permite leer el cuerpo de las peticiones en JSON
app.use(express.json());

// Ruta de prueba: comprueba que la API está viva
app.get("/salud", (_req, res) => {
  res.json({ ok: true });
});

app.use("/materiales", rutasCrud(MaterialesFacade));
app.use("/productos", rutasCrud(ProductosFacade));
app.use("/clientes", rutasCrud(ClientesFacade));
app.use("/ajustes", rutasAjustes);
app.use("/pedidos", rutasPedidos);
app.use("/stock", rutasStock);
app.use("/gastos", rutasCrud(GastosFacade));
app.use("/caja", rutasCaja);
app.use("/etsy", rutasEtsy);

// Siempre al final: rutas que no existen y errores
app.use(rutaNoEncontrada);
app.use(gestorErrores);
