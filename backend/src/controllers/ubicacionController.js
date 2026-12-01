const pool = require('../config/database');

// ---------- 0. LISTA PARA EL DESPLEGABLE DE PRODUCTOS (YA EXISTÍA, NO SE CAMBIA) ----------
// Solo ubicaciones ACTIVAS y solo las columnas que necesita la lista desplegable
const obtenerUbicaciones = async (req, res) => {
    try {
        const sql = 'SELECT id_ubicacion, codigo, descripcion FROM ubicacion WHERE activo = true ORDER BY codigo ASC';
        const resultado = await pool.query(sql);
        res.json(resultado.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al obtener ubicaciones' });
    }
};

// ---------- FUNCIÓN AUXILIAR: VALIDAR ----------
// La usan crear y actualizar. Devuelve un texto con el error, o null si todo está bien.
// idActual es el id de la ubicación que se está editando (null si se está creando).
const validarUbicacion = async (datos, idActual = null) => {
    const { codigo, descripcion } = datos;

    // Código y descripción son "not null" en la tabla, así que son obligatorios
    if (!codigo || !codigo.trim() || !descripcion || !descripcion.trim()) {
        return 'El código y la descripción son obligatorios';
    }

    // No repetir el código (sin importar mayúsculas). La tabla tiene "unique" en codigo.
    // "id_ubicacion <> $2" excluye a la propia ubicación cuando se edita.
    // Al crear no hay id, así que mandamos 0 (ninguna ubicación real tiene id 0).
    const repetido = await pool.query(
        'SELECT 1 FROM ubicacion WHERE LOWER(codigo) = LOWER($1) AND id_ubicacion <> $2',
        [codigo.trim(), idActual || 0]
    );
    if (repetido.rows.length > 0) {
        return 'Ya existe una ubicación con ese código';
    }

    return null; // null = no hay errores
};

// ---------- 1. LISTAR CON RESUMEN (R) ----------
// Por cada ubicación cuenta sus productos activos y suma su stock.
// LEFT JOIN: así también aparecen las ubicaciones que todavía no tienen productos.
// ::int convierte el resultado a número (sin eso, pg lo devuelve como texto).
const obtenerUbicacionesResumen = async (req, res) => {
    try {
        const sql = `SELECT u.id_ubicacion, u.codigo, u.descripcion, u.tipo_zona, u.activo,
                            COUNT(p.id_producto)::int       AS total_productos,
                            COALESCE(SUM(p.stock), 0)::int  AS stock_total
                     FROM ubicacion u
                     LEFT JOIN productos p
                            ON p.id_ubicacion = u.id_ubicacion AND p.activo = true
                     GROUP BY u.id_ubicacion
                     ORDER BY u.codigo ASC`;
        const resultado = await pool.query(sql);
        res.json(resultado.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al obtener ubicaciones' });
    }
};

// ---------- 2. CREAR (C) ----------
const crearUbicacion = async (req, res) => {
    try {
        const { codigo, descripcion, tipo_zona } = req.body;

        const mensajeError = await validarUbicacion(req.body);
        if (mensajeError) {
            return res.status(400).json({ mensaje: mensajeError });
        }

        const sql = `INSERT INTO ubicacion (codigo, descripcion, tipo_zona)
                     VALUES ($1, $2, $3)
                     RETURNING id_ubicacion, codigo`;

        const nueva = await pool.query(sql, [
            codigo.trim().toUpperCase(),                  // el código siempre en mayúsculas (A-1-1)
            descripcion.trim(),
            tipo_zona ? tipo_zona.trim() : null           // opcional: si viene vacío, null
        ]);

        res.status(201).json({ mensaje: 'Ubicación creada con éxito', ubicacion: nueva.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al crear ubicación' });
    }
};

// ---------- 3. EDITAR (U) ----------
const actualizarUbicacion = async (req, res) => {
    try {
        const { id } = req.params; // el id viene en la URL: /api/ubicaciones/5
        const { codigo, descripcion, tipo_zona } = req.body;

        const mensajeError = await validarUbicacion(req.body, id);
        if (mensajeError) {
            return res.status(400).json({ mensaje: mensajeError });
        }

        const sql = `UPDATE ubicacion
                     SET codigo = $1, descripcion = $2, tipo_zona = $3
                     WHERE id_ubicacion = $4`;

        const resultado = await pool.query(sql, [
            codigo.trim().toUpperCase(),
            descripcion.trim(),
            tipo_zona ? tipo_zona.trim() : null,
            id
        ]);

        // rowCount = cuántas filas cambió el UPDATE. Si es 0, ese id no existe.
        if (resultado.rowCount === 0) {
            return res.status(404).json({ mensaje: 'Ubicación no encontrada' });
        }

        res.json({ mensaje: 'Ubicación actualizada correctamente' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al actualizar ubicación' });
    }
};

// ---------- 4. DESACTIVAR (D, eliminación lógica) ----------
// REGLA B: no se puede desactivar una ubicación que tiene productos ACTIVOS con stock mayor que 0.
const eliminarUbicacion = async (req, res) => {
    try {
        const { id } = req.params;

        // Sumamos el stock de los productos activos de esta ubicación
        const stock = await pool.query(
            'SELECT COALESCE(SUM(stock), 0)::int AS stock_total FROM productos WHERE id_ubicacion = $1 AND activo = true',
            [id]
        );

        if (stock.rows[0].stock_total > 0) {
            return res.status(400).json({
                mensaje: `No se puede desactivar: la ubicación tiene ${stock.rows[0].stock_total} unidades en stock en productos activos`
            });
        }

        const resultado = await pool.query(
            'UPDATE ubicacion SET activo = false WHERE id_ubicacion = $1',
            [id]
        );
        if (resultado.rowCount === 0) {
            return res.status(404).json({ mensaje: 'Ubicación no encontrada' });
        }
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
        const resultado = await pool.query(
            'UPDATE ubicacion SET activo = true WHERE id_ubicacion = $1',
            [id]
        );
        if (resultado.rowCount === 0) {
            return res.status(404).json({ mensaje: 'Ubicación no encontrada' });
        }
        res.json({ mensaje: 'Ubicación reactivada correctamente' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al reactivar ubicación' });
    }
};

// Publicamos las funciones para que ubicacionRoutes.js pueda usarlas
module.exports = {
    obtenerUbicaciones,
    obtenerUbicacionesResumen,
    crearUbicacion,
    actualizarUbicacion,
    eliminarUbicacion,
    reactivarUbicacion
};