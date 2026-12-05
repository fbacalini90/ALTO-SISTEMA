import {
    useEffect,
    useRef,
    useState
} from 'react';

import {
    Search,
    Users,
    LayoutGrid,
    Check,
    X,
    LoaderCircle,
    CircleAlert,
    ClipboardList,
    Archive
} from 'lucide-react';

import {
    normalizarBusquedaZona,
    esParticipanteVigente,
    tieneZonaAsignada
} from '../services/asignacionZona.service';


/* ==================================================
   ALTO-SISTEMA
   HU-010 — SELECTOR DE EQUIPOS PARA ZONAS
   ================================================== */


/* ==================================================
   COMPONENTE PRINCIPAL
   ================================================== */

export default function ZonaSelectorEquipos({
    zona,

    equipos = [],

    seleccionados = [],

    procesando = false,

    soloLectura = false,

    error = '',

    onCambiarSeleccion,

    onConfirmar,

    onCancelar
}) {
    const [busqueda, setBusqueda] =
        useState('');

    const dialogoRef = useRef(null);

    const busquedaRef = useRef(null);

    const seleccionarTodosRef = useRef(null);

    const bloqueado =
        procesando || soloLectura;


    /* ==================================================
       EQUIPOS DISPONIBLES
       ================================================== */

    const disponibles = equipos.filter(
        equipo =>
            esParticipanteVigente(equipo) &&
            !tieneZonaAsignada(equipo)
    );

    const disponiblesPorId = new Map(
        disponibles.map(equipo => [
            equipo.equipo_id,
            equipo
        ])
    );

    const seleccionValida = [
        ...new Set(seleccionados)
    ].filter(
        equipoId =>
            disponiblesPorId.has(equipoId)
    );

    const conjuntoSeleccionados =
        new Set(seleccionValida);


    /* ==================================================
       BUSQUEDA Y FILTRADO
       ================================================== */

    const busquedaNormalizada =
        normalizarBusquedaZona(busqueda);

    const visibles = disponibles
        .filter(equipo =>
            !busquedaNormalizada ||

            normalizarBusquedaZona(
                equipo.equipo_nombre
            ).includes(busquedaNormalizada)
        )
        .sort(
            (a, b) =>
                a.equipo_nombre.localeCompare(
                    b.equipo_nombre,
                    'es-AR',
                    {
                        sensitivity: 'base',
                        numeric: true
                    }
                ) ||
                a.equipo_id - b.equipo_id
        );

    const todosVisiblesSeleccionados =
        visibles.length > 0 &&

        visibles.every(
            equipo =>
                conjuntoSeleccionados.has(
                    equipo.equipo_id
                )
        );

    const algunVisibleSeleccionado =
        visibles.some(
            equipo =>
                conjuntoSeleccionados.has(
                    equipo.equipo_id
                )
        );


    /* ==================================================
       APERTURA DEL DIALOGO
       ================================================== */

    useEffect(() => {
        const dialogo =
            dialogoRef.current;

        if (!dialogo) {
            return undefined;
        }

        if (!dialogo.open) {
            dialogo.showModal();
        }

        busquedaRef.current?.focus();

        return () => {
            if (dialogo.open) {
                dialogo.close();
            }
        };
    }, []);


    /* ==================================================
       ESTADO INDETERMINADO
       ================================================== */

    useEffect(() => {
        if (seleccionarTodosRef.current) {
            seleccionarTodosRef.current.indeterminate =
                algunVisibleSeleccionado &&
                !todosVisiblesSeleccionados;
        }
    }, [
        algunVisibleSeleccionado,
        todosVisiblesSeleccionados
    ]);


    /* ==================================================
       ACTUALIZAR SELECCION
       ================================================== */

    function actualizarSeleccion(ids) {
        if (bloqueado) {
            return;
        }

        const seleccion = [
            ...new Set(ids)
        ]
            .filter(
                equipoId =>
                    disponiblesPorId.has(equipoId)
            )
            .sort((a, b) => a - b);

        onCambiarSeleccion?.(
            seleccion
        );
    }


    /* ==================================================
       SELECCION INDIVIDUAL
       ================================================== */

    function alternarEquipo(equipoId) {
        if (
            bloqueado ||
            !disponiblesPorId.has(equipoId)
        ) {
            return;
        }

        const nuevaSeleccion =
            new Set(seleccionValida);

        if (
            nuevaSeleccion.has(equipoId)
        ) {
            nuevaSeleccion.delete(
                equipoId
            );

        } else {
            nuevaSeleccion.add(
                equipoId
            );
        }

        actualizarSeleccion(
            [...nuevaSeleccion]
        );
    }


    /* ==================================================
       SELECCION MULTIPLE DE RESULTADOS VISIBLES
       ================================================== */

    function alternarTodosVisibles() {
        if (
            bloqueado ||
            visibles.length === 0
        ) {
            return;
        }

        const nuevaSeleccion =
            new Set(seleccionValida);

        for (const equipo of visibles) {
            if (todosVisiblesSeleccionados) {
                nuevaSeleccion.delete(
                    equipo.equipo_id
                );

            } else {
                nuevaSeleccion.add(
                    equipo.equipo_id
                );
            }
        }

        actualizarSeleccion(
            [...nuevaSeleccion]
        );
    }


    /* ==================================================
       LIMPIAR SELECCION
       ================================================== */

    function limpiarSeleccion() {
        actualizarSeleccion([]);
    }


    /* ==================================================
       CANCELAR OPERACION
       ================================================== */

    function cancelar() {
        if (procesando) {
            return;
        }

        onCancelar?.();
    }


    function manejarCancelacion(evento) {
        evento.preventDefault();

        cancelar();
    }


    /* ==================================================
       CONFIRMAR SELECCION
       ================================================== */

    function confirmar(evento) {
        evento.preventDefault();

        if (
            bloqueado ||
            !zona?.id ||
            seleccionValida.length === 0
        ) {
            return;
        }

        onConfirmar?.(
            zona.id,
            [...seleccionValida].sort(
                (a, b) => a - b
            )
        );
    }


    /* ==================================================
       INTERFAZ
       ================================================== */

    return (
        <dialog
            ref={dialogoRef}

            className="zona-dialogo zona-selector"

            aria-labelledby="zona-selector-titulo"

            aria-describedby="zona-selector-descripcion"

            onCancel={manejarCancelacion}
        >
            <form
                className="zona-selector-contenido"

                onSubmit={confirmar}

                aria-busy={procesando}
            >

                {/* CABECERA */}

                <header className="zona-dialogo-cabecera">

                    <div className="zona-dialogo-identidad">

                        <div className="zona-dialogo-icono">

                            <Users
                                size={24}

                                strokeWidth={1.8}

                                aria-hidden="true"
                            />

                        </div>

                        <div>

                            <h2 id="zona-selector-titulo">
                                ASIGNAR EQUIPOS
                            </h2>

                            <p id="zona-selector-descripcion">
                                Seleccioná los equipos que
                                integrarán esta zona.
                            </p>

                        </div>

                    </div>

                    <button
                        type="button"

                        className="zona-dialogo-cerrar"

                        disabled={procesando}

                        onClick={cancelar}

                        aria-label="Cerrar selector"

                        title="Cerrar"
                    >
                        <X
                            size={20}

                            aria-hidden="true"
                        />
                    </button>

                </header>


                {/* CUERPO */}

                <div className="zona-dialogo-cuerpo">

                    {/* ZONA DE DESTINO */}

                    <div className="zona-selector-destino">

                        <LayoutGrid
                            size={22}

                            strokeWidth={1.8}

                            aria-hidden="true"
                        />

                        <div>

                            <span>
                                ZONA DE DESTINO
                            </span>

                            <strong>
                                {zona?.nombre ?? '—'}
                            </strong>

                        </div>

                    </div>


                    {/* INDICADORES */}

                    <div className="zona-selector-resumen">

                        <span>
                            <strong>
                                {disponibles.length}
                            </strong>

                            {' disponibles'}
                        </span>

                        <span
                            className="zona-selector-seleccionados"

                            aria-live="polite"
                        >
                            <strong>
                                {seleccionValida.length}
                            </strong>

                            {' seleccionados'}
                        </span>

                    </div>


                    {/* BUSQUEDA */}

                    <div className="zona-selector-busqueda">

                        <Search
                            size={18}

                            aria-hidden="true"
                        />

                        <input
                            ref={busquedaRef}

                            type="search"

                            value={busqueda}

                            placeholder="Buscar equipo..."

                            autoComplete="off"

                            disabled={bloqueado}

                            aria-label="Buscar equipos sin zona"

                            onChange={
                                evento =>
                                    setBusqueda(
                                        evento.target.value
                                    )
                            }
                        />

                        {
                            busqueda && (
                                <button
                                    type="button"

                                    className="zona-selector-limpiar-busqueda"

                                    disabled={bloqueado}

                                    onClick={() => setBusqueda('')}

                                    aria-label="Limpiar búsqueda"

                                    title="Limpiar búsqueda"
                                >
                                    <X
                                        size={16}

                                        aria-hidden="true"
                                    />
                                </button>
                            )
                        }

                    </div>


                    {/* SELECCION GENERAL */}

                    {
                        disponibles.length > 0 && (

                            <div className="zona-selector-herramientas">

                                <label className="zona-selector-todos">

                                    <input
                                        ref={seleccionarTodosRef}

                                        type="checkbox"

                                        checked={
                                            todosVisiblesSeleccionados
                                        }

                                        disabled={
                                            bloqueado ||
                                            visibles.length === 0
                                        }

                                        onChange={
                                            alternarTodosVisibles
                                        }
                                    />

                                    <span>
                                        Seleccionar visibles
                                        {' '}
                                        ({visibles.length})
                                    </span>

                                </label>

                                <button
                                    type="button"

                                    className="zona-selector-limpiar"

                                    disabled={
                                        bloqueado ||
                                        seleccionValida.length === 0
                                    }

                                    onClick={limpiarSeleccion}
                                >
                                    Limpiar selección
                                </button>

                            </div>

                        )
                    }


                    {/* LISTADO DE EQUIPOS */}

                    <div
                        className="zona-selector-listado"

                        aria-label="Equipos disponibles"
                    >

                        {
                            disponibles.length === 0

                                ? (
                                    <div className="zona-selector-vacio">

                                        <ClipboardList
                                            size={32}

                                            strokeWidth={1.5}

                                            aria-hidden="true"
                                        />

                                        <strong>
                                            No hay equipos disponibles
                                        </strong>

                                        <p>
                                            Todos los equipos vigentes
                                            tienen una zona asignada
                                            o todavía no existen
                                            inscripciones.
                                        </p>

                                    </div>
                                )

                                : visibles.length === 0

                                    ? (
                                        <div className="zona-selector-vacio">

                                            <Search
                                                size={32}

                                                strokeWidth={1.5}

                                                aria-hidden="true"
                                            />

                                            <strong>
                                                Sin resultados
                                            </strong>

                                            <p>
                                                No hay equipos que
                                                coincidan con la búsqueda.
                                            </p>

                                            <button
                                                type="button"

                                                className="zona-boton zona-boton--secundario"

                                                disabled={bloqueado}

                                                onClick={
                                                    () => setBusqueda('')
                                                }
                                            >
                                                LIMPIAR BÚSQUEDA
                                            </button>

                                        </div>
                                    )

                                    : visibles.map(equipo => {

                                        const seleccionado =
                                            conjuntoSeleccionados.has(
                                                equipo.equipo_id
                                            );

                                        const archivado =
                                            equipo.equipo_estado ===
                                            'ARCHIVADO';

                                        return (
                                            <label
                                                key={
                                                    equipo.equipo_id
                                                }

                                                className={
                                                    seleccionado

                                                        ? 'zona-selector-equipo zona-selector-equipo--seleccionado'

                                                        : 'zona-selector-equipo'
                                                }
                                            >

                                                <input
                                                    type="checkbox"

                                                    checked={
                                                        seleccionado
                                                    }

                                                    disabled={
                                                        bloqueado
                                                    }

                                                    onChange={
                                                        () =>
                                                            alternarEquipo(
                                                                equipo.equipo_id
                                                            )
                                                    }
                                                />

                                                <div className="zona-selector-equipo-identidad">

                                                    <strong>
                                                        {
                                                            equipo.equipo_nombre
                                                        }
                                                    </strong>

                                                    {
                                                        archivado && (

                                                            <span className="zona-selector-equipo-archivado">

                                                                <Archive
                                                                    size={13}

                                                                    aria-hidden="true"
                                                                />

                                                                Archivado en catálogo.
                                                                Inscripción vigente.

                                                            </span>

                                                        )
                                                    }

                                                </div>

                                                {
                                                    seleccionado && (

                                                        <Check
                                                            className="zona-selector-equipo-check"

                                                            size={18}

                                                            aria-hidden="true"
                                                        />

                                                    )
                                                }

                                            </label>
                                        );
                                    })
                        }

                    </div>


                    {/* SELECCION ACUMULADA */}

                    {
                        seleccionValida.length > 0 && (

                            <section
                                className="zona-selector-seleccion"

                                aria-label="Equipos seleccionados"
                            >

                                <h3>
                                    EQUIPOS SELECCIONADOS
                                </h3>

                                <div className="zona-selector-etiquetas">

                                    {
                                        seleccionValida
                                            .map(
                                                equipoId =>
                                                    disponiblesPorId.get(
                                                        equipoId
                                                    )
                                            )
                                            .sort(
                                                (a, b) =>
                                                    a.equipo_nombre.localeCompare(
                                                        b.equipo_nombre,
                                                        'es-AR'
                                                    )
                                            )
                                            .map(equipo => (

                                                <div
                                                    key={equipo.equipo_id}

                                                    className="zona-selector-etiqueta"
                                                >

                                                    <span>
                                                        {
                                                            equipo.equipo_nombre
                                                        }
                                                    </span>

                                                    <button
                                                        type="button"

                                                        disabled={bloqueado}

                                                        onClick={
                                                            () =>
                                                                alternarEquipo(
                                                                    equipo.equipo_id
                                                                )
                                                        }

                                                        aria-label={
                                                            `Quitar ${equipo.equipo_nombre} de la selección`
                                                        }

                                                        title="Quitar de la selección"
                                                    >
                                                        <X
                                                            size={14}

                                                            aria-hidden="true"
                                                        />
                                                    </button>

                                                </div>

                                            ))
                                    }

                                </div>

                            </section>

                        )
                    }


                    {/* CONTEXTO HISTORICO */}

                    {
                        soloLectura && (

                            <div
                                className="zona-formulario-error"

                                role="alert"
                            >
                                <CircleAlert
                                    size={18}

                                    aria-hidden="true"
                                />

                                <span>
                                    El contexto deportivo no permite
                                    modificar las asignaciones.
                                </span>

                            </div>

                        )
                    }


                    {/* ERROR DE OPERACION */}

                    {
                        error && (

                            <div
                                className="zona-formulario-error"

                                role="alert"
                            >
                                <CircleAlert
                                    size={18}

                                    aria-hidden="true"
                                />

                                <span>
                                    {error}
                                </span>

                            </div>

                        )
                    }

                </div>


                {/* ACCIONES */}

                <footer className="zona-dialogo-acciones">

                    <button
                        type="button"

                        className="zona-boton zona-boton--secundario"

                        disabled={procesando}

                        onClick={cancelar}
                    >
                        <X
                            size={17}

                            aria-hidden="true"
                        />

                        CANCELAR
                    </button>

                    <button
                        type="submit"

                        className="zona-boton zona-boton--primario"

                        disabled={
                            bloqueado ||
                            !zona?.id ||
                            seleccionValida.length === 0
                        }
                    >

                        {
                            procesando

                                ? (
                                    <LoaderCircle
                                        className="zona-icono-cargando"

                                        size={17}

                                        aria-hidden="true"
                                    />
                                )

                                : (
                                    <Check
                                        size={17}

                                        aria-hidden="true"
                                    />
                                )
                        }

                        {
                            procesando

                                ? 'ASIGNANDO...'

                                : seleccionValida.length === 1

                                    ? 'ASIGNAR EQUIPO'

                                    : `ASIGNAR ${seleccionValida.length} EQUIPOS`
                        }

                    </button>

                </footer>

            </form>

        </dialog>
    );
}