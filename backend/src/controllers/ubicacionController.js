const pool = require('../config/database');

// Función auxiliar para generar el código automáticamente (Ej: BP-A-1-01)
const generarCodigo = (edificio, pasillo, nivel, estante) => {
    // String(...) por si llega un número en vez de texto (así .trim() nunca falla)
    // Primera letra de cada palabra del edificio, en mayúscula (Ej: "Bodega Norte" -> "BN")
    const prefijoEdificio = String(edificio).trim().split(/\s+/).map(palabra => palabra[0]).join('').toUpperCase();
    const p = String(pasillo).trim().toUpperCase();
    const e = String(estante).trim().padStart(2, '0'); // Asegura que el estante tenga 2 dígitos (ej. 1 -> 01)
    return `${prefijoEdificio}-${p}-${String(nivel).trim()}-${e}`;
};

const TIPOS_ZONA_VALIDOS = ['General', 'Refrigerada', 'Congelada', 'Temperatura ambiente', 'Zona peligrosa', 'Cuarentena'];

// ---------- FUNCIÓN AUXILIAR: VALIDAR ----------
// La usan crear y actualizar, así las dos aplican las mismas reglas.
// Devuelve un texto con el error, o null si todo está bien.
const validarUbicacion = (datos) => {
    const { edificio, pasillo, nivel, estante, descripcion, tipo_zona } = datos;

    // Un campo vacío o solo con espacios cuenta como vacío
    const vacio = (valor) => valor === undefined || valor === null || String(valor).trim() === '';
    if (vacio(edificio) || vacio(pasillo) || vacio(nivel) || vacio(estante) || vacio(descripcion) || vacio(tipo_zona)) {
        return 'Todos los campos son obligatorios';
    }
    if (!TIPOS_ZONA_VALIDOS.includes(tipo_zona)) {
        return 'Tipo de zona no válido';
    }
    return null; // null = no hay errores
};

// ---------- 1. LISTAR ----------
const obtenerUbicaciones = async (req, res) => {
    try {
        const sql = 'SELECT * FROM ubicacion WHERE activo = true ORDER BY codigo ASC';
        const resultado = await pool.query(sql);
        res.json(resultado.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al obtener ubicaciones' });
    }
};

// ---------- 1.1 LISTAR CON RESUMEN (NUEVA FUNCIÓN) ----------
// Trae las ubicaciones con el total de productos y el stock que tienen
const obtenerUbicacionesResumen = async (req, res) => {
    try {
        const sql = `SELECT u.id_ubicacion, u.codigo, u.edificio, u.pasillo, u.nivel, u.estante, 
                            u.descripcion, u.tipo_zona, u.activo,
                            COUNT(p.id_producto)::int AS total_productos,
                            COALESCE(SUM(p.stock), 0)::int AS stock_total
                    FROM ubicacion u
                    LEFT JOIN productos p ON u.id_ubicacion = p.id_ubicacion AND p.activo = true
                    GROUP BY u.id_ubicacion
                    ORDER BY u.codigo ASC`;
        const resultado = await pool.query(sql);
        res.json(resultado.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al obtener el resumen de ubicaciones' });
    }
};

// ---------- 2. CREAR ----------
const crearUbicacion = async (req, res) => {
    try {
        const { edificio, pasillo, nivel, estante, descripcion, tipo_zona } = req.body;

        // Validaciones básicas (las mismas que al editar)
        const errorValidacion = validarUbicacion(req.body);
        if (errorValidacion) {
            return res.status(400).json({ mensaje: errorValidacion });
        }

        // Generamos el código único
        const codigo = generarCodigo(edificio, pasillo, nivel, estante);

        // Verificamos que el código no exista ya
        const existe = await pool.query('SELECT 1 FROM ubicacion WHERE codigo = $1', [codigo]);
        if (existe.rows.length > 0) {
            return res.status(400).json({ mensaje: 'Ya existe una ubicación con ese edificio, pasillo, nivel y estante' });
        }

        const sql = `INSERT INTO ubicacion (codigo, edificio, pasillo, nivel, estante, descripcion, tipo_zona) 
                     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`;
        
        const nueva = await pool.query(sql, [codigo, edificio, pasillo, nivel, estante, descripcion, tipo_zona]);
        res.status(201).json({ mensaje: 'Ubicación creada con éxito', ubicacion: nueva.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al crear ubicación' });
    }
};

// ---------- 3. EDITAR ----------
const actualizarUbicacion = async (req, res) => {
    try {
        const { id } = req.params;
        const { edificio, pasillo, nivel, estante, descripcion, tipo_zona } = req.body;

        const errorValidacion = validarUbicacion(req.body);
        if (errorValidacion) {
            return res.status(400).json({ mensaje: errorValidacion });
        }

        const codigo = generarCodigo(edificio, pasillo, nivel, estante);

        // El código tiene que ser único. "id_ubicacion <> $2" excluye a la propia ubicación,
        // para poder guardar sin cambiar el edificio, pasillo, nivel ni estante.
        // Revisa también las desactivadas: el código es único en toda la tabla.
        const repetido = await pool.query(
            'SELECT 1 FROM ubicacion WHERE codigo = $1 AND id_ubicacion <> $2',
            [codigo, id]
        );
        if (repetido.rows.length > 0) {
            return res.status(400).json({ mensaje: 'Ya existe una ubicación con ese edificio, pasillo, nivel y estante' });
        }

        const sql = `UPDATE ubicacion
                    SET codigo = $1, edificio = $2, pasillo = $3, nivel = $4, estante = $5, descripcion = $6, tipo_zona = $7 
                    WHERE id_ubicacion = $8`;
        
        const resultado = await pool.query(sql, [codigo, edificio, pasillo, nivel, estante, descripcion, tipo_zona, id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({ mensaje: 'Ubicación no encontrada' });
        }
        res.json({ mensaje: 'Ubicación actualizada correctamente' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al actualizar ubicación' });
    }
};

// ---------- 4. DESACTIVAR ----------
const eliminarUbicacion = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Regla de negocio: No desactivar si hay productos activos con stock
        const stock = await pool.query(
            'SELECT COALESCE(SUM(stock), 0)::int AS stock_total FROM productos WHERE id_ubicacion = $1 AND activo = true',
            [id]
        );

        if (stock.rows[0].stock_total > 0) {
            return res.status(400).json({ mensaje: `No se puede desactivar: hay ${stock.rows[0].stock_total} productos en stock en esta ubicación` });
        }

        const resultado = await pool.query('UPDATE ubicacion SET activo = false WHERE id_ubicacion = $1', [id]);
        if (resultado.rowCount === 0) return res.status(404).json({ mensaje: 'Ubicación no encontrada' });

        res.json({ mensaje: 'Ubicación desactivada correctamente' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al desactivar ubicación' });
    }
};

// ---------- 5. REACTIVAR ----------
const reactivarUbicacion = async (req, res) => {
    try {
        const { id } = req.params;
        const resultado = await pool.query('UPDATE ubicacion SET activo = true WHERE id_ubicacion = $1', [id]);
        if (resultado.rowCount === 0) return res.status(404).json({ mensaje: 'Ubicación no encontrada' });
        res.json({ mensaje: 'Ubicación reactivada correctamente' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al reactivar ubicación' });
    }
};

module.exports = {
    obtenerUbicaciones,
    obtenerUbicacionesResumen, // <-- Agregado para solucionar el error en Render
    crearUbicacion,
    actualizarUbicacion,
    eliminarUbicacion,
    reactivarUbicacion
};