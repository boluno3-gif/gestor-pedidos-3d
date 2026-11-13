-- Migración 9: dos categorías de gastos nuevas, "software" y "marketing"
-- SQLite no deja cambiar un CHECK: se crea la tabla de nuevo, se copian los datos y se cambia el nombre.
CREATE TABLE gastos_nueva (
  id           INTEGER PRIMARY KEY,
  fecha        TEXT    NOT NULL DEFAULT (date('now', 'localtime')) CHECK (fecha IS date(fecha)),
  categoria    TEXT    NOT NULL CHECK (categoria IN
               ('embalaje', 'luz', 'comisiones', 'recambios', 'software', 'marketing', 'otros', 'inversion')),
  concepto     TEXT    NOT NULL CHECK (trim(concepto) <> ''),
  importe_cent INTEGER NOT NULL CHECK (importe_cent > 0)
) STRICT;

INSERT INTO gastos_nueva SELECT * FROM gastos;
DROP TABLE gastos;
ALTER TABLE gastos_nueva RENAME TO gastos;
