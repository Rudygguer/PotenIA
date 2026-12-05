import { useEffect, useState } from 'react';
import axios from 'axios';
import { Html5QrcodeScanner } from 'html5-qrcode';
import '../styles/GestionUsuariosPage.css';
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';
import Modal from '../components/Modal';

function EscannerPage() {
    const [producto, setProducto] = useState(null);
    const [error, setError] = useState('');
    const [escaneando, setEscaneando] = useState(true);

    // Estado para registrar la salida del producto escaneado
    const [cantidad, setCantidad] = useState('1');
    const [aviso, setAviso] = useState(null); // { tipo: 'exito' | 'error', texto: '...' }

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
                setCantidad('1');
            } catch (err) {
                setError(err.response?.data?.mensaje || 'Error al buscar el producto');
            }
        };

        scanner.render(onScanSuccess, () => {});

        return () => {
            scanner.clear().catch(e => console.error("Error al limpiar escáner", e));
        };
    }, [escaneando]);

    // Envía la salida al backend y actualiza el stock que se ve en pantalla
    const registrarSalida = async () => {
        const cantidadNumero = Number(cantidad);
        if (!Number.isInteger(cantidadNumero) || cantidadNumero <= 0) {
            return setAviso({ tipo: 'error', texto: 'La cantidad debe ser un número entero mayor a 0' });
        }

        try {
            const respuesta = await axios.post('/api/salidas', {
                id_producto: producto.id_producto,
                cantidad: cantidadNumero
            });
            // El backend devuelve el stock que quedó: lo mostramos sin volver a escanear
            setProducto({ ...producto, stock: respuesta.data.nuevo_stock });
            setCantidad('1');
            setAviso({ tipo: 'exito', texto: `Salida registrada. Stock actual: ${respuesta.data.nuevo_stock} unidades` });
        } catch (err) {
            setAviso({ tipo: 'error', texto: err.response?.data?.mensaje || 'Error al registrar la salida' });
        }
    };

    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />
            {/* Usamos un emoji temporal para no tener problemas con el SVG */}
            <HeaderModulo icono={<span style={{fontSize: '24px', color: 'white'}}>📷</span>} titulo="Escanear Producto" />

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

                        {/* Registrar la salida del producto (solo si está activo y hay stock) */}
                        {producto.activo && producto.stock > 0 ? (
                            <div style={{ marginTop: '20px' }}>
                                <label><strong>Cantidad que sale</strong></label>
                                <input
                                    type="number"
                                    min="1"
                                    max={producto.stock}
                                    step="1"
                                    value={cantidad}
                                    onChange={(e) => setCantidad(e.target.value)}
                                    style={{ width: '100%', marginTop: '5px', marginBottom: '10px' }}
                                />
                                <button
                                    className="btn-guardar"
                                    style={{ width: '100%' }}
                                    onClick={registrarSalida}
                                >
                                    Registrar salida
                                </button>
                            </div>
                        ) : (
                            <p style={{ marginTop: '20px', fontWeight: 'bold' }}>
                                {producto.activo ? 'Sin stock: no se pueden registrar salidas.' : 'Producto inactivo: no se pueden registrar salidas.'}
                            </p>
                        )}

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

            {/* Resultado de registrar una salida (no reinicia la cámara) */}
            {aviso && (
                <Modal tipo={aviso.tipo} onClose={() => setAviso(null)}>
                    <h3>{aviso.tipo === 'exito' ? '¡Éxito!' : 'Error'}</h3>
                    <p>{aviso.texto}</p>
                    <button className="btn-modal" onClick={() => setAviso(null)}>Aceptar</button>
                </Modal>
            )}

            <BarraNavegacion />
        </div>
    );
}

export default EscannerPage;
