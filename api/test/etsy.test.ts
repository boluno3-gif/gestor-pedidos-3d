// Tests de la conexión con Etsy, contra una "Etsy falsa": un servidor que responde como Etsy
// y comprueba lo que le llega (clave de la app, PKCE, permisos...). No se conecta a Internet.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { api, falla, iniciar, ok } from "./ayuda.js";

iniciar();

const ARCHIVO = join(tmpdir(), `etsy-test-${process.pid}.json`); // el permiso guardado, solo para este test
process.env.ETSY_ARCHIVO = ARCHIVO;

// ---------- La Etsy falsa ----------
let challenge = ""; // la huella PKCE que la API envió al pedir el permiso
let tokenUsado = ""; // el último token con el que se pidieron los pedidos

function responder(res: ServerResponse, status: number, cuerpo: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(cuerpo));
}

async function etsyFalsa(req: IncomingMessage, res: ServerResponse) {
  if (req.headers["x-api-key"] !== "clave:secreto") return responder(res, 403, { error: "Invalid API key" });
  let cuerpo = "";
  for await (const trozo of req) cuerpo += trozo;
  const f = new URLSearchParams(cuerpo);

  if (req.method === "POST" && req.url === "/v3/public/oauth/token") {
    if (f.get("grant_type") === "authorization_code") {
      const pkceBien = createHash("sha256").update(f.get("code_verifier") ?? "").digest("base64url") === challenge;
      if (f.get("code") !== "codigo-bueno" || !pkceBien || f.get("client_id") !== "clave" || f.get("redirect_uri") !== "https://localhost/etsy") {
        return responder(res, 400, { error: "invalid_grant", error_description: "code o PKCE incorrectos" });
      }
      return responder(res, 200, { access_token: "777.acceso1", token_type: "Bearer", expires_in: 3600, refresh_token: "refresco1" });
    }
    if (f.get("grant_type") === "refresh_token" && f.get("refresh_token") === "refresco1") {
      return responder(res, 200, { access_token: "777.acceso2", token_type: "Bearer", expires_in: 3600, refresh_token: "refresco2" });
    }
    return responder(res, 400, { error: "invalid_grant" });
  }
  if (req.url === "/v3/application/users/777/shops") return responder(res, 200, { shop_id: 555, shop_name: "TiendaPrueba" });
  if (req.url === "/v3/application/shops/555/receipts?limit=1") {
    tokenUsado = req.headers.authorization ?? "";
    if (!["Bearer 777.acceso1", "Bearer 777.acceso2"].includes(tokenUsado)) return responder(res, 401, { error: "invalid_token" });
    return responder(res, 200, { count: 42, results: [] });
  }
  responder(res, 404, { error: "no existe" });
}

const servidorEtsy = createServer((req, res) => void etsyFalsa(req, res));
before(async () => {
  await new Promise<void>((listo) => servidorEtsy.listen(0, listo));
  process.env.ETSY_API = `http://localhost:${(servidorEtsy.address() as AddressInfo).port}`;
});
after(() => {
  servidorEtsy.close();
  rmSync(ARCHIVO, { force: true });
});

// Lo que da Etsy al volver: https://localhost/etsy?code=...&state=...
const vuelta = (estado: string, code = "codigo-bueno") => ({ direccion: `https://localhost/etsy?code=${code}&state=${estado}` });

// ---------- Tests (van en orden: cada uno sigue donde lo dejó el anterior) ----------

test("sin claves en .env, avisa y no deja conectar", async () => {
  assert.deepEqual(await ok("GET", "/etsy"), { configurada: false, conectada: false, tienda: null });
  await falla("POST", "/etsy/conectar", undefined, 409, /Faltan las claves/);
});

test("la dirección de Etsy lleva la clave, el permiso, la vuelta y el PKCE", async () => {
  process.env.ETSY_KEYSTRING = "clave";
  process.env.ETSY_SHARED_SECRET = "secreto";
  const url = new URL((await ok("POST", "/etsy/conectar")).url);
  const p = url.searchParams;
  assert.equal(url.origin + url.pathname, "https://www.etsy.com/oauth/connect");
  assert.equal(p.get("response_type"), "code");
  assert.equal(p.get("client_id"), "clave");
  assert.equal(p.get("redirect_uri"), "https://localhost/etsy");
  assert.equal(p.get("scope"), "transactions_r");
  assert.equal(p.get("code_challenge_method"), "S256");
  assert.ok(p.get("state"));
  challenge = p.get("code_challenge")!;
});

test("rechaza direcciones que no valen", async () => {
  const { pendiente } = JSON.parse(readFileSync(ARCHIVO, "utf8"));
  await falla("POST", "/etsy/completar", { direccion: "hola" }, 400, /no es una dirección/);
  await falla("POST", "/etsy/completar", { direccion: "https://localhost/etsy?error=access_denied" }, 400, /no se dio el permiso/);
  await falla("POST", "/etsy/completar", vuelta("otro-state"), 400, /no es de la última conexión/);
  await falla("POST", "/etsy/completar", vuelta(pendiente.state, "codigo-malo"), 502, /code o PKCE incorrectos/);
});

test("con la dirección buena, se conecta y averigua la tienda", async () => {
  const { pendiente } = JSON.parse(readFileSync(ARCHIVO, "utf8"));
  assert.deepEqual(await ok("POST", "/etsy/completar", vuelta(pendiente.state)), {
    configurada: true, conectada: true, tienda: "TiendaPrueba",
  });
  const guardado = JSON.parse(readFileSync(ARCHIVO, "utf8"));
  assert.equal(guardado.shop_id, 555);
  assert.equal(guardado.pendiente, undefined); // ya no hay conexión a medias
});

test("probar la conexión lee los pedidos con el permiso", async () => {
  assert.deepEqual(await ok("POST", "/etsy/probar"), { tienda: "TiendaPrueba", pedidos: 42 });
  assert.equal(tokenUsado, "Bearer 777.acceso1");
});

test("si el permiso ha caducado, pide otro solo", async () => {
  writeFileSync(ARCHIVO, JSON.stringify({ ...JSON.parse(readFileSync(ARCHIVO, "utf8")), expira: 0 }));
  await ok("POST", "/etsy/probar");
  assert.equal(tokenUsado, "Bearer 777.acceso2");
  assert.equal(JSON.parse(readFileSync(ARCHIVO, "utf8")).refresh_token, "refresco2"); // guarda el nuevo
});

test("si Etsy da un error, se explica", async () => {
  writeFileSync(ARCHIVO, JSON.stringify({ ...JSON.parse(readFileSync(ARCHIVO, "utf8")), access_token: "777.malo" }));
  await falla("POST", "/etsy/probar", undefined, 502, /Etsy ha respondido con un error \(401\): invalid_token/);
});

test("desconectar olvida el permiso", async () => {
  assert.equal((await api("DELETE", "/etsy")).status, 204);
  assert.equal((await ok("GET", "/etsy")).conectada, false);
  await falla("POST", "/etsy/probar", undefined, 409, /Aún no has conectado/);
});
