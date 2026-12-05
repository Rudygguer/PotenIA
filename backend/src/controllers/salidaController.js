const pool = require('../config/database');

// Registrar una salida y descontar stock
const registrarSalida = async (req, res) => {
    // Pedimos una conexión propia al pool: la transacción necesita usar siempre la misma
    const client = await pool.connect();
    try {
        const { id_producto, cantidad } = req.body;

        // Validar que el usuario esté en la petición (esto viene del middleware verificarToken)
        if (!req.usuario || !req.usuario.id) {
            return res.status(401).json({ mensaje: 'Usuario no autenticado correctamente' });
        }
        const id_usuario = req.usuario.id;

        // La cantidad debe ser un número entero mayor que 0 (también rechaza textos como "abc")
        const cant = Number(cantidad);
        if (!id_producto || !Number.isInteger(cant) || cant <= 0) {
            return res.status(400).json({ mensaje: 'Datos inválidos. La cantidad debe ser un número entero mayor a 0.' });
        }

        // Todo lo que sigue es una sola operación: o se hace completo o no se hace nada
        await client.query('BEGIN');

        // Restamos el stock SOLO si alcanza (stock >= cantidad). La comprobación y la resta
        // ocurren en la misma instrucción, así dos salidas al mismo tiempo no pueden dejar el stock mal.
        const actualizado = await client.query(
            `UPDATE productos
             SET stock = stock - $1, fecha_actualizacion = CURRENT_TIMESTAMP
             WHERE id_producto = $2 AND activo = true AND stock >= $1
             RETURNING stock`,
            [cant, id_producto]
        );

        // Si no se actualizó ninguna fila, averiguamos por qué para dar el mensaje correcto
        if (actualizado.rowCount === 0) {
            await client.query('ROLLBACK');
            const producto = await client.query(
                'SELECT stock FROM productos WHERE id_producto = $1 AND activo = true',
                [id_producto]
            );
            if (producto.rows.length === 0) {
                return res.status(404).json({ mensaje: 'Producto no encontrado o inactivo' });
            }
            return res.status(400).json({ mensaje: `No hay suficiente stock. Solo quedan ${producto.rows[0].stock} unidades.` });
        }

        // Guardamos el registro de la salida
        await client.query(
            'INSERT INTO salidas (id_producto, cantidad, id_usuario) VALUES ($1, $2, $3)',
            [id_producto, cant, id_usuario]
        );

        // Confirmamos: recién aquí quedan guardados los dos cambios
        await client.query('COMMIT');

        res.status(201).json({ mensaje: 'Salida registrada', nuevo_stock: actualizado.rows[0].stock });
    } catch (error) {
        // Si algo falló a mitad de camino, deshacemos todo
        await client.query('ROLLBACK').catch(() => {});
        console.error(error);
        res.status(500).json({ mensaje: 'Error al registrar la salida' });
    } finally {
        // Devolvemos la conexión al pool, pase lo que pase
        client.release();
    }
};

// Listar salidas: el almacenista ve solo las que él registró; el admin ve todas
const obtenerSalidas = async (req, res) => {
    try {
        const { id, rol } = req.usuario; // viene del token (middleware verificarToken)

        // Si no es admin, filtramos por su propio id de usuario
        const filtro = rol === 'admin' ? '' : 'WHERE s.id_usuario = $1';
        const parametros = rol === 'admin' ? [] : [id];

        const sql = `SELECT s.id_salida, s.cantidad, s.fecha_salida,
                            p.nombre AS producto, u.nombre AS usuario
                     FROM salidas s
                     JOIN productos p ON s.id_producto = p.id_producto
                     JOIN usuarios u ON s.id_usuario = u.id_usuario
                     ${filtro}
                     ORDER BY s.fecha_salida DESC
                     LIMIT 100`;

        const resultado = await pool.query(sql, parametros);
        res.json(resultado.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al obtener las salidas' });
    }
};

module.exports = { registrarSalida, obtenerSalidas };
