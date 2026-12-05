import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CalendarDays, FileSpreadsheet, RefreshCw, CircleCheck, CircleAlert } from 'lucide-react';

import { useContextoDeportivo } from '../contexts/ContextoDeportivo';
import { useProteccionContexto } from '../hooks/useProteccionContexto';
import { ApiError } from '../services/api';
import { jornadaService } from '../services/jornada.service';
import { partidoService, ESTADOS_PARTIDO } from '../services/partido.service';
import { importacionFixtureService } from '../services/importacionFixture.service';
import { leerArchivoFixture, descargarPlantillaFixture, FixtureExcelError } from '../utils/fixtureExcel';

import JornadasListado from './JornadasListado';
import JornadaFormulario from './JornadaFormulario';
import PartidosListado from './PartidosListado';
import PartidoFormulario from './PartidoFormulario';
import FixtureConfirmacion from './FixtureConfirmacion';
import FixtureImportacion from './FixtureImportacion';

/* ==================================================
   ALTO-SISTEMA — HU-011
   GESTION INTEGRAL DEL FIXTURE
   ================================================== */

function mensajeError(error) {
    return error instanceof ApiError || error instanceof FixtureExcelError
        ? error.message
        : 'No se pudo completar la operación.';
}

function validarRespuesta(datos, contexto, jornadaId) {
    if (Number(datos?.torneo?.id) !== Number(contexto.torneoId) ||
        Number(datos?.edicion?.id) !== Number(contexto.edicionId) ||
        Number(datos?.categoria?.id) !== Number(contexto.categoriaId) ||
        typeof datos?.contexto_habilitado !== 'boolean' ||
        !datos.indicadores) {
        throw new Error('Respuesta de contexto inválida.');
    }

    if (jornadaId === null) {
        if (!Array.isArray(datos.jornadas)) throw new Error('Jornadas inválidas.');
    } else if (Number(datos.jornada?.id) !== Number(jornadaId) ||
        !Array.isArray(datos.partidos) || !Array.isArray(datos.equipos)) {
        throw new Error('Detalle de jornada inválido.');
    }
    return datos;
}

/* Consultas cancelables, vinculadas al contexto y revisión vigentes. */
function useCargaFixture({ torneoId, edicionId, categoriaId, contextoGlobal,
    vigente, revision, detalle = false, jornadaId = null }) {
    const [resultado, setResultado] = useState(null);
    const habilitada = vigente && (!detalle || jornadaId !== null);

    useEffect(() => {
        if (!habilitada) return undefined;
        const controlador = new AbortController();
        const contexto = { torneoId, edicionId, categoriaId };
        const opciones = { signal: controlador.signal };

        async function cargar() {
            try {
                const respuesta = detalle
                    ? await partidoService.listarPorJornada(contexto, jornadaId, opciones)
                    : await jornadaService.listar(contexto, opciones);
                if (controlador.signal.aborted) return;
                const datos = validarRespuesta(respuesta, contexto, detalle ? jornadaId : null);
                setResultado({ contextoGlobal, revision, jornadaId, datos, error: '' });
            } catch (error) {
                if (controlador.signal.aborted) return;
                setResultado({ contextoGlobal, revision, jornadaId, datos: null, error: mensajeError(error) });
            }
        }
        void cargar();
        return () => controlador.abort();
    }, [habilitada, torneoId, edicionId, categoriaId, contextoGlobal, revision, detalle, jornadaId]);

    const actual = habilitada && resultado?.contextoGlobal === contextoGlobal &&
        resultado?.revision === revision && resultado?.jornadaId === jornadaId
        ? resultado : null;

    return {
        datos: actual?.datos ?? null,
        error: actual?.error ?? '',
        cargando: habilitada && !actual
    };
}

