const pool = require('../config/database');

// Registrar una salida y descontar stock
const registrarSalida = async (req, res) => {
    try {
        const { id_producto, cantidad } = req.body;
        
        // Validar que el usuario esté en la petición (esto viene del middleware)
        if (!req.usuario || !req.usuario.id) {
            return res.status(401).json({ mensaje: 'Usuario no autenticado correctamente' });
        }
        const id_usuario = req.usuario.id; 

        if (!id_producto || !cantidad || cantidad <= 0) {
            return res.status(400).json({ mensaje: 'Datos inválidos. La cantidad debe ser mayor a 0.' });
        }

        // Verificar stock actual
        const productoDB = await pool.query('SELECT stock, nombre FROM productos WHERE id_producto = $1 AND activo = true', [id_producto]);
        if (productoDB.rows.length === 0) {
            return res.status(404).json({ mensaje: 'Producto no encontrado o inactivo' });
        }

        const stockActual = productoDB.rows[0].stock;
        if (cantidad > stockActual) {
            return res.status(400).json({ mensaje: `No hay suficiente stock. Solo quedan ${stockActual} unidades.` });
        }

        // Insertar salida
        const sqlSalida = `INSERT INTO salidas (id_producto, cantidad, id_usuario) VALUES ($1, $2, $3) RETURNING *`;
        await pool.query(sqlSalida, [id_producto, cantidad, id_usuario]);

        // Actualizar stock
        const nuevoStock = stockActual - cantidad;
        await pool.query('UPDATE productos SET stock = $1, fecha_actualizacion = CURRENT_TIMESTAMP WHERE id_producto = $2', [nuevoStock, id_producto]);

        res.status(201).json({ mensaje: 'Salida registrada', nuevo_stock: nuevoStock });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al registrar la salida' });
    }
};

module.exports = { registrarSalida };