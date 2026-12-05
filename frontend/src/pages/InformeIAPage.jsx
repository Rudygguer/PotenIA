import { useState } from 'react';
import axios from 'axios';
import '../styles/GestionUsuariosPage.css'; // Reutilizamos estilos base
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';
import Modal from '../components/Modal';
import IconoIA from '../../public/icons/Generar informe IA.svg?react';

function InformeIAPage() {
    const [informe, setInforme] = useState('');        // texto que devuelve la IA
    const [generado, setGenerado] = useState('');      // fecha y hora en que se generó
    const [cargando, setCargando] = useState(false);   // true mientras esperamos a la IA
    const [error, setError] = useState('');

    const generarInforme = async () => {
        setCargando(true);
        setError('');
        try {
            const respuesta = await axios.post('/api/ia');
            setInforme(respuesta.data.informe);
            setGenerado(new Date(respuesta.data.generado).toLocaleString('es-CO'));
        } catch (err) {
            setError(err.response?.data?.mensaje || 'No se pudo generar el informe');
        } finally {
            // Se ejecuta siempre, haya salido bien o mal: volvemos a habilitar el botón
            setCargando(false);
        }
    };

    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />
            <HeaderModulo icono={<IconoIA />} titulo="Informe con IA" />

            <div className="contenedor-lista-verde" style={{ height: 'auto', minHeight: '60vh', padding: '20px' }}>
                <p style={{ textAlign: 'center', marginBottom: '15px' }}>
                    La IA analiza el estado actual del inventario y escribe un informe con recomendaciones.
                </p>

                <button
                    className="btn-guardar"
                    style={{ width: '100%' }}
                    onClick={generarInforme}
                    disabled={cargando}
                >
                    {cargando ? 'Generando informe...' : 'Generar informe'}
                </button>

                {informe && (
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '10px', marginTop: '20px', border: '3px solid var(--verde)' }}>
                        <p style={{ fontSize: '0.8rem', color: 'var(--azul)', fontWeight: 'bold', marginBottom: '10px' }}>
                            Generado el {generado}
                        </p>
                        {/* pre-wrap respeta los saltos de línea del texto de la IA; se muestra como texto plano */}
                        <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>{informe}</div>
                    </div>
                )}
            </div>

            {error && (
                <Modal tipo="error" onClose={() => setError('')}>
                    <h3>Error</h3>
                    <p>{error}</p>
                    <button className="btn-modal" onClick={() => setError('')}>Aceptar</button>
                </Modal>
            )}

            <BarraNavegacion />
        </div>
    );
}

export default InformeIAPage;
