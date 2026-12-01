const pool = require('../config/database');

// 1. CREAR UN REPORTE (Almacenista)
const crearReporte = async (req, res) => {
    try {
        // El middleware de JWT debe haber guardado el usuario en req.usuario
        // Si no lo has implementado así, avísame para ajustarlo.
        const id_usuario = req.usuario.id; 
        const { id_producto, tipo_dano, descripcion, id_ubicacion } = req.body;
        
        // req.file es el archivo que subió Multer. Si no hay foto, será undefined.
        const ruta_archivo = req.file ? `/uploads/${req.file.filename}` : null;

        if (!id_producto || !tipo_dano) {
            return res.status(400).json({ mensaje: 'El producto y el tipo de daño son obligatorios' });
        }

        // Insertamos el reporte
        const sqlReporte = `INSERT INTO reporte_danos (id_usuario, id_producto, id_ubicacion, tipo_dano, descripcion) 
                            VALUES ($1, $2, $3, $4, $5) RETURNING id_reporte`;
        const nuevoReporte = await pool.query(sqlReporte, [id_usuario, id_producto, id_ubicacion || null, tipo_dano, descripcion]);
        const id_reporte = nuevoReporte.rows[0].id_reporte;

        // Si se subió foto, la guardamos en la tabla evidencias
        if (ruta_archivo) {
            await pool.query(
                `INSERT INTO evidencias (id_reporte, ruta_archivo, tipo_archivo) VALUES ($1, $2, 'foto')`,
                [id_reporte, ruta_archivo]
            );
        }

        res.status(201).json({ mensaje: 'Reporte creado con éxito', id_reporte });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al crear el reporte' });
    }
};

// 2. OBTENER REPORTES (Admin ve todos, Almacenista ve los suyos)
const obtenerReportes = async (req, res) => {
    try {
        const { rol, id } = req.usuario;
        let sql = `
            SELECT r.id_reporte, r.fecha_reporte, r.tipo_dano, r.descripcion, 
                p.nombre AS producto, u.nombre AS reportado_por, ev.ruta_archivo
            FROM reporte_danos r
            JOIN productos p ON r.id_producto = p.id_producto
            JOIN usuarios u ON r.id_usuario = u.id_usuario
            LEFT JOIN evidencias ev ON r.id_reporte = ev.id_reporte
            WHERE r.activo = true
        `;
        
        let valores = [];
        // Si es almacenista, filtramos solo sus reportes
        if (rol === 'almacenista') {
            sql += ` AND r.id_usuario = $1`;
            valores = [id];
        }

        sql += ` ORDER BY r.fecha_reporte DESC`;
        const resultado = await pool.query(sql, valores);
        res.json(resultado.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al obtener reportes' });
    }
};

module.exports = { crearReporte, obtenerReportes };