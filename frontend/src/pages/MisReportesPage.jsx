import { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/GestionUsuariosPage.css';
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';

function MisReportesPage() {
    const [reportes, setReportes] = useState([]);
    const [filtroDano, setFiltroDano] = useState('todos');
    
    // Leemos el usuario del sessionStorage para saber quién está mirando
    const usuario = JSON.parse(sessionStorage.getItem('usuario'));
    const esAdmin = usuario?.rol === 'admin';
    const tituloPagina = esAdmin ? 'Reportes de Daños' : 'Mis Reportes';
    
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
            
            {/* El título ahora es dinámico */}
            <HeaderModulo icono={<span style={{fontSize: '24px', color: 'white'}}>📋</span>} titulo={tituloPagina} />
            
            {/* Selector de filtro */}
            <div style={{ textAlign: 'center', marginBottom: '15px' }}>
                <select 
                    className="select-filtro" 
                    value={filtroDano} 
                    onChange={(e) => setFiltroDano(e.target.value)}
                >
                    <option value="todos">Todos los daños</option>
                    <option value="aplastamiento">Aplastamiento</option>
                    <option value="perforacion">Perforación</option>
                    <option value="caidas">Caídas</option>
                    <option value="rasgaduras">Rasgaduras</option>
                    <option value="derrumbes">Derrumbes</option>
                    <option value="humedad">Humedad</option>
                    <option value="oxidacion">Oxidación</option>
                    <option value="plagas">Plagas</option>
                    <option value="derrames">Derrames</option>
                    <option value="caducidad">Caducidad</option>
                    <option value="otros">Otros</option>
                </select>
            </div>

            <div className="contenedor-lista-verde" style={{ height: 'auto', minHeight: '60vh' }}>
                {error && <p style={{ color: 'red', textAlign: 'center' }}>{error}</p>}
                
                <div className="lista-usuarios">
                    {/* Filtramos la lista antes de dibujarla */}
                    {reportes.filter(rep => filtroDano === 'todos' || rep.tipo_dano === filtroDano).length === 0 ? (
                        <p style={{ textAlign: 'center', marginTop: '20px' }}>No hay reportes que coincidan con el filtro.</p>
                    ) : (
                        reportes.filter(rep => filtroDano === 'todos' || rep.tipo_dano === filtroDano).map(rep => (
                            
                            // Nuevo diseño de tarjeta (blanca con borde naranja)
                            <div key={rep.id_reporte} style={{ backgroundColor: 'white', borderLeft: '5px solid var(--naranja)', padding: '15px', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <strong style={{ color: 'var(--azul)', fontSize: '1.1rem' }}>{rep.producto}</strong>
                                    <span style={{ textTransform: 'capitalize', backgroundColor: 'var(--naranja)', color: 'white', padding: '3px 10px', borderRadius: '15px', fontSize: '0.75rem', fontWeight: 'bold' }}>
                                        {rep.tipo_dano}
                                    </span>
                                </div>
                                
                                <p style={{ fontSize: '0.9rem', margin: 0 }}>{rep.descripcion || 'Sin descripción adicional'}</p>
                                
                                <p style={{ fontSize: '0.8rem', color: 'gray', margin: 0 }}>
                                    <strong>Reportado por:</strong> {rep.reportado_por} | <strong>Fecha:</strong> {new Date(rep.fecha_reporte).toLocaleDateString()}
                                </p>
                                
                                {/* Si el backend devolvió una ruta de foto, mostramos la imagen */}
                                {rep.ruta_archivo && (
                                    <img 
                                        src={`${import.meta.env.VITE_API_URL}${rep.ruta_archivo}`} 
                                        alt="Evidencia" 
                                        style={{ width: '100px', height: '100px', objectFit: 'cover', borderRadius: '8px', marginTop: '5px', border: '1px solid #ddd' }} 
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