const express = require('express');
const router = express.Router();
const upload = require('../config/multerConfig');
const { crearReporte, obtenerReportes } = require('../controllers/reporteController');

// upload.single('foto') le dice a Multer que espere un archivo con el nombre 'foto'
router.post('/', upload.single('foto'), crearReporte);
router.get('/', obtenerReportes);

module.exports = router;