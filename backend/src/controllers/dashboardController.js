const pool = require('../config/database');

// Un producto con stock entre 1 y este número se considera "stock bajo"
const UMBRAL_STOCK_BAJO = 10;

// Calcula todas las métricas. Está separada para poder reutilizarla (el dashboard y el informe IA usan los mismos números)
const calcularMetricas = async () => {
    // Lanzamos todas las consultas al mismo tiempo y esperamos a que terminen todas
    const [productos, agotados, stockBajo, salidasSemana, topSalidas, reportes, dañosPorTipo] = await Promise.all([

        // 1. Productos activos y total de unidades que hay en stock
        pool.query(`SELECT COUNT(*)::int AS total, COALESCE(SUM(stock), 0)::int AS unidades
                    FROM productos WHERE activo = true`),

        // 2. Agotados: productos activos con stock 0
        pool.query(`SELECT COUNT(*)::int AS total
                    FROM productos WHERE activo = true AND stock = 0`),

        // 3. Stock bajo: activos con stock mayor que 0 y hasta el umbral
        pool.query(`SELECT COUNT(*)::int AS total
                    FROM productos WHERE activo = true AND stock > 0 AND stock <= $1`,
                   [UMBRAL_STOCK_BAJO]),

        // 4. Salidas de los últimos 7 días: cuántas se registraron y cuántas unidades salieron
        pool.query(`SELECT COUNT(*)::int AS movimientos, COALESCE(SUM(cantidad), 0)::int AS unidades
                    FROM salidas WHERE fecha_salida >= NOW() - INTERVAL '7 days'`),

        // 5. Los 5 productos con más unidades sacadas en los últimos 30 días
        pool.query(`SELECT p.nombre, SUM(s.cantidad)::int AS total
                    FROM salidas s
                    JOIN productos p ON s.id_producto = p.id_producto
                    WHERE s.fecha_salida >= NOW() - INTERVAL '30 days'
                    GROUP BY p.id_producto, p.nombre
                    ORDER BY total DESC
                    LIMIT 5`),

        // 6. Total de reportes de daños activos
        pool.query('SELECT COUNT(*)::int AS total FROM reporte_danos WHERE activo = true'),

        // 7. Agrupar los daños por tipo (usando la columna tipo_dano)
        // Devuelve algo como: [{ tipo_dano: 'humedad', cantidad: 3 }, { tipo_dano: 'caidas', cantidad: 1 }]
        pool.query(`SELECT tipo_dano, COUNT(*)::int AS cantidad
                    FROM reporte_danos
                    WHERE activo = true
                    GROUP BY tipo_dano
                    ORDER BY cantidad DESC`)
    ]);

    return {
        productos: productos.rows[0].total,
        unidades: productos.rows[0].unidades,
        agotados: agotados.rows[0].total,
        stockBajo: stockBajo.rows[0].total,
        umbralStockBajo: UMBRAL_STOCK_BAJO,
        salidasSemana: salidasSemana.rows[0],   // { movimientos, unidades }
        topSalidas: topSalidas.rows,            // [{ nombre, total }]
        reportes: reportes.rows[0].total,
        dañosPorTipo: dañosPorTipo.rows
    };
};

// Obtener todas las métricas para el dashboard
const obtenerMetricas = async (req, res) => {
    try {
        res.json(await calcularMetricas());
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al obtener las métricas del dashboard' });
    }
};

module.exports = { obtenerMetricas, calcularMetricas, UMBRAL_STOCK_BAJO };
