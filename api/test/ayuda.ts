// Ayudas para los tests de la API. Cada archivo de test se ejecuta en su propio proceso,
// con su propia base de datos en memoria (BD_ARCHIVO=:memory: en entorno.env), vacía al empezar.
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before } from "node:test";
import { app } from "../src/app.js";

let servidor: Server;
let base = "";

// Datos de partida que crea iniciar(): sus id se rellenan al arrancar
export const datos = { material_id: 0, producto_id: 0, cliente_id: 0 };

// Precio de la pieza de prueba con los ajustes de prueba (las cuentas, en calculos.test.ts):
// coste = 200 material + 42 máquina + 500 mano de obra = 742; precio = 742 + 40 % = 1039
export const PIEZA = { coste: 742, precio: 1039 };

// Arranca la API en un puerto libre y crea un material, un producto y un cliente
export function iniciar() {
  before(async () => {
    await new Promise<void>((listo) => {
      servidor = app.listen(0, () => {
        base = `http://localhost:${(servidor.address() as AddressInfo).port}`;
        listo();
      });
    });
    await ok("PATCH", "/ajustes", {
      // máquina: sin luz y 21 céntimos de amortización = 0,21 €/h
      luz_kwh_cent: 0, consumo_w: 0, amortizacion_hora_cent: 21,
      mano_obra_hora_cent: 1000, margen_pct: 40, horas_impresion_dia: 10, stock_minimo_g: 250,
    });
    datos.material_id = (await ok("POST", "/materiales", { nombre: "PLA prueba", precio_kilo_cent: 2000 })).id;
    datos.producto_id = (await ok("POST", "/productos", { nombre: "Pieza", gramos: 100, minutos: 120, minutos_trabajo: 30 })).id;
    datos.cliente_id = (await ok("POST", "/clientes", { nombre: "Clienta", origen: "persona" })).id;
  });
  after(() => servidor.close());
}

// Hace una petición a la API y devuelve el código y el cuerpo
export async function api(metodo: string, ruta: string, cuerpo?: unknown) {
  const respuesta = await fetch(base + ruta, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  const texto = await respuesta.text();
  return { status: respuesta.status, cuerpo: texto ? JSON.parse(texto) : null };
}

// Igual que api(), pero falla el test si la respuesta no es correcta (2xx); devuelve el cuerpo
export async function ok(metodo: string, ruta: string, cuerpo?: unknown) {
  const r = await api(metodo, ruta, cuerpo);
  assert.ok(r.status < 300, `${metodo} ${ruta} ha dado ${r.status}: ${JSON.stringify(r.cuerpo)}`);
  return r.cuerpo;
}

// Comprueba que una petición da el error esperado (código y parte del mensaje)
export async function falla(metodo: string, ruta: string, cuerpo: unknown, status: number, mensaje: RegExp) {
  const r = await api(metodo, ruta, cuerpo);
  assert.equal(r.status, status, `esperaba ${status} y ha dado ${r.status}: ${JSON.stringify(r.cuerpo)}`);
  assert.match(r.cuerpo.error, mensaje);
}

// Crea un pedido de la pieza de prueba; "extra" cambia o añade campos
export function crearPedido(extra: Record<string, unknown> = {}, piezas = 1, color = "rojo") {
  return ok("POST", "/pedidos", {
    cliente_id: datos.cliente_id,
    lineas: [{ producto_id: datos.producto_id, material_id: datos.material_id, color, cantidad: piezas }],
    ...extra,
  });
}

// Cambia el estado de un pedido
export const cambiarEstado = (id: number, estado: string) => ok("PATCH", `/pedidos/${id}/estado`, { estado });
