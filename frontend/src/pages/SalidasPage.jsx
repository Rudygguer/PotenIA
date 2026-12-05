import { useEffect, useState } from 'react';
import axios from 'axios';
import { Html5QrcodeScanner } from 'html5-qrcode';
import '../styles/GestionUsuariosPage.css';
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';
import Modal from '../components/Modal';
import IconoSalidas from '../../public/icons/Salidas.svg?react';
import { traducirLector } from '../utils/traducirLector';

function SalidasPage() {
    const [salidas, setSalidas] = useState([]);       // historial del usuario
    const [paso, setPaso] = useState('lista');        // 'lista' | 'escanear' | 'cantidad'
    const [intento, setIntento] = useState(0);        // sirve para reiniciar la cámara tras un error
    const [producto, setProducto] = useState(null);   // producto leído con el QR
    const [cantidad, setCantidad] = useState('1');
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');

    useEffect(() => {
        cargarSalidas();
    }, []);

    const cargarSalidas = async () => {
        try {
            const respuesta = await axios.get('/api/salidas');
            setSalidas(respuesta.data);
        } catch (err) {
            setError('No se pudieron cargar las salidas');
        }
    };

    // Paso 2: la cámara solo se enciende mientras estamos en el paso 'escanear'
    useEffect(() => {
        if (paso !== 'escanear') return;

        const scanner = new Html5QrcodeScanner('reader', {
            qrbox: { width: 250, height: 250 },
            fps: 10,
        });

        const onScanSuccess = async (decodedText) => {
            scanner.clear().catch(() => {}); // Apagamos la cámara al leer
            try {
                const respuesta = await axios.get(`/api/productos/qr/${decodedText}`);
                setProducto(respuesta.data);
                setCantidad('1');
                setPaso('cantidad');
            } catch (err) {
                setError(err.response?.data?.mensaje || 'Error al buscar el producto');
            }
        };

        scanner.render(onScanSuccess, () => {});
        const detenerTraduccion = traducirLector('reader'); // textos de la cámara en español

        return () => {
            detenerTraduccion();
            scanner.clear().catch(() => {});
        };
    }, [paso, intento]);

    const cancelar = () => {
        setProducto(null);
        setPaso('lista');
    };

    // Paso 3: enviamos la salida al backend
    const confirmarSalida = async () => {
        const cantidadNumero = Number(cantidad);
        if (!Number.isInteger(cantidadNumero) || cantidadNumero <= 0) {
            return setError('La cantidad debe ser un número entero mayor a 0');
        }

        try {
            const respuesta = await axios.post('/api/salidas', {
                id_producto: producto.id_producto,
                cantidad: cantidadNumero
            });
            setExito(`Salida registrada. Stock actual de ${producto.nombre}: ${respuesta.data.nuevo_stock} unidades`);
            setProducto(null);
            setPaso('lista');
            cargarSalidas();
        } catch (err) {
            setError(err.response?.data?.mensaje || 'Error al registrar la salida');
        }
    };

    // Al cerrar un error: si estábamos escaneando, reiniciamos la cámara
    const cerrarError = () => {
        setError('');
        setIntento(intento + 1);
    };

    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />
            <HeaderModulo icono={<IconoSalidas />} titulo="Salidas" />

            <div className="contenedor-lista-verde" style={paso === 'lista' ? {} : { height: 'auto', padding: '20px' }}>

                {/* PASO 1: lista de las salidas del usuario y botón para registrar una nueva */}
                {paso === 'lista' && (
                    <>
                        <div className="lista-usuarios">
                            {salidas.map((salida) => (
                                <div key={salida.id_salida} className="item-usuario">
                                    <div className="info-usuario-lista">
                                        <div>
                                            <span className="nombre-lista">{salida.producto}</span>
                                            <span style={{ fontSize: '0.8rem', display: 'block', marginTop: '2px' }}>
                                                Cantidad: {salida.cantidad} · {new Date(salida.fecha_salida).toLocaleString('es-CO')}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {salidas.length === 0 && <p className="mensaje-vacio">Aún no has registrado salidas</p>}
                        </div>

                        <button
                            className="btn-guardar"
                            style={{ margin: '15px auto 0', width: '90%', display: 'block' }}
                            onClick={() => setPaso('escanear')}
                        >
                            Registrar salida
                        </button>
                    </>
                )}

                {/* PASO 2: escanear el QR del producto que sale */}
                {paso === 'escanear' && (
                    <>
                        <p style={{ textAlign: 'center', marginBottom: '10px' }}>Escanea el código QR del producto que sale</p>
                        <div id="reader" style={{ width: '100%', maxWidth: '400px', margin: '0 auto' }}></div>
                        <button
                            className="btn-cancelar"
                            style={{ marginTop: '15px', width: '100%' }}
                            onClick={cancelar}
                        >
                            Cancelar
                        </button>
                    </>
                )}

                {/* PASO 3: preguntar la cantidad */}
                {paso === 'cantidad' && producto && (
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '10px', border: '3px solid var(--verde)' }}>
                        <h3 style={{ color: 'var(--azul)', textAlign: 'center', marginBottom: '15px' }}>{producto.nombre}</h3>
                        <p><strong>Stock disponible:</strong> {producto.stock} unidades</p>
                        <p><strong>Ubicación:</strong> {producto.ubicacion}</p>

                        {producto.activo && producto.stock > 0 ? (
                            <div style={{ marginTop: '20px' }}>
                                <label><strong>¿Cuántas unidades salen?</strong></label>
                                <input
                                    type="number"
                                    min="1"
                                    max={producto.stock}
                                    step="1"
                                    value={cantidad}
                                    onChange={(e) => setCantidad(e.target.value)}
                                    style={{ width: '100%', marginTop: '5px', marginBottom: '10px' }}
                                />
                                <button className="btn-guardar" style={{ width: '100%' }} onClick={confirmarSalida}>
                                    Confirmar salida
                                </button>
                            </div>
                        ) : (
                            <p style={{ marginTop: '20px', fontWeight: 'bold' }}>
                                {producto.activo ? 'Sin stock: no se pueden registrar salidas.' : 'Producto inactivo: no se pueden registrar salidas.'}
                            </p>
                        )}

                        <button className="btn-cancelar" style={{ marginTop: '15px', width: '100%' }} onClick={cancelar}>
                            Cancelar
                        </button>
                    </div>
                )}
            </div>

            {error && (
                <Modal tipo="error" onClose={cerrarError}>
                    <h3>Error</h3>
                    <p>{error}</p>
                    <button className="btn-modal" onClick={cerrarError}>Aceptar</button>
                </Modal>
            )}
            {exito && (
                <Modal tipo="exito" onClose={() => setExito('')}>
                    <h3>¡Éxito!</h3>
                    <p>{exito}</p>
                    <button className="btn-modal" onClick={() => setExito('')}>Aceptar</button>
                </Modal>
            )}

            <BarraNavegacion />
        </div>
    );
}

export default SalidasPage;
