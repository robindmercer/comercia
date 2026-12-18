//****************/
// Canal 
//****************/
const { Router, response } = require('express');
const router = Router();

require('dotenv').config();
const { Sequelize, QueryTypes } = require('sequelize');
const { DB_USER, DB_PASSWORD, DB_HOST, DB_DATABASE, DB_PORT } = process.env;

const seq = new Sequelize(`postgres://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_DATABASE}`, {
  logging: false,
  native: false,
});

// Obtener todos los canales
router.get('/', async function (req, res, next) {
  try {
    const sql = 'SELECT canal.*,t.descripcion as descrip FROM canal join canaltab t on t.id = canal.codcanal WHERE canal.cod_status > 0 ORDER BY fecha DESC';
    const records = await seq.query(sql, {
      type: QueryTypes.SELECT
    });
    res.send(records);
  } catch (error) {
    console.log(error);
    res.status(500).send({ error: error.message });
  }
});

// Obtener un canal específico por ID
router.get('/id/:id', async function (req, res, next) {
  try {
    const { id } = req.params;
    const sql = `SELECT canal.*,t.descripcion as descrip FROM canal join canaltab t on t.id = canal.codcanal WHERE canal.id = ${id} AND canal.cod_status > 0`;
    const records = await seq.query(sql, {
      type: QueryTypes.SELECT
    });
    res.send(records);
  } catch (error) {
    console.log(error);
    res.status(500).send({ error: error.message });
  }
});

// Crear un nuevo canal
router.post('/', async function (req, res, next) {
  try {
    const { fecha, codcanal, cat_id, presupuesto, cod_status } = req.body;
    const sql = `INSERT INTO canal (fecha, codcanal, cat_id, presupuesto, cod_status)
                 VALUES ('${fecha}', '${codcanal}', :cat_id, ${presupuesto}, ${cod_status})
                 RETURNING id`;
    const result = await seq.query(sql, {
      type: QueryTypes.INSERT,
      replacements: { cat_id: cat_id === undefined ? null : cat_id },
    });
    res.send({ id: result[0][0]?.id || result[0]?.id, message: 'Canal creado exitosamente' });
  } catch (error) {
    console.log(error);
    res.status(500).send({ error: error.message });
  }
});

// Actualizar un canal
router.put('/id/:id', async function (req, res, next) {
  try {
    const { id } = req.params;
    const { fecha, codcanal, cat_id, presupuesto, cod_status } = req.body;
    let sql = 'UPDATE canal SET ';
    const updates = [];
    const replacements = {};
    
    if (fecha) updates.push(`fecha = '${fecha}'`);
    if (codcanal) updates.push(`codcanal = '${codcanal}'`);
    if (cat_id !== undefined) {
      updates.push('cat_id = :cat_id');
      replacements.cat_id = cat_id;
    }
    if (presupuesto) updates.push(`presupuesto = ${presupuesto}`);
    if (cod_status !== undefined) updates.push(`cod_status = ${cod_status}`);
    
    sql += updates.join(', ') + ` WHERE id = ${id}`;
    await seq.query(sql, { replacements });
    res.send({ message: 'Canal actualizado exitosamente' });
  } catch (error) {
    console.log(error);
    res.status(500).send({ error: error.message });
  }
});

// Eliminar un canal (cambiar estado)
router.delete('/id/:id', async function (req, res, next) {
  try {
    const { id } = req.params;
    const sql = `delete from canal WHERE id = ${id}`;
    await seq.query(sql);
    res.send({ message: 'Canal eliminado exitosamente' });
  } catch (error) {
    console.log(error);
    res.status(500).send({ error: error.message });
  }
});

module.exports = router;
