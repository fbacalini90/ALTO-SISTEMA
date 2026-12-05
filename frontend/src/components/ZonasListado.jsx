import {
    LayoutGrid,
    Users,
    Plus,
    Pencil,
    Trash2,
    ArrowRightLeft,
    UserMinus,
    Archive,
    ClipboardList,
    Search,
    RefreshCw,
    LoaderCircle,
    CircleAlert,
    LockKeyhole
} from 'lucide-react';

import {
    normalizarBusquedaZona,
    esParticipanteVigente,
    esParticipanteRetirado,
    tieneZonaAsignada
} from '../services/asignacionZona.service';


/* ==================================================
   ALTO-SISTEMA
   HU-010 — LISTADO Y DISTRIBUCION DE ZONAS
   ================================================== */


/* ==================================================
   FUNCIONES AUXILIARES
   ================================================== */

function compararNombres(a, b) {
    return a.localeCompare(
        b,
        'es-AR',
        {
            sensitivity: 'base',
            numeric: true
        }
    );
}


function ordenarZonas(zonas) {
    return [...zonas].sort(
        (a, b) =>
            compararNombres(
                a.nombre,
                b.nombre
            ) ||
            a.id - b.id
    );
}


function ordenarEquipos(equipos) {
    return [...equipos].sort((a, b) => {

        const aRetirado =
            esParticipanteRetirado(a);

        const bRetirado =
            esParticipanteRetirado(b);

        if (aRetirado !== bRetirado) {
            return aRetirado ? 1 : -1;
        }

        return (
            compararNombres(
                a.equipo_nombre,
                b.equipo_nombre
            ) ||
            a.equipo_id - b.equipo_id
        );
    });
}


function coincideBusqueda(
    valor,
    busqueda
) {
    return normalizarBusquedaZona(
        valor
    ).includes(busqueda);
}


/* ==================================================
   ESTADOS DE CARGA Y ERROR
   ================================================== */

function EstadoListado({
    icono: Icono,

    titulo,

    descripcion,

    cargando = false,

    error = false,

    accion,

    etiquetaAccion,

    accionDeshabilitada = false
}) {
    return (
        <div
            className={[
                'zonas-estado',

                error
                    ? 'zonas-estado--error'
                    : ''
            ].filter(Boolean).join(' ')}

            role={error ? 'alert' : 'status'}
        >
            <Icono
                className={
                    cargando
                        ? 'zona-icono-cargando'
                        : undefined
                }

                size={36}

                strokeWidth={1.5}

                aria-hidden="true"
            />

            <strong>
                {titulo}
            </strong>

            <p>
                {descripcion}
            </p>

            {
                accion && (

                    <button
                        type="button"

                        className="zona-boton zona-boton--secundario"

                        disabled={accionDeshabilitada}

                        onClick={accion}
                    >
                        {etiquetaAccion}
                    </button>

                )
            }

        </div>
    );
}


/* ==================================================
   FILA DE EQUIPO
   ================================================== */

