import ConDatos from "../componentes/ConDatos";
import { duracion, euros } from "../formato";
import type { Material, Producto } from "../tipos";
import { useDatos } from "../useDatos";
import estilos from "./Catalogo.module.css";

// Etiqueta verde (activo) o gris (retirado del catálogo)
const Estado = ({ activo }: { activo: 0 | 1 }) => (
  <span className={activo ? estilos.activo : estilos.retirado}>{activo ? "Activo" : "Retirado"}</span>
);

export default function Catalogo() {
  const materiales = useDatos<Material[]>("/materiales");
  const productos = useDatos<Producto[]>("/productos");

  return (
    <>
      <h1>Catálogo</h1>

      <h2>Productos</h2>
      <ConDatos estado={productos}>
        {(lista) => (
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th className="numero">Gramos</th>
                <th className="numero">Impresión</th>
                <th className="numero">Mi trabajo</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((p) => (
                <tr key={p.id}>
                  <td>{p.nombre}</td>
                  <td className="numero">{p.gramos} g</td>
                  <td className="numero">{duracion(p.minutos)}</td>
                  <td className="numero">{duracion(p.minutos_trabajo)}</td>
                  <td><Estado activo={p.activo} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </ConDatos>

      <h2>Materiales</h2>
      <ConDatos estado={materiales}>
        {(lista) => (
          <table>
            <thead>
              <tr>
                <th>Material</th>
                <th className="numero">Precio por kilo</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((m) => (
                <tr key={m.id}>
                  <td>{m.nombre}</td>
                  <td className="numero">{euros(m.precio_kilo_cent)}</td>
                  <td><Estado activo={m.activo} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </ConDatos>
    </>
  );
}
