import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import Modal from './Modal';

// ⚠ PRUEBA: avisa cuando faltan 2 minutos (el token dura 3). Para producción: 5 * 60
const SEGUNDOS_AVISO = 2 * 60;

// Lee la fecha de vencimiento ("exp", en segundos) que viene dentro del token
function leerExpiracion() {
    const token = sessionStorage.getItem('token');
    if (!token) return null;
    try {
        const cuerpo = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(cuerpo)).exp * 1000;
    } catch {
        return null;
    }
}

function AvisoSesion() {
    const navigate = useNavigate();
    const ubicacion = useLocation();
    const [segundos, setSegundos] = useState(null);   // segundos que faltan (null = sin sesión)
    const [renovando, setRenovando] = useState(false);
    const [errorRenovar, setErrorRenovar] = useState('');

    // Cada segundo calculamos cuánto falta para que venza el token
    useEffect(() => {
        const revisar = () => {
            const exp = leerExpiracion();
            setSegundos(exp ? Math.max(0, Math.round((exp - Date.now()) / 1000)) : null);
        };
        revisar();
        const intervalo = setInterval(revisar, 1000);
        return () => clearInterval(intervalo);
    }, [ubicacion.pathname]);

    const cerrarSesion = () => {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('usuario');
        setSegundos(null);
        navigate('/login', { replace: true });
    };

    const extenderSesion = async () => {
        setRenovando(true);
        setErrorRenovar('');
        try {
            const respuesta = await axios.post('/api/auth/renovar');
            sessionStorage.setItem('token', respuesta.data.token);
            setSegundos(null);
        } catch {
            setErrorRenovar('No se pudo extender la sesión. Inicia sesión de nuevo.');
        } finally {
            setRenovando(false);
        }
    };

    if (segundos === null || segundos > SEGUNDOS_AVISO) return null;

    // Ya venció
    if (segundos === 0) {
        return (
            <Modal tipo="error">
                <h3>Tu sesión expiró</h3>
                <p>Por seguridad debes iniciar sesión de nuevo.</p>
                <button className="btn-modal" onClick={cerrarSesion}>Ir al inicio de sesión</button>
            </Modal>
        );
    }

    const min = Math.floor(segundos / 60);
    const seg = String(segundos % 60).padStart(2, '0');

    return (
        <Modal tipo="error">
            <h3>Tu sesión está por vencer</h3>
            <p>Se cerrará en <strong>{min}:{seg}</strong>. ¿Quieres seguir trabajando?</p>
            {errorRenovar && <p>{errorRenovar}</p>}
            <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '20px' }}>
                <button className="btn-cancelar" onClick={cerrarSesion}>Cerrar sesión</button>
                <button className="btn-modal" onClick={extenderSesion} disabled={renovando}>
                    {renovando ? 'Extendiendo...' : 'Extender sesión'}
                </button>
            </div>
        </Modal>
    );
}

export default AvisoSesion;
