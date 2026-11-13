import { z } from "zod";
import { AjustesFacade } from "../ajustes/AjustesFacade.js";
import { ErrorApi } from "../comun/errores.js";
import { campo, esquemaId, validar } from "../comun/validacion.js";
import { MaterialesFacade } from "../materiales/MaterialesFacade.js";
import { StockRepo as repo } from "./StockRepo.js";

// Campos comunes de una compra y de un ajuste
const comunes = {
  fecha: campo.fecha().optional(), // si no se indica, hoy
  material_id: campo.entero(1),
  color: campo.texto(),
  nota: campo.texto().nullable().optional(),
};

// "tipo" decide qué esquema se usa: una compra lleva precio; un ajuste puede quitar gramos
const esquemaMovimiento = z.discriminatedUnion(
  "tipo",
  [
    z.strictObject({ ...comunes, tipo: z.literal("compra"), gramos: campo.entero(1), precio_cent: campo.entero(0) }),
    z.strictObject({
      ...comunes,
      tipo: z.literal("ajuste"),
      gramos: z.int("debe ser un número entero").refine((g) => g !== 0, "no puede ser 0"), // negativo = quitar
    }),
  ],
  { error: 'debe ser "compra" o "ajuste"' },
);

// Qué avisar de un filamento: si no llega para la cola, o si después quedaría menos del mínimo
type Aviso = "no_llega" | "poco" | null;

export const StockFacade = {
  // Stock de cada material y color, con lo que quedaría después de imprimir la cola
  estado() {
    const { stock_minimo_g, stock_desde } = AjustesFacade.obtener();
    const filamentos = repo.estado(stock_desde).map((f) => {
      const queda_g = f.disponible_g - f.necesario_g;
      const aviso: Aviso = queda_g < 0 ? "no_llega" : queda_g < stock_minimo_g ? "poco" : null;
      return { ...f, queda_g, aviso };
    });
    return { stock_minimo_g, stock_desde, filamentos };
  },

  movimientos: () => repo.movimientos(),

  // Para la caja real: lo pagado en bobinas en un mes (o en total)
  gastoEnBobinas: (mes?: string) => repo.gastoEnBobinas(mes),

  crearMovimiento(datos: unknown) {
    const movimiento = validar(esquemaMovimiento, datos);
    MaterialesFacade.obtenerPorId(movimiento.material_id); // 404 si no existe
    const id = repo.crearMovimiento(movimiento);
    return repo.movimientos().find((m) => m.id === id);
  },

  borrarMovimiento(id: unknown): void {
    if (!repo.borrarMovimiento(validar(esquemaId, id))) {
      throw new ErrorApi(404, "No existe ningún movimiento con ese id");
    }
  },
};
