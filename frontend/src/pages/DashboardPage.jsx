import { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/GestionUsuariosPage.css'; // Reutilizamos estilos base
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';
import IconoDashboard from '../../public/icons/Dashboard metricas.svg?react';

// Estilos que se repiten en varias tarjetas
const estiloTarjeta = {
    backgroundColor: 'white',
    borderRadius: '10px',
    padding: '12px',
    textAlign: 'center',
    flex: '1 1 40%'
};
const estiloTitulo = { textAlign: 'center', color: 'var(--azul)', margin: '10px 0' };

function DashboardPage() {
    const [metricas, setMetricas] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        cargarMetricas();
    }, []);

    const cargarMetricas = async () => {
        try {
            // Usamos ruta relativa, asumiendo que axios.defaults.baseURL ya está configurado
            const respuesta = await axios.get('/api/dashboard');
            setMetricas(respuesta.data);
        } catch (err) {
            console.error(err);
            setError('No se pudieron cargar las métricas. Revisa la consola.');
        }
    };

    // Las tarjetas se definen como una lista de datos y luego se dibujan con map
    const tarjetasInventario = metricas ? [
        { valor: metricas.productos, titulo: 'Productos activos', color: 'var(--azul)' },
        { valor: metricas.unidades, titulo: 'Unidades en stock', color: 'var(--azul)' },
        { valor: metricas.agotados, titulo: 'Productos agotados', color: 'var(--naranja)' },
        { valor: metricas.stockBajo, titulo: `Stock bajo (${metricas.umbralStockBajo} o menos)`, color: 'var(--naranja)' }
    ] : [];

    // El producto más sacado marca el 100% de la barra; los demás se miden contra él
    const maximoSalidas = metricas && metricas.topSalidas.length > 0 ? metricas.topSalidas[0].total : 1;

    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />

            <HeaderModulo icono={<IconoDashboard />} titulo="Dashboard de métricas" />

            <div className="contenedor-lista-verde" style={{ height: 'auto', minHeight: '60vh' }}>
                {error && <p style={{ color: 'var(--naranja)', textAlign: 'center', fontWeight: 'bold' }}>{error}</p>}

                {metricas ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>

                        {/* 1. ESTADO DEL INVENTARIO */}
                        <h4 style={estiloTitulo}>Estado del inventario</h4>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                            {tarjetasInventario.map((tarjeta) => (
                                <div key={tarjeta.titulo} style={estiloTarjeta}>
                                    <h3 style={{ color: tarjeta.color, fontSize: '2rem' }}>{tarjeta.valor}</h3>
                                    <p>{tarjeta.titulo}</p>
                                </div>
                            ))}
                        </div>

                        {/* 2. MOVIMIENTO (salidas) */}
                        <h4 style={estiloTitulo}>Movimiento</h4>
                        <div style={estiloTarjeta}>
                            <h3 style={{ color: 'var(--azul)', fontSize: '2rem' }}>{metricas.salidasSemana.unidades}</h3>
                            <p>Unidades que salieron en los últimos 7 días ({metricas.salidasSemana.movimientos} salidas)</p>
                        </div>

                        <h4 style={estiloTitulo}>Top 5 productos con más salidas (30 días)</h4>
                        {metricas.topSalidas.length === 0 ? (
                            <p style={{ textAlign: 'center' }}>No hay salidas registradas en los últimos 30 días.</p>
                        ) : (
                            <div>
                                {metricas.topSalidas.map((producto) => (
                                    <div key={producto.nombre} style={{ marginBottom: '10px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                                            <span>{producto.nombre}</span>
                                            <span>{producto.total} unidades</span>
                                        </div>
                                        {/* Barra: su ancho es el porcentaje respecto al producto más sacado */}
                                        <div style={{ backgroundColor: 'white', borderRadius: '10px', height: '12px' }}>
                                            <div style={{
                                                width: `${(producto.total / maximoSalidas) * 100}%`,
                                                backgroundColor: 'var(--azul)',
                                                borderRadius: '10px',
                                                height: '12px'
                                            }}></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* 3. DAÑOS */}
                        <h4 style={estiloTitulo}>Daños</h4>
                        <div style={estiloTarjeta}>
                            <h3 style={{ color: 'var(--naranja)', fontSize: '2rem' }}>{metricas.reportes}</h3>
                            <p>Reportes de daños</p>
                        </div>

                        <h4 style={estiloTitulo}>Daños por tipo</h4>
                        {metricas.dañosPorTipo.length === 0 ? (
                            <p style={{ textAlign: 'center' }}>No hay reportes de daños registrados.</p>
                        ) : (
                            <ul style={{ listStyle: 'none', padding: 0 }}>
                                {metricas.dañosPorTipo.map((dano, index) => (
                                    <li key={index} style={{ backgroundColor: 'var(--naranja)', color: 'white', padding: '10px', borderRadius: '10px', marginBottom: '10px', display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ textTransform: 'capitalize', fontWeight: 'bold' }}>{dano.tipo_dano}</span>
                                        <span>{dano.cantidad} reportes</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                ) : (
                    !error && <p style={{ textAlign: 'center' }}>Cargando métricas...</p>
                )}
            </div>

            <BarraNavegacion />
        </div>
    );
}

export default DashboardPage;