function GestionFixtureContexto({ torneoId, edicionId, categoriaId, onBloquearPestanas }) {
    const { contexto: contextoGlobal, vigente, historico, ocupado: operacionContexto } = useContextoDeportivo();
    const contexto = { torneoId, edicionId, categoriaId };

    const [revision, setRevision] = useState(0);
    const [seleccion, setSeleccion] = useState(null);
    const [dialogo, setDialogo] = useState(null);
    const [numero, setNumero] = useState('');
    const [enfrentamientos, setEnfrentamientos] = useState([]);
    const [archivo, setArchivo] = useState(null);
    const [previsualizacion, setPrevisualizacion] = useState(null);
    const [fase, setFase] = useState(null);
    const [mensaje, setMensaje] = useState('');
    const [errorOperacion, setErrorOperacion] = useState('');
    const [errorDialogo, setErrorDialogo] = useState('');
    const operacionRef = useRef(false);
    const montadoRef = useRef(false);

    useLayoutEffect(() => {
        montadoRef.current = true;
        return () => { montadoRef.current = false; };
    }, []);

    function cerrarDialogo() {
        setDialogo(null);
        setNumero('');
        setEnfrentamientos([]);
        setArchivo(null);
        setPrevisualizacion(null);
        setErrorDialogo('');
    }

    function descartarDialogo() {
        if (!operacionRef.current) cerrarDialogo();
    }

    const { cambioEnCurso } = useProteccionContexto({
        pendiente: Boolean(dialogo), ocupado: Boolean(fase),
        consultarOcupado: () => operacionRef.current,
        descartar: descartarDialogo
    });

    const ocupado = Boolean(fase || cambioEnCurso || operacionContexto);
    const bloquearPestanas = ocupado || Boolean(dialogo);
    useLayoutEffect(() => {
        onBloquearPestanas?.(bloquearPestanas);
    }, [onBloquearPestanas, bloquearPestanas]);
    useLayoutEffect(() => () => onBloquearPestanas?.(false), [onBloquearPestanas]);

    const parametros = { ...contexto, contextoGlobal, vigente, revision };
    const cargaJornadas = useCargaFixture(parametros);
    const jornadas = cargaJornadas.datos?.jornadas ?? [];
    const jornada = jornadas.find(j => j.id === seleccion) ??
        [...jornadas].sort((a, b) => a.numero - b.numero || a.id - b.id)[0] ?? null;
    const cargaPartidos = useCargaFixture({ ...parametros, detalle: true, jornadaId: jornada?.id ?? null });
    const partidos = cargaPartidos.datos?.partidos ?? [];
    const equipos = cargaPartidos.datos?.equipos ?? [];
    const indicadores = cargaJornadas.datos?.indicadores;
    const soloLectura = !vigente || historico || cargaJornadas.datos?.contexto_habilitado !== true;
    const soloLecturaPartidos = soloLectura || cargaPartidos.datos?.contexto_habilitado !== true;
    const puedeOperar = !ocupado && !soloLectura && !cargaJornadas.cargando;
    const puedeOperarPartidos = puedeOperar && !soloLecturaPartidos && !cargaPartidos.cargando && Boolean(jornada);

    function recargar() { setRevision(anterior => anterior + 1); }
    function reintentar() {
        if (ocupado || operacionRef.current || dialogo) return;
        setErrorOperacion('');
        setMensaje('');
        recargar();
    }

    function abrir(tipo, datos = {}) {
        if (!puedeOperar || operacionRef.current || dialogo) return;
        setMensaje('');
        setErrorOperacion('');
        setErrorDialogo('');
        setDialogo({ tipo, ...datos });
    }

    function abrirJornada(registro = null) {
        if (!puedeOperar || dialogo || operacionRef.current) return;
        if (registro && (registro.en_juego > 0 || registro.finalizados > 0)) return;
        setNumero(registro ? String(registro.numero) : '');
        abrir(registro ? 'JORNADA_EDITAR' : 'JORNADA_CREAR', { jornadaId: registro?.id });
    }

    function abrirPartido(modo, registro = null) {
        if (!puedeOperarPartidos || dialogo || operacionRef.current) return;
        if (modo === 'EDITAR' && (!registro || registro.estado !== ESTADOS_PARTIDO.NO_INICIADO || registro.jornada_id !== jornada.id)) return;
        if (modo !== 'EDITAR' && equipos.filter(e => e.disponible).length < 2) return;
        setEnfrentamientos([{
            equipo_local_id: registro ? String(registro.equipo_local_id) : '',
            equipo_visitante_id: registro ? String(registro.equipo_visitante_id) : ''
        }]);
        abrir('PARTIDO', { modo, jornadaId: jornada.id, partidoId: registro?.id });
    }

    const jornadaDialogo = jornadas.find(j => j.id === dialogo?.jornadaId) ?? null;
    const partidoDialogo = partidos.find(p => p.id === dialogo?.partidoId && p.jornada_id === dialogo?.jornadaId) ?? null;

    /* Todas las escrituras pasan por este bloqueo síncrono. */
    async function ejecutar(nuevaFase, accion, exito, escritura = false) {
        if (!puedeOperar || !dialogo || operacionRef.current) return;
        operacionRef.current = true;
        setFase(nuevaFase);
        setErrorDialogo('');
        try {
            const respuesta = await accion();
            if (montadoRef.current) exito(respuesta);
        } catch (error) {
            if (!montadoRef.current) return;
            const texto = mensajeError(error);
            if (escritura && !(error instanceof ApiError && [400, 413].includes(error.status))) {
                if (dialogo.tipo === 'IMPORTAR') {
                    // Exigir otra previsualización incluso si la nueva huella es válida.
                    const detalle = error.datos?.detalle;
                    setPrevisualizacion(detalle?.resumen && Array.isArray(detalle.filas)
                        ? { ...detalle, huella: null } : null);
                    setErrorDialogo(`${texto} Volvé a previsualizar antes de confirmar.`);
                } else {
                    cerrarDialogo();
                    setErrorOperacion(`${texto} Se actualizará el fixture antes de intentar nuevamente.`);
                }
                recargar();
            } else {
                setErrorDialogo(texto);
            }
        } finally {
            operacionRef.current = false;
            if (montadoRef.current) setFase(null);
        }
    }

    function finalizarEscritura(respuesta, alternativo) {
        cerrarDialogo();
        setMensaje(respuesta?.mensaje ?? alternativo);
        setErrorOperacion('');
        recargar();
    }

    function guardarJornada(valor) {
        const editar = dialogo?.tipo === 'JORNADA_EDITAR';
        if (!editar && dialogo?.tipo !== 'JORNADA_CREAR') return;
        if (editar && (!jornadaDialogo || jornadaDialogo.en_juego > 0 || jornadaDialogo.finalizados > 0)) {
            setErrorDialogo('La jornada ya no puede modificarse.'); return;
        }
        void ejecutar('GUARDAR', () => editar
            ? jornadaService.actualizar(contexto, jornadaDialogo.id, { numero: valor })
            : jornadaService.crear(contexto, { numero: valor }), respuesta => {
            setSeleccion(respuesta.jornada.id);
            finalizarEscritura(respuesta, 'Jornada guardada correctamente.');
        }, true);
    }

    function guardarPartido(datos) {
        if (dialogo?.tipo !== 'PARTIDO' || !puedeOperarPartidos || jornada?.id !== dialogo.jornadaId) return;
        const { modo, jornadaId, partidoId } = dialogo;
        if (modo === 'EDITAR' && partidoDialogo?.estado !== ESTADOS_PARTIDO.NO_INICIADO) {
            setErrorDialogo('El partido ya no puede modificarse.'); return;
        }
        void ejecutar('GUARDAR', () => modo === 'EDITAR'
            ? partidoService.actualizar(contexto, jornadaId, partidoId, datos)
            : modo === 'MULTIPLE'
                ? partidoService.crearMultiple(contexto, jornadaId, datos)
                : partidoService.crear(contexto, jornadaId, datos),
        respuesta => finalizarEscritura(respuesta, 'Fixture actualizado correctamente.'), true);
    }

    function confirmarEliminacion() {
        if (dialogo?.tipo === 'ELIMINAR_JORNADA' && jornadaDialogo?.total_partidos === 0) {
            void ejecutar('ELIMINAR', () => jornadaService.eliminar(contexto, jornadaDialogo.id),
                respuesta => finalizarEscritura(respuesta, 'Jornada eliminada.'), true);
        } else if (dialogo?.tipo === 'ELIMINAR_PARTIDO' && puedeOperarPartidos && partidoDialogo?.estado === ESTADOS_PARTIDO.NO_INICIADO) {
            void ejecutar('ELIMINAR', () => partidoService.eliminar(contexto, partidoDialogo.jornada_id, partidoDialogo.id),
                respuesta => finalizarEscritura(respuesta, 'Partido eliminado.'), true);
        }
    }

    function seleccionarArchivo(file) {
        if (dialogo?.tipo !== 'IMPORTAR' || !puedeOperar || operacionRef.current) return;
        setArchivo(null);
        setPrevisualizacion(null);
        void ejecutar('LEER', () => leerArchivoFixture(file), setArchivo);
    }

    function previsualizar() {
        if (dialogo?.tipo !== 'IMPORTAR' || !archivo?.filas?.length || !puedeOperar || operacionRef.current) return;
        setPrevisualizacion(null);
        void ejecutar('PREVISUALIZAR', () => importacionFixtureService.previsualizar(contexto, { filas: archivo.filas }), setPrevisualizacion);
    }

    function confirmarImportacion() {
        if (dialogo?.tipo !== 'IMPORTAR' || !archivo?.filas?.length || previsualizacion?.valida !== true ||
            !/^[a-f0-9]{64}$/.test(previsualizacion.huella ?? '') || previsualizacion.resumen?.filas_invalidas !== 0) return;
        void ejecutar('CONFIRMAR', () => importacionFixtureService.confirmar(contexto, {
            filas: archivo.filas, huella: previsualizacion.huella
        }), respuesta => finalizarEscritura(respuesta, 'Fixture importado correctamente.'), true);
    }

    return (
        <section className="gestion-fixture" aria-label="Gestión del fixture">
            <header className="fixture-seccion-cabecera fixture-cabecera-general">
                <div className="fixture-seccion-titulo">
                    <CalendarDays size={24} aria-hidden="true" />
                    <div><h2>FIXTURE</h2><p>Organizá las jornadas y enfrentamientos de esta categoría.</p></div>
                </div>
                <div className="fixture-partidos-acciones">
                    {!historico && (
                        <button type="button" className="fixture-boton fixture-boton--secundario"
                            disabled={!puedeOperar || Boolean(dialogo)} onClick={() => abrir('IMPORTAR')}>
                            <FileSpreadsheet size={18} aria-hidden="true" /> IMPORTAR EXCEL
                        </button>
                    )}
                    <button type="button" className="fixture-boton fixture-boton--secundario"
                        disabled={bloquearPestanas || !vigente || cargaJornadas.cargando || cargaPartidos.cargando} onClick={reintentar}>
                        <RefreshCw size={18} aria-hidden="true" /> ACTUALIZAR
                    </button>
                </div>
            </header>

            <div className="fixture-indicadores" aria-label="Indicadores de la categoría">
                {[
                    ['jornadas', 'JORNADAS'], ['partidos', 'PARTIDOS'],
                    ['no_iniciados', 'PENDIENTES'], ['en_juego', 'EN JUEGO'], ['finalizados', 'FINALIZADOS']
                ].map(([campo, etiqueta]) => (
                    <div className="fixture-indicador" key={campo}>
                        <span>{etiqueta}</span><strong>{indicadores?.[campo] ?? '—'}</strong>
                    </div>
                ))}
            </div>
            {mensaje && <div className="fixture-importacion-valida" role="status"><CircleCheck size={18} aria-hidden="true" /> {mensaje}</div>}
            {errorOperacion && <div className="fixture-formulario-error" role="alert"><CircleAlert size={18} aria-hidden="true" /> {errorOperacion}</div>}

            <div className="fixture-paneles">
                <JornadasListado jornadas={jornadas} jornadaSeleccionadaId={jornada?.id}
                    cargando={cargaJornadas.cargando} error={cargaJornadas.error} ocupado={bloquearPestanas}
                    soloLectura={soloLectura} onSeleccionar={setSeleccion} onCrear={() => abrirJornada()}
                    onEditar={abrirJornada} onEliminar={registro => abrir('ELIMINAR_JORNADA', { jornadaId: registro.id })}
                    onReintentar={reintentar} />
                <PartidosListado jornada={cargaPartidos.datos?.jornada ?? jornada} partidos={partidos} equipos={equipos}
                    cargando={cargaJornadas.cargando || cargaPartidos.cargando} error={cargaJornadas.error || cargaPartidos.error}
                    ocupado={bloquearPestanas} soloLectura={soloLecturaPartidos}
                    onCrear={() => abrirPartido('CREAR')} onCrearMultiple={() => abrirPartido('MULTIPLE')}
                    onEditar={registro => abrirPartido('EDITAR', registro)}
                    onEliminar={registro => { if (puedeOperarPartidos) abrir('ELIMINAR_PARTIDO', { jornadaId: registro.jornada_id, partidoId: registro.id }); }}
                    onReintentar={reintentar} />
            </div>

            {vigente && ['JORNADA_CREAR', 'JORNADA_EDITAR'].includes(dialogo?.tipo) && (
                <JornadaFormulario modo={dialogo.tipo === 'JORNADA_EDITAR' ? 'EDITAR' : 'CREAR'}
                    numero={numero} guardando={ocupado} error={errorDialogo || (soloLectura ? 'Contexto no habilitado para cambios.' : '')}
                    onCambiarNumero={valor => { setNumero(valor); setErrorDialogo(''); }}
                    onGuardar={guardarJornada} onCancelar={descartarDialogo} />
            )}
            {vigente && dialogo?.tipo === 'PARTIDO' && (
                <PartidoFormulario modo={dialogo.modo} jornada={jornadaDialogo} partido={partidoDialogo}
                    equipos={equipos} enfrentamientos={enfrentamientos} guardando={ocupado}
                    soloLectura={soloLecturaPartidos || jornada?.id !== dialogo.jornadaId} error={errorDialogo}
                    onCambiarEnfrentamientos={valor => { setEnfrentamientos(valor); setErrorDialogo(''); }}
                    onGuardar={guardarPartido} onCancelar={descartarDialogo} />
            )}
            {vigente && ['ELIMINAR_JORNADA', 'ELIMINAR_PARTIDO'].includes(dialogo?.tipo) && (
                <FixtureConfirmacion confirmacion={{ tipo: dialogo.tipo, jornada: jornadaDialogo, partido: partidoDialogo }}
                    procesando={ocupado} soloLectura={soloLectura || (dialogo.tipo === 'ELIMINAR_PARTIDO' && soloLecturaPartidos)}
                    error={errorDialogo} onConfirmar={confirmarEliminacion} onCancelar={descartarDialogo} />
            )}
            {vigente && dialogo?.tipo === 'IMPORTAR' && (
                <FixtureImportacion archivo={archivo} previsualizacion={previsualizacion}
                    fase={fase || (ocupado ? 'ESPERAR' : null)} soloLectura={soloLectura} error={errorDialogo}
                    onDescargarPlantilla={() => { void ejecutar('DESCARGAR', descargarPlantillaFixture, () => {}); }}
                    onSeleccionarArchivo={seleccionarArchivo} onPrevisualizar={previsualizar}
                    onConfirmar={confirmarImportacion} onCancelar={descartarDialogo} />
            )}
        </section>
    );
}

export default function GestionFixture({ onBloquearPestanas }) {
    const { completo, seleccion } = useContextoDeportivo();
    if (!completo || !seleccion?.torneoId || !seleccion?.edicionId || !seleccion?.categoriaId) return null;
    const { torneoId, edicionId, categoriaId } = seleccion;
    return <GestionFixtureContexto key={`${torneoId}-${edicionId}-${categoriaId}`}
        torneoId={torneoId} edicionId={edicionId} categoriaId={categoriaId}
        onBloquearPestanas={onBloquearPestanas} />;
}