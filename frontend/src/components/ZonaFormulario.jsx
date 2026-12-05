import {
    useEffect,
    useRef
} from 'react';

import {
    LayoutGrid,
    Plus,
    Pencil,
    Save,
    X,
    LoaderCircle,
    CircleAlert
} from 'lucide-react';

import {
    LIMITES_ZONA,
    normalizarNombreZona,
    contarCaracteresZona,
    validarNombreZona
} from '../services/zona.service';


/* ==================================================
   ALTO-SISTEMA
   HU-010 — FORMULARIO DE ZONAS
   ================================================== */


/* MODOS DEL FORMULARIO */

const MODOS_FORMULARIO = Object.freeze({
    CREAR: {
        titulo: 'NUEVA ZONA',
        descripcion:
            'Creá una zona dentro de la categoría seleccionada.',
        accion: 'CREAR ZONA',
        icono: Plus
    },

    EDITAR: {
        titulo: 'EDITAR ZONA',
        descripcion:
            'Modificá el nombre de la zona sin alterar sus equipos asignados.',
        accion: 'GUARDAR CAMBIOS',
        icono: Pencil
    }
});


/* ==================================================
   COMPONENTE PRINCIPAL
   ================================================== */

export default function ZonaFormulario({
    modo = 'CREAR',

    nombre = '',

    guardando = false,

    error = '',

    onCambiarNombre,

    onGuardar,

    onCancelar
}) {
    const dialogoRef = useRef(null);

    const nombreRef = useRef(null);

    const configuracion =
        MODOS_FORMULARIO[modo] ??
        MODOS_FORMULARIO.CREAR;

    const Icono =
        configuracion.icono;

    const nombreNormalizado =
        normalizarNombreZona(nombre);

    const cantidadCaracteres =
        contarCaracteresZona(
            nombreNormalizado
        );

    const limiteSuperado =
        cantidadCaracteres >
        LIMITES_ZONA.NOMBRE;

    const nombreValido =
        cantidadCaracteres > 0 &&
        !limiteSuperado;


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

        nombreRef.current?.focus();

        nombreRef.current?.select();

        return () => {
            if (dialogo.open) {
                dialogo.close();
            }
        };
    }, []);


    /* ==================================================
       CANCELACION
       ================================================== */

    function cancelar() {
        if (guardando) {
            return;
        }

        onCancelar?.();
    }


    function manejarCancelacion(evento) {
        evento.preventDefault();

        cancelar();
    }


    /* ==================================================
       ENVIO DEL FORMULARIO
       ================================================== */

    function manejarEnvio(evento) {
        evento.preventDefault();

        if (
            guardando ||
            !nombreValido
        ) {
            return;
        }

        const nombreValidado =
            validarNombreZona(nombre);

        onGuardar?.(
            nombreValidado
        );
    }


    /* ==================================================
       INTERFAZ
       ================================================== */

    return (
        <dialog
            ref={dialogoRef}

            className="zona-dialogo zona-formulario"

            aria-labelledby="zona-formulario-titulo"

            aria-describedby="zona-formulario-descripcion"

            onCancel={manejarCancelacion}
        >
            <form
                className="zona-formulario-contenido"

                onSubmit={manejarEnvio}

                aria-busy={guardando}
            >

                {/* CABECERA */}

                <header className="zona-dialogo-cabecera">

                    <div className="zona-dialogo-identidad">

                        <div className="zona-dialogo-icono">

                            <Icono
                                size={24}

                                strokeWidth={1.8}

                                aria-hidden="true"
                            />

                        </div>

                        <div>

                            <h2 id="zona-formulario-titulo">
                                {configuracion.titulo}
                            </h2>

                            <p id="zona-formulario-descripcion">
                                {configuracion.descripcion}
                            </p>

                        </div>

                    </div>

                    <button
                        type="button"

                        className="zona-dialogo-cerrar"

                        onClick={cancelar}

                        disabled={guardando}

                        aria-label="Cerrar formulario"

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

                    <div className="zona-formulario-campo">

                        <label htmlFor="zona-formulario-nombre">
                            NOMBRE DE LA ZONA
                        </label>

                        <div className="zona-formulario-entrada">

                            <LayoutGrid
                                size={18}

                                strokeWidth={1.8}

                                aria-hidden="true"
                            />

                            <input
                                ref={nombreRef}

                                id="zona-formulario-nombre"

                                name="nombre"

                                type="text"

                                value={nombre}

                                placeholder="Ej.: ZONA A"

                                autoComplete="off"

                                spellCheck={false}

                                required

                                disabled={guardando}

                                aria-invalid={
                                    limiteSuperado ||
                                    Boolean(error)
                                }

                                aria-describedby="zona-formulario-ayuda zona-formulario-contador"

                                onChange={
                                    evento =>
                                        onCambiarNombre?.(
                                            evento.target.value
                                        )
                                }
                            />

                        </div>


                        {/* CONTADOR DE CARACTERES */}

                        <div className="zona-formulario-informacion">

                            <span id="zona-formulario-ayuda">
                                Denominación libre, sin duplicados
                                dentro de la categoría.
                            </span>

                            <span
                                id="zona-formulario-contador"

                                className={
                                    limiteSuperado

                                        ? 'zona-formulario-contador zona-formulario-contador--error'

                                        : 'zona-formulario-contador'
                                }
                            >
                                {cantidadCaracteres}
                                {' / '}
                                {LIMITES_ZONA.NOMBRE}
                            </span>

                        </div>

                    </div>


                    {/* NOMBRE NORMALIZADO */}

                    {
                        nombreNormalizado && (
                            <div className="zona-formulario-vista-previa">

                                <span>
                                    NOMBRE DEFINITIVO
                                </span>

                                <strong>
                                    {nombreNormalizado}
                                </strong>

                            </div>
                        )
                    }


                    {/* VALIDACION DE LONGITUD */}

                    {
                        limiteSuperado && (
                            <div
                                className="zona-formulario-error"

                                role="alert"
                            >
                                <CircleAlert
                                    size={18}

                                    aria-hidden="true"
                                />

                                <span>
                                    El nombre no puede superar los
                                    {' '}
                                    {LIMITES_ZONA.NOMBRE}
                                    {' '}
                                    caracteres.
                                </span>

                            </div>
                        )
                    }


                    {/* ERROR DEL SERVIDOR */}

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

                        onClick={cancelar}

                        disabled={guardando}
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
                            guardando ||
                            !nombreValido
                        }
                    >
                        {
                            guardando

                                ? (
                                    <LoaderCircle
                                        className="zona-icono-cargando"

                                        size={17}

                                        aria-hidden="true"
                                    />
                                )

                                : (
                                    <Save
                                        size={17}

                                        aria-hidden="true"
                                    />
                                )
                        }

                        {
                            guardando

                                ? 'GUARDANDO...'

                                : configuracion.accion
                        }

                    </button>

                </footer>

            </form>

        </dialog>
    );
}