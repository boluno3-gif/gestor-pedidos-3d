-- Migración 2: datos para calcular el precio

-- Minutos de mi trabajo por pieza (preparar, quitar de la cama, quitar soportes...)
ALTER TABLE productos ADD COLUMN minutos_trabajo INTEGER NOT NULL DEFAULT 0 CHECK (minutos_trabajo >= 0);

-- Valores del cálculo del precio. Solo tiene una fila (id = 1).
CREATE TABLE ajustes (
  id                  INTEGER PRIMARY KEY CHECK (id = 1),
  maquina_hora_cent   INTEGER NOT NULL CHECK (maquina_hora_cent >= 0),   -- luz + amortización + mantenimiento
  mano_obra_hora_cent INTEGER NOT NULL CHECK (mano_obra_hora_cent >= 0),
  margen_pct          INTEGER NOT NULL CHECK (margen_pct >= 0)           -- sobre el coste total
) STRICT;

-- Valores iniciales: máquina 0,21 €/h (P1S), mano de obra 10 €/h, margen 40 %
INSERT INTO ajustes (id, maquina_hora_cent, mano_obra_hora_cent, margen_pct) VALUES (1, 21, 1000, 40);
