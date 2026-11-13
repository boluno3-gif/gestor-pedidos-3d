import { useState } from "react";

// Para botones que cambian algo en la API (borrar, cambiar estado...).
// ejecutar(): hace la acción; si va bien llama a alTerminar (por ejemplo, recargar la lista)
// y si falla guarda el mensaje de error en "aviso" para mostrarlo.
// Devuelve true si ha ido bien.
export function useAccion(alTerminar: () => void) {
  const [aviso, setAviso] = useState<string>();

  async function ejecutar(accion: () => Promise<unknown>): Promise<boolean> {
    setAviso(undefined);
    try {
      await accion();
      alTerminar();
      return true;
    } catch (e) {
      setAviso((e as Error).message);
      return false;
    }
  }

  return { aviso, ejecutar };
}
