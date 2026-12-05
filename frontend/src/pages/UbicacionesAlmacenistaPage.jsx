import { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/GestionUsuariosPage.css';
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';
import IconoUbicacion from '../../public/icons/Gestion de ubicaciones.svg?react';

function UbicacionesAlmacenistaPage() {
    const [ubicaciones, setUbicaciones] = useState([]);
    const [filtroZona, setFiltroZona] = useState('todas'); 
    const [error, setError] = useState('');

    useEffect(() => {
        axios.get('/api/ubicaciones')
            .then(res => setUbicaciones(res.data))
            .catch(err => setError('No se pudieron cargar las ubicaciones de la bodega'));
    }, []);

    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />
            <HeaderModulo icono={<IconoUbicacion />} titulo="Ubicaciones de Bodega" />
            
            <div style={{ textAlign: 'center', marginBottom: '15px' }}>
                <select 
                    className="select-filtro" 
                    value={filtroZona} 
                    onChange={(e) => setFiltroZona(e.target.value)}
                >
                    <option value="todas">Todas las zonas</option>
                    <option value="General">General</option>
                    <option value="Refrigerada">Refrigerada</option>
                    <option value="Congelada">Congelada</option>
                    <option value="Temperatura ambiente">Temperatura ambiente</option>
                    <option value="Zona peligrosa">Zona peligrosa</option>
                    <option value="Cuarentena">Cuarentena</option>
                </select>
            </div>

            <div className="contenedor-lista-verde" style={{ height: '60vh' }}>
                {error && <p style={{ color: 'var(--naranja)', textAlign: 'center', fontWeight: 'bold' }}>{error}</p>}
                
                <div className="lista-usuarios">
                    {ubicaciones.filter(u => filtroZona === 'todas' || u.tipo_zona === filtroZona).length === 0 ? (
                        <p style={{ textAlign: 'center', marginTop: '20px' }}>No hay ubicaciones en esta zona.</p>
                    ) : (
                        ubicaciones.filter(u => filtroZona === 'todas' || u.tipo_zona === filtroZona).map(ubi => (
                            <div key={ubi.id_ubicacion} style={{ backgroundColor: 'white', border: '2px solid var(--azulClaro)', borderRadius: '10px', padding: '15px', marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <strong style={{ color: 'var(--azul)', fontSize: '1.1rem' }}>{ubi.codigo}</strong>
                                    {/* [NUEVO] Píldora del tipo de zona */}
                                    <span style={{ backgroundColor: 'white', color: 'var(--verde)', border: '1px solid var(--verde)', padding: '3px 8px', borderRadius: '10px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                        {ubi.tipo_zona || 'General'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.9rem', margin: 0 }}>{ubi.descripcion}</p>
                            </div>
                        ))
                    )}
                </div>
            </div>
            <BarraNavegacion />
        </div>
    );
}
export default UbicacionesAlmacenistaPage;