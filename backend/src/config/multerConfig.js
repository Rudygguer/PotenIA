const multer = require('multer');
const path = require('path');
const fs = require('fs'); // [NUEVO]

// [NUEVO] Crear la carpeta automáticamente si no existe
const uploadDir = 'uploads';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// Configuración de dónde y cómo se guardan los archivos
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Los guardaremos en la carpeta 'uploads' de la raíz del backend
        cb(null, 'uploads/'); 
    },
    filename: (req, file, cb) => {
        // Le damos un nombre único: fecha actual + nombre original
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

// Filtro para aceptar solo imágenes (opcional pero recomendado)
const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('El archivo debe ser una imagen'), false);
    }
};

const upload = multer({ storage: storage, fileFilter: fileFilter });

module.exports = upload;