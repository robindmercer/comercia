const { Router } = require('express');
const { Sequelize, QueryTypes } = require('sequelize');

require('dotenv').config();
const { DB_USER, DB_PASSWORD, DB_HOST, DB_DATABASE, DB_PORT } = process.env;

const router = Router();
const seq = new Sequelize(`postgres://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_DATABASE}`, {
  logging: false,
  native: false,
});

router.post('/', async function (req, res) {
  const { fac_id, cli_id, fecha, subtotal, iva, dhl, total, moneda, usr_id } = req.body || {};
  console.log('req.body: ', req.body);
  console.log('fac_id: ', fac_id);
  console.log('cli_id: ', cli_id);
  console.log('fecha: ', fecha);
  console.log('subtotal: ', subtotal);
  console.log('iva: ', iva);
  console.log('dhl: ', dhl);
  console.log('total: ', total);
  console.log('moneda: ', moneda);
  console.log('usr_id: ', usr_id);
  const date = typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha)
    ? new Date(`${fecha}T00:00:00.000Z`)
    : new Date(NaN);

  if (!Number.isInteger(fac_id) || fac_id <= 0 ||
      !Number.isInteger(cli_id) || cli_id <= 0 ||
      Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== fecha ||
      ![subtotal, iva, dhl, total].every(value => typeof value === 'number' && Number.isFinite(value)) ||
      ![1, 2].includes(moneda) ||
      typeof usr_id !== 'string' || !usr_id.trim()) {
    return res.status(400).send({ error: 'Los datos de la factura son inválidos o están incompletos' });
  }

  try {
    const records = await seq.query(
      `WITH updated_factura AS (
         UPDATE facturas
         SET cli_id = :cli_id, fecha = :fecha, subtotal = :subtotal, iva = :iva,
             dhl = :dhl, total = :total, moneda = :moneda
         WHERE id = :fac_id
         RETURNING id, cot_id
       ),
       updated_cotizacion AS (
         UPDATE cotizacion c
         SET fecha = :fecha
         FROM updated_factura uf
         WHERE c.id = uf.cot_id
         RETURNING c.id
       )
       SELECT uf.id
       FROM updated_factura uf
       LEFT JOIN updated_cotizacion uc ON uc.id = uf.cot_id`,
      {
        replacements: { fac_id, cli_id, fecha, subtotal, iva, dhl, total, moneda },
        type: QueryTypes.SELECT,
      }
    );

    if (records.length === 0) {
      return res.status(404).send({ error: 'No existe la factura' });
    }

    return res.send({ id: records[0].id, message: 'Factura actualizada exitosamente' });
  } catch (error) {
    console.error(error);
    return res.status(500).send({ error: 'Error al actualizar la factura' });
  }
});

module.exports = router;
