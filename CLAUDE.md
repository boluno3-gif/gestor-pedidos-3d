Vamos a construir "gestor-pedidos-3d": una aplicación para gestionar los pedidos de mi tienda de impresión 3D, que vendo por Etsy, Instagram y en persona. Es un proyecto real que quiero usar, y también es para aprender en mis prácticas de DAM.

## Cómo quiero que trabajes
- Soy principiante. Explícame cada paso de forma clara y sencilla, en español, antes o después de hacerlo.
- Ve paso a paso: haz una parte, explícamela, y espera a que la pruebe antes de seguir.
- Código lo más limpio y ordenado posible: sin cosas innecesarias ni repetidas, agrupando lo que se pueda, con comentarios cortos en español.
- En las decisiones de diseño o de criterio, explícame las opciones con sus ventajas e inconvenientes y déjame decidir a mí. No decidas por mí.

## Tecnología
- API (carpeta `api/`, ya existe el esqueleto): Node.js 24, Express 5 y TypeScript en modo strict (NodeNext), con tsx para desarrollo. Ya funciona `GET /salud`.
- Patrón de diseño Facade: las rutas de Express solo llaman a una fachada por cada área (por ejemplo `PedidosFacade`, `ProductosFacade`), y la fachada coordina por dentro la validación, el acceso a datos y los cálculos. Las rutas tienen que quedar cortas.
- Base de datos: SQLite en local, en un archivo dentro de `api/data/` (que no se sube a Git). Prefiero el módulo `node:sqlite` que trae Node, para no instalar nada más.
- Frontend (carpeta `web/`, más adelante): React con TypeScript.
- Por ahora todo funciona solo en mi ordenador. Más adelante quizá lo suba a internet.

## Datos
- Materiales: nombre (PLA, PETG, resina…) y precio por kilo.
- Productos: piezas de mi catálogo, con los gramos de material y las horas de impresión.
- Clientes: nombre, contacto y origen (Etsy, Instagram o en persona).
- Pedidos: cliente, fecha, fecha de entrega, estado (pendiente → imprimiendo → acabado → enviado → entregado), total y notas.
- Líneas de pedido: cada pieza del pedido, con producto, material, color, cantidad y precio por unidad.
- Usa claves foráneas con PRAGMA foreign_keys = ON, reglas CHECK y el dinero en céntimos (enteros).

## Precio
La fachada de pedidos calcula el precio de cada línea: material (gramos × precio por gramo) + máquina (horas × coste por hora) + mano de obra + margen. Antes de programarlo, pregúntame mis valores y cómo calculo yo el precio.

## Orden de trabajo
1. Inicializar Git en la carpeta del proyecto, con un .gitignore adecuado.
2. Base de datos: crear las tablas.
3. Materiales y productos: fachadas y rutas CRUD, con validación y gestión de errores.
4. Clientes.
5. Pedidos con su fachada y el cálculo del precio.
6. Frontend en React: catálogo, lista de pedidos con estados, nuevo pedido y panel con el resumen del mes.

Empieza por el paso 1. Antes de escribir código, revisa lo que ya hay en `api/` y dime si cambiarías algo.
