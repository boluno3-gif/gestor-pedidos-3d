import { z } from "zod";
import { Repositorio } from "../comun/Repositorio.js";
import { campo, esquemaCambios, validar } from "../comun/validacion.js";

const esquema = z.strictObject({
  maquina_hora_cent: campo.entero(0), // 21 = 0,21 €/h
  mano_obra_hora_cent: campo.entero(0), // 1000 = 10,00 €/h
  margen_pct: campo.entero(0), // 40 = 40 %
  horas_impresion_dia: campo.entero(1).max(24, "debe ser 24 o menos"), // para la cola de impresión
  stock_minimo_g: campo.entero(0), // avisar si quedarían menos gramos
  stock_desde: campo.fecha(), // solo restan del stock los pedidos desde esta fecha
});

export type Ajustes = z.output<typeof esquema>;

// La tabla ajustes solo tiene una fila, con id = 1
const ID = 1;
const repo = new Repositorio<Ajustes>("ajustes");
const esquemaActualizar = esquemaCambios(esquema);

export const AjustesFacade = {
  obtener(): Ajustes {
    return repo.buscar(ID)!; // la crea la migración 002, así que siempre existe
  },

  actualizar(datos: unknown): Ajustes {
    return repo.actualizar(ID, validar(esquemaActualizar, datos))!;
  },
};
