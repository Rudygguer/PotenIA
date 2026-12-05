import { useState, useRef } from 'react';
import axios from 'axios';
import '../styles/GestionUsuariosPage.css'; // Reutilizamos estilos base
import '../styles/InformeIAPage.css';       // Estilos propios del informe (pantalla e impresión)
import BotonSalir from '../components/BotonSalir';
import BarraNavegacion from '../components/BarraNavegacion';
import HeaderModulo from '../components/HeaderModulo';
import Modal from '../components/Modal';
import IconoIA from '../../public/icons/Generar informe IA.svg?react';

const MS_DIA = 24 * 60 * 60 * 1000;

// Fecha de "hoy" en Bogotá (UTC-5) con formato AAAA-MM-DD, el que usa <input type="date">
const hoyBogota = () => new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Resta días a una fecha AAAA-MM-DD
const restarDias = (fecha, dias) => new Date(new Date(fecha + 'T00:00:00Z').getTime() - dias * MS_DIA).toISOString().slice(0, 10);

// De AAAA-MM-DD a DD/MM/AAAA para mostrarla en el informe
const formatoFecha = (fecha) => fecha.split('-').reverse().join('/');

// Secciones que se pueden elegir. "datos" = traen información de la base; "texto" = las escribe la IA
const OPCIONES_DATOS = [
    { clave: 'inventario', titulo: 'Estado del inventario', nota: 'Agotados y stock bajo (estado actual)' },
    { clave: 'movimiento', titulo: 'Movimiento', nota: 'Salidas y productos más sacados (del periodo)' },
    { clave: 'danos', titulo: 'Daños', nota: 'Reportes por tipo y por almacenista (del periodo)' },
    { clave: 'usuarios', titulo: 'Usuarios', nota: 'Activos, desactivados y por rol (estado actual)' }
];

const OPCIONES_TEXTO = [
    { clave: 'resumen', titulo: 'Resumen general', nota: 'Lo más importante en pocas frases' },
    { clave: 'recomendaciones', titulo: 'Recomendaciones', nota: 'Acciones sugeridas por la IA' }
];

// Título y subtítulo de cada sección dentro del documento
const TITULOS = {
    resumen: { titulo: 'Resumen general' },
    inventario: { titulo: 'Estado del inventario', subtitulo: 'Estado actual, a la fecha de generación' },
    movimiento: { titulo: 'Movimiento', subtitulo: 'Salidas dentro del periodo' },
    danos: { titulo: 'Daños reportados', subtitulo: 'Reportes dentro del periodo' },
    usuarios: { titulo: 'Usuarios', subtitulo: 'Estado actual, a la fecha de generación' },
    recomendaciones: { titulo: 'Recomendaciones' }
};