function ZonaEquipoFila({
    equipo,

    posicion,

    zona = null,

    ocupado = false,

    soloLectura = false,

    permiteTraslado = false,

    onTrasladar,

    onDesasignar
}) {
    const retirado =
        esParticipanteRetirado(equipo);

    const vigente =
        esParticipanteVigente(equipo);

    const archivado =
        equipo.equipo_estado ===
        'ARCHIVADO';

    const asignado =
        tieneZonaAsignada(equipo);

    const puedeModificar =
        vigente &&
        asignado &&
        Boolean(zona) &&
        !soloLectura &&
        !ocupado;


    return (
        <li
            className={[
                'zona-equipo-fila',

                retirado
                    ? 'zona-equipo-fila--retirado'
                    : ''
            ].filter(Boolean).join(' ')}
        >

            {/* NUMERACION */}

            <span className="zona-equipo-posicion">
                {posicion}
            </span>


            {/* IDENTIDAD */}

            <div className="zona-equipo-identidad">

                <strong className="zona-equipo-nombre">
                    {equipo.equipo_nombre}
                </strong>

                <div className="zona-equipo-estados">

                    {
                        retirado && (

                            <span className="zona-equipo-estado zona-equipo-estado--retirado">

                                <UserMinus
                                    size={13}

                                    aria-hidden="true"
                                />

                                RETIRADO

                            </span>

                        )
                    }

                    {
                        archivado && (

                            <span className="zona-equipo-estado zona-equipo-estado--archivado">

                                <Archive
                                    size={13}

                                    aria-hidden="true"
                                />

                                ARCHIVADO EN CATÁLOGO

                            </span>

                        )
                    }

                </div>

            </div>


            {/* ACCIONES DE ASIGNACION */}

            {
                asignado &&
                zona &&
                vigente &&
                !soloLectura && (

                    <div className="zona-equipo-acciones">

                        <button
                            type="button"

                            className="zona-boton-icono"

                            disabled={
                                !puedeModificar ||
                                !permiteTraslado
                            }

                            onClick={
                                () =>
                                    onTrasladar?.(
                                        zona,
                                        equipo
                                    )
                            }

                            aria-label={
                                `Trasladar ${equipo.equipo_nombre}`
                            }

                            title={
                                permiteTraslado

                                    ? 'Trasladar a otra zona'

                                    : 'No hay otra zona disponible'
                            }
                        >
                            <ArrowRightLeft
                                size={17}

                                aria-hidden="true"
                            />
                        </button>

                        <button
                            type="button"

                            className="zona-boton-icono zona-boton-icono--advertencia"

                            disabled={!puedeModificar}

                            onClick={
                                () =>
                                    onDesasignar?.(
                                        zona,
                                        equipo
                                    )
                            }

                            aria-label={
                                `Desasignar ${equipo.equipo_nombre}`
                            }

                            title="Desasignar equipo"
                        >
                            <UserMinus
                                size={17}

                                aria-hidden="true"
                            />
                        </button>

                    </div>

                )
            }


            {/* PROTECCION DE RETIRADOS */}

            {
                retirado && asignado && (

                    <span
                        className="zona-equipo-protegido"

                        title="El equipo retirado conserva su asignación"
                    >
                        <LockKeyhole
                            size={16}

                            aria-hidden="true"
                        />

                        <span>
                            PROTEGIDO
                        </span>

                    </span>

                )
            }

        </li>
    );
}


/* ==================================================
   PANEL INDIVIDUAL DE ZONA
   ================================================== */

