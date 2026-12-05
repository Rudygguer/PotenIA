const express = require('express');
const router = express.Router();
const { registrarSalida } = require('../controllers/salidaController');
const verificarToken = require('../middleware/authMiddleware'); // Asegúrate de que esta sea la ruta a tu middleware

router.post('/', verificarToken, registrarSalida);

module.exports = router;