import { useEffect, useState } from 'react';
import axios from 'axios';
import { Html5QrcodeScanner } from 'html5-qrcode';
import '../styles/GestionUsuariosPage.css';
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';
import Modal from '../components/Modal';
import IconoEscanear from '../../public/icons/Escanear QR.svg?react';
import { traducirLector } from '../utils/traducirLector';

function EscannerPage() {
    const [producto, setProducto] = useState(null);
    const [error, setError] = useState('');
    const [escaneando, setEscaneando] = useState(true);

    useEffect(() => {
        if (!escaneando) return;

        // Configuración de la cámara
        const scanner = new Html5QrcodeScanner('reader', {
            qrbox: { width: 250, height: 250 },
            fps: 10,
        });

        const onScanSuccess = async (decodedText) => {
            scanner.clear(); // Apagamos la cámara al leer
            setEscaneando(false);

            try {
                const respuesta = await axios.get(`/api/productos/qr/${decodedText}`);
                setProducto(respuesta.data);
            } catch (err) {
                setError(err.response?.data?.mensaje || 'Error al buscar el producto');
            }
        };

        scanner.render(onScanSuccess, () => {});
        const detenerTraduccion = traducirLector('reader'); // textos de la cámara en español

        return () => {
            detenerTraduccion();
            scanner.clear().catch(e => console.error("Error al limpiar escáner", e));
        };
    }, [escaneando]);

    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />
            <HeaderModulo icono={<IconoEscanear />} titulo="Escanear QR" />

            <div className="contenedor-lista-verde" style={{ height: 'auto', padding: '20px' }}>
                
                {/* Aquí se dibuja la cámara */}
                {escaneando && (
                    <div id="reader" style={{ width: '100%', maxWidth: '400px', margin: '0 auto' }}></div>
                )}

                {/* Aquí mostramos el producto cuando se encuentra */}
                {producto && (
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '10px', border: '3px solid var(--verde)' }}>
                        <h3 style={{ color: 'var(--azul)', textAlign: 'center', marginBottom: '15px' }}>¡Producto Encontrado!</h3>
                        <p><strong>Nombre:</strong> {producto.nombre}</p>
                        <p><strong>Descripción:</strong> {producto.descripcion_producto}</p>
                        <p><strong>Stock:</strong> {producto.stock} unidades</p>
                        <p><strong>Proveedor:</strong> {producto.proveedor}</p>
                        <p><strong>Ubicación:</strong> {producto.ubicacion}</p>
                        
                        <button 
                            className="btn-guardar" 
                            style={{ marginTop: '20px', width: '100%' }}
                            onClick={() => { setProducto(null); setEscaneando(true); }}
                        >
                            Escanear otro
                        </button>
                    </div>
                )}
            </div>

            {error && (
                <Modal tipo="error" onClose={() => { setError(''); setEscaneando(true); }}>
                    <h3>Error</h3>
                    <p>{error}</p>
                    <button className="btn-modal" onClick={() => { setError(''); setEscaneando(true); }}>Aceptar</button>
                </Modal>
            )}

            <BarraNavegacion />
        </div>
    );
}

export default EscannerPage;