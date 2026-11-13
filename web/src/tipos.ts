// Forma de los datos que devuelve la API

export interface Material {
  id: number;
  nombre: string;
  precio_kilo_cent: number;
  activo: 0 | 1;
}

export interface Producto {
  id: number;
  nombre: string;
  gramos: number;
  minutos: number;
  minutos_trabajo: number;
  activo: 0 | 1;
}
