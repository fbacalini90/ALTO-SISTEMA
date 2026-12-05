import {
    useId,
    useRef,
    useState
} from 'react';

import {
    Library,
    ClipboardList,
    LayoutGrid
} from 'lucide-react';

import {
    useContextoDeportivo
} from '../contexts/ContextoDeportivo';

import CatalogoEquipos from '../components/CatalogoEquipos';

import InscripcionesEquipos from '../components/InscripcionesEquipos';

import GestionZonas from '../components/GestionZonas';

import RequiereContextoDeportivo from '../components/RequiereContextoDeportivo';

import './Equipos.css';


/* ==================================================
   ALTO-SISTEMA
   HU-009 — EQUIPOS E INSCRIPCIONES
   HU-010 — GESTION DE ZONAS
   PANTALLA PRINCIPAL
   ================================================== */


/* PESTANAS DEL MODULO */

const PESTANAS = Object.freeze([

    {
        id: 'CATALOGO',

        etiqueta: 'CATÁLOGO GLOBAL',

        Icono: Library
    },

    {
        id: 'INSCRIPCIONES',

        etiqueta: 'INSCRIPCIONES',

        Icono: ClipboardList
    },

    {
        id: 'ZONAS',

        etiqueta: 'ZONAS',

        Icono: LayoutGrid
    }

]);


/* ==================================================
   COMPONENTE PRINCIPAL
   ================================================== */

