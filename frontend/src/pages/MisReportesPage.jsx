import { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/GestionUsuariosPage.css';
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';

function MisReportesPage() {
    const [reportes, setReportes] = useState([]);
    const [error, setError] = useState('');

    useEffect(() => {
        // axios.defaults.baseURL ya tiene la URL del backend, y el interceptor de JWT pone el token
        axios.get('/api/reportes')
            .then(res => setReportes(res.data))
            .catch(err => setError('No se pudieron cargar los reportes'));
    }, []);

    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />
            <HeaderModulo icono={<span style={{fontSize: '24px', color: 'white'}}>📋</span>} titulo="Mis Reportes" />

            <div className="contenedor-lista-verde" style={{ height: 'auto', minHeight: '60vh' }}>
                {error && <p style={{ color: 'red' }}>{error}</p>}
                
                <div className="lista-usuarios">
                    {reportes.length === 0 ? (
                        <p style={{ textAlign: 'center', marginTop: '20px' }}>No has creado reportes aún.</p>
                    ) : (
                        reportes.map(rep => (
                            <div key={rep.id_reporte} className="item-usuario" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '10px', backgroundColor: 'var(--naranja)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                                    <strong>{rep.producto}</strong>
                                    <span style={{ textTransform: 'capitalize', backgroundColor: 'white', color: 'var(--naranja)', padding: '2px 8px', borderRadius: '10px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                        {rep.tipo_dano}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.9rem' }}>{rep.descripcion || 'Sin descripción'}</p>
                                <p style={{ fontSize: '0.8rem', opacity: 0.8 }}>Fecha: {new Date(rep.fecha_reporte).toLocaleDateString()}</p>
                                
                                {/* Si el backend devolvió una ruta de foto, mostramos la imagen */}
                                {rep.ruta_archivo && (
                                    <img 
                                        src={`${import.meta.env.VITE_API_URL}${rep.ruta_archivo}`} 
                                        alt="Evidencia" 
                                        style={{ width: '100%', maxWidth: '200px', borderRadius: '10px', border: '2px solid white' }} 
                                    />
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
            <BarraNavegacion />
        </div>
    );
}
export default MisReportesPage;