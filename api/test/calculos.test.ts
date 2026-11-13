// Tests de las funciones de cálculo (no usan la API ni la base de datos)
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { Ajustes } from "../src/ajustes/AjustesFacade.js";
import { sumarDias } from "../src/comun/fechas.js";
import { suma } from "../src/comun/suma.js";
import { calcularDescuento, calcularPrecio, calcularTotales } from "../src/pedidos/precio.js";

const ajustes: Ajustes = {
  maquina_hora_cent: 21, luz_kwh_cent: 0, consumo_w: 0, amortizacion_hora_cent: 21,
  mano_obra_hora_cent: 1000, margen_pct: 40,
  horas_impresion_dia: 10, stock_minimo_g: 250, stock_desde: "2026-01-01",
};

describe("precio de una pieza", () => {
  test("suma material, máquina y mano de obra, y añade el margen", () => {
    // 100 g a 20 €/kg = 2,00 €; 2 h a 0,21 €/h = 0,42 €; 30 min a 10 €/h = 5,00 €
    const d = calcularPrecio({ gramos: 100, minutos: 120, minutos_trabajo: 30 }, { precio_kilo_cent: 2000 }, ajustes);
    assert.deepEqual(d, {
      material_cent: 200, maquina_cent: 42, mano_obra_cent: 500,
      coste_cent: 742, margen_cent: 297, precio_unidad_cent: 1039, // 40 % de 742 = 296,8 -> 297
    });
  });

  test("redondea cada parte al céntimo", () => {
    // 83 g a 11,69 €/kg = 0,97027 € -> 97 céntimos
    const d = calcularPrecio({ gramos: 83, minutos: 1 }, { precio_kilo_cent: 1169 }, ajustes);
    assert.equal(d.material_cent, 97);
    assert.equal(d.mano_obra_cent, 0); // sin minutos de trabajo
  });
});

describe("descuento y total", () => {
  test("descuento en %: se redondea al céntimo", () => {
    assert.equal(calcularDescuento(1808, "porcentaje", 10), 181); // 180,8
  });

  test("descuento en euros: la cantidad tal cual", () => {
    assert.equal(calcularDescuento(1808, "euros", 300), 300);
  });

  test("total = piezas − descuento + envío (el descuento no se aplica al envío)", () => {
    assert.deepEqual(calcularTotales(2000, "porcentaje", 10, 395), { subtotal_cent: 2000, descuento_cent: 200, total_cent: 2195 });
  });
});

describe("fechas", () => {
  test("sumarDias cambia de mes y de año", () => {
    assert.equal(sumarDias("2026-11-30", 2), "2026-12-02");
    assert.equal(sumarDias("2026-12-31", 1), "2027-01-01");
  });

  test("sumarDias tiene en cuenta los años bisiestos", () => {
    assert.equal(sumarDias("2028-02-28", 1), "2028-02-29");
    assert.equal(sumarDias("2026-03-01", -1), "2026-02-28");
  });
});

test("suma un valor de cada elemento", () => {
  assert.equal(suma([{ n: 2 }, { n: 3 }], (x) => x.n), 5);
  assert.equal(suma([], () => 1), 0);
});
