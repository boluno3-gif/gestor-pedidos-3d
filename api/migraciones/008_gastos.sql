-- Migración 8: gastos reales e inversión
-- Aquí se apuntan a mano los gastos que no salen solos: las bobinas ya están en
-- movimientos_filamento y lo que pago de envío en cada pedido (envio_coste_cent).
-- La inversión (impresora, AMS...) va aparte en los cálculos: no se resta de la caja del mes.
CREATE TABLE gastos (
  id           INTEGER PRIMARY KEY,
  fecha        TEXT    NOT NULL DEFAULT (date('now', 'localtime')) CHECK (fecha IS date(fecha)),
  categoria    TEXT    NOT NULL
               CHECK (categoria IN ('embalaje', 'luz', 'comisiones', 'recambios', 'otros', 'inversion')),
  concepto     TEXT    NOT NULL CHECK (trim(concepto) <> ''),
  importe_cent INTEGER NOT NULL CHECK (importe_cent > 0)
) STRICT;
