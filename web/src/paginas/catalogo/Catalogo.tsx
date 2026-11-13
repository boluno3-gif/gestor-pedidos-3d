import { useState } from "react";
import { pedir } from "../../api";
import ConDatos from "../../componentes/ConDatos";
import Modal from "../../componentes/Modal";
import { duracion, euros } from "../../formato";
import type { Material, Producto } from "../../tipos";
import { useAccion } from "../../useAccion";
import { useDatos } from "../../useDatos";
import estilos from "./Catalogo.module.css";
import FormMaterial from "./FormMaterial";
import FormProducto from "./FormProducto";

// Qué se está editando en la ventana (fila vacía = nuevo)
type Edicion = { tipo: "producto"; fila?: Producto } | { tipo: "material"; fila?: Material };

export default function Catalogo() {
  const productos = useDatos<Producto[]>("/productos");
  const materiales = useDatos<Material[]>("/materiales");
  const [edicion, setEdicion] = useState<Edicion>();

  const recargar = () => {
    productos.recargar();
    materiales.recargar();
  };
  const { aviso, ejecutar } = useAccion(recargar); // para Retirar/Activar y Borrar

  // Botones de cada fila: Editar, Retirar/Activar y Borrar
  const acciones = (ruta: string, fila: Producto | Material, editar: () => void) => (
    <td className={estilos.acciones}>
      <button className="enlace" onClick={editar}>Editar</button>
      <button
        className="enlace"
        onClick={() => ejecutar(() => pedir(`${ruta}/${fila.id}`, { metodo: "PATCH", datos: { activo: fila.activo ? 0 : 1 } }))}
      >
        {fila.activo ? "Retirar" : "Activar"}
      </button>
      <button
        className="enlace"
        onClick={() => confirm(`¿Seguro que quieres borrar "${fila.nombre}"?`) && ejecutar(() => pedir(`${ruta}/${fila.id}`, { metodo: "DELETE" }))}
      >
        Borrar
      </button>
    </td>
  );

  // Al cerrar la ventana: si se ha guardado algo, se recargan las listas
  const cerrar = (guardado: boolean) => {
    setEdicion(undefined);
    if (guardado) recargar();
  };

  return (
    <>
      <h1>Catálogo</h1>
      {aviso && <p className="error">{aviso}</p>}

      <div className={estilos.encabezado}>
        <h2>Productos</h2>
        <button onClick={() => setEdicion({ tipo: "producto" })}>+ Añadir producto</button>
      </div>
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
                <th />
              </tr>
            </thead>
            <tbody>
              {lista.map((p) => (
                <tr key={p.id} className={p.activo ? "" : estilos.filaRetirada}>
                  <td>{p.nombre}</td>
                  <td className="numero">{p.gramos} g</td>
                  <td className="numero">{duracion(p.minutos)}</td>
                  <td className="numero">{duracion(p.minutos_trabajo)}</td>
                  <td><Estado activo={p.activo} /></td>
                  {acciones("/productos", p, () => setEdicion({ tipo: "producto", fila: p }))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </ConDatos>

      <div className={estilos.encabezado}>
        <h2>Materiales</h2>
        <button onClick={() => setEdicion({ tipo: "material" })}>+ Añadir material</button>
      </div>
      <ConDatos estado={materiales}>
        {(lista) => (
          <table>
            <thead>
              <tr>
                <th>Material</th>
                <th className="numero">Precio por kilo</th>
                <th>Estado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {lista.map((m) => (
                <tr key={m.id} className={m.activo ? "" : estilos.filaRetirada}>
                  <td>{m.nombre}</td>
                  <td className="numero">{euros(m.precio_kilo_cent)}</td>
                  <td><Estado activo={m.activo} /></td>
                  {acciones("/materiales", m, () => setEdicion({ tipo: "material", fila: m }))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </ConDatos>

      {edicion?.tipo === "producto" && (
        <Modal titulo={edicion.fila ? "Editar producto" : "Nuevo producto"} alCerrar={() => cerrar(false)}>
          <FormProducto producto={edicion.fila} alTerminar={cerrar} />
        </Modal>
      )}
      {edicion?.tipo === "material" && (
        <Modal titulo={edicion.fila ? "Editar material" : "Nuevo material"} alCerrar={() => cerrar(false)}>
          <FormMaterial material={edicion.fila} alTerminar={cerrar} />
        </Modal>
      )}
    </>
  );
}

// Etiqueta verde (activo) o gris (retirado del catálogo)
const Estado = ({ activo }: { activo: 0 | 1 }) => (
  <span className={activo ? estilos.activo : estilos.retirado}>{activo ? "Activo" : "Retirado"}</span>
);
