import {
    useEffect,
    useId,
    useRef
} from 'react';

import {
    Archive,
    ArchiveRestore,
    Trash2,
    UserMinus,
    UserPlus,
    ClipboardCheck,
    CircleAlert,
    LoaderCircle,
    X
} from 'lucide-react';


/* ==================================================
   ALTO-SISTEMA
   HU-009 — EQUIPOS E INSCRIPCIONES
   CONFIRMACIONES ADMINISTRATIVAS
   ================================================== */


/* CONFIGURACION DE OPERACIONES */

const OPERACIONES = Object.freeze({

    ARCHIVAR_EQUIPO: {

        titulo: 'ARCHIVAR EQUIPO',

        descripcion:
            'El equipo dejará de estar disponible para nuevas inscripciones. Sus participaciones existentes y registros históricos se conservarán.',

        boton: 'ARCHIVAR EQUIPO',

        variante: 'warning',

        Icono: Archive

    },

    REACTIVAR_EQUIPO: {

        titulo: 'REACTIVAR EQUIPO',

        descripcion:
            'El equipo volverá a estar disponible para nuevas inscripciones en competiciones habilitadas.',

        boton: 'REACTIVAR EQUIPO',

        variante: 'success',

        Icono: ArchiveRestore

    },

    ELIMINAR_EQUIPO: {

        titulo: 'ELIMINAR EQUIPO',

        descripcion:
            'Esta acción es irreversible. El equipo solo podrá eliminarse si no tiene inscripciones asociadas, incluyendo participaciones históricas.',

        boton: 'ELIMINAR EQUIPO',

        variante: 'danger',

        Icono: Trash2

    },

    RETIRAR_INSCRIPCION: {

        titulo: 'RETIRAR EQUIPO',

        descripcion:
            'El equipo dejará de participar activamente en esta categoría. Sus registros históricos se conservarán, sin anular los resultados obtenidos por sus rivales.',

        boton: 'RETIRAR EQUIPO',

        variante: 'warning',

        Icono: UserMinus

    },

    REINCORPORAR_INSCRIPCION: {

        titulo: 'REINCORPORAR EQUIPO',

        descripcion:
            'Se recuperará la inscripción original del equipo en esta categoría, sin generar una nueva participación ni duplicar sus registros.',

        boton: 'REINCORPORAR EQUIPO',

        variante: 'success',

        Icono: UserPlus

    },

    ELIMINAR_INSCRIPCION: {

        titulo: 'ELIMINAR INSCRIPCIÓN',

        descripcion:
            'Se eliminará definitivamente esta inscripción, siempre que no existan registros deportivos asociados. El equipo permanecerá en el catálogo global.',

        boton: 'ELIMINAR INSCRIPCIÓN',

        variante: 'danger',

        Icono: Trash2

    },

    INSCRIBIR_EQUIPOS: {

        titulo: 'CONFIRMAR INSCRIPCIÓN',

        descripcion:
            'Los equipos seleccionados se incorporarán a la categoría actual. Si alguna inscripción no puede realizarse, la operación completa será rechazada.',

        boton: 'CONFIRMAR INSCRIPCIÓN',

        variante: 'primary',

        Icono: ClipboardCheck

    }

});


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


/* OBTENER MENSAJE DE ERROR */

function obtenerMensajeError(error) {

    if (!error) {

        return '';

    }

    if (typeof error === 'string') {

        return error;

    }

    return error.message ||
        'No se pudo completar la operación.';

}


/* OBTENER NOMBRE DEL REGISTRO */

function obtenerNombreRegistro(registro) {

    return registro?.equipo_nombre ||
        registro?.nombre ||
        '';

}


/* OBTENER EQUIPOS SELECCIONADOS */

function obtenerEquiposSeleccionados(
    confirmacion
) {

    if (!confirmacion) {

        return [];

    }

    if (
        Array.isArray(
            confirmacion.equipos
        )
    ) {

        return confirmacion.equipos;

    }

    if (confirmacion.registro) {

        return [
            confirmacion.registro
        ];

    }

    return [];

}


/* ==================================================
   COMPONENTE PRINCIPAL
   ================================================== */

