// Suma un valor de cada elemento de una lista: suma(pedidos, (p) => p.total_cent)
export function suma<T>(lista: T[], valor: (elemento: T) => number): number {
  return lista.reduce((total, elemento) => total + valor(elemento), 0);
}
