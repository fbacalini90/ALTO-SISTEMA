import {
    useEffect,
    useId,
    useRef,
    useState
} from 'react';

import {
    ShieldPlus,
    Pencil,
    Save,
    X,
    Info,
    CircleAlert,
    LoaderCircle
} from 'lucide-react';

import {
    normalizarNombreEquipo,
    contarCaracteresEquipo,
    validarNombreEquipo,
    LIMITES_EQUIPO
} from '../services/equipo.service';


/* ==================================================
   ALTO-SISTEMA
   HU-009 — EQUIPOS E INSCRIPCIONES
   FORMULARIO REUTILIZABLE DE EQUIPOS
   ================================================== */


/* MODOS DEL FORMULARIO */

const MODOS_FORMULARIO_EQUIPO = Object.freeze({
    CREAR: 'CREAR',
    EDITAR: 'EDITAR',
    RAPIDO: 'RAPIDO'
});


/* CONFIGURACION */

const CONFIGURACION = Object.freeze({

    CREAR: {
        titulo: 'NUEVO EQUIPO',

        descripcion:
            'Registrá un equipo en el catálogo global.',

        informacion:
            'El equipo estará disponible para futuras inscripciones en cualquier competición habilitada.',

        boton: 'GUARDAR EQUIPO',

        Icono: ShieldPlus
    },

    EDITAR: {
        titulo: 'EDITAR EQUIPO',

        descripcion:
            'Modificá el nombre registrado en el catálogo global.',

        informacion:
            'El cambio de nombre se reflejará en todas las inscripciones del equipo, sin modificar su identidad ni sus registros deportivos.',

        boton: 'GUARDAR CAMBIOS',

        Icono: Pencil
    },

    RAPIDO: {
        titulo: 'CREACIÓN RÁPIDA DE EQUIPO',

        descripcion:
            'Registrá un equipo sin salir de la gestión de inscripciones.',

        informacion:
            'El equipo se incorporará al catálogo global y quedará disponible para ser seleccionado en la inscripción.',

        boton: 'CREAR EQUIPO',

        Icono: ShieldPlus
    }

});


/* VALIDACION DEL FORMULARIO */

function obtenerErrorNombre(nombre) {

    try {

        validarNombreEquipo(nombre);

        return '';

    } catch (error) {

        return error.message ||
            'El nombre del equipo es inválido.';

    }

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
        'No se pudo guardar el equipo.';

}


/* ==================================================
   COMPONENTE PRINCIPAL
   ================================================== */

