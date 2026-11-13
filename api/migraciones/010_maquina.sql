-- Migración 10: el coste de la máquina por hora se calcula con tres datos, como en mi hoja:
--   coste por hora = luz (céntimos/kWh) × consumo (kW) + amortización y mantenimiento (céntimos/hora)
-- maquina_hora_cent se queda, pero ya no se escribe a mano: lo calcula la API al guardar.
ALTER TABLE ajustes ADD COLUMN luz_kwh_cent INTEGER NOT NULL DEFAULT 28 CHECK (luz_kwh_cent >= 0); -- 0,28 €/kWh
ALTER TABLE ajustes ADD COLUMN consumo_w INTEGER NOT NULL DEFAULT 105 CHECK (consumo_w >= 0); -- P1S con PLA: unos 105 W
ALTER TABLE ajustes ADD COLUMN amortizacion_hora_cent INTEGER NOT NULL DEFAULT 0 CHECK (amortizacion_hora_cent >= 0);

-- Lo que no es luz en el coste de ahora pasa a ser amortización, para que el coste por hora no cambie
-- (0,19 €/h − 0,03 €/h de luz = 0,16 €/h)
UPDATE ajustes SET amortizacion_hora_cent =
  max(maquina_hora_cent - CAST(round(luz_kwh_cent * consumo_w / 1000.0) AS INTEGER), 0);
