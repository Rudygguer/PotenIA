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
    const [filtroUbicacion, setFiltroUbicacion] = useState(''); // '' = todas las ubicaciones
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

    // Ubicaciones distintas que tienen productos (se sacan de los mismos productos, sin pedir nada más al servidor)
    const ubicaciones = [...new Set(productos.map(p => p.codigo))].sort();

    // Productos que se ven según el filtro elegido
    const visibles = filtroUbicacion
        ? productos.filter(p => p.codigo === filtroUbicacion)
        : productos;

    const todosVisiblesSeleccionados = visibles.length > 0 && visibles.every(p => seleccionados.includes(p.id_producto));

    // Marca (o desmarca) solo los productos que se ven. Lo que ya estaba seleccionado en otras ubicaciones se conserva
    const seleccionarVisibles = () => {
        const idsVisibles = visibles.map(p => p.id_producto);
        if (todosVisiblesSeleccionados) {
            setSeleccionados(seleccionados.filter(id => !idsVisibles.includes(id)));
        } else {
            setSeleccionados([...new Set([...seleccionados, ...idsVisibles])]);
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
                <HeaderModulo icono={<IconoQR />} titulo="Generar QR" />

            <div className="contenedor-lista-verde">
                {error && <p style={{ color: 'var(--naranja)', textAlign: 'center', marginBottom: '10px' }}>{error}</p>}
                
                <p style={{ textAlign: 'center', marginBottom: '15px', fontWeight: 'bold' }}>Selecciona los productos a imprimir:</p>

                {/* Filtro por ubicación y selección rápida de lo que se ve */}
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
                    <select
                        value={filtroUbicacion}
                        onChange={(e) => setFiltroUbicacion(e.target.value)}
                        style={{ flex: 1, minWidth: '180px', padding: '8px', borderRadius: '8px', border: '2px solid var(--azul)', color: 'var(--azul)', fontFamily: 'var(--letraTextos)' }}
                    >
                        <option value="">Todas las ubicaciones</option>
                        {ubicaciones.map(codigo => (
                            <option key={codigo} value={codigo}>{codigo}</option>
                        ))}
                    </select>
                    <button
                        type="button"
                        className="btn-guardar"
                        style={{ padding: '8px 12px' }}
                        onClick={seleccionarVisibles}
                        disabled={visibles.length === 0}
                    >
                        {todosVisiblesSeleccionados ? 'Quitar los que se ven' : `Seleccionar los que se ven (${visibles.length})`}
                    </button>
                </div>

                {visibles.length === 0 && (
                    <p style={{ textAlign: 'center', marginBottom: '10px' }}>No hay productos en esta ubicación.</p>
                )}

                <div className="lista-usuarios">
                    {visibles.map((producto) => (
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
                                    <small style={{ display: 'block', opacity: 0.85 }}>{producto.codigo}</small>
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