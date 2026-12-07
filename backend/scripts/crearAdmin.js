// Script de un solo uso: crea el primer usuario administrador de PotenIA.
// Se ejecuta desde la carpeta backend con:  npm run crear-admin
// Solo funciona si la tabla usuarios está vacía. La contraseña no se guarda en ningún archivo.
const readline = require('readline');
const bcrypt = require('bcryptjs');
const pool = require('../src/config/database');

// Avatar inicial (el administrador puede cambiarlo después en Gestión de usuarios)
const AVATAR_POR_DEFECTO = 'admin_hombre_1.jpeg';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const escribirOriginal = rl._writeToOutput.bind(rl);

// Pregunta normal: se ve lo que se escribe
const preguntar = (texto) => new Promise((resolve) => rl.question(texto, resolve));

// Pregunta oculta: no se muestran los caracteres (para la contraseña)
const preguntarOculto = (texto) => new Promise((resolve) => {
    process.stdout.write(texto);
    rl._writeToOutput = () => {};
    rl.question('', (respuesta) => {
        rl._writeToOutput = escribirOriginal;
        process.stdout.write('\n');
        resolve(respuesta);
    });
});

const crearAdmin = async () => {
    try {
        // 1. Solo se permite si todavía no hay usuarios
        const conteo = await pool.query('SELECT COUNT(*) FROM usuarios');
        if (parseInt(conteo.rows[0].count) > 0) {
            console.log('Ya existen usuarios en la base de datos. Este script solo sirve para el primer uso.');
            return;
        }

        // 2. Pedimos los datos
        console.log('Creación del primer administrador de PotenIA\n');
        const nombre = (await preguntar('Nombre completo: ')).trim();
        const email = (await preguntar('Correo: ')).trim().toLowerCase();
        const password = await preguntarOculto('Contraseña (mínimo 8 caracteres): ');
        const confirmacion = await preguntarOculto('Repite la contraseña: ');

        // 3. Validaciones
        if (!nombre) {
            console.log('El nombre es obligatorio.');
            process.exitCode = 1;
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            console.log('El correo no es válido.');
            process.exitCode = 1;
            return;
        }
        if (password.length < 8) {
            console.log('La contraseña debe tener mínimo 8 caracteres.');
            process.exitCode = 1;
            return;
        }
        if (password !== confirmacion) {
            console.log('Las contraseñas no coinciden.');
            process.exitCode = 1;
            return;
        }

        // 4. Ciframos la contraseña (igual que en crearUsuario) y guardamos
        const salt = await bcrypt.genSalt(10);
        const passwordEncriptada = await bcrypt.hash(password, salt);

        const resultado = await pool.query(
            `INSERT INTO usuarios (nombre, email, password, rol, avatar)
             VALUES ($1, $2, $3, 'admin', $4) RETURNING numero_empleado`,
            [nombre, email, passwordEncriptada, AVATAR_POR_DEFECTO]
        );

        console.log(`\nAdministrador creado. Inicia sesión con el número de empleado ${resultado.rows[0].numero_empleado} y la contraseña que escribiste.`);
    } catch (error) {
        console.error('No se pudo crear el administrador:', error.message);
        process.exitCode = 1;
    } finally {
        rl.close();
        await pool.end();
    }
};

crearAdmin();
