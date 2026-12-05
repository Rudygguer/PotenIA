// La librería html5-qrcode dibuja sus botones y mensajes en inglés (no tiene opción de idioma).
// Esta función los traduce al español: recorre los textos que la librería escribe dentro del
// contenedor de la cámara y reemplaza solo los que reconoce. Lo que no reconoce se queda igual,
// así que si la librería cambia un texto, no se rompe nada: solo se verá en inglés.

const TEXTOS = {
    'Request Camera Permissions': 'Permitir el uso de la cámara',
    'Requesting camera permissions...': 'Solicitando permiso de cámara...',
    'No camera found': 'No se encontró ninguna cámara',
    'Start Scanning': 'Iniciar escaneo',
    'Stop Scanning': 'Detener escaneo',
    'Launching Camera...': 'Abriendo la cámara...',
    'Switch On Torch': 'Encender linterna',
    'Switch Off Torch': 'Apagar linterna',
    'Scan an Image File': 'Escanear desde una imagen',
    'Scan using camera directly': 'Escanear con la cámara',
    'Choose Image': 'Elegir imagen',
    'Choose Another': 'Elegir otra',
    'No image choosen': 'Ninguna imagen elegida',
    'Or drop an image to scan': 'O arrastra una imagen para escanear',
    'Or drop an image to scan (other files not supported)': 'O arrastra una imagen para escanear (solo imágenes)',
    'Loading image...': 'Cargando imagen...',
    'Scanning': 'Escaneando',
    'Idle': 'En espera',
    'Permission': 'Permiso',
    'No Cameras': 'Sin cámaras',
    'Code Scanner': 'Escáner de códigos',
    'Scanner paused': 'Escáner en pausa'
};

// Textos que traen un dato variable (por ejemplo "Select Camera (2)")
const PATRONES = [
    [/^Select Camera( \(\d+\))?$/, (m) => `Elegir cámara${m[1] || ''}`],
    [/^Last Match: (.*)$/, (m) => `Última lectura: ${m[1]}`],
    [/^Anonymous Camera( \d+)?$/, (m) => `Cámara${m[1] || ''}`]
];

function traducirTexto(texto) {
    const limpio = texto.trim();
    if (!limpio) return texto;

    if (TEXTOS[limpio]) return texto.replace(limpio, TEXTOS[limpio]);

    for (const [patron, resultado] of PATRONES) {
        const coincidencia = limpio.match(patron);
        if (coincidencia) return texto.replace(limpio, resultado(coincidencia));
    }
    return texto;
}

function traducirContenedor(contenedor) {
    const recorrido = document.createTreeWalker(contenedor, NodeFilter.SHOW_TEXT);
    let nodo = recorrido.nextNode();
    while (nodo) {
        const nuevo = traducirTexto(nodo.nodeValue);
        // Solo escribimos si cambió, así el observador no entra en bucle
        if (nuevo !== nodo.nodeValue) nodo.nodeValue = nuevo;
        nodo = recorrido.nextNode();
    }
}

// Uso: const detener = traducirLector('reader');  ...  detener();
// La librería agrega y cambia textos cuando enciende la cámara, por eso se queda observando.
export function traducirLector(idContenedor) {
    const contenedor = document.getElementById(idContenedor);
    if (!contenedor) return () => {};

    traducirContenedor(contenedor);
    const observador = new MutationObserver(() => traducirContenedor(contenedor));
    observador.observe(contenedor, { childList: true, subtree: true, characterData: true });

    return () => observador.disconnect();
}
