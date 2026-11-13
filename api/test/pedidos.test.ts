// Tests del catálogo y de los pedidos: totales, beneficio, reglas de estados y de edición
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { sumarDias, hoy } from "../src/comun/fechas.js";
import { PIEZA, cambiarEstado, crearPedido, datos, falla, iniciar, ok } from "./ayuda.js";

iniciar();

describe("catálogo", () => {
  test("no deja crear un material sin nombre", async () => {
    await falla("POST", "/materiales", { precio_kilo_cent: 1000 }, 400, /nombre: es obligatorio/);
  });

  test("no deja repetir el nombre de un material", async () => {
    await falla("POST", "/materiales", { nombre: "PLA prueba", precio_kilo_cent: 1000 }, 409, /Ya existe/);
  });

  test("no deja borrar un material que está en un pedido", async () => {
    await crearPedido();
    await falla("DELETE", `/materiales/${datos.material_id}`, undefined, 409, /pedido, anuncio de Etsy o movimiento/);
  });
});

describe("pedidos", () => {
  test("da el precio sugerido de una pieza", async () => {
    const d = await ok("GET", `/pedidos/precio?producto_id=${datos.producto_id}&material_id=${datos.material_id}`);
    assert.equal(d.precio_unidad_cent, PIEZA.precio);
    assert.equal(d.coste_cent, PIEZA.coste);
  });

  test("calcula totales y beneficio (precio sugerido y a mano, descuento y envío)", async () => {
    const p = await ok("POST", "/pedidos", {
      cliente_id: datos.cliente_id, envio_cent: 395, descuento_tipo: "porcentaje", descuento_valor: 10,
      lineas: [
        { producto_id: datos.producto_id, material_id: datos.material_id, color: "rojo", cantidad: 2 }, // 2 × 10,39
        { producto_id: datos.producto_id, material_id: datos.material_id, color: "azul", cantidad: 1, precio_unidad_cent: 500 },
      ],
    });
    assert.equal(p.estado, "pendiente");
    assert.equal(p.subtotal_cent, 2 * PIEZA.precio + 500); // 2578
    assert.equal(p.descuento_cent, 258); // 10 % de 2578 = 257,8
    assert.equal(p.total_cent, 2578 - 258 + 395); // 2715
    assert.equal(p.coste_cent, 3 * PIEZA.coste); // el coste no depende del precio puesto a mano
    assert.equal(p.envio_coste_cent, 395); // si no se dice, lo pagado = lo cobrado
    assert.equal(p.beneficio_cent, 2715 - 3 * PIEZA.coste - 395);
  });

  test("un descuento en euros no puede ser mayor que las piezas", async () => {
    await falla("POST", "/pedidos", {
      cliente_id: datos.cliente_id, descuento_tipo: "euros", descuento_valor: 5000,
      lineas: [{ producto_id: datos.producto_id, material_id: datos.material_id, color: "rojo", cantidad: 1 }],
    }, 400, /mayor que el precio de las piezas/);
  });

  test("la entrega no puede ser antes que el pedido", async () => {
    await falla("POST", "/pedidos", {
      cliente_id: datos.cliente_id, fecha: hoy(), fecha_entrega: sumarDias(hoy(), -1),
      lineas: [{ producto_id: datos.producto_id, material_id: datos.material_id, color: "rojo", cantidad: 1 }],
    }, 400, /anterior a la fecha del pedido/);
  });

  test("un pedido necesita al menos una pieza", async () => {
    await falla("POST", "/pedidos", { cliente_id: datos.cliente_id, lineas: [] }, 400, /al menos una línea/);
  });
});

describe("estados", () => {
  test("se puede avanzar varios pasos, pero solo volver uno", async () => {
    const { id } = await crearPedido();
    assert.equal((await cambiarEstado(id, "acabado")).estado, "acabado"); // saltar adelante: sí
    await falla("PATCH", `/pedidos/${id}/estado`, { estado: "pendiente" }, 409, /un paso atrás/); // dos atrás: no
    assert.equal((await cambiarEstado(id, "imprimiendo")).estado, "imprimiendo"); // uno atrás: sí
    await falla("PATCH", `/pedidos/${id}/estado`, { estado: "imprimiendo" }, 409, /ya está/); // el mismo: no
  });

  test("las piezas solo se cambian si está pendiente; lo demás, siempre", async () => {
    const { id } = await crearPedido();
    const piezas = { lineas: [{ producto_id: datos.producto_id, material_id: datos.material_id, color: "verde", cantidad: 3 }] };
    assert.equal((await ok("PATCH", `/pedidos/${id}`, piezas)).lineas[0].cantidad, 3); // pendiente: sí

    await cambiarEstado(id, "imprimiendo");
    await falla("PATCH", `/pedidos/${id}`, piezas, 409, /solo se pueden cambiar mientras el pedido está pendiente/);
    assert.equal((await ok("PATCH", `/pedidos/${id}`, { notas: "Para regalo" })).notas, "Para regalo");
  });
});