function ZonaPanel({
    zona,

    equipos,

    equiposVisibles,

    cantidadDisponibles,

    cantidadZonas,

    hayBusqueda = false,

    ocupado = false,

    soloLectura = false,

    onEditar,

    onEliminar,

    onAsignar,

    onTrasladar,

    onDesasignar
}) {
    const bloqueado =
        ocupado || soloLectura;

    const zonaVacia =
        zona.total_asignaciones === 0;

    const equiposVigentes =
        zona.inscriptos;

    const equiposRetirados =
        zona.retirados;


    return (
        <article
            className="zona-panel"

            aria-labelledby={
                `zona-panel-titulo-${zona.id}`
            }
        >

            {/* CABECERA */}

            <header className="zona-panel-cabecera">

                <div className="zona-panel-identidad">

                    <div className="zona-panel-icono">

                        <LayoutGrid
                            size={23}

                            strokeWidth={1.8}

                            aria-hidden="true"
                        />

                    </div>

                    <div className="zona-panel-titulos">

                        <h3
                            id={
                                `zona-panel-titulo-${zona.id}`
                            }
                        >
                            {zona.nombre}
                        </h3>

                        <span>
                            {
                                zona.total_asignaciones === 1

                                    ? '1 equipo asignado'

                                    : `${zona.total_asignaciones} equipos asignados`
                            }
                        </span>

                    </div>

                </div>


                {/* ACCIONES ADMINISTRATIVAS */}

                {
                    !soloLectura && (

                        <div className="zona-panel-acciones">

                            <button
                                type="button"

                                className="zona-boton-icono"

                                disabled={bloqueado}

                                onClick={
                                    () => onEditar?.(zona)
                                }

                                aria-label={
                                    `Editar ${zona.nombre}`
                                }

                                title="Editar zona"
                            >
                                <Pencil
                                    size={18}

                                    aria-hidden="true"
                                />
                            </button>

                            <button
                                type="button"

                                className="zona-boton-icono zona-boton-icono--peligro"

                                disabled={
                                    bloqueado ||
                                    !zonaVacia
                                }

                                onClick={
                                    () => onEliminar?.(zona)
                                }

                                aria-label={
                                    `Eliminar ${zona.nombre}`
                                }

                                title={
                                    zonaVacia

                                        ? 'Eliminar zona'

                                        : 'La zona conserva equipos asignados'
                                }
                            >
                                <Trash2
                                    size={18}

                                    aria-hidden="true"
                                />
                            </button>

                        </div>

                    )
                }

            </header>


            {/* INDICADORES DE ZONA */}

            <div className="zona-panel-indicadores">

                <div className="zona-panel-indicador">

                    <span>
                        INSCRIPTOS
                    </span>

                    <strong>
                        {equiposVigentes}
                    </strong>

                </div>

                <div className="zona-panel-indicador zona-panel-indicador--retirados">

                    <span>
                        RETIRADOS
                    </span>

                    <strong>
                        {equiposRetirados}
                    </strong>

                </div>

            </div>


            {/* LISTADO */}

            {
                equipos.length === 0

                    ? (

                        <div className="zona-panel-vacio">

                            <Users
                                size={30}

                                strokeWidth={1.5}

                                aria-hidden="true"
                            />

                            <strong>
                                Zona sin equipos
                            </strong>

                            <p>
                                Todavía no tiene equipos asignados.
                            </p>

                        </div>

                    )

                    : equiposVisibles.length === 0

                        ? (

                            <div className="zona-panel-vacio">

                                <Search
                                    size={28}

                                    strokeWidth={1.5}

                                    aria-hidden="true"
                                />

                                <strong>
                                    Sin coincidencias
                                </strong>

                                <p>
                                    Ningún integrante coincide
                                    con la búsqueda.
                                </p>

                            </div>

                        )

                        : (

                            <>

                                {
                                    hayBusqueda && (

                                        <p className="zona-panel-resultados">
                                            Mostrando
                                            {' '}
                                            {equiposVisibles.length}
                                            {' de '}
                                            {equipos.length}
                                            {' equipos'}
                                        </p>

                                    )
                                }

                                <ol className="zona-equipo-listado">

                                    {
                                        equiposVisibles.map(
                                            (equipo, indice) => (

                                                <ZonaEquipoFila
                                                    key={
                                                        equipo.equipo_id
                                                    }

                                                    equipo={equipo}

                                                    posicion={indice + 1}

                                                    zona={zona}

                                                    ocupado={ocupado}

                                                    soloLectura={soloLectura}

                                                    permiteTraslado={
                                                        cantidadZonas > 1
                                                    }

                                                    onTrasladar={
                                                        onTrasladar
                                                    }

                                                    onDesasignar={
                                                        onDesasignar
                                                    }
                                                />

                                            )
                                        )
                                    }

                                </ol>

                            </>

                        )
            }


            {/* PIE DEL PANEL */}

            {
                !soloLectura && (

                    <footer className="zona-panel-pie">

                        <button
                            type="button"

                            className="zona-boton zona-boton--primario zona-panel-asignar"

                            disabled={
                                bloqueado ||
                                cantidadDisponibles === 0
                            }

                            onClick={
                                () => onAsignar?.(zona)
                            }

                            title={
                                cantidadDisponibles === 0

                                    ? 'No hay equipos vigentes sin zona'

                                    : 'Asignar equipos a esta zona'
                            }
                        >
                            <Plus
                                size={18}

                                aria-hidden="true"
                            />

                            ASIGNAR EQUIPOS

                        </button>

                    </footer>

                )
            }

        </article>
    );
}


