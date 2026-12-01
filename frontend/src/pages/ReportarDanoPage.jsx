import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import '../styles/GestionUsuariosPage.css';
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';
import Modal from '../components/Modal';

function ReportarDanoPage() {
    const navigate = useNavigate();
    const [productos, setProductos] = useState([]);
    const [ubicaciones, setUbicaciones] = useState([]);
    const [formData, setFormData] = useState({
        id_producto: '', tipo_dano: 'aplastamiento', descripcion: '', id_ubicacion: ''
    });
    const [foto, setFoto] = useState(null);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');

    const TIPOS_DANO = [
        'aplastamiento', 'perforacion', 'caidas', 'rasgaduras', 'derrumbes', 
        'humedad', 'oxidacion', 'plagas', 'derrames', 'caducidad', 'otros'
    ];

    useEffect(() => {
        // Cargamos productos y ubicaciones para los selectores
        axios.get('/api/productos').then(res => setProductos(res.data));
        axios.get('/api/ubicaciones').then(res => setUbicaciones(res.data));
    }, []);

    const handleGuardar = async (e) => {
        e.preventDefault();
        if (!formData.id_producto || !formData.tipo_dano) {
            return setError('Debes seleccionar un producto y un tipo de daño.');
        }

        // Usamos FormData porque vamos a enviar un archivo (la foto)
        const data = new FormData();
        data.append('id_producto', formData.id_producto);
        data.append('tipo_dano', formData.tipo_dano);
        data.append('descripcion', formData.descripcion);
        data.append('id_ubicacion', formData.id_ubicacion);
        if (foto) {
            data.append('foto', foto); // 'foto' es el nombre que espera Multer en el backend
        }

        try {
            // Al enviar FormData, axios necesita el header multipart/form-data
            await axios.post('/api/reportes', data, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setExito('Reporte de daño registrado correctamente');
            setTimeout(() => navigate('/mis-reportes'), 2000); // Redirigimos después de 2 seg
        } catch (err) {
            setError(err.response?.data?.mensaje || 'Error al crear el reporte');
        }
    };

    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />
            <HeaderModulo icono={<span style={{fontSize: '24px', color: 'white'}}>⚠️</span>} titulo="Reportar Daño" />

            <div className="contenedor-lista-verde" style={{ height: 'auto' }}>
                <form onSubmit={handleGuardar} className="formulario-usuario">
                    <label>Producto Afectado</label>
                    <select value={formData.id_producto} onChange={e => setFormData({...formData, id_producto: e.target.value})} required>
                        <option value="">Selecciona un producto</option>
                        {productos.map(p => <option key={p.id_producto} value={p.id_producto}>{p.nombre}</option>)}
                    </select>

                    <label>Tipo de Daño</label>
                    <select value={formData.tipo_dano} onChange={e => setFormData({...formData, tipo_dano: e.target.value})} required>
                        {TIPOS_DANO.map(tipo => <option key={tipo} value={tipo}>{tipo}</option>)}
                    </select>

                    <label>Ubicación (Opcional)</label>
                    <select value={formData.id_ubicacion} onChange={e => setFormData({...formData, id_ubicacion: e.target.value})}>
                        <option value="">Selecciona ubicación</option>
                        {ubicaciones.map(u => <option key={u.id_ubicacion} value={u.id_ubicacion}>{u.codigo} - {u.descripcion}</option>)}
                    </select>

                    <label>Descripción del daño</label>
                    <input type="text" value={formData.descripcion} onChange={e => setFormData({...formData, descripcion: e.target.value})} placeholder="Detalla lo que pasó..." />

                    <label>Evidencia Fotográfica (Opcional)</label>
                    <input type="file" accept="image/*" onChange={e => setFoto(e.target.files[0])} style={{ padding: '10px', border: 'none' }} />

                    <div className="botones-formulario">
                        <button type="button" className="btn-cancelar" onClick={() => navigate('/almacenista')}>Cancelar</button>
                        <button type="submit" className="btn-guardar">Guardar Reporte</button>
                    </div>
                </form>
            </div>

            {error && <Modal tipo="error" onClose={() => setError('')}><h3>Error</h3><p>{error}</p><button className="btn-modal" onClick={() => setError('')}>Aceptar</button></Modal>}
            {exito && <Modal tipo="exito" onClose={() => setExito('')}><h3>¡Éxito!</h3><p>{exito}</p></Modal>}
            <BarraNavegacion />
        </div>
    );
}
export default ReportarDanoPage;