import {
    Pencil,
    Archive,
    ArchiveRestore,
    Trash2,
    UserMinus,
    UserPlus,
    Search,
    Shield,
    ClipboardList,
    CircleAlert,
    LoaderCircle,
    RefreshCw
} from 'lucide-react';


/* ==================================================
   ALTO-SISTEMA
   HU-009 — EQUIPOS E INSCRIPCIONES
   LISTADO COMPACTO REUTILIZABLE
   ================================================== */


/* MODOS DEL COMPONENTE */

const MODOS = Object.freeze({
    CATALOGO: 'CATALOGO',
    INSCRIPCIONES: 'INSCRIPCIONES'
});


/* BOTON ADMINISTRATIVO */

function BotonAccion({

    Icono,

    etiqueta,

    variante = 'secondary',

    deshabilitado = false,

    onClick

}) {

    return (

        <button

            type="button"

            className={
                `as-button as-button-${variante} as-button-icon equipos-accion`
            }

            title={etiqueta}

            aria-label={etiqueta}

            disabled={
                deshabilitado ||
                typeof onClick !== 'function'
            }

            onClick={onClick}

        >

            <Icono aria-hidden="true" />

        </button>

    );

}


/* ESTADO ADMINISTRATIVO */

function EstadoEquipo({

    estado

}) {

    const vigente =
        estado === 'ACTIVO' ||
        estado === 'INSCRIPTO';

    return (

        <span

            className={
                vigente

                    ? 'as-status as-status-active'

                    : 'as-status as-status-archived'
            }

        >

            {estado}

        </span>

    );

}


/* ACCIONES DEL CATALOGO GLOBAL */

function AccionesCatalogo({

    equipo,

    deshabilitado,

    onEditar,

    onCambiarEstado,

    onEliminar

}) {

    const activo =
        equipo.estado === 'ACTIVO';

    return (

        <div

            className="equipos-fila-acciones"

            aria-label={`Acciones de ${equipo.nombre}`}

        >

            <BotonAccion

                Icono={Pencil}

                etiqueta={`Editar ${equipo.nombre}`}

                deshabilitado={
                    deshabilitado || !onEditar
                }

                onClick={() =>
                    onEditar?.(equipo)
                }

            />

            <BotonAccion

                Icono={
                    activo
                        ? Archive
                        : ArchiveRestore
                }

                etiqueta={
                    activo

                        ? `Archivar ${equipo.nombre}`

                        : `Reactivar ${equipo.nombre}`
                }

                variante={
                    activo
                        ? 'warning'
                        : 'success'
                }

                deshabilitado={
                    deshabilitado ||
                    !onCambiarEstado
                }

                onClick={() =>
                    onCambiarEstado?.(equipo)
                }

            />

            <BotonAccion

                Icono={Trash2}

                etiqueta={`Eliminar ${equipo.nombre}`}

                variante="danger"

                deshabilitado={
                    deshabilitado || !onEliminar
                }

                onClick={() =>
                    onEliminar?.(equipo)
                }

            />

        </div>

    );

}


/* ACCIONES DE INSCRIPCIONES */

function AccionesInscripcion({

    inscripcion,

    deshabilitado,

    onCambiarEstado,

    onEliminar

}) {

    const inscripto =
        inscripcion.estado === 'INSCRIPTO';

    const equipoArchivado =
        inscripcion.equipo_estado === 'ARCHIVADO';

    const reincorporacionBloqueada =
        !inscripto && equipoArchivado;

    const nombre =
        inscripcion.equipo_nombre;

    const etiquetaEstado =
        reincorporacionBloqueada

            ? `${nombre}: reactivar primero en el catálogo global`

            : inscripto

                ? `Retirar ${nombre}`

                : `Reincorporar ${nombre}`;

    return (

        <div

            className="equipos-fila-acciones"

            aria-label={`Acciones de ${nombre}`}

        >

            <BotonAccion

                Icono={
                    inscripto
                        ? UserMinus
                        : UserPlus
                }

                etiqueta={etiquetaEstado}

                variante={
                    inscripto
                        ? 'warning'
                        : 'success'
                }

                deshabilitado={
                    deshabilitado ||
                    reincorporacionBloqueada ||
                    !onCambiarEstado
                }

                onClick={() =>
                    onCambiarEstado?.(inscripcion)
                }

            />

            <BotonAccion

                Icono={Trash2}

                etiqueta={`Eliminar inscripción de ${nombre}`}

                variante="danger"

                deshabilitado={
                    deshabilitado || !onEliminar
                }

                onClick={() =>
                    onEliminar?.(inscripcion)
                }

            />

        </div>

    );

}


