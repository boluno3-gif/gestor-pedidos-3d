-- Migración 5: datos para calcular el beneficio real

-- Coste de cada pieza (material + máquina + mano de obra) el día que se guardó.
-- Así, si cambian los precios, el beneficio de los pedidos antiguos no cambia.
ALTER TABLE lineas_pedido ADD COLUMN coste_unidad_cent INTEGER NOT NULL DEFAULT 0 CHECK (coste_unidad_cent >= 0);

-- Las piezas que ya había se rellenan con el coste de hoy
-- (la misma fórmula que precio.ts: cada parte redondeada al céntimo)
UPDATE lineas_pedido SET coste_unidad_cent = (
  SELECT CAST(round(pr.gramos * m.precio_kilo_cent / 1000.0) AS INTEGER)
       + CAST(round(pr.minutos / 60.0 * a.maquina_hora_cent) AS INTEGER)
       + CAST(round(pr.minutos_trabajo / 60.0 * a.mano_obra_hora_cent) AS INTEGER)
  FROM productos pr, materiales m, ajustes a
  WHERE pr.id = lineas_pedido.producto_id AND m.id = lineas_pedido.material_id AND a.id = 1
);

-- Lo que me cuesta a mí enviar el pedido (envio_cent es lo que cobro al cliente).
-- En los pedidos que ya había se supone que es lo mismo que lo cobrado.
ALTER TABLE pedidos ADD COLUMN envio_coste_cent INTEGER NOT NULL DEFAULT 0 CHECK (envio_coste_cent >= 0);
UPDATE pedidos SET envio_coste_cent = envio_cent;
