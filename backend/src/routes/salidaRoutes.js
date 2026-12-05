const express = require('express');
const router = express.Router();
const { registrarSalida, obtenerSalidas } = require('../controllers/salidaController');

// [CAMBIO] Ponle las llaves al verificarToken
const { verificarToken } = require('../middleware/authMiddleware');

router.get('/', verificarToken, obtenerSalidas);     // GET  /api/salidas  (historial de salidas)
router.post('/', verificarToken, registrarSalida);   // POST /api/salidas  (registrar una salida)

module.exports = router;
