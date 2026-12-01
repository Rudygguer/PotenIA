const pool = require('../config/database');

// Obtener todas las métricas para el dashboard
const obtenerMetricas = async (req, res) => {
    try {
        // 1. Contar el total de usuarios activos
        const usuarios = await pool.query('SELECT COUNT(*)::int AS total FROM usuarios WHERE activo = true');
        
        // 2. Contar el total de productos activos
        const productos = await pool.query('SELECT COUNT(*)::int AS total FROM productos WHERE activo = true');
        
        // 3. Contar el total de reportes de daños (cuando crees la tabla reporte_danos, esto funcionará)
        // Como aún no has creado el CRUD de reportes, esto puede dar error si la tabla está vacía.
        // Lo dejamos preparado para cuando la tengas.
        const reportes = await pool.query('SELECT COUNT(*)::int AS total FROM reporte_danos WHERE activo = true');

        // 4. Agrupar los daños por tipo (usando la columna tipo_dano)
        // Esto devolverá algo como: [{ tipo_dano: 'humedad', cantidad: 3 }, { tipo_dano: 'caidas', cantidad: 1 }]
        const dañosPorTipo = await pool.query(`
            SELECT tipo_dano, COUNT(*)::int AS cantidad 
            FROM reporte_danos 
            WHERE activo = true 
            GROUP BY tipo_dano 
            ORDER BY cantidad DESC
        `);

        res.json({
            usuarios: usuarios.rows[0].total,
            productos: productos.rows[0].total,
            reportes: reportes.rows[0].total,
            dañosPorTipo: dañosPorTipo.rows
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al obtener las métricas del dashboard' });
    }
};

module.exports = { obtenerMetricas };