-- Migración 6: horas que imprimo al día, para estimar cuándo acabo cada pedido de la cola
ALTER TABLE ajustes ADD COLUMN horas_impresion_dia INTEGER NOT NULL DEFAULT 22
  CHECK (horas_impresion_dia BETWEEN 1 AND 24);
