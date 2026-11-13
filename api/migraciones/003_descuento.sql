-- Descuento en % o en euros, a elegir en cada pedido.
--   descuento_tipo = 'porcentaje' -> descuento_valor es un % (0-100)
--   descuento_tipo = 'euros'      -> descuento_valor son céntimos
ALTER TABLE pedidos ADD COLUMN descuento_tipo TEXT NOT NULL DEFAULT 'porcentaje'
  CHECK (descuento_tipo IN ('porcentaje', 'euros'));
ALTER TABLE pedidos ADD COLUMN descuento_valor INTEGER NOT NULL DEFAULT 0
  CHECK (descuento_valor >= 0 AND (descuento_tipo = 'euros' OR descuento_valor <= 100));

-- Los pedidos que ya había tenían el descuento en %
UPDATE pedidos SET descuento_valor = descuento_pct;
ALTER TABLE pedidos DROP COLUMN descuento_pct;
