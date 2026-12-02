import {
    Layers,
    CircleAlert,
    RefreshCw
} from 'lucide-react';

import {
    useContextoDeportivo
} from '../contexts/ContextoDeportivo';

import './RequiereContextoDeportivo.css';


/* ==================================================
   ALTO-SISTEMA
   HU-008 / HU-009 — CONTEXTO DEPORTIVO GLOBAL
   PROTECCION DE MODULOS DEPORTIVOS
   ================================================== */


export default function RequiereContextoDeportivo({

    titulo,

    integrado = false,

    children

}) {

    const {

        seleccion,

        completo,

        vigente,

        ocupado,

        cargando,

        error,

        revalidar,

        setSelectorAbierto

    } = useContextoDeportivo();


    /* ESTADOS DERIVADOS */

    const disponible =
        completo &&
        vigente &&
        !ocupado;

    const claveContexto = [

        seleccion.torneoId,

        seleccion.edicionId,

        seleccion.categoriaId

    ].join(':');


    /* ABRIR SELECTOR GLOBAL */

    function abrirSelector() {

        setSelectorAbierto(true);

        window.requestAnimationFrame(() => {

            const selector = document.getElementById(
                'selector-contexto-deportivo'
            );

            if (!selector) {
                return;
            }

            selector.scrollIntoView({
                block: 'nearest'
            });

            const controles = Array.from(
                selector.querySelectorAll(
                    'select:not(:disabled), button:not(:disabled)'
                )
            );

            const controlVisible = controles.find(
                control => control.getClientRects().length > 0
            );

            controlVisible?.focus();

        });

    }


    /* ESTADO INFORMATIVO */

    let encabezado =
        'CONTEXTO DEPORTIVO INCOMPLETO';

    let descripcion = integrado

        ? 'Seleccioná un torneo, una edición y una categoría para acceder a esta sección.'

        : 'Seleccioná un torneo, una edición y una categoría para acceder a este módulo.';

    let Icono = Layers;


    if (cargando || ocupado) {

        encabezado =
            'VALIDANDO CONTEXTO DEPORTIVO';

        descripcion =
            'Estamos verificando la competición seleccionada.';

        Icono = RefreshCw;

    } else if (!vigente) {

        encabezado =
            'CONTEXTO DEPORTIVO SIN VALIDAR';

        descripcion =
            error ||
            'No se pudo verificar el contexto deportivo. Actualizalo antes de continuar.';

        Icono = CircleAlert;

    }


    /* INTERFAZ */

    return (

        <>

            {/* PROTECCION DE ACCESO */}

            {!disponible && (

                <div

                    className={

                        integrado

                            ? 'contexto-requerido'

                            : 'as-page contexto-requerido'

                    }

                >

                    {/* CABECERA INDEPENDIENTE */}

                    {!integrado && (

                        <header className="as-page-header">

                            <div>

                                <h1>
                                    {titulo.toUpperCase()}
                                </h1>

                                <p>
                                    Gestión del contexto deportivo.
                                </p>

                            </div>

                        </header>

                    )}


                    {/* PANEL INFORMATIVO */}

                    <section

                        className="as-panel contexto-requerido-panel"

                        aria-busy={
                            Boolean(ocupado) || cargando
                        }

                    >

                        <div className="contexto-requerido-icono">

                            <Icono aria-hidden="true" />

                        </div>

                        <h2>

                            {encabezado}

                        </h2>

                        <p

                            className="as-text-description"

                            role={error ? 'alert' : 'status'}

                        >

                            {descripcion}

                        </p>


                        {/* ESTADO DE CARGA */}

                        {(cargando || ocupado) && (

                            <span

                                className="as-spinner"

                                aria-hidden="true"

                            />

                        )}


                        {/* RECUPERACION ANTE ERRORES */}

                        {!ocupado && !cargando && !vigente && (

                            <button

                                type="button"

                                className="as-button as-button-secondary contexto-requerido-boton"

                                onClick={() => {

                                    void revalidar();

                                }}

                            >

                                <RefreshCw aria-hidden="true" />

                                ACTUALIZAR CONTEXTO

                            </button>

                        )}


                        {/* SELECCION DE COMPETICION */}

                        {!ocupado && !cargando && vigente && !completo && (

                            <button

                                type="button"

                                className="as-button as-button-primary contexto-requerido-boton"

                                onClick={abrirSelector}

                            >

                                <Layers aria-hidden="true" />

                                SELECCIONAR CONTEXTO

                            </button>

                        )}

                    </section>

                </div>

            )}


            {/* CONTENIDO DEPORTIVO */}

            {completo && (

                <div

                    key={claveContexto}

                    hidden={!disponible}

                >

                    {children}

                </div>

            )}

        </>

    );

}