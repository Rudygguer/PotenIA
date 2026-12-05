import axios from 'axios';
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom' //  1. Importamos el navegador
import './styles/global.css' // 2. Importamos TU css global
import App from './App.jsx'


// Se ejecuta antes de CADA petición de axios, en toda la app
axios.interceptors.request.use((config) => {
    const token = sessionStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Si el servidor dice 401 (token vencido o inválido) en cualquier pantalla, volvemos al login.
// El login mismo se excluye: allí un 401 solo significa "contraseña incorrecta".
axios.interceptors.response.use(
    (respuesta) => respuesta,
    (error) => {
        const url = error.config?.url || '';
        if (error.response?.status === 401 && !url.includes('/auth/login') && sessionStorage.getItem('token')) {
            sessionStorage.removeItem('token');
            sessionStorage.removeItem('usuario');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

axios.defaults.baseURL = import.meta.env.VITE_API_URL;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter> {/*  3. Envolvemos la App con el Router */}
      <App />
    </BrowserRouter>
  </StrictMode>,
)