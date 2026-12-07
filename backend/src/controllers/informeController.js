const pool = require('../config/database');
const { UMBRAL_STOCK_BAJO } = require('./dashboardController');

// Modelo principal de Gemini. Se puede cambiar con la variable GEMINI_MODEL sin tocar el código
const MODELO = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
// Modelos de respaldo: si el principal está saturado o no responde, se prueban en este orden
const MODELOS_RESPALDO = ['gemini-3.6-flash', 'gemini-3.5-flash-lite'];
const MODELOS = [MODELO, ...MODELOS_RESPALDO.filter(m => m !== MODELO)];

// Errores de Gemini por los que vale la pena probar con otro modelo (límite, error interno, saturado, no disponible, modelo inexistente)
const ESTADOS_PARA_PROBAR_OTRO = [404, 429, 500, 503, 504];
const PAUSA_ENTRE_MODELOS = 2000;   // milisegundos de espera antes de probar el siguiente modelo

// Tiempos (milisegundos). El frontend espera 90 s, así que el total aquí debe ser menor
const TIEMPO_POR_MODELO = 40000;
const TIEMPO_MAXIMO = 85000;

const esperar = (ms) => new Promise(resolver => setTimeout(resolver, ms));

// Pide el informe a Gemini. Si un modelo falla por saturación u otro error temporal, prueba con el siguiente.
// Devuelve { respuesta } si alguno respondió bien, o { estado } con el último error si todos fallaron.
const pedirAGemini = async (prompt, clave) => {
    const limite = Date.now() + TIEMPO_MAXIMO;
    let estado = null;

    for (let i = 0; i < MODELOS.length; i++) {
        const modelo = MODELOS[i];
        const restante = limite - Date.now();
        if (restante <= 0) break;

        const controlador = new AbortController();
        const temporizador = setTimeout(() => controlador.abort(), Math.min(TIEMPO_POR_MODELO, restante));

        try {
            const respuesta = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': clave
                },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    // responseMimeType hace que Gemini devuelva JSON válido. La forma exacta del JSON se la explicamos en el prompt
                    // y la comprobamos nosotros en validarRespuesta()
                    generationConfig: {
                        temperature: 0.3,
                        responseMimeType: 'application/json'
                    }
                }),
                signal: controlador.signal
            });

            if (respuesta.ok) {
                return { respuesta };
            }

            const detalle = await respuesta.text();
            console.error(`Error de Gemini (${modelo}):`, respuesta.status, detalle);
            estado = respuesta.status;
            // Si el error no es temporal (por ejemplo clave inválida o petición mal hecha), otro modelo no ayuda
            if (!ESTADOS_PARA_PROBAR_OTRO.includes(respuesta.status)) break;
        } catch (error) {
            if (error.name !== 'AbortError') throw error;
            console.error(`Gemini (${modelo}) tardó demasiado en responder`);
            estado = 'tiempo';
        } finally {
            clearTimeout(temporizador);
        }

        // Si quedan modelos por probar, esperamos un momento antes de seguir
        if (i < MODELOS.length - 1) await esperar(PAUSA_ENTRE_MODELOS);
    }

    return { estado };
};

// ---------- CONSTANTES DEL PERIODO ----------
const FECHA_REGEX = /^\d{4}-\d{2}-\d{2}$/;   // formato AAAA-MM-DD (el que entrega <input type="date">)
const MS_DIA = 24 * 60 * 60 * 1000;
const HORAS_BOGOTA = 5;                       // Bogotá es UTC-5 y no tiene horario de verano
const MAX_DIAS_PERIODO = 365;

// Secciones de datos (traen información de la base) y secciones de texto (las escribe la IA a partir de las demás)
const SECCIONES_DATOS = ['inventario', 'movimiento', 'danos', 'usuarios'];
const SECCIONES_ORDEN = ['resumen', 'inventario', 'movimiento', 'danos', 'usuarios', 'recomendaciones'];

// ---------- FUNCIONES AUXILIARES ----------

