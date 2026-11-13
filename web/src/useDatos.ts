import { useEffect, useState } from "react";
import { pedir } from "./api";

interface Resultado<T> {
  peticion: string; // a qué petición corresponde esta respuesta
  datos?: T;
  error?: string;
}

// Hook para pedir datos a la API al mostrar una pantalla.
// Devuelve los datos, si está cargando, el error (si lo hay) y una función para volver a pedirlos.
// Sin ruta no pide nada (útil cuando los datos solo hacen falta a veces).
export function useDatos<T>(ruta?: string) {
  const [version, setVersion] = useState(0); // al sumar 1, se vuelve a pedir
  const [resultado, setResultado] = useState<Resultado<T>>();
  const peticion = `${ruta}#${version}`;

  useEffect(() => {
    if (!ruta) return;
    let vigente = true; // si la ruta cambia antes de recibir la respuesta, se ignora la vieja
    pedir<T>(ruta).then(
      (datos) => vigente && setResultado({ peticion, datos }),
      (error: Error) => vigente && setResultado({ peticion, error: error.message }),
    );
    return () => {
      vigente = false;
    };
  }, [ruta, peticion]);

  return {
    datos: resultado?.datos,
    error: resultado?.error,
    cargando: ruta !== undefined && resultado?.peticion !== peticion, // aún no ha llegado la respuesta de la última petición
    recargar: () => setVersion((v) => v + 1),
  };
}