export default function EquipoConfirmacion({

    confirmacion = null,

    procesando = false,

    error = null,

    onConfirmar,

    onCancelar

}) {

    /* REFERENCIAS */

    const dialogoRef = useRef(null);

    const cancelarRef = useRef(null);


    /* IDENTIFICADORES */

    const tituloId = useId();

    const descripcionId = useId();


    /* CONFIGURACION */

    const operacion =
        confirmacion?.operacion;

    const configuracion =
        OPERACIONES[operacion];

    const abierta =
        Boolean(confirmacion && configuracion);


    /* APERTURA DEL DIALOGO */

    useEffect(() => {

        const dialogo =
            dialogoRef.current;

        if (!dialogo) {

            return;

        }

        if (abierta) {

            if (!dialogo.open) {

                dialogo.showModal();

            }

            cancelarRef.current?.focus();

        } else if (dialogo.open) {

            dialogo.close();

        }

        return () => {

            if (dialogo.open) {

                dialogo.close();

            }

        };

    }, [abierta]);


    /* CANCELAR OPERACION */

    function cancelarOperacion() {

        if (procesando) {

            return;

        }

        onCancelar?.();

    }


    /* CONTROLAR TECLA ESCAPE */

    function controlarCancelacion(evento) {

        evento.preventDefault();

        cancelarOperacion();

    }


    /* CONFIRMAR OPERACION */

    function confirmarOperacion() {

        if (
            procesando ||
            !abierta
        ) {

            return;

        }

        onConfirmar?.(
            confirmacion
        );

    }


    /* CONTENIDO DE LA CONFIRMACION */

    const equipos =
        obtenerEquiposSeleccionados(
            confirmacion
        );

    const cantidad =
        equipos.length;

    const contexto =
        describirContexto(
            confirmacion?.contexto
        );

    const esInscripcionMultiple =
        operacion === 'INSCRIBIR_EQUIPOS';

    const mensajeError =
        obtenerMensajeError(error);

    const Icono =
        configuracion?.Icono ||
        CircleAlert;

    const variante =
        configuracion?.variante ||
        'secondary';

    const seleccionValida =
        cantidad > 0 &&
        equipos.every(equipo =>
            Boolean(
                obtenerNombreRegistro(equipo)
            )
        ) &&
        (
            esInscripcionMultiple ||
            cantidad === 1
        );


    /* ==================================================
       INTERFAZ
       ================================================== */

    return (

        <dialog

            ref={dialogoRef}

            className="equipos-dialogo equipos-dialogo-confirmacion"

            aria-labelledby={tituloId}

            aria-describedby={descripcionId}

            onCancel={controlarCancelacion}

        >

            {abierta && (

                <div

                    className="equipos-dialogo-contenido"

                    aria-busy={procesando}

                >

                    {/* CABECERA */}

                    <header className="equipos-dialogo-cabecera">

                        <div className="equipos-dialogo-titulo">

                            <Icono

                                className={
                                    `equipos-confirmacion-icono equipos-confirmacion-${variante}`
                                }

                                aria-hidden="true"

                            />

                            <h2 id={tituloId}>

                                {configuracion.titulo}

                            </h2>

                        </div>

                        <button

                            type="button"

                            className="as-button as-button-ghost as-button-icon"

                            aria-label="Cerrar confirmación"

                            title="Cerrar confirmación"

                            disabled={procesando}

                            onClick={cancelarOperacion}

                        >

                            <X aria-hidden="true" />

                        </button>

                    </header>


                    {/* DESCRIPCION */}

                    <p

                        id={descripcionId}

                        className="equipos-dialogo-descripcion"

                    >

                        {configuracion.descripcion}

                    </p>


                    {/* EQUIPOS INVOLUCRADOS */}

                    <section

                        className="equipos-confirmacion-resumen"

                        aria-label="Registros involucrados"

                    >

                        <span className="equipos-confirmacion-etiqueta">

                            {

                                esInscripcionMultiple

                                    ? `EQUIPOS SELECCIONADOS (${cantidad})`

                                    : 'EQUIPO'

                            }

                        </span>

                        <ul className="equipos-confirmacion-lista">

                            {equipos.map((equipo, indice) => (

                                <li

                                    key={equipo.id ?? indice}

                                >

                                    {obtenerNombreRegistro(equipo)}

                                </li>

                            ))}

                        </ul>


                        {/* CONTEXTO DEPORTIVO */}

                        {contexto && (

                            <div className="equipos-confirmacion-contexto">

                                <span className="equipos-confirmacion-etiqueta">

                                    CONTEXTO DEPORTIVO

                                </span>

                                <strong>

                                    {contexto}

                                </strong>

                            </div>

                        )}

                    </section>


                    {/* ERROR DEL SERVIDOR */}

                    {mensajeError && (

                        <div

                            className="as-alert as-alert-danger"

                            role="alert"

                        >

                            <CircleAlert aria-hidden="true" />

                            <div className="as-alert-content">

                                {mensajeError}

                            </div>

                        </div>

                    )}


                    {/* SELECCION INVALIDA */}

                    {!seleccionValida && (

                        <div

                            className="as-alert as-alert-danger"

                            role="alert"

                        >

                            <CircleAlert aria-hidden="true" />

                            <div className="as-alert-content">

                                No hay una selección válida
                                para esta operación.

                            </div>

                        </div>

                    )}


                    {/* ACCIONES */}

                    <div className="equipos-dialogo-acciones">

                        <button

                            ref={cancelarRef}

                            type="button"

                            className="as-button as-button-secondary"

                            disabled={procesando}

                            onClick={cancelarOperacion}

                        >

                            CANCELAR

                        </button>

                        <button

                            type="button"

                            className={
                                `as-button as-button-${variante}`
                            }

                            disabled={

                                procesando ||

                                !seleccionValida ||

                                typeof onConfirmar !== 'function'

                            }

                            onClick={confirmarOperacion}

                        >

                            {

                                procesando

                                    ? (

                                        <LoaderCircle

                                            className="equipos-spinner"

                                            aria-hidden="true"

                                        />

                                    )

                                    : (

                                        <Icono aria-hidden="true" />

                                    )

                            }

                            {

                                procesando

                                    ? 'PROCESANDO...'

                                    : configuracion.boton

                            }

                        </button>

                    </div>

                </div>

            )}

        </dialog>

    );

}