/* ==================================================
   PANEL DE EQUIPOS SIN ZONA
   ================================================== */

function ZonaPendientesPanel({
    equipos,

    equiposVisibles,

    zonas,

    ocupado = false,

    soloLectura = false,

    hayBusqueda = false,

    onAsignar
}) {
    return (
        <section
            className="zonas-pendientes"

            aria-labelledby="zonas-pendientes-titulo"
        >

            <header className="zonas-pendientes-cabecera">

                <div className="zona-panel-identidad">

                    <div className="zona-panel-icono zona-panel-icono--pendientes">

                        <ClipboardList
                            size={23}

                            strokeWidth={1.8}

                            aria-hidden="true"
                        />

                    </div>

                    <div className="zona-panel-titulos">

                        <h3 id="zonas-pendientes-titulo">
                            EQUIPOS SIN ASIGNAR
                        </h3>

                        <span>
                            Inscripciones vigentes pendientes de zona
                        </span>

                    </div>

                </div>

                <strong className="zonas-pendientes-cantidad">
                    {equipos.length}
                </strong>

            </header>


            {
                equipos.length === 0

                    ? (

                        <div className="zona-panel-vacio">

                            <p>
                                No hay equipos vigentes
                                pendientes de asignación.
                            </p>

                        </div>

                    )

                    : equiposVisibles.length === 0

                        ? (

                            <div className="zona-panel-vacio">

                                <p>
                                    Ningún equipo pendiente
                                    coincide con la búsqueda.
                                </p>

                            </div>

                        )

                        : (

                            <>

                                {
                                    hayBusqueda && (

                                        <p className="zona-panel-resultados">
                                            Mostrando
                                            {' '}
                                            {equiposVisibles.length}
                                            {' de '}
                                            {equipos.length}
                                            {' equipos'}
                                        </p>

                                    )
                                }

                                <ol className="zona-pendientes-listado">

                                    {
                                        equiposVisibles.map(
                                            (equipo, indice) => (

                                                <li
                                                    key={
                                                        equipo.equipo_id
                                                    }

                                                    className="zona-pendiente-fila"
                                                >

                                                    <span className="zona-equipo-posicion">
                                                        {indice + 1}
                                                    </span>

                                                    <div className="zona-equipo-identidad">

                                                        <strong className="zona-equipo-nombre">
                                                            {
                                                                equipo.equipo_nombre
                                                            }
                                                        </strong>

                                                        {
                                                            equipo.equipo_estado ===
                                                            'ARCHIVADO' && (

                                                                <span className="zona-equipo-estado zona-equipo-estado--archivado">

                                                                    <Archive
                                                                        size={13}

                                                                        aria-hidden="true"
                                                                    />

                                                                    ARCHIVADO EN CATÁLOGO

                                                                </span>

                                                            )
                                                        }

                                                    </div>

                                                    {
                                                        !soloLectura && (

                                                            <select
                                                                className="zona-pendiente-destino"

                                                                value=""

                                                                disabled={
                                                                    ocupado ||
                                                                    zonas.length === 0
                                                                }

                                                                aria-label={
                                                                    `Asignar zona a ${equipo.equipo_nombre}`
                                                                }

                                                                onChange={
                                                                    evento => {

                                                                        const zona =
                                                                            zonas.find(
                                                                                registro =>
                                                                                    String(registro.id) ===
                                                                                    evento.target.value
                                                                            );

                                                                        if (
                                                                            zona &&
                                                                            !ocupado
                                                                        ) {
                                                                            onAsignar?.(
                                                                                zona,
                                                                                [
                                                                                    equipo.equipo_id
                                                                                ]
                                                                            );
                                                                        }
                                                                    }
                                                                }
                                                            >

                                                                <option value="">
                                                                    {
                                                                        zonas.length === 0

                                                                            ? 'Sin zonas disponibles'

                                                                            : 'Asignar zona...'
                                                                    }
                                                                </option>

                                                                {
                                                                    zonas.map(
                                                                        zona => (

                                                                            <option
                                                                                key={
                                                                                    zona.id
                                                                                }

                                                                                value={
                                                                                    String(zona.id)
                                                                                }
                                                                            >
                                                                                {
                                                                                    zona.nombre
                                                                                }
                                                                            </option>

                                                                        )
                                                                    )
                                                                }

                                                            </select>

                                                        )
                                                    }

                                                </li>

                                            )
                                        )
                                    }

                                </ol>

                            </>

                        )
            }

        </section>
    );
}


