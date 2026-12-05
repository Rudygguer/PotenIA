const express = require('express');
const router = express.Router();
const { login, renovar } = require('../controllers/authController');
const { verificarToken } = require('../middleware/authMiddleware');

// Definimos la ruta POST /api/auth/login y le asignamos la función de arriba
router.post('/login', login);

// Renovar sesión: exige un token todavía válido
router.post('/renovar', verificarToken, renovar);

module.exports = router;
