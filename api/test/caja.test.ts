// Tests de la caja real: lo cobrado menos lo pagado de verdad, y la inversión aparte
import assert from "node:assert/strict";
import { test } from "node:test";
import { hoy } from "../src/comun/fechas.js";
import { crearPedido, datos, iniciar, ok } from "./ayuda.js";

iniciar();

test("la caja del mes resta bobinas, envíos pagados y gastos, pero no la inversión", async () => {
  // Pedido: 2 piezas a 10 € − 1 € de descuento + 3,95 € de envío = 22,95 €; el envío me costó 4,50 €
  await crearPedido({
    envio_cent: 395, envio_coste_cent: 450, descuento_tipo: "euros", descuento_valor: 100,
    lineas: [{ producto_id: datos.producto_id, material_id: datos.material_id, color: "rojo", cantidad: 2, precio_unidad_cent: 1000 }],
  });
  await ok("POST", "/stock/movimientos", { tipo: "compra", material_id: datos.material_id, color: "rojo", gramos: 1000, precio_cent: 1169 });
  await ok("POST", "/gastos", { categoria: "luz", concepto: "Factura", importe_cent: 300 });
  await ok("POST", "/gastos", { categoria: "inversion", concepto: "Impresora", importe_cent: 55823 });
  await ok("POST", "/gastos", { fecha: "2020-01-15", categoria: "embalaje", concepto: "Cajas", importe_cent: 500 }); // otro mes

  const caja = await ok("GET", `/caja?mes=${hoy().slice(0, 7)}`);
  assert.equal(caja.ingresos_cent, 2295);
  assert.deepEqual(caja.gastos, [
    { categoria: "filamento", importe_cent: 1169 },
    { categoria: "envios", importe_cent: 450 },
    { categoria: "luz", importe_cent: 300 },
  ]);
  assert.equal(caja.caja_cent, 2295 - 1169 - 450 - 300); // 376

  // Lo recuperado es la caja de todos los meses (también los 5 € de 2020)
  assert.deepEqual(await ok("GET", "/caja/inversion"), { inversion_cent: 55823, recuperado_cent: 376 - 500 });
});
