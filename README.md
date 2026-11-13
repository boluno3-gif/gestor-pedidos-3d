# gestor-pedidos-3d

Aplicación para gestionar los pedidos de mi tienda de impresión 3D, que vendo por Etsy, Instagram y en persona.
Es un proyecto real que uso en la tienda y también un proyecto de mis prácticas de DAM.

Funciona en local: una API en Node.js con una base de datos SQLite, y una web en React que se abre en el navegador.

## Qué hace

- **Catálogo**: materiales (PLA, PETG…) con su precio por kilo, y productos con sus gramos y horas de impresión.
- **Pedidos**: cliente, piezas (producto, material, color, cantidad), fechas, envío, descuento en % o en € y notas.
  Estados: pendiente → imprimiendo → acabado → enviado → entregado.
- **Precio sugerido** de cada pieza: material + máquina + mano de obra + margen.
- **Beneficio** de cada pedido, con el coste de cada pieza guardado el día en que se pidió.
- **Cola de impresión**: lo que queda por imprimir, por fecha de entrega, con el día estimado de fin y aviso si no llega.
- **Avisos de entrega** en la lista de pedidos: naranja una semana antes y rojo si va tarde.
- **Stock de filamento** por material y color: compras, ajustes y lo gastado, con aviso si no llega para la cola.
- **Gastos e inversión**: gastos por categoría, caja real del mes y cuánto llevo recuperado de la inversión.
- **Resumen del mes**: ingresos, beneficio, pedidos por estado, ventas por origen y productos más vendidos.
- **Copias de seguridad** automáticas de la base de datos, una al día.

## Tecnologías

| Parte | Tecnología |
|---|---|
| API (`api/`) | Node.js 24, Express 5, TypeScript (strict, NodeNext), tsx, Zod |
| Base de datos | SQLite con `node:sqlite`, que viene con Node |
| Web (`web/`) | React 19, TypeScript, React Router, Vite |
| Tests | `node:test`, que viene con Node |

### Diseño de la API: patrón Facade

Cada área (materiales, productos, clientes, pedidos, stock, gastos…) tiene una **fachada**. Las rutas de Express
son cortas: solo llaman a la fachada, y es la fachada la que coordina por dentro la validación (Zod), el acceso a
datos (repositorio con SQL) y los cálculos.

```
ruta de Express  →  fachada  →  validación (Zod)
                             →  repositorio (SQL)
                             →  cálculos (precio, totales…)
```

Las áreas que son un CRUD normal reutilizan una fachada genérica (`api/src/comun/FachadaCrud.ts`).

### Base de datos

- Archivo `api/data/tienda.db`. No se sube a Git.
- Los cambios de la base de datos son **migraciones** numeradas en `api/migraciones/`. Al arrancar, la API aplica
  solas las que falten. La versión se guarda en la propia base de datos (`PRAGMA user_version`).
- Claves foráneas (`PRAGMA foreign_keys = ON`), reglas `CHECK`, tablas `STRICT` y el dinero en céntimos (enteros).

## Instalación

Hace falta **Node.js 24** o más nuevo.

```
git clone <dirección del repositorio>
cd gestor-pedidos-3d
cd api && npm install
cd ../web && npm install
```

### Configuración (opcional)

Copia `api/.env.example` como `api/.env` y rellena:

- `CARPETA_COPIAS`: carpeta donde se guardan las copias de seguridad, mejor una sincronizada con la nube.
  Si no se indica, la API funciona igual, pero no hace copias.

El archivo `.env` no se sube a Git.

## Arrancar la aplicación

Hacen falta **dos terminales**:

```
# Terminal 1: la API (http://localhost:3000)
cd api
npm run dev

# Terminal 2: la web (http://localhost:5173)
cd web
npm run dev
```

Y abre **http://localhost:5173** en el navegador. La web reenvía a la API todo lo que empieza por `/api`
(proxy de Vite), así que no hay problemas de CORS.

## Tests

```
cd api
npm test
```

Hay 24 tests en `api/test/`, repartidos en un archivo por área: cálculos, pedidos, cola, stock y caja. Cada archivo se
ejecuta con su propia base de datos **en memoria** (`BD_ARCHIVO=:memory:`), así que los tests no tocan los
datos reales.

## Scripts

| Dónde | Comando | Qué hace |
|---|---|---|
| `api/` | `npm run dev` | Arranca la API y la reinicia al guardar cambios |
| `api/` | `npm test` | Ejecuta los tests |
| `api/` | `npm run typecheck` | Revisa los tipos de TypeScript |
| `api/` | `npm run build` y `npm start` | Compila a `dist/` y ejecuta la versión compilada |
| `web/` | `npm run dev` | Arranca la web |
| `web/` | `npm run build` | Revisa los tipos y prepara la web para producción |
| raíz | `python -I scripts/importar_numbers.py <archivo.numbers>` | Importa los gastos y las ventas de mi antigua hoja de Numbers (en Mac, `python3`) |

Las peticiones de ejemplo para probar la API a mano están en `api/peticiones/`, para la extensión REST Client de VS Code.

## Estructura

```
gestor-pedidos-3d/
  api/
    migraciones/     cambios de la base de datos, numerados
    peticiones/      pruebas a mano de la API (.http)
    src/
      app.ts         la aplicación Express con todas las rutas
      index.ts       arranca la API y hace la copia de seguridad del día
      db/            conexión, migraciones y copias de seguridad
      comun/         piezas compartidas: errores, validación, repositorio y fachada genéricos
      materiales/ productos/ clientes/ ajustes/
      pedidos/       pedidos, precio, totales, resumen del mes y cola de impresión
      stock/         stock de filamento
      gastos/        gastos y caja real
    test/            tests automáticos
  web/
    src/
      paginas/       una carpeta por pantalla
      componentes/   piezas reutilizables (formularios, ventanas, avisos…)
  scripts/           importar la hoja de Numbers
```

## Pendiente

- **Importar los pedidos de Etsy** con la API oficial (Open API v3, OAuth 2.0 con PKCE). La base de datos ya está
  preparada; falta que Etsy apruebe la app.
- Pantalla de clientes y arrancar la aplicación con un doble clic.
