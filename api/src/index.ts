import express from "express";
import "./db/conexion.js"; // abre la base de datos y aplica las migraciones

const app = express();
// Puerto de la variable de entorno PORT, o 3000 si no existe
const PORT = Number(process.env.PORT) || 3000;

// Permite leer el cuerpo de las peticiones en JSON
app.use(express.json());

// Ruta de prueba: comprueba que la API está viva
app.get("/salud", (_req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`API en http://localhost:${PORT}`));
