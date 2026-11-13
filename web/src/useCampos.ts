import { useState, type ChangeEvent } from "react";

type Casilla = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

// Guarda los valores de un formulario (como texto, tal cual se escriben).
// campo("nombre") devuelve value y onChange para ponerlos en un <input>, <select> o <textarea>.
export function useCampos<T extends Record<string, string>>(iniciales: T) {
  const [valores, setValores] = useState(iniciales);

  const campo = (nombre: keyof T) => ({
    value: valores[nombre],
    onChange: (e: ChangeEvent<Casilla>) => setValores((v) => ({ ...v, [nombre]: e.target.value })),
  });

  return { valores, campo, setValores };
}
