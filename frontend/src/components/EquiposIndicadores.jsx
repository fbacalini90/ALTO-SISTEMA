import {
    Shield,
    ClipboardList,
    CircleCheck,
    Archive,
    UserMinus
} from 'lucide-react';


/* ==================================================
   ALTO-SISTEMA
   HU-009 — EQUIPOS E INSCRIPCIONES
   INDICADORES ADMINISTRATIVOS
   ================================================== */


/* MODOS DEL COMPONENTE */

const MODOS = Object.freeze({
    CATALOGO: 'CATALOGO',
    INSCRIPCIONES: 'INSCRIPCIONES'
});


/* CONFIGURACION DE INDICADORES */

const CONFIGURACION = Object.freeze({

    [MODOS.CATALOGO]: [

        {
            clave: 'total',
            etiqueta: 'TOTAL DE EQUIPOS',
            Icono: Shield,
            clase: ''
        },

        {
            clave: 'activos',
            etiqueta: 'ACTIVOS',
            Icono: CircleCheck,
            clase: 'as-text-success'
        },

        {
            clave: 'archivados',
            etiqueta: 'ARCHIVADOS',
            Icono: Archive,
            clase: 'as-text-muted'
        }

    ],

    [MODOS.INSCRIPCIONES]: [

        {
            clave: 'total',
            etiqueta: 'TOTAL DE INSCRIPCIONES',
            Icono: ClipboardList,
            clase: ''
        },

        {
            clave: 'inscriptos',
            etiqueta: 'INSCRIPTOS',
            Icono: CircleCheck,
            clase: 'as-text-success'
        },

        {
            clave: 'retirados',
            etiqueta: 'RETIRADOS',
            Icono: UserMinus,
            clase: 'as-text-muted'
        }

    ]

});


/* FORMATO NUMERICO */

const FORMATO_NUMERICO =
    new Intl.NumberFormat('es-AR');


/* FORMATEAR VALOR */

function formatearValor(
    indicadores,
    clave,
    cargando,
    error
) {

    if (
        cargando ||
        error ||
        !indicadores
    ) {

        return '—';

    }

    const valor =
        indicadores[clave];

    if (
        !Number.isSafeInteger(valor) ||
        valor < 0
    ) {

        return '—';

    }

    return FORMATO_NUMERICO.format(
        valor
    );

}


/* ==================================================
   COMPONENTE PRINCIPAL
   ================================================== */

export default function EquiposIndicadores({

    modo = MODOS.CATALOGO,

    indicadores = null,

    cargando = false,

    error = null

}) {

    const configuracion =
        CONFIGURACION[modo];

    if (!configuracion) {

        return null;

    }

    const etiquetaSeccion =
        modo === MODOS.INSCRIPCIONES

            ? 'Resumen de inscripciones deportivas'

            : 'Resumen del catálogo global de equipos';


    return (

        <section

            className="equipos-indicadores"

            aria-label={etiquetaSeccion}

            aria-busy={cargando}

            aria-live="polite"

        >

            {configuracion.map(

                ({
                    clave,
                    etiqueta,
                    Icono,
                    clase
                }) => (

                    <article

                        key={clave}

                        className={
                            `as-stat-card equipos-indicador ${clase}`
                        }

                    >

                        <Icono

                            className="equipos-indicador-icono"

                            aria-hidden="true"

                        />

                        <span className="as-stat-label">

                            {etiqueta}

                        </span>

                        <strong

                            className={
                                `as-stat-value ${clase}`
                            }

                        >

                            {formatearValor(

                                indicadores,

                                clave,

                                cargando,

                                error

                            )}

                        </strong>

                    </article>

                )

            )}

        </section>

    );

}