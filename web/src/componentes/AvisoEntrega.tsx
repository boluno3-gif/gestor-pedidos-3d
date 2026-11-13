import { diasHasta } from "../formato";
import type { Estado } from "../tipos";
import estilos from "./AvisoEntrega.module.css";

const DIAS_AVISO = 7; // se avisa desde una semana antes

// Aviso junto a la fecha de entrega: rojo si ya ha pasado, naranja si faltan 7 días o menos.
// No sale si el pedido no tiene fecha o ya está enviado o entregado.
export default function AvisoEntrega({ fechaEntrega, estado }: { fechaEntrega: string | null; estado: Estado }) {
  if (!fechaEntrega || estado === "enviado" || estado === "entregado") return null;
  const dias = diasHasta(fechaEntrega);
  if (dias > DIAS_AVISO) return null;

  const texto = dias < 0 ? "Va tarde" : dias === 0 ? "Hoy" : dias === 1 ? "Mañana" : `Faltan ${dias} días`;
  return <span className={`${estilos.aviso} ${dias < 0 ? estilos.tarde : estilos.pronto}`}>{texto}</span>;
}
