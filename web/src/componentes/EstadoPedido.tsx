import type { Estado } from "../tipos";
import estilos from "./EstadoPedido.module.css";

// Etiqueta de color con el estado del pedido
export default function EstadoPedido({ estado }: { estado: Estado }) {
  return <span className={`${estilos.etiqueta} ${estilos[estado]}`}>{estado}</span>;
}
