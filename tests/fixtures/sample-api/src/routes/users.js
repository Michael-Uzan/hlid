const express = require('express');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const config = require('../config');

const router = express.Router();
const db = new Pool({ connectionString: config.databaseUrl });

router.get('/:id', async (req, res) => {
  const result = await db.query(`SELECT * FROM users WHERE id = ${req.params.id}`);
  res.json(result.rows[0]);
});

router.post('/', async (req, res) => {
  const { name, email, role } = req.body;
  await db.query('INSERT INTO users (name, email, role) VALUES ($1, $2, $3)', [name, email, role]);
  res.status(201).end();
});

router.post('/login', (req, res) => {
  const token = jwt.sign({ email: req.body.email }, config.jwtSecret);
  res.json({ token });
});

module.exports = router;
