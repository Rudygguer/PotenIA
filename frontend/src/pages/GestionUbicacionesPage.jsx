// ---------- IMPORTACIONES ----------
import { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/GestionUsuariosPage.css'; // reutilizamos estilos de lista, formulario y modales

import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import BotonesCrud from '../components/BotonesCrud';
import Modal from '../components/Modal';
import HeaderModulo from '../components/HeaderModulo';
// Ícono propio de ubicaciones (el archivo del paso 1)
import IconoUbicaciones from '../../public/icons/Gestion de ubicaciones.svg?react';

const URL_API = '/api';

// Formulario vacío. Está FUERA del componente porque no cambia y se usa en dos sitios.
const formularioVacio = {
    codigo: '',
    descripcion: '',
    tipo_zona: ''
};

function GestionUbicacionesPage() {

    // ---------- ESTADOS ----------
    const [ubicaciones, setUbicaciones] = useState([]);            // lista que llega del backend
    const [busqueda, setBusqueda] = useState('');                  // texto del buscador
    const [ubicacionSeleccionada, setUbicacionSeleccionada] = useState(null); // null = nadie seleccionado
    const [editando, setEditando] = useState(false);               // false = crear, true = editar
    const [formData, setFormData] = useState(formularioVacio);     // lo que se escribe en el formulario
    const [modalFormulario, setModalFormulario] = useState(false);
    const [modalConfirmarEliminar, setModalConfirmarEliminar] = useState(false);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');

    // ---------- EFECTO ----------
    // Al abrir la página (una sola vez, por el []) pedimos la lista
    useEffect(() => {
        cargarUbicaciones();
    }, []);

    // ---------- FUNCIONES: CARGAR DATOS ----------
    const cargarUbicaciones = async () => {
        try {
            const respuesta = await axios.get(`${URL_API}/ubicaciones/resumen`);
            setUbicaciones(respuesta.data);
        } catch (err) {
            console.error('Error al cargar ubicaciones', err);
            setError(err.response?.data?.mensaje || 'No se pudo conectar con el servidor. ¿Está encendido el backend?');
        }
    };

    // ---------- FUNCIONES: ABRIR FORMULARIOS ----------
    // Botón "Nuevo": formulario vacío en modo crear
    const abrirCrear = () => {
        setEditando(false);
        setUbicacionSeleccionada(null);
        setFormData(formularioVacio);
        setModalFormulario(true);
    };

    // Botón "Editar": formulario lleno con la ubicación seleccionada
    const abrirEditar = () => {
        if (!ubicacionSeleccionada) {
            setError('Por favor, selecciona una ubicación de la lista primero.');
            return; // salimos sin abrir nada
        }
        setEditando(true);
        setFormData({
            codigo: ubicacionSeleccionada.codigo,
            descripcion: ubicacionSeleccionada.descripcion,
            tipo_zona: ubicacionSeleccionada.tipo_zona || '' // null → ''
        });
        setModalFormulario(true);
    };

    // ---------- FUNCIONES: GUARDAR (crear o editar) ----------
    // Las validaciones las hace el backend; aquí solo mostramos el mensaje que responda.
    const guardarUbicacion = async (e) => {
        e.preventDefault(); // evita que el navegador recargue la página
        try {
            if (editando) {
                await axios.put(`${URL_API}/ubicaciones/${ubicacionSeleccionada.id_ubicacion}`, formData);
                setExito('Ubicación actualizada correctamente');
            } else {
                await axios.post(`${URL_API}/ubicaciones`, formData);
                setExito('Ubicación creada correctamente');
            }
            setModalFormulario(false);
            cargarUbicaciones();            // recargamos la lista para ver el cambio
            setUbicacionSeleccionada(null);
        } catch (err) {
            setError(err.response?.data?.mensaje || 'Error de conexión');
        }
    };

    // ---------- FUNCIONES: DESACTIVAR Y REACTIVAR ----------
    const solicitarEliminar = () => {
        if (!ubicacionSeleccionada) {
            setError('Por favor, selecciona una ubicación de la lista primero.');
            return;
        }
        setModalConfirmarEliminar(true); // primero pedimos confirmación
    };

    const ejecutarEliminar = async () => {
        try {
            await axios.delete(`${URL_API}/ubicaciones/${ubicacionSeleccionada.id_ubicacion}`);
            setExito('Ubicación desactivada');
            setModalConfirmarEliminar(false);
            cargarUbicaciones();
            setUbicacionSeleccionada(null);
        } catch (err) {
            // Aquí llega el mensaje de la regla B (si la ubicación tiene stock)
            setError(err.response?.data?.mensaje || 'Error al desactivar la ubicación');
            setModalConfirmarEliminar(false);
        }
    };

    const reactivarUbicacion = async () => {
        try {
            await axios.put(`${URL_API}/ubicaciones/reactivar/${ubicacionSeleccionada.id_ubicacion}`);
            setExito('Ubicación reactivada correctamente');
            cargarUbicaciones();
            setUbicacionSeleccionada(null);
        } catch (err) {
            setError(err.response?.data?.mensaje || 'Error al reactivar la ubicación');
        }
    };

    // ---------- DATOS DERIVADOS ----------
    // Lista nueva con solo las ubicaciones cuyo código o descripción contiene lo buscado
    const ubicacionesFiltradas = ubicaciones.filter(ubicacion =>
        ubicacion.codigo.toLowerCase().includes(busqueda.toLowerCase()) ||
        ubicacion.descripcion.toLowerCase().includes(busqueda.toLowerCase())
    );

    // ---------- RENDERIZADO ----------
    return (
        <div className="contenedor-principal-admin">
            <BotonSalir />

            <HeaderModulo icono={<IconoUbicaciones />} titulo="Gestión de Ubicaciones" />

            <div className="contenedor-lista-verde">

                {/* BUSCADOR */}
                <div className="barra-acciones-filtros">
                    <input
                        type="text"
                        placeholder="Buscar por código o descripción..."
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        className="input-busqueda"
                    />
                </div>

                {/* LISTA: un elemento por cada ubicación filtrada */}
                <div className="lista-usuarios">
                    {ubicacionesFiltradas.map((ubicacion) => (
                        <div
                            key={ubicacion.id_ubicacion}
                            className={`item-usuario ${!ubicacion.activo ? 'inactivo' : ''} ${ubicacionSeleccionada?.id_ubicacion === ubicacion.id_ubicacion ? 'seleccionado' : ''}`}
                            onClick={() => setUbicacionSeleccionada(ubicacion)}
                        >
                            <div className="info-usuario-lista">
                                <div>
                                    <span className="nombre-lista">{ubicacion.codigo}</span>
                                    <span style={{ fontSize: '0.8rem' }}>
                                        {ubicacion.descripcion} | Productos: {ubicacion.total_productos} | Stock total: {ubicacion.stock_total}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* Mensaje si el filtro no deja ninguna ubicación */}
                    {ubicacionesFiltradas.length === 0 && (
                        <p className="mensaje-vacio">No se encontraron ubicaciones</p>
                    )}
                </div>

                {/* BOTONES: Nuevo, Editar, Eliminar/Reactivar */}
                <BotonesCrud
                    onNuevo={abrirCrear}
                    onEditar={abrirEditar}
                    onEliminar={solicitarEliminar}
                    onReactivar={reactivarUbicacion}
                    mostrarReactivar={ubicacionSeleccionada && !ubicacionSeleccionada.activo}
                />
            </div>

            {/* MODAL: FORMULARIO CREAR / EDITAR */}
            {modalFormulario && (
                <Modal tipo="exito" onClose={() => setModalFormulario(false)}>
                    <h3>{editando ? 'Editar Ubicación' : 'Registrar Ubicación'}</h3>
                    <form onSubmit={guardarUbicacion} className="formulario-usuario" noValidate>

                        <label>Código (ej. A-1-1: pasillo A, nivel 1, estante 1)</label>
                        <input
                            type="text"
                            maxLength={50}
                            value={formData.codigo}
                            onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                        />

                        <label>Descripción</label>
                        <input
                            type="text"
                            maxLength={300}
                            value={formData.descripcion}
                            onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                        />

                        <label>Tipo de Zona</label>
                        <select 
                            value={formData.tipo_zona || ''} 
                            onChange={(e) => setFormData({...formData, tipo_zona: e.target.value})}>
                            <option value="General">General (Estantería normal)</option>
                            <option value="Refrigerada">Refrigerada</option>
                            <option value="Temperatura ambiente">Temperatura ambiente</option>
                            <option value="Zona peligrosa">Zona peligrosa</option>
                        </select>

                        <div className="botones-formulario">
                            <button type="button" className="btn-cancelar" onClick={() => setModalFormulario(false)}>
                                Cancelar
                            </button>
                            <button type="submit" className="btn-guardar">
                                {editando ? 'Guardar Cambios' : 'Crear Ubicación'}
                            </button>
                        </div>
                    </form>
                </Modal>
            )}

            {/* MODAL: CONFIRMAR DESACTIVAR */}
            {modalConfirmarEliminar && (
                <Modal tipo="error" onClose={() => setModalConfirmarEliminar(false)}>
                    <h3>Confirmar Acción</h3>
                    <p>¿Seguro que deseas desactivar la ubicación <strong>{ubicacionSeleccionada?.codigo}</strong>?</p>
                    <p style={{ fontSize: '0.85rem' }}>
                        La ubicación no se borra de la base de datos, solo se desactiva.
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '20px' }}>
                        <button className="btn-cancelar" onClick={() => setModalConfirmarEliminar(false)}>
                            Cancelar
                        </button>
                        <button className="btn-eliminar" onClick={ejecutarEliminar}>
                            Sí, desactivar
                        </button>
                    </div>
                </Modal>
            )}

            {/* MODAL: ERROR */}
            {error && (
                <Modal tipo="error" onClose={() => setError('')}>
                    <h3>Error</h3>
                    <p>{error}</p>
                    <button className="btn-modal" onClick={() => setError('')}>Aceptar</button>
                </Modal>
            )}

            {/* MODAL: ÉXITO */}
            {exito && (
                <Modal tipo="exito" onClose={() => setExito('')}>
                    <h3>¡Éxito!</h3>
                    <p>{exito}</p>
                    <button className="btn-modal" onClick={() => setExito('')}>Aceptar</button>
                </Modal>
            )}

            <BarraNavegacion />
        </div>
    );
}

export default GestionUbicacionesPage;