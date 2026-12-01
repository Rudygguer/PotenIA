import { useState, useEffect } from 'react';
import axios from 'axios';
import QRCode from 'react-qr-code'; // Usamos la misma librería
import '../styles/GestionUsuariosPage.css';
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';
import IconoQR from '../../public/icons/Generar QR.svg?react';

function GenerarQRPage() {
    const [productos, setProductos] = useState([]);
    const [seleccionados, setSeleccionados] = useState([]);
    const [mostrarImpresion, setMostrarImpresion] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        cargarProductos();
    }, []);

    const cargarProductos = async () => {
        try {
            const respuesta = await axios.get('/api/productos');
            // Filtramos para que solo aparezcan los productos activos
            setProductos(respuesta.data.filter(p => p.activo === true));
        } catch (err) {
            setError('No se pudieron cargar los productos');
        }
    };

    // Maneja el check/uncheck de un producto
    const toggleSeleccion = (id_producto) => {
        if (seleccionados.includes(id_producto)) {
            setSeleccionados(seleccionados.filter(id => id !== id_producto));
        } else {
            setSeleccionados([...seleccionados, id_producto]);
        }
    };

    // Prepara la vista de impresión
    const generarQRCodes = () => {
        if (seleccionados.length === 0) return setError('Selecciona al menos un producto');
        setMostrarImpresion(true);
        // Esperamos un momento a que React dibuje los QRs y lanzamos la ventana de imprimir
        setTimeout(() => window.print(), 500); 
    };

    // Si estamos en modo impresión, mostramos solo los QRs (para que no salga el menú en el papel)
    if (mostrarImpresion) {
        return (
            <div style={{ padding: '20px', backgroundColor: 'white', minHeight: '100vh' }}>
                <button 
                    onClick={() => setMostrarImpresion(false)} 
                    style={{ marginBottom: '20px', padding: '10px', backgroundColor: 'var(--azul)', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                    className="no-print"
                >
                    Volver a la selección
                </button>
                
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', justifyContent: 'center' }}>
                    {productos.filter(p => seleccionados.includes(p.id_producto)).map(p => (
                        <div key={p.id_producto} style={{ border: '2px dashed #ccc', padding: '15px', textAlign: 'center', width: '200px', pageBreakInside: 'avoid' }}>
                            <QRCode value={p.qr_code || 'SIN-CODIGO'} size={150} />
                            <p style={{ marginTop: '10px', fontWeight: 'bold', fontSize: '12px', wordWrap: 'break-word' }}>{p.nombre}</p>
                            <p style={{ fontSize: '10px' }}>{p.qr_code}</p>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // Vista normal de selección
    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />
            <HeaderModulo icono={<IconoQR />} titulo="Generar Etiquetas QR" />

            <div className="contenedor-lista-verde">
                {error && <p style={{ color: 'var(--naranja)', textAlign: 'center', marginBottom: '10px' }}>{error}</p>}
                
                <p style={{ textAlign: 'center', marginBottom: '15px', fontWeight: 'bold' }}>Selecciona los productos a imprimir:</p>

                <div className="lista-usuarios">
                    {productos.map((producto) => (
                        <div 
                            key={producto.id_producto} 
                            className={`item-usuario ${seleccionados.includes(producto.id_producto) ? 'seleccionado' : ''}`}
                            onClick={() => toggleSeleccion(producto.id_producto)}
                            style={{ cursor: 'pointer' }}
                        >
                            <div className="info-usuario-lista">
                                {/* Checkbox visual */}
                                <div style={{ width: '20px', height: '20px', border: '2px solid white', borderRadius: '4px', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: seleccionados.includes(producto.id_producto) ? 'var(--naranja)' : 'transparent' }}>
                                    {seleccionados.includes(producto.id_producto) && '✓'}
                                </div>
                                <div>
                                    <span className="nombre-lista">{producto.nombre}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <button 
                    className="btn-guardar" 
                    style={{ marginTop: '20px', width: '100%', padding: '15px', fontSize: '1.1rem' }}
                    onClick={generarQRCodes}
                >
                    Generar {seleccionados.length} Códigos QR
                </button>
            </div>
            <BarraNavegacion />
        </div>
    );
}

export default GenerarQRPage;