import type { ReactNode } from "react";
import estilos from "./Etiqueta.module.css";

// Etiqueta pequeña de aviso: naranja (atención) o roja (problema)
export default function Etiqueta({ color, children }: { color: "naranja" | "rojo"; children: ReactNode }) {
  return <span className={`${estilos.etiqueta} ${estilos[color]}`}>{children}</span>;
}
