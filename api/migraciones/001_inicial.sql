-- Migración 1: tablas iniciales
-- Dinero en céntimos (_cent), tiempos en minutos, fechas como texto 'AAAA-MM-DD'.
-- STRICT: SQLite rechaza datos del tipo equivocado (por ejemplo, texto en un INTEGER).

CREATE TABLE materiales (
  id               INTEGER PRIMARY KEY,
  nombre           TEXT    NOT NULL UNIQUE CHECK (trim(nombre) <> ''),
  precio_kilo_cent INTEGER NOT NULL CHECK (precio_kilo_cent >= 0),
  activo           INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1))
) STRICT;

CREATE TABLE productos (
  id      INTEGER PRIMARY KEY,
  nombre  TEXT    NOT NULL UNIQUE CHECK (trim(nombre) <> ''),
  gramos  INTEGER NOT NULL CHECK (gramos > 0),
  minutos INTEGER NOT NULL CHECK (minutos > 0),
  activo  INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1))
) STRICT;

CREATE TABLE clientes (
  id       INTEGER PRIMARY KEY,
  nombre   TEXT NOT NULL CHECK (trim(nombre) <> ''),
  email    TEXT,
  telefono TEXT,
  usuario  TEXT, -- usuario de Etsy o Instagram
  origen   TEXT NOT NULL CHECK (origen IN ('etsy', 'instagram', 'persona'))
) STRICT;

CREATE TABLE pedidos (
  id            INTEGER PRIMARY KEY,
  cliente_id    INTEGER NOT NULL REFERENCES clientes (id) ON DELETE RESTRICT,
  -- "x IS date(x)" solo es cierto si x es una fecha válida 'AAAA-MM-DD'
  fecha         TEXT    NOT NULL DEFAULT (date('now', 'localtime')) CHECK (fecha IS date(fecha)),
  fecha_entrega TEXT    CHECK (fecha_entrega IS date(fecha_entrega) AND fecha_entrega >= fecha),
  estado        TEXT    NOT NULL DEFAULT 'pendiente'
                CHECK (estado IN ('pendiente', 'imprimiendo', 'acabado', 'enviado', 'entregado')),
  envio_cent    INTEGER NOT NULL DEFAULT 0 CHECK (envio_cent >= 0),
  descuento_pct INTEGER NOT NULL DEFAULT 0 CHECK (descuento_pct BETWEEN 0 AND 100),
  notas         TEXT
) STRICT;

CREATE TABLE lineas_pedido (
  id                 INTEGER PRIMARY KEY,
  pedido_id          INTEGER NOT NULL REFERENCES pedidos (id) ON DELETE RESTRICT,
  producto_id        INTEGER NOT NULL REFERENCES productos (id) ON DELETE RESTRICT,
  material_id        INTEGER NOT NULL REFERENCES materiales (id) ON DELETE RESTRICT,
  color              TEXT    NOT NULL CHECK (trim(color) <> ''),
  cantidad           INTEGER NOT NULL CHECK (cantidad > 0),
  precio_unidad_cent INTEGER NOT NULL CHECK (precio_unidad_cent >= 0)
) STRICT;
