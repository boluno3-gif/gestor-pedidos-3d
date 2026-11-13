import express from "express";
import "./db/conexion.js"; // abre la base de datos y aplica las migraciones
import { copiaDelDia } from "./db/copia.js";
import { gestorErrores, rutaNoEncontrada } from "./comun/errores.js";
import { rutasCrud } from "./comun/rutasCrud.js";
import { rutasAjustes } from "./ajustes/rutas.js";
import { ClientesFacade } from "./clientes/ClientesFacade.js";
import { GastosFacade } from "./gastos/GastosFacade.js";
import { rutasCaja } from "./gastos/rutas.js";
import { MaterialesFacade } from "./materiales/MaterialesFacade.js";
import { rutasPedidos } from "./pedidos/rutas.js";
import { ProductosFacade } from "./productos/ProductosFacade.js";
import { rutasStock } from "./stock/rutas.js";

const app = express();
// Puerto de la variable de entorno PORT, o 3000 si no existe
const PORT = Number(process.env.PORT) || 3000;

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

// Siempre al final: rutas que no existen y errores
app.use(rutaNoEncontrada);
app.use(gestorErrores);

app.listen(PORT, () => {
  console.log(`API en http://localhost:${PORT}`);
  copiaDelDia();
});
