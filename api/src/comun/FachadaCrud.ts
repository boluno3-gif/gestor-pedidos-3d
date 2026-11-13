import type { z } from "zod";
import { ErrorApi, esErrorSqlite, SQLITE_FOREIGN_KEY, SQLITE_UNIQUE } from "./errores.js";
import { Repositorio } from "./Repositorio.js";
import { esquemaCambios, esquemaId, validar } from "./validacion.js";

interface Configuracion<E extends z.ZodObject> {
  tabla: string;
  nombre: string; // en singular, para los mensajes: "material", "producto"...
  usadoEn?: string; // dónde puede estar, para el error al borrar (por defecto "algún pedido")
  esquema: E; // campos que se pueden crear o cambiar
  esquemaFiltro: z.ZodType<object>; // filtros permitidos en GET /?...
  camposBusqueda?: string[]; // columnas donde busca ?buscar=texto
}

// Fila completa de la tabla: los campos del esquema más el id
type Fila<E extends z.ZodObject> = { id: number } & z.output<E>;

// Fachada base para las operaciones CRUD (crear, leer, actualizar, borrar).
// Coordina: validar los datos -> llamar al repositorio -> traducir los errores.
export class FachadaCrud<E extends z.ZodObject> {
  private readonly repo: Repositorio<Fila<E>>;
  private readonly esquemaCambios;

  constructor(private readonly config: Configuracion<E>) {
    this.repo = new Repositorio(config.tabla);
    this.esquemaCambios = esquemaCambios(config.esquema);
  }

  // ?buscar=texto se trata aparte: busca el texto dentro de varias columnas
  listar(filtros: unknown): Fila<E>[] {
    const { buscar, ...iguales } = validar(this.config.esquemaFiltro, filtros) as { buscar?: string };
    const { camposBusqueda } = this.config;
    const busqueda = buscar && camposBusqueda ? { campos: camposBusqueda, texto: buscar } : undefined;
    return this.repo.listar(iguales, busqueda);
  }

  obtener(id: unknown): Fila<E> {
    return this.obtenerPorId(validar(esquemaId, id));
  }

  // Para otras fachadas, que ya tienen el id validado como número
  obtenerPorId(id: number): Fila<E> {
    return this.repo.buscar(id) ?? this.noEncontrado();
  }

  crear(datos: unknown): Fila<E> {
    const nuevo = validar(this.config.esquema, datos);
    return this.traducirErrores(() => this.repo.crear(nuevo));
  }

  actualizar(id: unknown, datos: unknown): Fila<E> {
    const idValido = validar(esquemaId, id);
    const cambios = validar(this.esquemaCambios, datos);
    return this.traducirErrores(() => this.repo.actualizar(idValido, cambios)) ?? this.noEncontrado();
  }

  borrar(id: unknown): void {
    const idValido = validar(esquemaId, id);
    if (!this.traducirErrores(() => this.repo.borrar(idValido))) this.noEncontrado();
  }

  private noEncontrado(): never {
    throw new ErrorApi(404, `No existe ningún ${this.config.nombre} con ese id`);
  }

  // Convierte los errores de SQLite en errores 409 (conflicto) con un mensaje claro
  private traducirErrores<R>(operacion: () => R): R {
    try {
      return operacion();
    } catch (error) {
      const { nombre } = this.config;
      if (esErrorSqlite(error, SQLITE_UNIQUE)) {
        throw new ErrorApi(409, `Ya existe un ${nombre} con ese nombre`);
      }
      if (esErrorSqlite(error, SQLITE_FOREIGN_KEY)) {
        // Solo se sugiere desactivar si la tabla tiene la columna "activo"
        const consejo = "activo" in this.config.esquema.shape ? '. Desactívalo con "activo": 0' : "";
        const usadoEn = this.config.usadoEn ?? "algún pedido";
        throw new ErrorApi(409, `No se puede borrar: el ${nombre} aparece en ${usadoEn}${consejo}`);
      }
      throw error;
    }
  }
}
