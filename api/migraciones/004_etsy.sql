-- Migración 4: datos para importar los pedidos de Etsy
-- (el permiso de Etsy no va aquí: se guarda aparte, en data/etsy.json)

-- Número del pedido en Etsy ("receipt"), para no importar el mismo dos veces.
-- Vacío en los pedidos de Instagram y en persona.
ALTER TABLE pedidos ADD COLUMN etsy_pedido_id INTEGER;

-- Número del comprador en Etsy, para reconocerlo si vuelve a comprar
ALTER TABLE clientes ADD COLUMN etsy_comprador_id INTEGER;

-- SQLite no deja añadir UNIQUE con ALTER TABLE, así que se hace con un índice.
-- Los valores vacíos (NULL) no cuentan como repetidos.
CREATE UNIQUE INDEX pedidos_etsy ON pedidos (etsy_pedido_id);
CREATE UNIQUE INDEX clientes_etsy ON clientes (etsy_comprador_id);

-- Cada anuncio de Etsy es siempre el mismo producto, material y color
CREATE TABLE anuncios_etsy (
  anuncio_id  INTEGER PRIMARY KEY, -- número del anuncio en Etsy ("listing_id")
  titulo      TEXT    NOT NULL CHECK (trim(titulo) <> ''),
  producto_id INTEGER NOT NULL REFERENCES productos (id) ON DELETE RESTRICT,
  material_id INTEGER NOT NULL REFERENCES materiales (id) ON DELETE RESTRICT,
  color       TEXT    NOT NULL CHECK (trim(color) <> '')
) STRICT;
