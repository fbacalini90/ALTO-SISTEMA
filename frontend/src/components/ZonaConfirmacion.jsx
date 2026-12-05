import {
    useEffect,
    useRef,
    useState
} from 'react';

import {
    Trash2,
    ArrowRightLeft,
    UserMinus,
    LayoutGrid,
    ArrowRight,
    CircleAlert,
    LoaderCircle,
    Check,
    X
} from 'lucide-react';


/* ==================================================
   ALTO-SISTEMA
   HU-010 — CONFIRMACIONES DE ZONAS
   ================================================== */


/* CONFIGURACION DE OPERACIONES */

const OPERACIONES = Object.freeze({

    ELIMINAR_ZONA: {
        titulo: 'ELIMINAR ZONA',
        accion: 'ELIMINAR ZONA',
        procesando: 'ELIMINANDO...',
        icono: Trash2,
        variante: 'peligro'
    },

    TRASLADAR_EQUIPO: {
        titulo: 'TRASLADAR EQUIPO',
        accion: 'CONFIRMAR TRASLADO',
        procesando: 'TRASLADANDO...',
        icono: ArrowRightLeft,
        variante: 'primario'
    },

    DESASIGNAR_EQUIPO: {
        titulo: 'DESASIGNAR EQUIPO',
        accion: 'DESASIGNAR EQUIPO',
        procesando: 'DESASIGNANDO...',
        icono: UserMinus,
        variante: 'advertencia'
    }

});


/* ==================================================
   COMPONENTE PRINCIPAL
   ================================================== */

