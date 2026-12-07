const pool = require('../config/database'); // Traemos la conexión a PostgreSQL
const bcrypt = require('bcryptjs');
const jsonwebtoken = require('jsonwebtoken');

// Duración de la sesión (el token vence a la hora)
const DURACION_TOKEN = '6m'; // TEMPORAL para capturas: volver a '1h'
// Función para el Login
const login = async (req, res) => {
    try {
        // 1. Recibimos los datos que envía React (req.body)
        const { numero_empleado, password } = req.body;

        // 2. Hacemos la consulta a PostgreSQL (SQL)
        // El $1 significa "reemplaza esto por el primer dato que te di", evita hackeos.
        const query = 'SELECT * FROM usuarios WHERE numero_empleado = $1';
        const resultado = await pool.query(query, [numero_empleado]);

        // 3. Verificamos si el usuario existe
        if (resultado.rows.length === 0) {
            return res.status(401).json({ mensaje: 'Usuario y/o contraseña incorrectos' });
        }

        const usuarioDB = resultado.rows[0];

        // 4. Verificamos si el usuario está activo
        if (!usuarioDB.activo) {
            // 403 significa "Prohibido" (el usuario existe, pero no tiene permiso)
            return res.status(403).json({ mensaje: 'Tu usuario está desactivado. Por favor, contacta al administrador.' });
        }

        // 5. Verificamos la contraseña usando bcrypt (compara el texto plano con el hash encriptado)
        const passwordValida = await bcrypt.compare(password, usuarioDB.password);
        
        if (!passwordValida) {
            return res.status(401).json({ mensaje: 'Usuario y/o contraseña incorrectos' });
        }

        // 5.1 Creamos el token con los datos que el backend necesitará después
        const token = jsonwebtoken.sign(
            { id: usuarioDB.id_usuario, rol: usuarioDB.rol }, // 1. qué guarda el token
                process.env.JWT_SECRET,                            // 2. con qué clave se firma
                    { expiresIn: DURACION_TOKEN }                      // 3. cuánto dura
);

        // 6. Si todo está bien, respondemos con éxito
        res.json({
            mensaje: 'Login exitoso',
            token: token,
            usuario: {
                id: usuarioDB.id_usuario,
                nombre: usuarioDB.nombre,
                numero_empleado: usuarioDB.numero_empleado,
                rol: usuarioDB.rol,
                avatar: usuarioDB.avatar 
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error en el servidor' });
    }
};

// Renovar sesión: el usuario aún tiene un token válido y pide uno nuevo
const renovar = async (req, res) => {
    try {
        const resultado = await pool.query('SELECT id_usuario, rol, activo FROM usuarios WHERE id_usuario = $1', [req.usuario.id]);
        const usuarioDB = resultado.rows[0];

        // Si lo desactivaron mientras tanto, no se renueva
        if (!usuarioDB || !usuarioDB.activo) {
            return res.status(401).json({ mensaje: 'Tu usuario ya no está activo' });
        }

        const token = jsonwebtoken.sign(
            { id: usuarioDB.id_usuario, rol: usuarioDB.rol },
            process.env.JWT_SECRET,
            { expiresIn: DURACION_TOKEN }
        );
        res.json({ token });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error en el servidor' });
    }
};

module.exports = { login, renovar };