/* ESTADO DE CARGA */

function ListadoCargando() {

    return (

        <section

            className="as-empty equipos-listado-vacio"

            role="status"

            aria-live="polite"

            aria-busy="true"

        >

            <LoaderCircle

                className="as-empty-icon as-spinner"

                aria-hidden="true"

            />

            <h2>CARGANDO EQUIPOS</h2>

            <p>
                Consultando la información registrada.
            </p>

        </section>

    );

}


/* ERROR DE CONSULTA */

function ListadoError({

    error,

    onReintentar,

    deshabilitado

}) {

    const mensaje =

        typeof error === 'string'

            ? error

            : error?.message ||
                'No se pudo recuperar el listado.';

    return (

        <section

            className="as-empty equipos-listado-vacio"

            role="alert"

        >

            <CircleAlert

                className="as-empty-icon"

                aria-hidden="true"

            />

            <h2>NO SE PUDO CARGAR EL LISTADO</h2>

            <p>{mensaje}</p>

            {

                typeof onReintentar === 'function' && (

                    <button

                        type="button"

                        className="as-button as-button-secondary"

                        disabled={deshabilitado}

                        onClick={onReintentar}

                    >

                        <RefreshCw aria-hidden="true" />

                        REINTENTAR

                    </button>

                )

            }

        </section>

    );

}


/* LISTADO VACIO */

function ListadoVacio({

    esCatalogo,

    hayFiltros,

    onLimpiarFiltros,

    deshabilitado

}) {

    const Icono = hayFiltros

        ? Search

        : esCatalogo

            ? Shield

            : ClipboardList;

    const titulo = hayFiltros

        ? 'SIN RESULTADOS'

        : esCatalogo

            ? 'NO HAY EQUIPOS REGISTRADOS'

            : 'NO HAY INSCRIPCIONES REGISTRADAS';

    const mensaje = hayFiltros

        ? 'No se encontraron equipos que coincidan con los filtros aplicados.'

        : esCatalogo

            ? 'Creá un equipo para comenzar a construir el catálogo global.'

            : 'Todavía no hay equipos registrados en esta categoría.';

    return (

        <section

            className="as-empty equipos-listado-vacio"

        >

            <Icono

                className="as-empty-icon"

                aria-hidden="true"

            />

            <h2>{titulo}</h2>

            <p>{mensaje}</p>

            {

                hayFiltros &&

                typeof onLimpiarFiltros === 'function' && (

                    <button

                        type="button"

                        className="as-button as-button-secondary"

                        onClick={onLimpiarFiltros}

                        disabled={deshabilitado}

                    >

                        LIMPIAR FILTROS

                    </button>

                )

            }

        </section>

    );

}


/* ==================================================
   COMPONENTE PRINCIPAL
   ================================================== */

