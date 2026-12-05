// 1. Importamos las librerías necesarias
const express = require('express');
const cors = require('cors');
require('dotenv').config();

// 2. Importamos nuestro archivo de base de datos y las rutas
const pool = require('./src/config/database'); 
const authRoutes = require('./src/routes/authRoutes');
const usuarioRoutes = require('./src/routes/usuarioRoutes');
const dashboardRoutes = require('./src/routes/dashboardRoutes');
const productoRoutes = require('./src/routes/productoRoutes');
const proveedorRoutes = require('./src/routes/proveedorRoutes');
const ubicacionRoutes = require('./src/routes/ubicacionRoutes');
const { verificarToken, verificarPermisos } = require('./src/middleware/authMiddleware');
const reporteRoutes = require('./src/routes/reporteRoutes');
const salidaRoutes = require('./src/routes/salidaRoutes');
const iaRoutes = require('./src/routes/iaRoutes');

// 3. Inicializamos Express (crea la aplicación)
const app = express();
const PORT = process.env.PORT || 3000; // Usa el puerto del .env o el 3000 por defecto

// 4. MIDDLEWARES (Filtros que procesan las peticiones antes de llegar a las rutas)
app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json()); // Permite que Node entienda los datos en formato JSON que envía React
app.use('/uploads', express.static('uploads'));

// 5. RUTAS (Las puertas de entrada a nuestra API)
// Le decimos: "Cualquier petición que empiece con /api/auth, mándala a authRoutes"
app.use('/api/auth', authRoutes);                 // público: aquí se consigue el token
app.get('/api/health', (req, res) => {res.json({ status: 'OK', message: 'API de PotenIA funcionando' });});   // público (muévelo aquí, antes del filtro)
app.use('/api', verificarToken, verificarPermisos); // desde aquí, TODO exige token y permiso
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/productos', productoRoutes);
app.use('/api/proveedores', proveedorRoutes);
app.use('/api/ubicaciones', ubicacionRoutes);
app.use('/api/reportes', reporteRoutes);
app.use('/api/salidas', salidaRoutes);
app.use('/api/ia', iaRoutes);


// 6. Encendemos el servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});