import { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/GestionUsuariosPage.css'; // Reutilizamos estilos base
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';
import IconoDashboard from '../../public/icons/Dashboard metricas.svg?react';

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

    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />
            
            <HeaderModulo icono={<IconoDashboard />} titulo="Dashboard de métricas" />

            <div className="contenedor-lista-verde" style={{ height: 'auto', minHeight: '60vh' }}>
                {error && <p style={{ color: 'var(--naranja)', textAlign: 'center', fontWeight: 'bold' }}>{error}</p>}
                
                {metricas ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        {/* Tarjetas de totales */}
                        <div style={{ display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
                            <div>
                                <h3 style={{ color: 'var(--azul)', fontSize: '2rem' }}>{metricas.usuarios}</h3>
                                <p>Usuarios Activos</p>
                            </div>
                            <div>
                                <h3 style={{ color: 'var(--azul)', fontSize: '2rem' }}>{metricas.productos}</h3>
                                <p>Productos</p>
                            </div>
                            <div>
                                <h3 style={{ color: 'var(--naranja)', fontSize: '2rem' }}>{metricas.reportes}</h3>
                                <p>Reportes de Daños</p>
                            </div>
                        </div>

                        {/* Lista de daños por tipo */}
                        <div style={{ marginTop: '20px' }}>
                            <h4 style={{ textAlign: 'center', color: 'var(--azul)', marginBottom: '10px' }}>Daños por tipo</h4>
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