export default function EquiposListado({

    modo = MODOS.CATALOGO,

    registros = [],

    cargando = false,

    error = null,

    ocupado = false,

    soloLectura = false,

    hayFiltros = false,

    onEditar,

    onCambiarEstado,

    onEliminar,

    onLimpiarFiltros,

    onReintentar

}) {

    const esCatalogo =
        modo === MODOS.CATALOGO;

    const deshabilitarAcciones =
        ocupado || soloLectura;


    /* CARGA */

    if (cargando) {

        return <ListadoCargando />;

    }


    /* ERROR */

    if (error) {

        return (

            <ListadoError

                error={error}

                onReintentar={onReintentar}

                deshabilitado={ocupado}

            />

        );

    }


    /* SIN REGISTROS */

    if (registros.length === 0) {

        return (

            <ListadoVacio

                esCatalogo={esCatalogo}

                hayFiltros={hayFiltros}

                onLimpiarFiltros={onLimpiarFiltros}

                deshabilitado={ocupado}

            />

        );

    }


    /* LISTADO DE EQUIPOS */

    const titulo = esCatalogo

        ? 'EQUIPOS REGISTRADOS'

        : 'INSCRIPCIONES REGISTRADAS';

    const cantidad = registros.length;

    const textoResultados =

        cantidad === 1

            ? '1 resultado'

            : `${cantidad} resultados`;


    return (

        <section

            className="equipos-listado"

            aria-label={titulo}

            aria-busy={ocupado}

        >

            {/* CABECERA */}

            <header className="equipos-listado-cabecera">

                <h2>{titulo}</h2>

                <span className="equipos-listado-resultados">

                    {textoResultados}

                </span>

            </header>


            {/* ENCABEZADO DE COLUMNAS */}

            <div

                className="equipos-listado-columnas"

                aria-hidden="true"

            >

                <span>N.º</span>

                <span>EQUIPO</span>

                <span>ESTADO</span>

                <span>ACCIONES</span>

            </div>


            {/* REGISTROS */}

            <ol

                className="equipos-listado-registros"

            >

                {

                    registros.map((registro, indice) => {

                        const nombre = esCatalogo

                            ? registro.nombre

                            : registro.equipo_nombre;

                        const equipoArchivado =

                            !esCatalogo &&

                            registro.equipo_estado === 'ARCHIVADO';

                        const estadoVigente =

                            registro.estado === 'ACTIVO' ||

                            registro.estado === 'INSCRIPTO';

                        return (

                            <li

                                key={registro.id}

                                className={

                                    estadoVigente

                                        ? 'equipos-fila equipos-fila-vigente'

                                        : 'equipos-fila equipos-fila-inactiva'

                                }

                            >

                                {/* NUMERACION */}

                                <span className="equipos-fila-numero">

                                    {indice + 1}

                                </span>


                                {/* IDENTIDAD */}

                                <div className="equipos-fila-identidad">

                                    <strong className="equipos-fila-nombre">

                                        {nombre}

                                    </strong>

                                    {

                                        equipoArchivado && (

                                            <span

                                                className="equipos-fila-aviso"

                                            >

                                                <Archive

                                                    aria-hidden="true"

                                                />

                                                ARCHIVADO EN EL CATÁLOGO

                                            </span>

                                        )

                                    }

                                </div>


                                {/* ESTADO */}

                                <div className="equipos-fila-estado">

                                    <EstadoEquipo

                                        estado={registro.estado}

                                    />

                                </div>


                                {/* ACCIONES */}

                                {

                                    esCatalogo

                                        ? (

                                            <AccionesCatalogo

                                                equipo={registro}

                                                deshabilitado={
                                                    deshabilitarAcciones
                                                }

                                                onEditar={onEditar}

                                                onCambiarEstado={
                                                    onCambiarEstado
                                                }

                                                onEliminar={onEliminar}

                                            />

                                        )

                                        : (

                                            <AccionesInscripcion

                                                inscripcion={registro}

                                                deshabilitado={
                                                    deshabilitarAcciones
                                                }

                                                onCambiarEstado={
                                                    onCambiarEstado
                                                }

                                                onEliminar={onEliminar}

                                            />

                                        )

                                }

                            </li>

                        );

                    })

                }

            </ol>

        </section>

    );

}