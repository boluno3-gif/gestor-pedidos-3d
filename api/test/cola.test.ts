// Tests de la cola de impresión: orden por entrega y día estimado de fin
// La pieza de prueba tarda 120 min, y los ajustes de prueba son 10 h al día (600 min).
import assert from "node:assert/strict";
import { test } from "node:test";
import { hoy, sumarDias } from "../src/comun/fechas.js";
import { cambiarEstado, crearPedido, iniciar, ok } from "./ayuda.js";

iniciar();

test("ordena por fecha de entrega y estima cuándo se acaba cada pedido", async () => {
  // Se crean desordenados a propósito
  const sinFecha = await crearPedido({}, 1); // 120 min
  const enCincoDias = await crearPedido({ fecha_entrega: sumarDias(hoy(), 5) }, 2); // 240 min
  const paraHoy = await crearPedido({ fecha_entrega: hoy() }, 6); // 720 min: más de un día
  const enviado = await crearPedido({ fecha_entrega: hoy() }, 1);
  await cambiarEstado(enviado.id, "enviado"); // ya no se imprime

  const cola = await ok("GET", "/pedidos/cola");
  assert.deepEqual(cola.pedidos.map((p: { pedido_id: number }) => p.pedido_id), [paraHoy.id, enCincoDias.id, sinFecha.id]);
  assert.equal(cola.minutos, 720 + 240 + 120);

  const [primero, segundo, tercero] = cola.pedidos;
  // 720 min no caben en las 10 h de hoy: acaba mañana y no llega a la entrega de hoy
  assert.equal(primero.fin_estimado, sumarDias(hoy(), 1));
  assert.equal(primero.a_tiempo, false);
  // 960 min en total: también mañana, antes de su entrega
  assert.equal(segundo.fin_estimado, sumarDias(hoy(), 1));
  assert.equal(segundo.a_tiempo, true);
  // sin fecha de entrega, siempre a tiempo
  assert.equal(tercero.a_tiempo, true);
});

test("con más horas al día, el mismo pedido sí llega", async () => {
  await ok("PATCH", "/ajustes", { horas_impresion_dia: 24 }); // 1440 min: los 1080 caben hoy
  const cola = await ok("GET", "/pedidos/cola");
  assert.ok(cola.pedidos.every((p: { fin_estimado: string; a_tiempo: boolean }) => p.fin_estimado === hoy() && p.a_tiempo));
});
