import { Navigate, NavLink, Route, Routes } from "react-router";
import estilos from "./App.module.css";
import Ajustes from "./paginas/ajustes/Ajustes";
import Catalogo from "./paginas/catalogo/Catalogo";
import Cola from "./paginas/cola/Cola";
import Gastos from "./paginas/gastos/Gastos";
import Panel from "./paginas/panel/Panel";
import FormPedido from "./paginas/pedidos/FormPedido";
import Pedidos from "./paginas/pedidos/Pedidos";
import Stock from "./paginas/stock/Stock";

// Menú: dirección y texto de cada pantalla
const MENU = [
  { ruta: "/pedidos", texto: "Pedidos" },
  { ruta: "/pedidos/nuevo", texto: "Nuevo pedido" },
  { ruta: "/cola", texto: "Cola de impresión" },
  { ruta: "/stock", texto: "Filamento" },
  { ruta: "/catalogo", texto: "Catálogo" },
  { ruta: "/gastos", texto: "Gastos" },
  { ruta: "/panel", texto: "Resumen del mes" },
  { ruta: "/ajustes", texto: "Ajustes" },
];

// Para direcciones que no existen
const NoEncontrada = () => <p className="aviso">Esta página no existe. Elige una opción del menú.</p>;

export default function App() {
  return (
    <>
      <header className={estilos.cabecera}>
        <span className={estilos.marca}>Gestor de pedidos 3D</span>
        <nav className={estilos.menu}>
          {MENU.map(({ ruta, texto }) => (
            // NavLink marca como activo el enlace de la pantalla actual; "end" evita que
            // /pedidos quede marcado también cuando estás en /pedidos/nuevo
            <NavLink key={ruta} to={ruta} end className={({ isActive }) => (isActive ? estilos.activo : "")}>
              {texto}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className={estilos.contenido}>
        <Routes>
          <Route path="/" element={<Navigate to="/pedidos" replace />} />
          <Route path="/pedidos" element={<Pedidos />} />
          <Route path="/pedidos/nuevo" element={<FormPedido />} />
          <Route path="/pedidos/:id/editar" element={<FormPedido />} />
          <Route path="/cola" element={<Cola />} />
          <Route path="/stock" element={<Stock />} />
          <Route path="/catalogo" element={<Catalogo />} />
          <Route path="/gastos" element={<Gastos />} />
          <Route path="/panel" element={<Panel />} />
          <Route path="/ajustes" element={<Ajustes />} />
          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </main>
    </>
  );
}
