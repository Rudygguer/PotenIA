const express = require('express');
const router = express.Router();
const { obtenerMetricas } = require('../controllers/dashboardController');

// Ruta: GET /api/dashboard
router.get('/', obtenerMetricas);

module.exports = router;