export default function Equipos() {

    /* CONTEXTO DEPORTIVO GLOBAL */

    const {
        ocupado: operacionContexto
    } = useContextoDeportivo();


    /* IDENTIFICADORES */

    const identificador = useId();


    /* REFERENCIAS */

    const pestanasRef = useRef({});


    /* ESTADOS */

    const [pestanaActiva, setPestanaActiva] =
        useState('CATALOGO');

    const [pestanasBloqueadas, setPestanasBloqueadas] =
        useState(false);


    /* ESTADO DE NAVEGACION */

    const navegacionBloqueada =

        pestanasBloqueadas ||

        Boolean(operacionContexto);


    /* IDENTIFICADORES DE ACCESIBILIDAD */

    function obtenerIdPestana(id) {

        return `${identificador}-tab-${id}`;

    }


    function obtenerIdPanel(id) {

        return `${identificador}-panel-${id}`;

    }


    /* CAMBIAR PESTANA */

    function cambiarPestana(id) {

        if (

            navegacionBloqueada ||

            id === pestanaActiva ||

            !PESTANAS.some(
                pestana => pestana.id === id
            )

        ) {

            return;

        }

        setPestanaActiva(id);

    }


    /* NAVEGACION MEDIANTE TECLADO */

    function controlarTeclado(evento) {

        if (navegacionBloqueada) {

            return;

        }

        const indiceActual =
            PESTANAS.findIndex(

                pestana =>
                    pestana.id === pestanaActiva

            );

        let indiceDestino;

        switch (evento.key) {

            case 'ArrowRight':

                indiceDestino =

                    (indiceActual + 1) %
                    PESTANAS.length;

                break;


            case 'ArrowLeft':

                indiceDestino =

                    (
                        indiceActual - 1 +
                        PESTANAS.length
                    ) % PESTANAS.length;

                break;


            case 'Home':

                indiceDestino = 0;

                break;


            case 'End':

                indiceDestino =
                    PESTANAS.length - 1;

                break;


            default:

                return;

        }

        evento.preventDefault();

        const destino =
            PESTANAS[indiceDestino].id;

        cambiarPestana(destino);

        pestanasRef.current[destino]?.focus();

    }


    /* ==================================================
       INTERFAZ
       ================================================== */

    return (

        <div className="as-page equipos-page">


            {/* CABECERA DEL MODULO */}

            <header className="as-page-header">

                <div>

                    <h1>
                        EQUIPOS
                    </h1>

                    <p>
                        Administración de equipos,
                        inscripciones y zonas deportivas.
                    </p>

                </div>

            </header>


            {/* NAVEGACION INTERNA */}

            <div

                className="equipos-pestanas"

                role="tablist"

                aria-label="Secciones del módulo Equipos"

                aria-orientation="horizontal"

                onKeyDown={controlarTeclado}

            >

                {PESTANAS.map(pestana => {

                    const activa =
                        pestanaActiva === pestana.id;

                    const Icono =
                        pestana.Icono;

                    return (

                        <button

                            key={pestana.id}

                            ref={elemento => {

                                pestanasRef.current[
                                    pestana.id
                                ] = elemento;

                            }}

                            id={
                                obtenerIdPestana(
                                    pestana.id
                                )
                            }

                            type="button"

                            role="tab"

                            className={

                                activa

                                    ? 'equipos-pestana equipos-pestana-activa'

                                    : 'equipos-pestana'

                            }

                            aria-selected={activa}

                            aria-controls={
                                obtenerIdPanel(
                                    pestana.id
                                )
                            }

                            tabIndex={activa ? 0 : -1}

                            disabled={

                                navegacionBloqueada &&
                                !activa

                            }

                            onClick={() =>
                                cambiarPestana(
                                    pestana.id
                                )
                            }

                        >

                            <Icono aria-hidden="true" />

                            <span>

                                {pestana.etiqueta}

                            </span>

                        </button>

                    );

                })}

            </div>


            {/* AVISO DE OPERACION PENDIENTE */}

            {pestanasBloqueadas && (

                <p

                    className="equipos-pestanas-aviso"

                    role="status"

                >

                    Finalizá o cancelá la operación actual
                    para cambiar de pestaña.

                </p>

            )}


            {/* ==================================================
               CATALOGO GLOBAL
               NO REQUIERE CONTEXTO DEPORTIVO
               ================================================== */}

            <section

                id={
                    obtenerIdPanel('CATALOGO')
                }

                className="equipos-pestana-panel"

                role="tabpanel"

                aria-labelledby={
                    obtenerIdPestana('CATALOGO')
                }

                hidden={
                    pestanaActiva !== 'CATALOGO'
                }

            >

                {pestanaActiva === 'CATALOGO' && (

                    <CatalogoEquipos

                        onBloquearPestanas={
                            setPestanasBloqueadas
                        }

                    />

                )}

            </section>


            {/* ==================================================
               INSCRIPCIONES
               REQUIERE CONTEXTO DEPORTIVO COMPLETO
               ================================================== */}

            <section

                id={
                    obtenerIdPanel('INSCRIPCIONES')
                }

                className="equipos-pestana-panel"

                role="tabpanel"

                aria-labelledby={
                    obtenerIdPestana('INSCRIPCIONES')
                }

                hidden={
                    pestanaActiva !== 'INSCRIPCIONES'
                }

            >

                {pestanaActiva === 'INSCRIPCIONES' && (

                    <RequiereContextoDeportivo

                        titulo="Inscripciones"

                        integrado={true}

                    >

                        <InscripcionesEquipos

                            onBloquearPestanas={
                                setPestanasBloqueadas
                            }

                        />

                    </RequiereContextoDeportivo>

                )}

            </section>

            {/* ==================================================
               ZONAS
               REQUIERE CONTEXTO DEPORTIVO COMPLETO
               ================================================== */}

            <section

                id={
                    obtenerIdPanel('ZONAS')
                }

                className="equipos-pestana-panel"

                role="tabpanel"

                aria-labelledby={
                    obtenerIdPestana('ZONAS')
                }

                hidden={
                    pestanaActiva !== 'ZONAS'
                }

            >

                {pestanaActiva === 'ZONAS' && (

                    <RequiereContextoDeportivo

                        titulo="Zonas"

                        integrado={true}

                    >

                        <GestionZonas

                            onBloquearPestanas={
                                setPestanasBloqueadas
                            }

                        />

                    </RequiereContextoDeportivo>

                )}

            </section>

        </div>

    );

}