/* ==================================================
   COMPONENTE PRINCIPAL
   ================================================== */

export default function ZonasListado({
    zonas = [],

    distribucion = [],

    busqueda = '',

    cargando = false,

    error = '',

    ocupado = false,

    soloLectura = false,

    onCrear,

    onEditar,

    onEliminar,

    onAsignar,

    onTrasladar,

    onDesasignar,

    onLimpiarBusqueda,

    onReintentar
}) {

    /* ==================================================
       ESTADO DE CARGA
       ================================================== */

    if (cargando) {
        return (
            <EstadoListado
                icono={LoaderCircle}

                titulo="Cargando distribución deportiva"

                descripcion="Consultando zonas y equipos de la categoría."

                cargando
            />
        );
    }


    /* ==================================================
       ESTADO DE ERROR
       ================================================== */

    if (error) {
        return (
            <EstadoListado
                icono={CircleAlert}

                titulo="No se pudo cargar la distribución"

                descripcion={
                    typeof error === 'string'

                        ? error

                        : 'Intentá nuevamente.'
                }

                error

                accion={onReintentar}

                etiquetaAccion={
                    <>
                        <RefreshCw
                            size={17}

                            aria-hidden="true"
                        />

                        REINTENTAR
                    </>
                }

                accionDeshabilitada={ocupado}
            />
        );
    }


    /* ==================================================
       ORGANIZACION DE LOS DATOS
       ================================================== */

    const zonasOrdenadas =
        ordenarZonas(zonas);

    const equiposOrdenados =
        ordenarEquipos(distribucion);

    const busquedaNormalizada =
        normalizarBusquedaZona(busqueda);

    const hayBusqueda =
        Boolean(busquedaNormalizada);

    const equiposPorZona =
        new Map();

    const equiposSinZona = [];


    for (const equipo of equiposOrdenados) {

        if (tieneZonaAsignada(equipo)) {

            if (
                !equiposPorZona.has(equipo.zona_id)
            ) {
                equiposPorZona.set(
                    equipo.zona_id,
                    []
                );
            }

            equiposPorZona
                .get(equipo.zona_id)
                .push(equipo);

        } else if (
            esParticipanteVigente(equipo)
        ) {

            equiposSinZona.push(equipo);
        }
    }


    /* ==================================================
       FILTRADO LOCAL
       ================================================== */

    const panelesVisibles =
        zonasOrdenadas.map(zona => {

            const equipos =
                equiposPorZona.get(zona.id) ??
                [];

            const coincideZona =
                !hayBusqueda ||

                coincideBusqueda(
                    zona.nombre,
                    busquedaNormalizada
                );

            const equiposVisibles =
                coincideZona

                    ? equipos

                    : equipos.filter(
                        equipo =>
                            coincideBusqueda(
                                equipo.equipo_nombre,
                                busquedaNormalizada
                            )
                    );

            return {
                zona,

                equipos,

                equiposVisibles,

                visible:
                    coincideZona ||
                    equiposVisibles.length > 0
            };
        })
            .filter(
                panel => panel.visible
            );

    const pendientesVisibles =
        equiposSinZona.filter(
            equipo =>
                !hayBusqueda ||

                coincideBusqueda(
                    equipo.equipo_nombre,
                    busquedaNormalizada
                )
        );

    const sinResultados =
        hayBusqueda &&
        panelesVisibles.length === 0 &&
        pendientesVisibles.length === 0;


    /* ==================================================
       INTERFAZ
       ================================================== */

    return (
        <div
            className="zonas-distribucion"

            aria-busy={ocupado}
        >

            {/* CONTEXTO HISTORICO */}

            {
                soloLectura && (

                    <div className="zonas-solo-lectura">

                        <LockKeyhole
                            size={19}

                            aria-hidden="true"
                        />

                        <div>

                            <strong>
                                CONTEXTO DE SOLO LECTURA
                            </strong>

                            <p>
                                Podés consultar la distribución
                                deportiva, pero no modificarla.
                            </p>

                        </div>

                    </div>

                )
            }


            {/* BUSQUEDA SIN RESULTADOS */}

            {
                sinResultados

                    ? (

                        <EstadoListado
                            icono={Search}

                            titulo="Sin resultados"

                            descripcion="No hay zonas ni equipos que coincidan con la búsqueda."

                            accion={onLimpiarBusqueda}

                            etiquetaAccion="LIMPIAR BÚSQUEDA"

                            accionDeshabilitada={ocupado}
                        />

                    )

                    : (

                        <>

                            {/* EQUIPOS PENDIENTES */}

                            <ZonaPendientesPanel
                                equipos={equiposSinZona}

                                equiposVisibles={
                                    pendientesVisibles
                                }

                                zonas={zonasOrdenadas}

                                ocupado={ocupado}

                                soloLectura={soloLectura}

                                hayBusqueda={hayBusqueda}

                                onAsignar={onAsignar}
                            />


                            {/* CATEGORIA SIN ZONAS */}

                            {
                                zonasOrdenadas.length === 0

                                    ? (

                                        <EstadoListado
                                            icono={LayoutGrid}

                                            titulo="Todavía no hay zonas"

                                            descripcion={
                                                soloLectura

                                                    ? 'La categoría no registra zonas deportivas.'

                                                    : 'Creá la primera zona para comenzar a distribuir los equipos inscriptos.'
                                            }

                                            accion={
                                                soloLectura

                                                    ? undefined

                                                    : onCrear
                                            }

                                            etiquetaAccion={
                                                <>

                                                    <Plus
                                                        size={17}

                                                        aria-hidden="true"
                                                    />

                                                    CREAR PRIMERA ZONA

                                                </>
                                            }

                                            accionDeshabilitada={ocupado}
                                        />

                                    )

                                    : (

                                        <section
                                            className="zonas-paneles"

                                            aria-label="Zonas de la categoría"
                                        >

                                            {
                                                panelesVisibles.map(
                                                    panel => (

                                                        <ZonaPanel
                                                            key={
                                                                panel.zona.id
                                                            }

                                                            zona={
                                                                panel.zona
                                                            }

                                                            equipos={
                                                                panel.equipos
                                                            }

                                                            equiposVisibles={
                                                                panel.equiposVisibles
                                                            }

                                                            cantidadDisponibles={
                                                                equiposSinZona.length
                                                            }

                                                            cantidadZonas={
                                                                zonasOrdenadas.length
                                                            }

                                                            hayBusqueda={
                                                                hayBusqueda
                                                            }

                                                            ocupado={
                                                                ocupado
                                                            }

                                                            soloLectura={
                                                                soloLectura
                                                            }

                                                            onEditar={
                                                                onEditar
                                                            }

                                                            onEliminar={
                                                                onEliminar
                                                            }

                                                            onAsignar={
                                                                onAsignar
                                                            }

                                                            onTrasladar={
                                                                onTrasladar
                                                            }

                                                            onDesasignar={
                                                                onDesasignar
                                                            }
                                                        />

                                                    )
                                                )
                                            }

                                        </section>

                                    )
                            }

                        </>

                    )
            }

        </div>
    );
}