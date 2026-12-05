import { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/GestionUsuariosPage.css';
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import BotonesCrud from '../components/BotonesCrud';
import Modal from '../components/Modal';
import HeaderModulo from '../components/HeaderModulo';
import IconoUbicacion from '../../public/icons/Gestion de ubicaciones.svg?react';

const URL_API = '/api';

const formularioVacio = {
    edificio: 'Bodega Principal',
    pasillo: 'A',
    nivel: '1',
    estante: '01',
    descripcion: '',
    tipo_zona: 'General'
};

function GestionUbicacionesPage() {
    const [ubicaciones, setUbicaciones] = useState([]);
    const [ubicacionSeleccionada, setUbicacionSeleccionada] = useState(null);
    const [editando, setEditando] = useState(false);
    const [formData, setFormData] = useState(formularioVacio);
    const [modalFormulario, setModalFormulario] = useState(false);
    const [modalConfirmarEliminar, setModalConfirmarEliminar] = useState(false);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');

    // Listas fijas para estandarizar
    const EDIFICIOS = ['Bodega Principal', 'Bodega Norte', 'Bodega Sur'];
    const PASILLOS = ['A', 'B', 'C', 'D', 'E'];
    const NIVELES = ['1', '2', '3', '4'];
    const ESTANTES = ['01', '02', '03', '04', '05', '06'];
    const TIPOS_ZONA = ['General', 'Refrigerada', 'Congelada', 'Temperatura ambiente', 'Zona peligrosa', 'Cuarentena'];

    useEffect(() => {
        cargarUbicaciones();
    }, []);

    const cargarUbicaciones = async () => {
        try {
            // /resumen trae TODAS las ubicaciones (también las desactivadas, para poder reactivarlas)
            // con el total de productos y el stock de cada una
            const respuesta = await axios.get(`${URL_API}/ubicaciones/resumen`);
            setUbicaciones(respuesta.data);
        } catch (err) {
            setError('No se pudieron cargar las ubicaciones');
        }
    };

    const abrirCrear = () => {
        setEditando(false);
        setUbicacionSeleccionada(null);
        setFormData(formularioVacio);
        setModalFormulario(true);
    };

    const abrirEditar = () => {
        if (!ubicacionSeleccionada) return setError('Por favor, selecciona una ubicación primero.');
        setEditando(true);
        setFormData({
            edificio: ubicacionSeleccionada.edificio,
            pasillo: ubicacionSeleccionada.pasillo,
            nivel: ubicacionSeleccionada.nivel ? ubicacionSeleccionada.nivel.toString() : '1',
            estante: ubicacionSeleccionada.estante,
            descripcion: ubicacionSeleccionada.descripcion,
            tipo_zona: ubicacionSeleccionada.tipo_zona
        });
        setModalFormulario(true);
    };

    const guardarUbicacion = async (e) => {
        e.preventDefault();
        if (!formData.descripcion.trim()) {
            return setError('La descripción es obligatoria');
        }

        try {
            if (editando) {
                await axios.put(`${URL_API}/ubicaciones/${ubicacionSeleccionada.id_ubicacion}`, formData);
                setExito('Ubicación actualizada correctamente');
            } else {
                await axios.post(`${URL_API}/ubicaciones`, formData);
                setExito('Ubicación creada correctamente');
            }
            setModalFormulario(false);
            cargarUbicaciones();
            setUbicacionSeleccionada(null);
        } catch (err) {
            setError(err.response?.data?.mensaje || 'Error al guardar la ubicación');
        }
    };

    const solicitarEliminar = () => {
        if (!ubicacionSeleccionada) return setError('Por favor, selecciona una ubicación primero.');
        setModalConfirmarEliminar(true);
    };

    const ejecutarEliminar = async () => {
        try {
            await axios.delete(`${URL_API}/ubicaciones/${ubicacionSeleccionada.id_ubicacion}`);
            setExito('Ubicación desactivada');
            setModalConfirmarEliminar(false);
            cargarUbicaciones();
            setUbicacionSeleccionada(null);
        } catch (err) {
            setError(err.response?.data?.mensaje || 'Error al desactivar');
            setModalConfirmarEliminar(false);
        }
    };

    const reactivarUbicacion = async () => {
        try {
            await axios.put(`${URL_API}/ubicaciones/reactivar/${ubicacionSeleccionada.id_ubicacion}`);
            setExito('Ubicación reactivada');
            cargarUbicaciones();
            setUbicacionSeleccionada(null);
        } catch (err) {
            setError(err.response?.data?.mensaje || 'Error al reactivar');
        }
    };

    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />
            <HeaderModulo icono={<IconoUbicacion />} titulo="Gestión de ubicaciones" />

            <div className="contenedor-lista-verde">
                <div className="lista-usuarios">
                    {ubicaciones.map((ubi) => (
                        <div
                            key={ubi.id_ubicacion}
                            className={`item-usuario ${!ubi.activo ? 'inactivo' : ''} ${ubicacionSeleccionada?.id_ubicacion === ubi.id_ubicacion ? 'seleccionado' : ''}`}
                            onClick={() => setUbicacionSeleccionada(ubi)}
                        >
                            <div className="info-usuario-lista">
                                <div>
                                    <span className="nombre-lista">{ubi.codigo}</span>
                                    <span style={{ fontSize: '0.8rem', display: 'block', marginTop: '2px' }}>
                                        {ubi.descripcion}
                                    </span>
                                    <span style={{ fontSize: '0.75rem', display: 'block', marginTop: '2px' }}>
                                        {ubi.total_productos} {ubi.total_productos === 1 ? 'producto' : 'productos'} · stock {ubi.stock_total}
                                        {!ubi.activo && ' · Desactivada'}
                                    </span>
                                    {/* [NUEVO] Píldora del tipo de zona */}
                                    <span style={{ 
                                        backgroundColor: 'white', 
                                        color: 'var(--azul)', 
                                        padding: '2px 8px', 
                                        borderRadius: '10px', 
                                        fontSize: '0.7rem', 
                                        fontWeight: 'bold',
                                        display: 'inline-block',
                                        marginTop: '5px'
                                    }}>
                                        {ubi.tipo_zona}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                    {ubicaciones.length === 0 && <p className="mensaje-vacio">No hay ubicaciones registradas</p>}
                </div>

                <BotonesCrud
                    onNuevo={abrirCrear}
                    onEditar={abrirEditar}
                    onEliminar={solicitarEliminar}
                    onReactivar={reactivarUbicacion}
                    mostrarReactivar={ubicacionSeleccionada && !ubicacionSeleccionada.activo}
                />
            </div>

            {/* MODAL FORMULARIO */}
            {modalFormulario && (
                <Modal tipo="exito" onClose={() => setModalFormulario(false)}>
                    <h3>{editando ? 'Editar Ubicación' : 'Registrar Ubicación'}</h3>
                    <form onSubmit={guardarUbicacion} className="formulario-usuario">
                        
                        <label>Edificio</label>
                        <select value={formData.edificio} onChange={(e) => setFormData({...formData, edificio: e.target.value})}>
                            {EDIFICIOS.map(ed => <option key={ed} value={ed}>{ed}</option>)}
                        </select>

                        <label>Pasillo</label>
                        <select value={formData.pasillo} onChange={(e) => setFormData({...formData, pasillo: e.target.value})}>
                            {PASILLOS.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>

                        <label>Nivel</label>
                        <select value={formData.nivel} onChange={(e) => setFormData({...formData, nivel: e.target.value})}>
                            {NIVELES.map(n => <option key={n} value={n}>{n}</option>)}
                        </select>

                        <label>Estante</label>
                        <select value={formData.estante} onChange={(e) => setFormData({...formData, estante: e.target.value})}>
                            {ESTANTES.map(e => <option key={e} value={e}>{e}</option>)}
                        </select>

                        <label>Tipo de Zona</label>
                        <select value={formData.tipo_zona} onChange={(e) => setFormData({...formData, tipo_zona: e.target.value})}>
                            {TIPOS_ZONA.map(tz => <option key={tz} value={tz}>{tz}</option>)}
                        </select>

                        <label>Descripción (Ej: Estante de aseo)</label>
                        <input 
                            type="text" 
                            value={formData.descripcion} 
                            onChange={(e) => setFormData({...formData, descripcion: e.target.value})} 
                            required 
                        />

                        <div className="botones-formulario">
                            <button type="button" className="btn-cancelar" onClick={() => setModalFormulario(false)}>Cancelar</button>
                            <button type="submit" className="btn-guardar">{editando ? 'Guardar Cambios' : 'Crear Ubicación'}</button>
                        </div>
                    </form>
                </Modal>
            )}

            {/* MODALES DE CONFIRMACIÓN Y MENSAJES (Igual que en productos) */}
            {modalConfirmarEliminar && (
                <Modal tipo="error" onClose={() => setModalConfirmarEliminar(false)}>
                    <h3>Confirmar Acción</h3>
                    <p>¿Seguro que deseas desactivar <strong>{ubicacionSeleccionada?.codigo}</strong>?</p>
                    <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '20px' }}>
                        <button className="btn-cancelar" onClick={() => setModalConfirmarEliminar(false)}>Cancelar</button>
                        <button className="btn-eliminar" onClick={ejecutarEliminar}>Sí, desactivar</button>
                    </div>
                </Modal>
            )}

            {error && <Modal tipo="error" onClose={() => setError('')}><h3>Error</h3><p>{error}</p><button className="btn-modal" onClick={() => setError('')}>Aceptar</button></Modal>}
            {exito && <Modal tipo="exito" onClose={() => setExito('')}><h3>¡Éxito!</h3><p>{exito}</p><button className="btn-modal" onClick={() => setExito('')}>Aceptar</button></Modal>}

            <BarraNavegacion />
        </div>
    );
}

export default GestionUbicacionesPage;