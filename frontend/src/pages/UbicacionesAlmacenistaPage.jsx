import { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/GestionUsuariosPage.css';
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';

function UbicacionesAlmacenistaPage() {
    // [ESTADO] Guarda la lista de ubicaciones que trae el backend
    const [ubicaciones, setUbicaciones] = useState([]);
    const [error, setError] = useState('');

    // [EFECTO] Se ejecuta al cargar la página para pedir los datos
    useEffect(() => {
        axios.get('/api/ubicaciones')
            .then(res => setUbicaciones(res.data))
            .catch(err => setError('No se pudieron cargar las ubicaciones de la bodega'));
    }, []);

    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />
            
            {/* Usamos un emoji temporal para evitar problemas con los SVG */}
            <HeaderModulo icono={<span style={{fontSize: '24px', color: 'white'}}>📍</span>} titulo="Ubicaciones de Bodega" />
            
            <div className="contenedor-lista-verde" style={{ height: '65vh' }}>
                {error && <p style={{ color: 'var(--naranja)', textAlign: 'center', fontWeight: 'bold' }}>{error}</p>}
                
                <p style={{ textAlign: 'center', marginBottom: '15px', color: 'var(--azul)' }}>
                    Consulta las zonas disponibles para almacenar productos:
                </p>

                <div className="lista-usuarios">
                    {ubicaciones.length === 0 ? (
                        <p style={{ textAlign: 'center', marginTop: '20px' }}>No hay ubicaciones registradas.</p>
                    ) : (
                        ubicaciones.map(ubi => (
                            <div key={ubi.id_ubicacion} style={{ 
                                backgroundColor: 'white', 
                                border: '2px solid var(--azulClaro)', 
                                borderRadius: '10px', 
                                padding: '15px',
                                marginBottom: '10px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '5px'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <strong style={{ color: 'var(--azul)', fontSize: '1.1rem' }}>
                                        {ubi.codigo}
                                    </strong>
                                    <span style={{ 
                                        backgroundColor: 'var(--verde)', 
                                        color: 'white', 
                                        padding: '3px 8px', 
                                        borderRadius: '5px', 
                                        fontSize: '0.8rem',
                                        textTransform: 'capitalize'
                                    }}>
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