// Convierte 'AAAA-MM-DD' en una fecha (a medianoche UTC). Devuelve null si el texto no es una fecha real (ej. 2026-02-31)
const aFecha = (texto) => {
    if (typeof texto !== 'string' || !FECHA_REGEX.test(texto)) return null;
    const [anio, mes, dia] = texto.split('-').map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));
    const coincide = fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
    return coincide ? fecha : null;
};

// Formato que entiende PostgreSQL para un timestamp sin zona: 'AAAA-MM-DD HH:MM:SS'
const aTimestamp = (fecha) => fecha.toISOString().slice(0, 19).replace('T', ' ');

// Revisa el periodo. Devuelve { error } o { desde, hasta, inicio, fin }.
// Las fechas en la base están en UTC, pero el administrador piensa en días de Bogotá:
// el día "2026-12-04" en Bogotá va de 05:00 UTC de ese día hasta 05:00 UTC del día siguiente.
const validarPeriodo = (desde, hasta, ahora = Date.now()) => {
    const fDesde = aFecha(desde);
    const fHasta = aFecha(hasta);
    if (!fDesde || !fHasta) return { error: 'Las fechas deben tener el formato AAAA-MM-DD y ser fechas reales' };

    // "Hoy" en Bogotá: restamos 5 horas a la hora UTC actual y nos quedamos con el día
    const ahoraBogota = new Date(ahora - HORAS_BOGOTA * 60 * 60 * 1000);
    const hoy = new Date(Date.UTC(ahoraBogota.getUTCFullYear(), ahoraBogota.getUTCMonth(), ahoraBogota.getUTCDate()));

    if (fDesde > fHasta) return { error: 'La fecha "Desde" no puede ser posterior a "Hasta"' };
    if (fHasta > hoy) return { error: 'La fecha "Hasta" no puede ser futura' };
    const dias = Math.round((fHasta - fDesde) / MS_DIA) + 1;
    if (dias > MAX_DIAS_PERIODO) return { error: `El periodo no puede superar ${MAX_DIAS_PERIODO} días` };

    const inicio = new Date(fDesde.getTime() + HORAS_BOGOTA * 60 * 60 * 1000);
    const fin = new Date(fHasta.getTime() + MS_DIA + HORAS_BOGOTA * 60 * 60 * 1000); // el final no se incluye (< fin)
    return { desde, hasta, inicio: aTimestamp(inicio), fin: aTimestamp(fin) };
};

// Cambia los códigos de empleado (EMP0003) por el nombre real. Se hace en el servidor, después de la IA,
// para que los nombres de las personas nunca se envíen a Google.
const reemplazarCodigos = (valor, nombres) => {
    if (typeof valor === 'string') {
        return valor.replace(/EMP\d{4,}/g, (codigo) => nombres[codigo] || codigo);
    }
    if (Array.isArray(valor)) return valor.map(item => reemplazarCodigos(item, nombres));
    if (valor && typeof valor === 'object') {
        const copia = {};
        for (const clave of Object.keys(valor)) copia[clave] = reemplazarCodigos(valor[clave], nombres);
        return copia;
    }
    return valor;
};

// Ejemplo de la forma del JSON que debe devolver Gemini (solo con las secciones pedidas). Va dentro del prompt
const construirEjemplo = (pedidas) => {
    const ejemplo = {};
    for (const clave of pedidas) {
        if (clave === 'resumen') ejemplo.resumen = 'texto del resumen';
        else if (clave === 'recomendaciones') ejemplo.recomendaciones = ['recomendación 1', 'recomendación 2'];
        else ejemplo[clave] = { texto: 'una o dos frases', puntos: ['frase corta 1', 'frase corta 2'] };
    }
    return JSON.stringify(ejemplo, null, 2);
};

// Gemini devuelve JSON válido, pero no garantizamos que tenga las secciones ni el contenido correctos: lo revisamos nosotros.
// Devuelve el informe limpio o null si falta alguna sección pedida o viene mal formada.
const limpiarTexto = (t) => (typeof t === 'string' ? t.trim().slice(0, 1500) : '');

