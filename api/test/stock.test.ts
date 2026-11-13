// Tests del stock de filamento: compras, ajustes, lo gastado y lo necesario para la cola
// La pieza de prueba usa 100 g. La fecha de inicio del stock es hoy (la pone la migración).
import assert from "node:assert/strict";
import { test } from "node:test";
import { cambiarEstado, crearPedido, datos, falla, iniciar, ok } from "./ayuda.js";

iniciar();

const movimiento = (extra: Record<string, unknown>) =>
  ok("POST", "/stock/movimientos", { material_id: datos.material_id, ...extra });

// Busca la fila de un color en el estado del stock
async function filaDe(color: string) {
  const stock = await ok("GET", "/stock");
  return stock.filamentos.find((f: { color: string }) => f.color.toLowerCase() === color);
}

test("calcula lo disponible y lo que hace falta, sin distinguir mayúsculas en el color", async () => {
  await movimiento({ tipo: "compra", color: "Rojo", gramos: 1000, precio_cent: 1169 });
  await movimiento({ tipo: "ajuste", color: "rojo ", gramos: -50, nota: "impresión fallida" });
  await movimiento({ tipo: "compra", fecha: "2020-01-01", color: "rojo", gramos: 5000, precio_cent: 9999 }); // de antes del inicio
  const impreso = await crearPedido({}, 2, "ROJO"); // 200 g gastados
  await cambiarEstado(impreso.id, "acabado");
  await crearPedido({}, 3, "rojo"); // 300 g para la cola

  const rojo = await filaDe("rojo");
  assert.equal(rojo.color, "Rojo"); // como se escribió en la bobina
  assert.equal(rojo.disponible_g, 1000 - 50 - 200); // la compra de 2020 no cuenta
  assert.equal(rojo.necesario_g, 300);
  assert.equal(rojo.queda_g, 450);
  assert.equal(rojo.aviso, null); // 450 g es más que el mínimo de 250 g
});

test("avisa si queda poco o si no llega para la cola", async () => {
  await ok("PATCH", "/ajustes", { stock_minimo_g: 500 });
  assert.equal((await filaDe("rojo")).aviso, "poco"); // quedarían 450 g, menos de 500

  await crearPedido({}, 1, "azul"); // azul: no hay ninguna bobina
  const azul = await filaDe("azul");
  assert.equal(azul.queda_g, -100);
  assert.equal(azul.aviso, "no_llega");
});

test("una compra necesita precio y un ajuste no puede ser 0", async () => {
  await falla("POST", "/stock/movimientos", { tipo: "compra", material_id: datos.material_id, color: "rojo", gramos: 1000 }, 400, /precio_cent/);
  await falla("POST", "/stock/movimientos", { tipo: "ajuste", material_id: datos.material_id, color: "rojo", gramos: 0 }, 400, /no puede ser 0/);
});
