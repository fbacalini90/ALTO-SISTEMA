import {
    useEffect,
    useId,
    useRef
} from 'react';

import {
    ClipboardList,
    ClipboardCheck,
    Search,
    ShieldPlus,
    CircleAlert,
    Info,
    LoaderCircle,
    RefreshCw,
    X
} from 'lucide-react';

import {
    LIMITES_EQUIPO
} from '../services/equipo.service';


/* ==================================================
   ALTO-SISTEMA
   HU-009 — EQUIPOS E INSCRIPCIONES
   SELECTOR DE INSCRIPCION MULTIPLE
   ================================================== */


/* FORMATEAR CONTEXTO DEPORTIVO */

function describirContexto(contexto) {
    if (!contexto) {
        return '';
    }

    if (typeof contexto === 'string') {
        return contexto;
    }

    return [
        contexto.torneo?.nombre,
        contexto.edicion?.nombre,
        contexto.categoria?.nombre
    ].filter(Boolean).join(' / ');
}


/* MENSAJE DE ERROR */

function obtenerMensajeError(error) {
    if (!error) {
        return '';
    }

    if (typeof error === 'string') {
        return error;
    }

    return error.message ||
        'No se pudieron recuperar los equipos disponibles.';
}


/* FORMATEAR CANTIDADES */

function describirCantidad(cantidad) {
    return cantidad === 1
        ? '1 equipo seleccionado'
        : `${cantidad} equipos seleccionados`;
}


/* ==================================================
   COMPONENTE PRINCIPAL
   ================================================== */

