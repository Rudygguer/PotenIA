import { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/GestionUsuariosPage.css';
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';
import Modal from '../components/Modal';
import IconoMisReportes from '../../public/icons/Mis reportes.svg?react';

function MisReportesPage() {
    const [reportes, setReportes] = useState([]);
    const [filtroDano, setFiltroDano] = useState('todos');
    const [imagenSeleccionada, setImagenSeleccionada] = useState(null); 
    
    const usuario = JSON.parse(sessionStorage.getItem('usuario'));
    const esAdmin = usuario?.rol === 'admin';
    const tituloPagina = esAdmin ? 'Reportes de Daños' : 'Mis Reportes';
    
    const [error, setError] = useState('');

    useEffect(() => {
        axios.get('/api/reportes')
            .then(res => setReportes(res.data))
            .catch(err => setError('No se pudieron cargar los reportes'));
    }, []);

    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />
            
            <HeaderModulo icono={<IconoMisReportes />} titulo={tituloPagina} />
            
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

            <div className="contenedor-lista-verde">
                {error && <p style={{ color: 'red', textAlign: 'center' }}>{error}</p>}
                
                <div className="lista-usuarios">
                    {reportes.filter(rep => filtroDano === 'todos' || rep.tipo_dano === filtroDano).length === 0 ? (
                        <p style={{ textAlign: 'center', marginTop: '20px' }}>No hay reportes que coincidan con el filtro.</p>
                    ) : (
                        reportes.filter(rep => filtroDano === 'todos' || rep.tipo_dano === filtroDano).map(rep => (
                            
                            <div key={rep.id_reporte} style={{ backgroundColor: 'white', border: '3px solid var(--verde)', padding: '15px', borderRadius: '15px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <strong style={{ color: 'var(--azul)', fontSize: '1.1rem' }}>{rep.producto}</strong>
                                    <span style={{ textTransform: 'capitalize', backgroundColor: 'var(--naranja)', color: 'white', padding: '3px 10px', borderRadius: '15px', fontSize: '0.75rem', fontWeight: 'bold' }}>
                                        {rep.tipo_dano}
                                    </span>
                                </div>
                                
                                <div style={{ backgroundColor: '#f9f9f9', padding: '8px', borderRadius: '5px', borderLeft: '3px solid var(--azul)'}}>
                                    <p style={{ fontSize: '0.9rem', margin: 0, fontStyle: 'italic' }}>
                                        "{rep.descripcion || 'Sin comentario adicional'}"
                                    </p>
                                </div>
                                
                                <p style={{ fontSize: '0.8rem', color: 'gray', margin: 0 }}>
                                    <strong>Reportado por:</strong> {rep.reportado_por} <br />
                                    <strong>Fecha y Hora:</strong> {new Date(rep.fecha_reporte).toLocaleString()}
                                </p>
                                
                                {rep.ruta_archivo && (
                                    <div style={{ marginTop: '5px' }}>
                                        <p style={{ fontSize: '0.8rem', margin: '0 0 5px 0', color: 'var(--azul)' }}>Haz clic para ampliar:</p>
                                        <img 
                                            src={rep.ruta_archivo} // [CAMBIO APLICADO AQUÍ] Cloudinary ya da la URL completa
                                            alt="Evidencia" 
                                            onClick={() => setImagenSeleccionada(rep.ruta_archivo)}
                                            onError={(e) => { e.target.style.display = 'none'; }}
                                            style={{ width: '100px', height: '100px', objectFit: 'cover', borderRadius: '8px', border: '2px solid var(--azul)', cursor: 'pointer' }} 
                                        />
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
            
            {imagenSeleccionada && (
                <Modal tipo="exito" onClose={() => setImagenSeleccionada(null)}>
                    <h3>Evidencia Fotográfica</h3>
                    <img 
                        src={imagenSeleccionada} // [CAMBIO APLICADO AQUÍ] 
                        alt="Evidencia grande" 
                        style={{ width: '100%', maxHeight: '60vh', objectFit: 'contain', borderRadius: '10px', margin: '15px 0' }} 
                    />
                    <button className="btn-modal" onClick={() => setImagenSeleccionada(null)}>Cerrar</button>
                </Modal>
            )}

            <BarraNavegacion />
        </div>
    );
}

export default MisReportesPage;