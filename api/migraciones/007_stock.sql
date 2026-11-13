-- Migración 7: stock de filamento
-- Aquí se apuntan las compras de bobinas y los ajustes a mano (fallos, pruebas, recuentos).
-- Lo gastado en pedidos no se apunta: se calcula con los pedidos ya impresos.
CREATE TABLE movimientos_filamento (
  id          INTEGER PRIMARY KEY,
  fecha       TEXT    NOT NULL DEFAULT (date('now', 'localtime')) CHECK (fecha IS date(fecha)),
  tipo        TEXT    NOT NULL CHECK (tipo IN ('compra', 'ajuste')),
  material_id INTEGER NOT NULL REFERENCES materiales (id) ON DELETE RESTRICT,
  color       TEXT    NOT NULL CHECK (trim(color) <> ''),
  gramos      INTEGER NOT NULL CHECK (gramos <> 0), -- negativo = se quita (solo en ajustes)
  precio_cent INTEGER CHECK (precio_cent >= 0),    -- lo que costó (solo en compras)
  nota        TEXT,
  -- Una compra suma gramos y tiene precio; un ajuste no tiene precio
  CHECK ((tipo = 'compra' AND gramos > 0 AND precio_cent IS NOT NULL) OR (tipo = 'ajuste' AND precio_cent IS NULL))
) STRICT;

-- Avisar si, después de la cola, quedarían menos gramos que esto
ALTER TABLE ajustes ADD COLUMN stock_minimo_g INTEGER NOT NULL DEFAULT 250 CHECK (stock_minimo_g >= 0);

-- Solo restan del stock los pedidos de esta fecha en adelante: los anteriores
-- gastaron bobinas que ya no están. Empieza el día en que se aplica esta migración.
ALTER TABLE ajustes ADD COLUMN stock_desde TEXT NOT NULL DEFAULT '2000-01-01' CHECK (stock_desde IS date(stock_desde));
UPDATE ajustes SET stock_desde = date('now', 'localtime');
