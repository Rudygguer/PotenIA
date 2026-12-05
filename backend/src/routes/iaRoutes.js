const express = require('express');
const router = express.Router();
const { generarInforme } = require('../controllers/informeController');

// Ruta: POST /api/ia  (genera el informe con IA)
// El token y el permiso por rol ya los revisa server.js
router.post('/', generarInforme);

module.exports = router;
