
import {
    useEffect,
    useId,
    useRef
} from 'react';

import {
    CircleAlert,
    ArrowDown
} from 'lucide-react';

import {
    useContextoDeportivo
} from '../contexts/ContextoDeportivo';

import './DialogoCambioContexto.css';


/* ==================================================
   ALTO-SISTEMA
   HU-008 — CONTEXTO DEPORTIVO GLOBAL
   DIALOGO DE CONFIRMACION
   ================================================== */


/* FORMATEAR CONTEXTO ACTUAL */

function describirContexto(contexto) {

    const nombres = [

        contexto?.torneo?.nombre,

        contexto?.edicion?.nombre,

        contexto?.categoria?.nombre

    ].filter(Boolean);

    return nombres.length > 0

        ? nombres.join(' / ')

        : 'Sin contexto seleccionado';

}


/* FORMATEAR NUEVA SELECCION */

function describirSeleccion(
    seleccion,
    contexto
) {

    const opciones = contexto?.opciones;

    const niveles = [

        {
            id: seleccion.torneoId,
            entidades: opciones?.torneos,
            etiqueta: 'Torneo'
        },

        {
            id: seleccion.edicionId,
            entidades: opciones?.ediciones,
            etiqueta: 'Edición'
        },

        {
            id: seleccion.categoriaId,
            entidades: opciones?.categorias,
            etiqueta: 'Categoría'
        }

    ];

    const nombres = niveles

        .filter(nivel => nivel.id !== null)

        .map(nivel => {

            const entidad = nivel.entidades?.find(
                item => item.id === nivel.id
            );

            return entidad?.nombre ??
                `${nivel.etiqueta} #${nivel.id}`;

        });

    return nombres.length > 0

        ? nombres.join(' / ')

        : 'Sin contexto seleccionado';

}


/* COMPONENTE PRINCIPAL */

export default function DialogoCambioContexto() {

    const {
        confirmacion,
        responderConfirmacion
    } = useContextoDeportivo();


    /* REFERENCIAS E IDENTIFICADORES */

    const dialogoRef = useRef(null);

    const tituloId = useId();

    const descripcionId = useId();


    /* APERTURA Y CIERRE DEL DIALOGO */

    useEffect(() => {

        const dialogo = dialogoRef.current;

        if (!dialogo) {
            return;
        }

        if (confirmacion) {

            if (!dialogo.open) {

                dialogo.showModal();

            }

        } else if (dialogo.open) {

            dialogo.close();

        }

        return () => {

            if (dialogo.open) {

                dialogo.close();

            }

        };

    }, [confirmacion]);


    /* CANCELAR CAMBIO */

    function cancelarCambio() {

        responderConfirmacion(false);

    }


    /* AUTORIZAR CAMBIO */

    function confirmarCambio() {

        responderConfirmacion(true);

    }


    /* INTERFAZ */

    return (

        <dialog
            ref={dialogoRef}
            className="contexto-dialogo"
            aria-labelledby={tituloId}
            aria-describedby={descripcionId}
            onCancel={evento => {

                evento.preventDefault();

                cancelarCambio();

            }}
        >

            {confirmacion && (

                <div className="contexto-dialogo-contenido">

                    {/* ICONO DE ADVERTENCIA */}

                    <div className="contexto-dialogo-icono">

                        <CircleAlert aria-hidden="true" />

                    </div>


                    {/* TITULO Y DESCRIPCION */}

                    <h2 id={tituloId}>

                        CAMBIOS SIN GUARDAR

                    </h2>

                    <p id={descripcionId}>

                        Tenés modificaciones pendientes.
                        Si cambiás el contexto deportivo,
                        perderás los cambios que todavía
                        no hayas guardado.

                    </p>


                    {/* COMPARACION DE CONTEXTOS */}

                    <div className="contexto-dialogo-comparacion">

                        <div className="contexto-dialogo-seleccion">

                            <span>CONTEXTO ACTUAL</span>

                            <strong>

                                {describirContexto(
                                    confirmacion.anterior
                                )}

                            </strong>

                        </div>

                        <ArrowDown
                            className="contexto-dialogo-flecha"
                            aria-hidden="true"
                        />

                        <div className="contexto-dialogo-seleccion">

                            <span>NUEVO CONTEXTO</span>

                            <strong>

                                {describirSeleccion(
                                    confirmacion.nueva,
                                    confirmacion.anterior
                                )}

                            </strong>

                        </div>

                    </div>


                    {/* ACCIONES */}

                    <div className="contexto-dialogo-acciones">

                        <button
                            type="button"
                            className="as-button as-button-secondary"
                            onClick={cancelarCambio}
                        >

                            PERMANECER

                        </button>

                        <button
                            type="button"
                            className="as-button as-button-danger"
                            onClick={confirmarCambio}
                        >

                            CAMBIAR SIN GUARDAR

                        </button>

                    </div>

                </div>

            )}

        </dialog>

    );

}