const validarRespuesta = (objeto, pedidas) => {
    if (!objeto || typeof objeto !== 'object' || Array.isArray(objeto)) return null;
    const limpio = {};
    for (const clave of pedidas) {
        const valor = objeto[clave];
        if (clave === 'resumen') {
            const texto = limpiarTexto(valor);
            if (!texto) return null;
            limpio.resumen = texto;
        } else if (clave === 'recomendaciones') {
            if (!Array.isArray(valor)) return null;
            const lista = valor.map(limpiarTexto).filter(Boolean).slice(0, 5);
            if (lista.length === 0) return null;
            limpio.recomendaciones = lista;
        } else {
            if (!valor || typeof valor !== 'object') return null;
            const texto = limpiarTexto(valor.texto);
            if (!texto) return null;
            const puntos = Array.isArray(valor.puntos) ? valor.puntos.map(limpiarTexto).filter(Boolean).slice(0, 8) : [];
            limpio[clave] = { texto, puntos };
        }
    }
    return limpio;
};

// Si la IA envuelve el JSON en ```json ... ``` lo quitamos antes de leerlo
const leerJson = (texto) => {
    const sinCercas = texto.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    try { return JSON.parse(sinCercas); } catch (e) { return null; }
};

// ---------- CONSULTAS POR SECCIÓN ----------

const datosInventario = async () => {
    const [resumen, agotados, stockBajo] = await Promise.all([
        pool.query(`SELECT COUNT(*)::int AS productos,
                           COALESCE(SUM(stock), 0)::int AS unidades,
                           COUNT(*) FILTER (WHERE stock = 0)::int AS agotados,
                           COUNT(*) FILTER (WHERE stock > 0 AND stock <= $1)::int AS stock_bajo
                    FROM productos WHERE activo = true`, [UMBRAL_STOCK_BAJO]),
        pool.query(`SELECT nombre FROM productos
                    WHERE activo = true AND stock = 0
                    ORDER BY nombre LIMIT 15`),
        pool.query(`SELECT nombre, stock FROM productos
                    WHERE activo = true AND stock > 0 AND stock <= $1
                    ORDER BY stock ASC, nombre LIMIT 15`, [UMBRAL_STOCK_BAJO])
    ]);
    const r = resumen.rows[0];
    return {
        nota: 'Estado actual del inventario (no depende del periodo)',
        productos_activos: r.productos,
        unidades_en_stock: r.unidades,
        productos_agotados: { cantidad: r.agotados, nombres: agotados.rows.map(p => p.nombre) },
        stock_bajo: { umbral: UMBRAL_STOCK_BAJO, cantidad: r.stock_bajo, productos: stockBajo.rows }
    };
};

const datosMovimiento = async (inicio, fin) => {
    const [total, top] = await Promise.all([
        pool.query(`SELECT COUNT(*)::int AS salidas, COALESCE(SUM(cantidad), 0)::int AS unidades
                    FROM salidas WHERE fecha_salida >= $1 AND fecha_salida < $2`, [inicio, fin]),
        pool.query(`SELECT p.nombre, SUM(s.cantidad)::int AS unidades
                    FROM salidas s
                    JOIN productos p ON s.id_producto = p.id_producto
                    WHERE s.fecha_salida >= $1 AND s.fecha_salida < $2
                    GROUP BY p.id_producto, p.nombre
                    ORDER BY unidades DESC, p.nombre
                    LIMIT 5`, [inicio, fin])
    ]);
    return {
        nota: 'Salidas registradas dentro del periodo',
        salidas_registradas: total.rows[0].salidas,
        unidades_sacadas: total.rows[0].unidades,
        top_5_productos_con_mas_unidades_sacadas: top.rows
    };
};

