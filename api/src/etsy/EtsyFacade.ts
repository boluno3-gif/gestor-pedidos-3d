import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { ErrorApi } from "../comun/errores.js";
import { campo, validar } from "../comun/validacion.js";
import { borrar, config, conToken, guardar, leer, pedirEtsy } from "./EtsyConexion.js";

// Conexión con Etsy (OAuth 2.0 con PKCE). Etsy obliga a volver a una dirección https, y la app es
// http://localhost, así que la vuelta se hace a mano: la usuaria copia la dirección y la pega en la web.
// Solo se pide el permiso transactions_r (leer las ventas).
const PERMISOS = "transactions_r";

const aleatorio = (bytes: number) => randomBytes(bytes).toString("base64url");

function comprobarClaves() {
  const { keystring, secreto } = config();
  if (!keystring || !secreto) {
    throw new ErrorApi(409, "Faltan las claves de Etsy: pon ETSY_KEYSTRING y ETSY_SHARED_SECRET en api/.env y reinicia la API");
  }
}

export const EtsyFacade = {
  estado() {
    const { keystring, secreto } = config();
    const guardado = leer();
    return {
      configurada: Boolean(keystring && secreto), // están las claves en .env
      conectada: Boolean(guardado.refresh_token), // se ha dado permiso
      tienda: guardado.shop_name ?? null,
    };
  },

  // Paso 1: prepara la dirección de Etsy donde se da el permiso.
  // PKCE: se inventa un secreto (verifier) y a Etsy solo se le enseña su huella (challenge);
  // al final se le da el secreto, y así Etsy sabe que quien termina es quien empezó.
  // "state" sirve para comprobar que la dirección que se pega es de esta conexión.
  iniciarConexion() {
    comprobarClaves();
    const { keystring, redirect, web } = config();
    const verifier = aleatorio(32);
    const state = aleatorio(16);
    guardar({ ...leer(), pendiente: { verifier, state } });

    const url = new URL("/oauth/connect", web);
    url.search = new URLSearchParams({
      response_type: "code",
      client_id: keystring,
      redirect_uri: redirect,
      scope: PERMISOS,
      state,
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      code_challenge_method: "S256",
    }).toString();
    return { url: url.toString() };
  },

  // Paso 2: con la dirección pegada (https://localhost/etsy?code=...&state=...) se pide el permiso
  async completarConexion(datos: unknown) {
    comprobarClaves();
    const { direccion } = validar(z.strictObject({ direccion: campo.texto() }), datos);
    let parametros: URLSearchParams;
    try {
      parametros = new URL(direccion).searchParams;
    } catch {
      throw new ErrorApi(400, "Eso no es una dirección. Copia entera la de la barra del navegador");
    }
    if (parametros.get("error")) throw new ErrorApi(400, "En Etsy no se dio el permiso. Vuelve a pulsar Conectar");

    const guardado = leer();
    const code = parametros.get("code");
    if (!guardado.pendiente) throw new ErrorApi(409, "Pulsa primero Conectar con Etsy");
    if (!code || parametros.get("state") !== guardado.pendiente.state) {
      throw new ErrorApi(400, "Esta dirección no es de la última conexión. Vuelve a pulsar Conectar y copia la dirección nueva");
    }

    const { keystring, redirect } = config();
    const token = await pedirEtsy("/v3/public/oauth/token", {
      metodo: "POST",
      formulario: {
        grant_type: "authorization_code",
        client_id: keystring,
        redirect_uri: redirect,
        code,
        code_verifier: guardado.pendiente.verifier,
      },
    });
    // El access_token empieza por el número de usuario de Etsy: "12345678.abc..."
    const user_id = Number(token.access_token.split(".")[0]);
    const tienda = await pedirEtsy(`/v3/application/users/${user_id}/shops`); // solo pide la clave de la app

    guardar({
      access_token: token.access_token,
      refresh_token: token.refresh_token,
      expira: Date.now() + token.expires_in * 1000,
      user_id,
      shop_id: tienda.shop_id,
      shop_name: tienda.shop_name,
    });
    return EtsyFacade.estado();
  },

  // Comprueba que el permiso funciona: pide a Etsy cuántos pedidos tiene la tienda
  async probar() {
    const { access_token, shop_id, shop_name } = await conToken();
    const { count } = await pedirEtsy(`/v3/application/shops/${shop_id}/receipts?limit=1`, { token: access_token });
    return { tienda: shop_name, pedidos: count };
  },

  // Olvida el permiso (para quitarlo del todo, también se puede revocar desde Etsy)
  desconectar() {
    borrar();
  },
};