function InformeIAPage() {
    const hoy = hoyBogota();

    // Qué secciones se incluyen (todas marcadas al empezar)
    const [secciones, setSecciones] = useState({
        inventario: true, movimiento: true, danos: true, usuarios: true,
        resumen: true, recomendaciones: true
    });
    // Periodo: por defecto los últimos 30 días (hoy y los 29 anteriores)
    const [desde, setDesde] = useState(restarDias(hoy, 29));
    const [hasta, setHasta] = useState(hoy);

    const [resultado, setResultado] = useState(null);  // { informe, secciones, periodo, generado }
    const [cargando, setCargando] = useState(false);   // true mientras esperamos a la IA
    const [error, setError] = useState('');
    // Candado inmediato: el estado "cargando" tarda un instante en actualizarse y dos clics
    // muy seguidos podrían pasar los dos. La referencia cambia al momento.
    const generandoRef = useRef(false);

    const cambiarSeccion = (clave) => {
        setSecciones({ ...secciones, [clave]: !secciones[clave] });
    };

    const generarInforme = async () => {
        if (generandoRef.current) return; // ya hay un informe en camino
        // Revisiones rápidas antes de molestar al servidor (el servidor las repite)
        if (!OPCIONES_DATOS.some(op => secciones[op.clave])) {
            setError('Elige al menos una sección de datos (inventario, movimiento, daños o usuarios).');
            return;
        }
        if (!desde || !hasta) {
            setError('Elige las fechas "Desde" y "Hasta".');
            return;
        }
        if (desde > hasta) {
            setError('La fecha "Desde" no puede ser posterior a "Hasta".');
            return;
        }

        generandoRef.current = true;
        setCargando(true);
        setError('');
        try {
            // timeout: si la IA no responde en 90 segundos, dejamos de esperar
            const respuesta = await axios.post('/api/ia', { secciones, desde, hasta }, { timeout: 90000 });
            setResultado(respuesta.data);
        } catch (err) {
            if (err.code === 'ECONNABORTED') {
                setError('El informe está tardando demasiado. Intenta de nuevo en un momento.');
            } else {
                setError(err.response?.data?.mensaje || 'No se pudo generar el informe');
            }
        } finally {
            // Se ejecuta siempre, haya salido bien o mal: volvemos a habilitar el botón
            generandoRef.current = false;
            setCargando(false);
        }
    };

    // Abre el diálogo de impresión del navegador; desde ahí se puede elegir "Guardar como PDF"
    const imprimir = () => window.print();

    // Dibuja una sección según su forma: texto, lista, o texto con puntos
    const dibujarSeccion = (clave) => {
        const contenido = resultado.informe[clave];
        const { titulo, subtitulo } = TITULOS[clave];
        return (
            <section className="informe-seccion" key={clave}>
                <h3>{titulo}</h3>
                {subtitulo && <p className="informe-subtitulo">{subtitulo}</p>}

                {clave === 'resumen' && <p>{contenido}</p>}

                {clave === 'recomendaciones' && (
                    <ol>{contenido.map((texto, i) => <li key={i}>{texto}</li>)}</ol>
                )}

                {clave !== 'resumen' && clave !== 'recomendaciones' && (
                    <>
                        <p>{contenido.texto}</p>
                        {contenido.puntos.length > 0 && (
                            <ul>{contenido.puntos.map((texto, i) => <li key={i}>{texto}</li>)}</ul>
                        )}
                    </>
                )}
            </section>
        );
    };

    return (
        <div className="contenedor-principal-admin pagina-informe">
            <BotonSalir />
            <div className="no-imprimir">
                <HeaderModulo icono={<IconoIA />} titulo="Generar informe IA" />
            </div>

            <div className="contenedor-lista-verde" style={{ height: 'auto', minHeight: '60vh', padding: '20px' }}>

                {/* ---------- Controles (no se imprimen) ---------- */}
                <div className="informe-controles">
                    <div className="informe-grupo">
                        <h3>1. Datos que quieres analizar</h3>
                        <div className="informe-opciones">
                            {OPCIONES_DATOS.map(op => (
                                <label className="informe-opcion" key={op.clave}>
                                    <input type="checkbox" checked={secciones[op.clave]} onChange={() => cambiarSeccion(op.clave)} />
                                    <span>{op.titulo}<small>{op.nota}</small></span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div className="informe-grupo">
                        <h3>2. Texto que escribe la IA</h3>
                        <div className="informe-opciones">
                            {OPCIONES_TEXTO.map(op => (
                                <label className="informe-opcion" key={op.clave}>
                                    <input type="checkbox" checked={secciones[op.clave]} onChange={() => cambiarSeccion(op.clave)} />
                                    <span>{op.titulo}<small>{op.nota}</small></span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div className="informe-grupo">
                        <h3>3. Periodo</h3>
                        <div className="informe-fechas">
                            <label>
                                Desde
                                <input type="date" value={desde} max={hasta || hoy} onChange={(e) => setDesde(e.target.value)} />
                            </label>
                            <label>
                                Hasta
                                <input type="date" value={hasta} min={desde} max={hoy} onChange={(e) => setHasta(e.target.value)} />
                            </label>
                        </div>
                        <p className="informe-ayuda">
                            Haz clic en el campo para abrir el calendario, o escribe la fecha como día/mes/año (por ejemplo 04/12/2026).
                            Máximo 365 días. El periodo solo aplica a Movimiento y Daños; Inventario y Usuarios muestran el estado de hoy.
                        </p>
                    </div>

                    <div className="informe-acciones">
                        <button className="btn-guardar" onClick={generarInforme} disabled={cargando}>
                            {cargando ? 'Generando informe...' : 'Generar informe'}
                        </button>
                        {resultado && (
                            <button className="btn-guardar" onClick={imprimir} disabled={cargando}>
                                Imprimir / Guardar como PDF
                            </button>
                        )}
                    </div>
                </div>

                {/* ---------- Indicador de carga (mientras responde la IA) ---------- */}
                {cargando && (
                    <div className="informe-cargando no-imprimir" role="status">
                        <img src="/imagenes/Logo_Potenia_pequeno.png" alt="PotenIA" />
                        <p>Generando informe, puede tardar unos segundos...</p>
                    </div>
                )}

                {/* ---------- Documento del informe (esto es lo que se imprime) ---------- */}
                {resultado && (
                    <article className="informe-documento">
                        <header className="informe-encabezado">
                            <img src="/imagenes/Logo_Potenia.png" alt="PotenIA" />
                            <div>
                                <h2>Informe de inventario</h2>
                                <p>Generado el {new Date(resultado.generado).toLocaleString('es-CO')}</p>
                                <p>
                                    Periodo: del {formatoFecha(resultado.periodo.desde)} al {formatoFecha(resultado.periodo.hasta)}
                                </p>
                            </div>
                        </header>
                        <div className="informe-franja" />

                        <div className="informe-cuerpo">
                            {resultado.secciones.map(dibujarSeccion)}
                        </div>

                        <footer className="informe-pie">
                            Informe generado con inteligencia artificial a partir de los datos de PotenIA. Verifica las cifras importantes antes de tomar decisiones.
                        </footer>
                    </article>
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
