// Tests de los ajustes: coste de la máquina calculado y vista previa de precios
import assert from "node:assert/strict";
import { test } from "node:test";
import { costeMaquinaHora } from "../src/ajustes/AjustesFacade.js";
import { PIEZA, datos, falla, iniciar, ok } from "./ayuda.js";

iniciar();

test("el coste de la máquina por hora = luz × consumo + amortización", () => {
  // 28 c/kWh × 0,105 kW = 2,94 c/h, más 16 c/h = 18,94 -> 19 céntimos por hora
  assert.equal(costeMaquinaHora({ luz_kwh_cent: 28, consumo_w: 105, amortizacion_hora_cent: 16 } as never), 19);
});

test("al guardar la luz, el consumo o la amortización se recalcula el coste de la máquina", async () => {
  const ajustes = await ok("PATCH", "/ajustes", { luz_kwh_cent: 28, consumo_w: 105, amortizacion_hora_cent: 16 });
  assert.equal(ajustes.maquina_hora_cent, 19);
  assert.equal((await ok("PATCH", "/ajustes", { luz_kwh_cent: 100 })).maquina_hora_cent, 27); // 10,5 + 16 = 26,5 -> 27
});

test("el coste de la máquina no se puede escribir a mano", async () => {
  await falla("PATCH", "/ajustes", { maquina_hora_cent: 50 }, 400, /Campo no permitido: maquina_hora_cent/);
});

test("la vista previa da el precio actual y el nuevo, sin guardar nada", async () => {
  await ok("PATCH", "/ajustes", { luz_kwh_cent: 0, consumo_w: 0, amortizacion_hora_cent: 21 }); // los de partida
  const { precios } = await ok("POST", "/ajustes/simulacion", { margen_pct: 100 });
  const pieza = precios.find((p: { producto_id: number; material_id: number }) =>
    p.producto_id === datos.producto_id && p.material_id === datos.material_id);
  assert.equal(pieza.actual_cent, PIEZA.precio); // con el 40 %
  assert.equal(pieza.nuevo_cent, PIEZA.coste * 2); // con el 100 %: coste + coste
  assert.equal((await ok("GET", "/ajustes")).margen_pct, 40); // no se ha guardado
});