export default function ZonaConfirmacion({
    confirmacion,

    zonas = [],

    procesando = false,

    soloLectura = false,

    error = '',

    onConfirmar,

    onCancelar
}) {
    const dialogoRef = useRef(null);

    const cancelarRef = useRef(null);

    const [zonaDestinoId, setZonaDestinoId] =
        useState('');


    /* ==================================================
       CONFIGURACION
       ================================================== */

    const tipo =
        confirmacion?.tipo;

    const zona =
        confirmacion?.zona;

    const equipo =
        confirmacion?.equipo;

    const configuracion =
        OPERACIONES[tipo];

    const esEliminacion =
        tipo === 'ELIMINAR_ZONA';

    const esTraslado =
        tipo === 'TRASLADAR_EQUIPO';

    const esDesasignacion =
        tipo === 'DESASIGNAR_EQUIPO';

    const bloqueado =
        procesando || soloLectura;


    /* ==================================================
       ZONAS DISPONIBLES PARA TRASLADO
       ================================================== */

    const zonasDestino = zonas
        .filter(
            registro =>
                registro.id !== zona?.id
        )
        .sort(
            (a, b) =>
                a.nombre.localeCompare(
                    b.nombre,
                    'es-AR',
                    {
                        sensitivity: 'base',
                        numeric: true
                    }
                ) ||
                a.id - b.id
        );

    const zonaDestino =
        zonasDestino.find(
            registro =>
                String(registro.id) ===
                zonaDestinoId
        );


    /* ==================================================
       VALIDACION DE LA OPERACION
       ================================================== */

    const zonaVacia =
        zona?.total_asignaciones === 0;

    const equipoVigente =
        equipo?.inscripcion_estado ===
        'INSCRIPTO';

    const equipoPerteneceZona =
        Boolean(zona?.id) &&
        equipo?.zona_id === zona.id;

    const operacionValida =
        Boolean(configuracion) &&

        Boolean(zona?.id) &&

        (
            (
                esEliminacion &&
                zonaVacia
            ) ||

            (
                esTraslado &&
                equipoVigente &&
                equipoPerteneceZona &&
                Boolean(equipo?.equipo_id) &&
                Boolean(zonaDestino)
            ) ||

            (
                esDesasignacion &&
                equipoVigente &&
                equipoPerteneceZona &&
                Boolean(equipo?.equipo_id)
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

        cancelarRef.current?.focus();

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
       CONFIRMACION
       ================================================== */

    function confirmar(evento) {
        evento.preventDefault();

        if (
            bloqueado ||
            !operacionValida
        ) {
            return;
        }

        onConfirmar?.({
            tipo,

            zonaId: zona.id,

            equipoId:
                equipo?.equipo_id ?? null,

            zonaDestinoId:
                esTraslado
                    ? zonaDestino.id
                    : null
        });
    }


    /* ==================================================
       VALIDACION DEL TIPO
       ================================================== */

    if (!configuracion) {
        return null;
    }

    const Icono =
        configuracion.icono;


    /* ==================================================
       INTERFAZ
       ================================================== */

    return (
        <dialog
            ref={dialogoRef}

            className="zona-dialogo zona-confirmacion"

            aria-labelledby="zona-confirmacion-titulo"

            onCancel={manejarCancelacion}
        >
            <form
                className="zona-confirmacion-contenido"

                onSubmit={confirmar}

                aria-busy={procesando}
            >

                {/* CABECERA */}

                <header className="zona-dialogo-cabecera">

                    <div className="zona-dialogo-identidad">

                        <div
                            className={
                                `zona-dialogo-icono zona-dialogo-icono--${configuracion.variante}`
                            }
                        >
                            <Icono
                                size={24}

                                strokeWidth={1.8}

                                aria-hidden="true"
                            />
                        </div>

                        <div>

                            <h2 id="zona-confirmacion-titulo">
                                {configuracion.titulo}
                            </h2>

                            <p>
                                Confirmá la operación deportiva.
                            </p>

                        </div>

                    </div>

                    <button
                        type="button"

                        className="zona-dialogo-cerrar"

                        disabled={procesando}

                        onClick={cancelar}

                        aria-label="Cerrar confirmación"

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

                    {/* ELIMINAR ZONA */}

                    {
                        esEliminacion && (

                            <>

                                <div className="zona-confirmacion-registro">

                                    <LayoutGrid
                                        size={24}

                                        aria-hidden="true"
                                    />

                                    <div>

                                        <span>
                                            ZONA
                                        </span>

                                        <strong>
                                            {zona?.nombre ?? '—'}
                                        </strong>

                                    </div>

                                </div>

                                {
                                    zonaVacia

                                        ? (
                                            <div className="zona-confirmacion-aviso zona-confirmacion-aviso--peligro">

                                                <CircleAlert
                                                    size={20}

                                                    aria-hidden="true"
                                                />

                                                <div>

                                                    <strong>
                                                        Eliminación permanente
                                                    </strong>

                                                    <p>
                                                        La zona será eliminada
                                                        definitivamente de la
                                                        categoría seleccionada.
                                                    </p>

                                                    <p>
                                                        Esta operación no afecta
                                                        al catálogo global de
                                                        equipos ni a sus
                                                        inscripciones.
                                                    </p>

                                                </div>

                                            </div>
                                        )

                                        : (
                                            <div
                                                className="zona-formulario-error"

                                                role="alert"
                                            >
                                                <CircleAlert
                                                    size={18}

                                                    aria-hidden="true"
                                                />

                                                <span>
                                                    No se puede eliminar una
                                                    zona que conserva equipos
                                                    asignados, incluidos los
                                                    retirados.
                                                </span>

                                            </div>
                                        )
                                }

                            </>

                        )
                    }


                    {/* IDENTIDAD DEL EQUIPO */}

                    {
                        (
                            esTraslado ||
                            esDesasignacion
                        ) && (

                            <div className="zona-confirmacion-registro">

                                <Icono
                                    size={24}

                                    aria-hidden="true"
                                />

                                <div>

                                    <span>
                                        EQUIPO
                                    </span>

                                    <strong>
                                        {
                                            equipo?.equipo_nombre ??
                                            '—'
                                        }
                                    </strong>

                                </div>

                            </div>

                        )
                    }


                    {/* TRASLADO ENTRE ZONAS */}

                    {
                        esTraslado && (

                            <>

                                <div className="zona-confirmacion-traslado">

                                    <div className="zona-confirmacion-origen">

                                        <span>
                                            ZONA DE ORIGEN
                                        </span>

                                        <strong>
                                            {zona?.nombre ?? '—'}
                                        </strong>

                                    </div>

                                    <ArrowRight
                                        className="zona-confirmacion-flecha"

                                        size={24}

                                        aria-hidden="true"
                                    />

                                    <div className="zona-confirmacion-destino">

                                        <label htmlFor="zona-destino">
                                            ZONA DE DESTINO
                                        </label>

                                        <select
                                            id="zona-destino"

                                            value={zonaDestinoId}

                                            disabled={
                                                bloqueado ||
                                                zonasDestino.length === 0
                                            }

                                            required

                                            onChange={
                                                evento =>
                                                    setZonaDestinoId(
                                                        evento.target.value
                                                    )
                                            }
                                        >

                                            <option value="">
                                                Seleccionar zona
                                            </option>

                                            {
                                                zonasDestino.map(registro => (

                                                    <option
                                                        key={registro.id}

                                                        value={
                                                            String(registro.id)
                                                        }
                                                    >
                                                        {registro.nombre}
                                                    </option>

                                                ))
                                            }

                                        </select>

                                    </div>

                                </div>

                                {
                                    zonasDestino.length === 0 && (

                                        <div className="zona-formulario-error">

                                            <CircleAlert
                                                size={18}

                                                aria-hidden="true"
                                            />

                                            <span>
                                                No hay otras zonas disponibles
                                                para realizar el traslado.
                                            </span>

                                        </div>

                                    )
                                }

                                <div className="zona-confirmacion-aviso">

                                    <CircleAlert
                                        size={20}

                                        aria-hidden="true"
                                    />

                                    <div>

                                        <strong>
                                            Cambio de distribución
                                        </strong>

                                        <p>
                                            El equipo dejará de pertenecer
                                            a la zona de origen y pasará
                                            a la zona de destino.
                                        </p>

                                        <p>
                                            Su inscripción en la categoría
                                            permanecerá vigente.
                                        </p>

                                    </div>

                                </div>

                            </>

                        )
                    }


                    {/* DESASIGNACION */}

                    {
                        esDesasignacion && (

                            <>

                                <div className="zona-confirmacion-registro">

                                    <LayoutGrid
                                        size={22}

                                        aria-hidden="true"
                                    />

                                    <div>

                                        <span>
                                            ZONA ACTUAL
                                        </span>

                                        <strong>
                                            {zona?.nombre ?? '—'}
                                        </strong>

                                    </div>

                                </div>

                                <div className="zona-confirmacion-aviso zona-confirmacion-aviso--advertencia">

                                    <CircleAlert
                                        size={20}

                                        aria-hidden="true"
                                    />

                                    <div>

                                        <strong>
                                            El equipo quedará sin zona
                                        </strong>

                                        <p>
                                            Se eliminará únicamente
                                            su asignación deportiva.
                                        </p>

                                        <p>
                                            El equipo seguirá inscripto
                                            en la categoría y podrá
                                            asignarse nuevamente.
                                        </p>

                                    </div>

                                </div>

                            </>

                        )
                    }


                    {/* RESTRICCION DE EQUIPOS RETIRADOS */}

                    {
                        (
                            esTraslado ||
                            esDesasignacion
                        ) &&

                        !equipoVigente && (

                            <div
                                className="zona-formulario-error"

                                role="alert"
                            >
                                <CircleAlert
                                    size={18}

                                    aria-hidden="true"
                                />

                                <span>
                                    Los equipos retirados conservan
                                    su zona. Deben reincorporarse
                                    antes de modificar su asignación.
                                </span>

                            </div>

                        )
                    }


                    {/* VALIDACION DE PERTENENCIA */}

                    {
                        (
                            esTraslado ||
                            esDesasignacion
                        ) &&

                        !equipoPerteneceZona && (

                            <div
                                className="zona-formulario-error"

                                role="alert"
                            >
                                <CircleAlert
                                    size={18}

                                    aria-hidden="true"
                                />

                                <span>
                                    El equipo no pertenece
                                    a la zona seleccionada.
                                </span>

                            </div>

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
                                    El contexto deportivo
                                    se encuentra en modo
                                    de solo lectura.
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
                        ref={cancelarRef}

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

                        className={
                            `zona-boton zona-boton--${configuracion.variante}`
                        }

                        disabled={
                            bloqueado ||
                            !operacionValida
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

                                ? configuracion.procesando

                                : configuracion.accion
                        }

                    </button>

                </footer>

            </form>

        </dialog>
    );
}