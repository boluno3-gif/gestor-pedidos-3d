import { app } from "./app.js";
import { copiaDelDia } from "./db/copia.js";

// Puerto de la variable de entorno PORT, o 3000 si no existe
const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`API en http://localhost:${PORT}`);
  copiaDelDia();
});