const datosDanos = async (inicio, fin) => {
    const [total, porTipo, porAlmacenista] = await Promise.all([
        pool.query(`SELECT COUNT(*)::int AS total FROM reporte_danos
                    WHERE activo = true AND fecha_reporte >= $1 AND fecha_reporte < $2`, [inicio, fin]),
        pool.query(`SELECT tipo_dano, COUNT(*)::int AS cantidad
                    FROM reporte_danos
                    WHERE activo = true AND fecha_reporte >= $1 AND fecha_reporte < $2
                    GROUP BY tipo_dano ORDER BY cantidad DESC`, [inicio, fin]),
        // A la IA solo le mandamos el código de empleado (EMP0003), nunca el nombre ni el correo
        pool.query(`SELECT u.numero_empleado AS codigo_empleado, COUNT(*)::int AS reportes
                    FROM reporte_danos r
                    JOIN usuarios u ON r.id_usuario = u.id_usuario
                    WHERE r.activo = true AND r.fecha_reporte >= $1 AND r.fecha_reporte < $2
                    GROUP BY u.id_usuario, u.numero_empleado
                    ORDER BY reportes DESC, u.numero_empleado
                    LIMIT 3`, [inicio, fin])
    ]);
    return {
        nota: 'Reportes de daños dentro del periodo',
        total_reportes: total.rows[0].total,
        por_tipo: porTipo.rows,
        top_3_almacenistas_con_mas_reportes: porAlmacenista.rows
    };
};

const datosUsuarios = async () => {
    const resultado = await pool.query(`
        SELECT COUNT(*) FILTER (WHERE activo = true)::int AS activos,
               COUNT(*) FILTER (WHERE activo = false)::int AS desactivados,
               COUNT(*) FILTER (WHERE activo = true AND rol = 'admin')::int AS administradores_activos,
               COUNT(*) FILTER (WHERE activo = true AND rol = 'almacenista')::int AS almacenistas_activos
        FROM usuarios`);
    return { nota: 'Estado actual de los usuarios (no depende del periodo)', ...resultado.rows[0] };
};

// ---------- PROMPT ----------
const construirPrompt = (pedidas, periodo, datos) => {
    const descripcion = {
        resumen: 'resumen: texto de 2 o 3 frases con lo más importante de los datos entregados',
        inventario: 'inventario: estado actual de productos, agotados y stock bajo',
        movimiento: 'movimiento: salidas del periodo y productos con más unidades sacadas',
        danos: 'danos: reportes de daños del periodo, tipos más frecuentes y qué almacenistas reportaron más',
        usuarios: 'usuarios: cuántos están activos y desactivados, y cuántos administradores y almacenistas hay',
        recomendaciones: 'recomendaciones: lista de máximo 3 acciones concretas basadas en los datos entregados'
    };
    const lista = pedidas.map(clave => `- ${descripcion[clave]}`).join('\n');

    return `Eres el asistente de inventario de PotenIA, un sistema de gestión de bodegas.
Con los datos en JSON del final, escribe un informe breve en español para el administrador.

Periodo del informe: del ${periodo.desde} al ${periodo.hasta} (hora de Bogotá). Solo los datos de movimiento y daños dependen del periodo; el inventario y los usuarios son el estado actual.

Devuelve un JSON con exactamente estas secciones:
${lista}

Formato de cada sección:
- "resumen" es un texto. "recomendaciones" es una lista de textos.
- Las demás secciones tienen "texto" (1 o 2 frases) y "puntos" (lista de frases cortas, puede estar vacía).

Responde SOLO con un JSON con esta forma (cambia el contenido, no los nombres de las claves):
${construirEjemplo(pedidas)}

Reglas:
- Usa solo los datos entregados. No inventes cifras, productos ni personas.
- Si un dato es 0 o está vacío, dilo con claridad (por ejemplo "no hubo salidas en el periodo").
- Las personas aparecen como códigos de empleado (por ejemplo EMP0003). Escribe el código tal cual, sin inventar nombres.
- Texto plano, sin Markdown.

Datos:
${JSON.stringify(datos, null, 2)}`;
};

