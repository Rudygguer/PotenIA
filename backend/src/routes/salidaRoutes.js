const express = require('express');
const router = express.Router();
const { registrarSalida } = require('../controllers/salidaController');

// [CAMBIO] Ponle las llaves al verificarToken
const { verificarToken } = require('../middleware/authMiddleware'); 

router.post('/', verificarToken, registrarSalida);

module.exports = router;