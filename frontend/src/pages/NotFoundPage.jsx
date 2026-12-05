import { useNavigate } from 'react-router-dom';
import '../styles/NotFoundPage.css';

function NotFoundPage() {
    const navigate = useNavigate();

    // Según la sesión, "volver" lleva al menú del rol o al login
    const irAlMenu = () => {
        let usuario = null;
        try { usuario = JSON.parse(sessionStorage.getItem('usuario')); } catch { /* sin sesión */ }
        if (!sessionStorage.getItem('token') || !usuario) navigate('/login', { replace: true });
        else navigate(usuario.rol === 'admin' ? '/admin' : '/almacenista', { replace: true });
    };

    const hayMenu = !!sessionStorage.getItem('token');

    return (
        <div className="no-encontrada">
            <img src="/imagenes/Logo_Potenia.png" alt="PotenIA" className="no-encontrada-logo" />
            <h1>404</h1>
            <h2>Esta página no existe</h2>
            <p>La dirección que intentaste abrir no está en PotenIA.</p>
            <button className="btn-modal" onClick={irAlMenu}>
                {hayMenu ? 'Volver al menú' : 'Ir al inicio de sesión'}
            </button>
        </div>
    );
}

export default NotFoundPage;