export default function EquipoFormulario({

    modo = MODOS_FORMULARIO_EQUIPO.CREAR,

    nombre = '',

    guardando = false,

    error = null,

    onCambiarNombre,

    onGuardar,

    onCancelar

}) {

    /* REFERENCIAS */

    const dialogoRef = useRef(null);

    const inputRef = useRef(null);


    /* IDENTIFICADORES */

    const tituloId = useId();

    const descripcionId = useId();

    const nombreId = useId();

    const ayudaId = useId();

    const errorNombreId = useId();


    /* ESTADO LOCAL */

    const [validacionSolicitada, setValidacionSolicitada] =
        useState(false);


    /* CONFIGURACION DEL MODO */

    const configuracion =
        CONFIGURACION[modo] ||
        CONFIGURACION.CREAR;

    const Icono =
        configuracion.Icono;


    /* NORMALIZACION */

    const nombreNormalizado =
        normalizarNombreEquipo(nombre);

    const cantidadCaracteres =
        contarCaracteresEquipo(
            nombreNormalizado
        );

    const superaLimite =
        cantidadCaracteres >
        LIMITES_EQUIPO.NOMBRE;


    /* VALIDACION */

    const errorValidacion =
        obtenerErrorNombre(nombre);

    const errorVisible =

        validacionSolicitada ||
        superaLimite

            ? errorValidacion

            : '';

    const mensajeError =
        obtenerMensajeError(error);


    /* APERTURA Y CIERRE DEL DIALOGO */

    useEffect(() => {

        const dialogo =
            dialogoRef.current;

        if (!dialogo) {

            return;

        }

        if (!dialogo.open) {

            dialogo.showModal();

        }

        inputRef.current?.focus();

        return () => {

            if (dialogo.open) {

                dialogo.close();

            }

        };

    }, []);


    /* CAMBIO DEL NOMBRE */

    function cambiarNombre(evento) {

        if (guardando) {

            return;

        }

        onCambiarNombre?.(
            evento.target.value
        );

    }


    /* CANCELAR FORMULARIO */

    function cancelarFormulario() {

        if (guardando) {

            return;

        }

        onCancelar?.();

    }


    /* CONTROL DE LA TECLA ESCAPE */

    function controlarCancelacion(evento) {

        evento.preventDefault();

        cancelarFormulario();

    }


    /* GUARDAR EQUIPO */

    function guardarFormulario(evento) {

        evento.preventDefault();

        if (guardando) {

            return;

        }

        setValidacionSolicitada(true);

        if (errorValidacion) {

            inputRef.current?.focus();

            return;

        }

        onGuardar?.(
            nombreNormalizado
        );

    }


    /* ==================================================
       INTERFAZ
       ================================================== */

    return (

        <dialog

            ref={dialogoRef}

            className="equipos-dialogo equipos-dialogo-formulario"

            aria-labelledby={tituloId}

            aria-describedby={descripcionId}

            onCancel={controlarCancelacion}

        >

            <div

                className="equipos-dialogo-contenido"

                aria-busy={guardando}

            >

                {/* CABECERA */}

                <header className="equipos-dialogo-cabecera">

                    <div className="equipos-dialogo-titulo">

                        <Icono aria-hidden="true" />

                        <h2 id={tituloId}>

                            {configuracion.titulo}

                        </h2>

                    </div>

                    <button

                        type="button"

                        className="as-button as-button-ghost as-button-icon"

                        aria-label="Cerrar formulario"

                        title="Cerrar formulario"

                        disabled={guardando}

                        onClick={cancelarFormulario}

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


                {/* ERROR DEL SERVIDOR */}

                {

                    mensajeError && (

                        <div

                            className="as-alert as-alert-danger"

                            role="alert"

                        >

                            <CircleAlert aria-hidden="true" />

                            <div className="as-alert-content">

                                {mensajeError}

                            </div>

                        </div>

                    )

                }


                {/* FORMULARIO */}

                <form

                    className="as-form equipos-formulario"

                    onSubmit={guardarFormulario}

                    noValidate

                >

                    {/* NOMBRE DEL EQUIPO */}

                    <div className="as-field">

                        <label

                            htmlFor={nombreId}

                            className="as-label"

                        >

                            Nombre del equipo

                            <span

                                className="as-field-required"

                                aria-hidden="true"

                            >

                                {' *'}

                            </span>

                        </label>

                        <input

                            ref={inputRef}

                            id={nombreId}

                            name="nombre"

                            type="text"

                            className="as-input equipos-input-nombre"

                            value={nombre}

                            placeholder="Ej.: ATLÉTICO UNIÓN"

                            autoComplete="off"

                            autoCapitalize="characters"

                            spellCheck={false}

                            required

                            disabled={guardando}

                            aria-invalid={Boolean(errorVisible)}

                            aria-describedby={

                                errorVisible

                                    ? `${ayudaId} ${errorNombreId}`

                                    : ayudaId

                            }

                            onChange={cambiarNombre}

                        />


                        {/* AYUDA Y CONTADOR */}

                        <div

                            className="equipos-formulario-ayuda"

                        >

                            <span

                                id={ayudaId}

                                className="as-field-help"

                            >

                                El nombre se guardará en mayúsculas.

                            </span>

                            <span

                                className={

                                    superaLimite

                                        ? 'as-field-counter equipos-contador-error'

                                        : 'as-field-counter'

                                }

                            >

                                {cantidadCaracteres}/
                                {LIMITES_EQUIPO.NOMBRE}

                            </span>

                        </div>


                        {/* ERROR DE VALIDACION */}

                        {

                            errorVisible && (

                                <span

                                    id={errorNombreId}

                                    className="as-field-error"

                                    role="alert"

                                >

                                    {errorVisible}

                                </span>

                            )

                        }

                    </div>


                    {/* INFORMACION ADMINISTRATIVA */}

                    <div className="as-alert as-alert-info">

                        <Info aria-hidden="true" />

                        <div className="as-alert-content">

                            {configuracion.informacion}

                        </div>

                    </div>


                    {/* ACCIONES */}

                    <div

                        className="as-form-actions equipos-dialogo-acciones"

                    >

                        <button

                            type="button"

                            className="as-button as-button-secondary"

                            disabled={guardando}

                            onClick={cancelarFormulario}

                        >

                            CANCELAR

                        </button>

                        <button

                            type="submit"

                            className="as-button as-button-primary"

                            disabled={

                                guardando ||

                                superaLimite ||

                                typeof onGuardar !== 'function'

                            }

                        >

                            {

                                guardando

                                    ? (

                                        <LoaderCircle

                                            className="equipos-spinner"

                                            aria-hidden="true"

                                        />

                                    )

                                    : (

                                        <Save aria-hidden="true" />

                                    )

                            }

                            {

                                guardando

                                    ? 'GUARDANDO...'

                                    : configuracion.boton

                            }

                        </button>

                    </div>

                </form>

            </div>

        </dialog>

    );

}