// Todo lo que habla con Etsy: la configuración (.env), el permiso guardado (data/etsy.json)
// y las peticiones a su API. La fachada (EtsyFacade) lo usa para conectar, probar e importar.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ErrorApi } from "../comun/errores.js";

const RAIZ_API = join(import.meta.dirname, "..", "..");

// Se lee en cada uso (no al arrancar), para que los tests puedan cambiarla
export function config() {
  const env = process.env;
  return {
    keystring: env.ETSY_KEYSTRING ?? "",
    secreto: env.ETSY_SHARED_SECRET ?? "",
    redirect: env.ETSY_REDIRECT ?? "https://localhost/etsy", // la registrada en Etsy
    web: env.ETSY_WEB ?? "https://www.etsy.com", // donde se da el permiso
    api: env.ETSY_API ?? "https://api.etsy.com", // los tests ponen aquí una "Etsy falsa"
    archivo: env.ETSY_ARCHIVO ?? join(RAIZ_API, "data", "etsy.json"),
  };
}

// Lo que se guarda en data/etsy.json (no se sube a Git: está en data/)
export interface Guardado {
  pendiente?: { verifier: string; state: string }; // de "Conectar" hasta pegar la dirección
  access_token?: string; // dura 1 hora
  refresh_token?: string; // sirve para pedir otro access_token; dura 90 días
  expira?: number; // cuándo caduca el access_token (milisegundos)
  user_id?: number;
  shop_id?: number;
  shop_name?: string;
}

export function leer(): Guardado {
  const { archivo } = config();
  return existsSync(archivo) ? JSON.parse(readFileSync(archivo, "utf8")) : {};
}

export function guardar(datos: Guardado): void {
  const { archivo } = config();
  mkdirSync(dirname(archivo), { recursive: true });
  writeFileSync(archivo, JSON.stringify(datos, null, 2));
}

export const borrar = () => rmSync(config().archivo, { force: true });

// Petición a la API de Etsy. Todas llevan la clave de la app (x-api-key = keystring:shared_secret);
// las de datos privados, además, el permiso (token). Si Etsy da un error, se convierte en un 502.
export async function pedirEtsy(
  ruta: string,
  { metodo = "GET", formulario, token }: { metodo?: string; formulario?: Record<string, string>; token?: string } = {},
) {
  const { api, keystring, secreto } = config();
  let respuesta: Response;
  try {
    respuesta = await fetch(api + ruta, {
      method: metodo,
      headers: {
        "x-api-key": `${keystring}:${secreto}`,
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(formulario && { "Content-Type": "application/x-www-form-urlencoded" }),
      },
      body: formulario && new URLSearchParams(formulario),
    });
  } catch {
    throw new ErrorApi(502, "No se puede conectar con Etsy. ¿Hay internet?");
  }
  const cuerpo = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const detalle = cuerpo.error_description ?? cuerpo.error ?? "sin detalles";
    throw new ErrorApi(502, `Etsy ha respondido con un error (${respuesta.status}): ${detalle}`);
  }
  return cuerpo;
}

// Lo guardado, con un access_token válido: si caduca en menos de un minuto, pide otro con el refresh_token
export async function conToken(): Promise<Required<Omit<Guardado, "pendiente">>> {
  const guardado = leer();
  if (!guardado.refresh_token) throw new ErrorApi(409, "Aún no has conectado la app con Etsy");

  if ((guardado.expira ?? 0) < Date.now() + 60_000) {
    const nuevo = await pedirEtsy("/v3/public/oauth/token", {
      metodo: "POST",
      formulario: { grant_type: "refresh_token", client_id: config().keystring, refresh_token: guardado.refresh_token },
    });
    Object.assign(guardado, {
      access_token: nuevo.access_token,
      refresh_token: nuevo.refresh_token,
      expira: Date.now() + nuevo.expires_in * 1000,
    });
    guardar(guardado);
  }
  return guardado as Required<Omit<Guardado, "pendiente">>;
}
