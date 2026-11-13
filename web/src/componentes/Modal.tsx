import { useEffect, useRef, type ReactNode } from "react";
import estilos from "./Modal.module.css";

interface Props {
  titulo: string;
  alCerrar: () => void; // al pulsar Esc o al cerrarla desde fuera
  ancha?: boolean; // para contenido grande, como el detalle de un pedido
  children: ReactNode;
}

// Ventana encima de la página. Usa <dialog>, que ya oscurece el fondo y se cierra con Esc.
// Se muestra mientras el componente está en pantalla: {abierta && <Modal ...>}
export default function Modal({ titulo, alCerrar, ancha, children }: Props) {
  const ventana = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ventana.current?.showModal();
  }, []);

  return (
    <dialog ref={ventana} onClose={alCerrar} className={`${estilos.modal} ${ancha ? estilos.ancha : ""}`}>
      <h2 className={estilos.titulo}>{titulo}</h2>
      {children}
    </dialog>
  );
}
