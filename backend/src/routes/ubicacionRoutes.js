const express = require('express');
const router = express.Router();
const {
    obtenerUbicaciones, obtenerUbicacionesResumen, crearUbicacion,
    actualizarUbicacion, eliminarUbicacion, reactivarUbicacion
} = require('../controllers/ubicacionController');

// Método + dirección → función que responde.
// Todas empiezan por /api/ubicaciones (lo define server.js).
// El token y el permiso por rol ya los revisa server.js, aquí no hace falta nada de seguridad.
router.get('/', obtenerUbicaciones);                  // GET    /api/ubicaciones           (lista para el desplegable de productos)
router.get('/resumen', obtenerUbicacionesResumen);    // GET    /api/ubicaciones/resumen   (lista con total de productos y stock)
router.post('/', crearUbicacion);                     // POST   /api/ubicaciones
router.put('/reactivar/:id', reactivarUbicacion);     // PUT    /api/ubicaciones/reactivar/5   (va ANTES de /:id)
router.put('/:id', actualizarUbicacion);              // PUT    /api/ubicaciones/5
router.delete('/:id', eliminarUbicacion);            // DELETE /api/ubicaciones/5

module.exports = router;