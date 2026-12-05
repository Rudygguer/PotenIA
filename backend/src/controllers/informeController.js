const pool = require('../config/database');
const { calcularMetricas } = require('./dashboardController');

// Modelo de Gemini. Se puede cambiar con la variable GEMINI_MODEL sin tocar el código
const MODELO = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

// Si Gemini no responde en este tiempo (milisegundos), cancelamos la petición
const TIEMPO_MAXIMO = 30000;

// Genera un informe de texto con IA a partir de los datos del inventario
const generarInforme = async (req, res) => {
    try {
        // La clave vive solo en el servidor (.env local o variables de entorno de Render), nunca en el frontend
        const clave = process.env.GEMINI_API_KEY;
        if (!clave) {
            console.error('Falta la variable GEMINI_API_KEY');
            return res.status(500).json({ mensaje: 'La IA no está configurada en el servidor' });
        }

        // 1. Reunimos los datos: las métricas del dashboard y los nombres de los productos con alerta
        const metricas = await calcularMetricas();

        const [agotados, stockBajo] = await Promise.all([
            pool.query(`SELECT nombre FROM productos
                        WHERE activo = true AND stock = 0
                        ORDER BY nombre LIMIT 15`),
            pool.query(`SELECT nombre, stock FROM productos
                        WHERE activo = true AND stock > 0 AND stock <= $1
                        ORDER BY stock ASC, nombre LIMIT 15`,
                       [metricas.umbralStockBajo])
        ]);

        // 2. Solo mandamos datos del inventario: nunca nombres de usuarios, correos ni contraseñas
        const datos = {
            productos_activos: metricas.productos,
            unidades_en_stock: metricas.unidades,
            productos_agotados: {
                cantidad: metricas.agotados,
                nombres: agotados.rows.map(p => p.nombre)
            },
            stock_bajo: {
                umbral: metricas.umbralStockBajo,
                cantidad: metricas.stockBajo,
                productos: stockBajo.rows
            },
            salidas_ultimos_7_dias: {
                salidas_registradas: metricas.salidasSemana.movimientos,
                unidades: metricas.salidasSemana.unidades
            },
            top_5_productos_con_mas_salidas_ultimos_30_dias: metricas.topSalidas,
            reportes_de_danos: {
                total: metricas.reportes,
                por_tipo: metricas.dañosPorTipo
            }
        };

        // 3. Instrucciones para la IA
        const prompt = `Eres el asistente de inventario de PotenIA, un sistema de gestión de bodegas.
Con los datos en JSON que aparecen al final, escribe un informe breve en español para el administrador.

Estructura del informe (con estos títulos):
1. Resumen general (2 o 3 frases)
2. Alertas de inventario (productos agotados y con stock bajo)
3. Movimiento (salidas recientes y productos más sacados)
4. Daños reportados
5. Recomendaciones (máximo 3, concretas y accionables)

Reglas:
- Usa solo los datos entregados. No inventes cifras ni productos.
- Si un dato es 0 o está vacío, dilo con claridad (por ejemplo "no hay productos agotados").
- Texto plano, sin tablas ni formato Markdown. Usa guiones para las listas.

Datos:
${JSON.stringify(datos, null, 2)}`;

        // 4. Llamamos a Gemini con un tiempo máximo de espera
        const controlador = new AbortController();
        const temporizador = setTimeout(() => controlador.abort(), TIEMPO_MAXIMO);

        let respuesta;
        try {
            respuesta = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': clave
                },
                body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
                signal: controlador.signal
            });
        } finally {
            clearTimeout(temporizador);
        }

        // 5. Si Gemini respondió con error, devolvemos un mensaje claro
        if (!respuesta.ok) {
            const detalle = await respuesta.text();
            console.error('Error de Gemini:', respuesta.status, detalle);
            if (respuesta.status === 429) {
                return res.status(429).json({ mensaje: 'Se alcanzó el límite gratuito de la IA. Espera un momento e inténtalo de nuevo.' });
            }
            return res.status(502).json({ mensaje: 'La IA no pudo generar el informe' });
        }

        // 6. Sacamos el texto de la respuesta (candidates -> content -> parts -> text)
        const resultado = await respuesta.json();
        const texto = (resultado.candidates?.[0]?.content?.parts || [])
            .map(parte => parte.text || '')
            .join('')
            .trim();

        if (!texto) {
            console.error('Gemini no devolvió texto:', JSON.stringify(resultado).slice(0, 500));
            return res.status(502).json({ mensaje: 'La IA no devolvió ningún texto. Inténtalo de nuevo.' });
        }

        res.json({ informe: texto, generado: new Date().toISOString() });

    } catch (error) {
        console.error(error);
        if (error.name === 'AbortError') {
            return res.status(504).json({ mensaje: 'La IA tardó demasiado en responder. Inténtalo de nuevo.' });
        }
        res.status(500).json({ mensaje: 'Error al generar el informe' });
    }
};

module.exports = { generarInforme };