export default function InscripcionSelector({

    contexto = null,

    equipos = [],

    seleccionados = [],

    busqueda = '',

    cargando = false,

    procesando = false,

    error = null,

    soloLectura = false,

    onCambiarBusqueda,

    onCambiarSeleccion,

    onCrearEquipo,

    onConfirmar,

    onCancelar,

    onReintentar

}) {

    /* IDENTIFICADORES */

    const tituloId = useId();

    const busquedaId = useId();

    const seleccionarTodosId = useId();


    /* REFERENCIAS */

    const seleccionarTodosRef = useRef(null);


    /* CONTEXTO Y ESTADOS */

    const textoContexto =
        describirContexto(contexto);

    const mensajeError =
        obtenerMensajeError(error);

    const bloqueado =
        procesando || soloLectura;

    const seleccionBloqueada =
        bloqueado || cargando || Boolean(error);

    const hayBusqueda =
        busqueda.trim().length > 0;


    /* EQUIPOS SELECCIONADOS */

    const idsSeleccionados = new Set(
        seleccionados.map(equipo =>
            Number(equipo.id)
        )
    );

    const cantidadSeleccionados =
        seleccionados.length;


    /* EQUIPOS DISPONIBLES */

    const disponibles = equipos.filter(
        equipo => equipo.estado === 'ACTIVO'
    );

    const cantidadDisponibles =
        disponibles.length;

    const visiblesSeleccionados =
        disponibles.filter(equipo =>
            idsSeleccionados.has(
                Number(equipo.id)
            )
        ).length;

    const todosSeleccionados =
        cantidadDisponibles > 0 &&
        visiblesSeleccionados === cantidadDisponibles;

    const seleccionParcial =
        visiblesSeleccionados > 0 &&
        !todosSeleccionados;


    /* SELECCION PARCIAL DEL CHECKBOX GENERAL */

    useEffect(() => {
        if (seleccionarTodosRef.current) {
            seleccionarTodosRef.current.indeterminate =
                seleccionParcial;
        }
    }, [
        seleccionParcial,
        cargando,
        error
    ]);


    /* CAMBIAR BUSQUEDA */

    function cambiarBusqueda(evento) {
        if (bloqueado) {
            return;
        }

        onCambiarBusqueda?.(
            evento.target.value
        );
    }


    /* LIMPIAR BUSQUEDA */

    function limpiarBusqueda() {
        if (bloqueado) {
            return;
        }

        onCambiarBusqueda?.('');
    }


    /* SELECCION INDIVIDUAL */

    function cambiarSeleccionEquipo(equipo) {
        if (seleccionBloqueada) {
            return;
        }

        const id = Number(equipo.id);

        if (idsSeleccionados.has(id)) {
            onCambiarSeleccion?.(
                seleccionados.filter(item =>
                    Number(item.id) !== id
                )
            );

            return;
        }

        onCambiarSeleccion?.([
            ...seleccionados,
            equipo
        ]);
    }


    /* SELECCION MASIVA DE RESULTADOS VISIBLES */

    function cambiarSeleccionTodos(evento) {
        if (seleccionBloqueada) {
            return;
        }

        const marcar =
            evento.target.checked;

        if (marcar) {
            const seleccion = new Map(
                seleccionados.map(equipo => [
                    Number(equipo.id),
                    equipo
                ])
            );

            for (const equipo of disponibles) {
                seleccion.set(
                    Number(equipo.id),
                    equipo
                );
            }

            onCambiarSeleccion?.(
                Array.from(seleccion.values())
            );

            return;
        }

        const idsVisibles = new Set(
            disponibles.map(equipo =>
                Number(equipo.id)
            )
        );

        onCambiarSeleccion?.(
            seleccionados.filter(equipo =>
                !idsVisibles.has(
                    Number(equipo.id)
                )
            )
        );
    }


    /* QUITAR EQUIPO DE LA SELECCION */

    function quitarSeleccion(equipoId) {
        if (bloqueado) {
            return;
        }

        onCambiarSeleccion?.(
            seleccionados.filter(equipo =>
                Number(equipo.id) !== Number(equipoId)
            )
        );
    }


    /* LIMPIAR SELECCION COMPLETA */

    function limpiarSeleccion() {
        if (bloqueado) {
            return;
        }

        onCambiarSeleccion?.([]);
    }


    /* CREACION RAPIDA */

    function crearEquipo() {
        if (bloqueado) {
            return;
        }

        onCrearEquipo?.();
    }


    /* CONFIRMAR INSCRIPCION */

    function confirmarSeleccion() {
        if (
            seleccionBloqueada ||
            cantidadSeleccionados === 0
        ) {
            return;
        }

        onConfirmar?.([
            ...seleccionados
        ]);
    }


    /* CANCELAR SELECTOR */

    function cancelarSelector() {
        if (procesando) {
            return;
        }

        onCancelar?.();
    }


    /* ==================================================
       INTERFAZ
       ================================================== */

    return (
        <section
            className="equipos-selector as-card"
            aria-labelledby={tituloId}
            aria-busy={cargando || procesando}
        >

            {/* CABECERA */}

            <header className="equipos-selector-cabecera">

                <div className="equipos-selector-titulo">

                    <ClipboardList aria-hidden="true" />

                    <h2 id={tituloId}>
                        INSCRIBIR EQUIPOS
                    </h2>

                </div>

                <button
                    type="button"
                    className="as-button as-button-ghost as-button-icon"
                    aria-label="Cerrar selector de equipos"
                    title="Cerrar selector de equipos"
                    disabled={procesando}
                    onClick={cancelarSelector}
                >
                    <X aria-hidden="true" />
                </button>

            </header>


            {/* CONTEXTO DEPORTIVO */}

            {textoContexto && (

                <div className="equipos-selector-contexto">

                    <span className="equipos-confirmacion-etiqueta">
                        CONTEXTO DEPORTIVO
                    </span>

                    <strong>
                        {textoContexto}
                    </strong>

                </div>

            )}


            {/* INFORMACION */}

            <p className="equipos-selector-descripcion">
                Seleccioná uno o varios equipos del
                catálogo global para incorporarlos
                a esta categoría.
            </p>


            {/* CONTEXTO NO HABILITADO */}

            {soloLectura && (

                <div
                    className="as-alert as-alert-warning"
                    role="status"
                >

                    <Info aria-hidden="true" />

                    <div className="as-alert-content">
                        Este contexto deportivo no admite
                        nuevas inscripciones.
                    </div>

                </div>

            )}


            {/* BUSQUEDA */}

            <div className="as-field">

                <label
                    htmlFor={busquedaId}
                    className="as-label"
                >
                    Buscar equipo disponible
                </label>

                <div className="equipos-selector-busqueda">

                    <Search aria-hidden="true" />

                    <input
                        id={busquedaId}
                        type="search"
                        className="as-input"
                        value={busqueda}
                        placeholder="Buscar por nombre..."
                        maxLength={LIMITES_EQUIPO.BUSQUEDA}
                        autoComplete="off"
                        disabled={bloqueado}
                        onChange={cambiarBusqueda}
                    />

                    {busqueda && (

                        <button
                            type="button"
                            className="as-button as-button-ghost as-button-icon"
                            aria-label="Limpiar búsqueda"
                            title="Limpiar búsqueda"
                            disabled={bloqueado}
                            onClick={limpiarBusqueda}
                        >
                            <X aria-hidden="true" />
                        </button>

                    )}

                </div>

            </div>


            {/* ESTADO DE CARGA */}

            {cargando && (

                <div
                    className="equipos-selector-estado"
                    role="status"
                    aria-live="polite"
                >

                    <LoaderCircle
                        className="equipos-spinner"
                        aria-hidden="true"
                    />

                    <p>
                        Consultando equipos disponibles...
                    </p>

                </div>

            )}


            {/* ERROR */}

            {!cargando && mensajeError && (

                <div
                    className="as-alert as-alert-danger"
                    role="alert"
                >

                    <CircleAlert aria-hidden="true" />

                    <div className="as-alert-content">

                        <p>
                            {mensajeError}
                        </p>

                        {typeof onReintentar === 'function' && (

                            <button
                                type="button"
                                className="as-button as-button-secondary"
                                disabled={bloqueado}
                                onClick={onReintentar}
                            >
                                <RefreshCw aria-hidden="true" />

                                REINTENTAR
                            </button>

                        )}

                    </div>

                </div>

            )}


            {/* EQUIPOS DISPONIBLES */}

            {!cargando && !mensajeError && (

                <div className="equipos-selector-disponibles">

                    <div className="equipos-selector-listado-cabecera">

                        <span
                            className="equipos-selector-cantidad"
                            aria-live="polite"
                        >

                            {cantidadDisponibles}

                            {
                                cantidadDisponibles === 1
                                    ? ' equipo disponible'
                                    : ' equipos disponibles'
                            }

                        </span>

                    </div>


                    {/* SELECCION MASIVA */}

                    {cantidadDisponibles > 0 && (

                        <>

                            <label
                                htmlFor={seleccionarTodosId}
                                className="equipos-selector-todos"
                            >

                                <input
                                    ref={seleccionarTodosRef}
                                    id={seleccionarTodosId}
                                    type="checkbox"
                                    checked={todosSeleccionados}
                                    disabled={
                                        seleccionBloqueada ||
                                        !onCambiarSeleccion
                                    }
                                    onChange={cambiarSeleccionTodos}
                                />

                                <span>
                                    SELECCIONAR TODOS LOS RESULTADOS
                                </span>

                            </label>


                            {/* LISTADO DE OPCIONES */}

                            <ul
                                className="equipos-selector-lista"
                                aria-label="Equipos disponibles"
                            >

                                {disponibles.map(equipo => {

                                    const marcado =
                                        idsSeleccionados.has(
                                            Number(equipo.id)
                                        );

                                    return (
                                        <li key={equipo.id}>

                                            <label
                                                className={
                                                    marcado
                                                        ? 'equipos-selector-opcion equipos-selector-opcion-marcada'
                                                        : 'equipos-selector-opcion'
                                                }
                                            >

                                                <input
                                                    type="checkbox"
                                                    checked={marcado}
                                                    disabled={
                                                        seleccionBloqueada ||
                                                        !onCambiarSeleccion
                                                    }
                                                    onChange={() =>
                                                        cambiarSeleccionEquipo(
                                                            equipo
                                                        )
                                                    }
                                                />

                                                <span>
                                                    {equipo.nombre}
                                                </span>

                                            </label>

                                        </li>
                                    );

                                })}

                            </ul>

                        </>

                    )}


                    {/* SIN EQUIPOS DISPONIBLES */}

                    {cantidadDisponibles === 0 && (

                        <div className="equipos-selector-estado">

                            {
                                hayBusqueda
                                    ? <Search aria-hidden="true" />
                                    : <ClipboardList aria-hidden="true" />
                            }

                            <strong>
                                {
                                    hayBusqueda
                                        ? 'SIN RESULTADOS'
                                        : 'NO HAY EQUIPOS DISPONIBLES'
                                }
                            </strong>

                            <p>
                                {
                                    soloLectura

                                        ? 'La categoría no admite nuevas inscripciones.'

                                        : hayBusqueda

                                            ? 'No se encontraron equipos disponibles que coincidan con la búsqueda.'

                                            : 'Los equipos activos ya están registrados en esta categoría o todavía no hay equipos en el catálogo.'
                                }
                            </p>

                            {hayBusqueda && (

                                <button
                                    type="button"
                                    className="as-button as-button-secondary"
                                    disabled={bloqueado}
                                    onClick={limpiarBusqueda}
                                >
                                    LIMPIAR BÚSQUEDA
                                </button>

                            )}

                        </div>

                    )}

                </div>

            )}


            {/* RESUMEN DE LA SELECCION */}

            <section
                className="equipos-selector-resumen"
                aria-label="Equipos seleccionados"
            >

                <div className="equipos-selector-resumen-cabecera">

                    <strong aria-live="polite">

                        {describirCantidad(
                            cantidadSeleccionados
                        )}

                    </strong>

                    {cantidadSeleccionados > 0 && (

                        <button
                            type="button"
                            className="as-button as-button-ghost"
                            disabled={bloqueado}
                            onClick={limpiarSeleccion}
                        >
                            LIMPIAR SELECCIÓN
                        </button>

                    )}

                </div>


                {/* EQUIPOS SELECCIONADOS */}

                {cantidadSeleccionados > 0 ? (

                    <ul className="equipos-selector-seleccionados">

                        {seleccionados.map(equipo => (

                            <li
                                key={equipo.id}
                                className="equipos-selector-chip"
                            >

                                <span>
                                    {equipo.nombre}
                                </span>

                                <button
                                    type="button"
                                    className="equipos-selector-chip-quitar"
                                    aria-label={`Quitar ${equipo.nombre} de la selección`}
                                    title={`Quitar ${equipo.nombre}`}
                                    disabled={bloqueado}
                                    onClick={() =>
                                        quitarSeleccion(
                                            equipo.id
                                        )
                                    }
                                >
                                    <X aria-hidden="true" />
                                </button>

                            </li>

                        ))}

                    </ul>

                ) : (

                    <p className="equipos-selector-ayuda">
                        Todavía no seleccionaste ningún equipo.
                    </p>

                )}

                {hayBusqueda && cantidadSeleccionados > 0 && (

                    <p className="equipos-selector-ayuda">
                        Los equipos seleccionados se conservan
                        aunque cambies la búsqueda.
                    </p>

                )}

            </section>


            {/* INFORMACION DE INSCRIPCION */}

            <div className="as-alert as-alert-info">

                <Info aria-hidden="true" />

                <div className="as-alert-content">

                    Los equipos archivados y aquellos que
                    ya tengan una inscripción en esta categoría
                    no estarán disponibles para una nueva alta.

                </div>

            </div>


            {/* ACCIONES */}

            <footer className="equipos-selector-acciones">

                <button
                    type="button"
                    className="as-button as-button-secondary"
                    disabled={procesando}
                    onClick={cancelarSelector}
                >
                    CANCELAR
                </button>

                <button
                    type="button"
                    className="as-button as-button-secondary"
                    disabled={
                        bloqueado ||
                        typeof onCrearEquipo !== 'function'
                    }
                    onClick={crearEquipo}
                >

                    <ShieldPlus aria-hidden="true" />

                    CREAR EQUIPO

                </button>

                <button
                    type="button"
                    className="as-button as-button-primary"
                    disabled={
                        seleccionBloqueada ||
                        cantidadSeleccionados === 0 ||
                        typeof onConfirmar !== 'function'
                    }
                    onClick={confirmarSeleccion}
                >

                    {
                        procesando

                            ? (
                                <LoaderCircle
                                    className="equipos-spinner"
                                    aria-hidden="true"
                                />
                            )

                            : <ClipboardCheck aria-hidden="true" />
                    }

                    {
                        procesando

                            ? 'PROCESANDO...'

                            : `INSCRIBIR (${cantidadSeleccionados})`
                    }

                </button>

            </footer>

        </section>
    );
}