// ---------- CONTROLADOR ----------
// Genera un informe con IA solo con las secciones y el periodo elegidos
const generarInforme = async (req, res) => {
    try {
        // La clave vive solo en el servidor (.env local o variables de entorno de Render), nunca en el frontend
        const clave = process.env.GEMINI_API_KEY;
        if (!clave) {
            console.error('Falta la variable GEMINI_API_KEY');
            return res.status(500).json({ mensaje: 'La IA no está configurada en el servidor' });
        }

        // 1. Validamos lo que eligió el administrador
        const { secciones, desde, hasta } = req.body || {};
        if (!secciones || typeof secciones !== 'object') {
            return res.status(400).json({ mensaje: 'Debes elegir las secciones del informe' });
        }
        const pedidas = SECCIONES_ORDEN.filter(nombre => secciones[nombre] === true);
        if (!pedidas.some(nombre => SECCIONES_DATOS.includes(nombre))) {
            return res.status(400).json({ mensaje: 'Elige al menos una sección de datos' });
        }
        const periodo = validarPeriodo(desde, hasta);
        if (periodo.error) {
            return res.status(400).json({ mensaje: periodo.error });
        }

        // 2. Consultamos solo los datos de las secciones elegidas (lo que no se elige no sale de la base)
        const consultas = {
            inventario: () => datosInventario(),
            movimiento: () => datosMovimiento(periodo.inicio, periodo.fin),
            danos: () => datosDanos(periodo.inicio, periodo.fin),
            usuarios: () => datosUsuarios()
        };
        const seccionesDatos = pedidas.filter(nombre => SECCIONES_DATOS.includes(nombre));
        const resultados = await Promise.all(seccionesDatos.map(nombre => consultas[nombre]()));
        const datos = {};
        seccionesDatos.forEach((nombre, i) => { datos[nombre] = resultados[i]; });

        // 3. Llamamos a Gemini (con modelos de respaldo si el principal está saturado)
        const prompt = construirPrompt(pedidas, periodo, datos);
        const { respuesta, estado } = await pedirAGemini(prompt, clave);

        // 4. Si ningún modelo respondió bien, devolvemos un mensaje claro
        if (!respuesta) {
            if (estado === 429) {
                return res.status(429).json({ mensaje: 'Se alcanzó el límite gratuito de la IA. Espera un momento e inténtalo de nuevo.' });
            }
            if (estado === 'tiempo') {
                return res.status(504).json({ mensaje: 'La IA tardó demasiado en responder. Inténtalo de nuevo.' });
            }
            if ([500, 503, 504].includes(estado)) {
                return res.status(503).json({ mensaje: 'El servicio de IA está saturado en este momento. Inténtalo de nuevo en unos minutos.' });
            }
            return res.status(502).json({ mensaje: 'La IA no pudo generar el informe' });
        }

        // 5. Sacamos el texto (candidates -> content -> parts -> text) y lo convertimos de JSON a objeto
        const resultado = await respuesta.json();
        const texto = (resultado.candidates?.[0]?.content?.parts || [])
            .map(parte => parte.text || '')
            .join('')
            .trim();

        if (!texto) {
            console.error('Gemini no devolvió texto:', JSON.stringify(resultado).slice(0, 500));
            return res.status(502).json({ mensaje: 'La IA no devolvió ningún texto. Inténtalo de nuevo.' });
        }

        const informe = validarRespuesta(leerJson(texto), pedidas);
        if (!informe) {
            console.error('Respuesta de Gemini incompleta o mal formada:', texto.slice(0, 500));
            return res.status(502).json({ mensaje: 'La IA devolvió un informe incompleto. Inténtalo de nuevo.' });
        }

        // 6. Cambiamos los códigos de empleado por nombres (solo se hace aquí, en nuestro servidor)
        const codigos = (datos.danos?.top_3_almacenistas_con_mas_reportes || []).map(f => f.codigo_empleado);
        let informeFinal = informe;
        if (codigos.length > 0) {
            const nombres = {};
            const usuarios = await pool.query(
                'SELECT numero_empleado, nombre FROM usuarios WHERE numero_empleado = ANY($1)', [codigos]);
            usuarios.rows.forEach(u => { nombres[u.numero_empleado] = u.nombre; });
            informeFinal = reemplazarCodigos(informe, nombres);
        }

        res.json({
            informe: informeFinal,
            secciones: pedidas,
            periodo: { desde: periodo.desde, hasta: periodo.hasta },
            generado: new Date().toISOString()
        });

    } catch (error) {
        console.error(error);
        if (error.name === 'AbortError') {
            return res.status(504).json({ mensaje: 'La IA tardó demasiado en responder. Inténtalo de nuevo.' });
        }
        res.status(500).json({ mensaje: 'Error al generar el informe' });
    }
};

module.exports = { generarInforme, validarPeriodo, validarRespuesta, reemplazarCodigos, construirEjemplo };
