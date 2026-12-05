import {
    LayoutGrid,
    ClipboardList,
    CircleCheck,
    CircleDashed,
    UserMinus
} from 'lucide-react';


/* ==================================================
   ALTO-SISTEMA
   HU-010 — INDICADORES DE ZONAS
   ================================================== */


/* CONFIGURACION DE INDICADORES */

const INDICADORES_ZONAS = Object.freeze([
    {
        clave: 'zonas',
        etiqueta: 'ZONAS',
        icono: LayoutGrid,
        variante: 'zonas'
    },
    {
        clave: 'inscriptos',
        etiqueta: 'INSCRIPTOS',
        icono: ClipboardList,
        variante: 'inscriptos'
    },
    {
        clave: 'asignados',
        etiqueta: 'ASIGNADOS',
        icono: CircleCheck,
        variante: 'asignados'
    },
    {
        clave: 'sin_asignar',
        etiqueta: 'SIN ASIGNAR',
        icono: CircleDashed,
        variante: 'pendientes'
    },
    {
        clave: 'retirados_asignados',
        etiqueta: 'RETIRADOS CON ZONA',
        icono: UserMinus,
        variante: 'retirados'
    }
]);


/* FORMATO NUMERICO */

const FORMATO_NUMERICO =
    new Intl.NumberFormat('es-AR');


/* ==================================================
   FORMATEAR VALOR
   ================================================== */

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

    const valor = indicadores[clave];

    if (
        typeof valor !== 'number' ||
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

export default function ZonasIndicadores({
    indicadores = null,
    cargando = false,
    error = null
}) {
    return (
        <section
            className="zonas-indicadores"

            aria-label="Indicadores de distribución deportiva"

            aria-busy={cargando}
        >
            {
                INDICADORES_ZONAS.map(
                    configuracion => {

                        const Icono =
                            configuracion.icono;

                        const valor =
                            formatearValor(
                                indicadores,
                                configuracion.clave,
                                cargando,
                                error
                            );

                        const clases = [
                            'as-stat-card',

                            'zona-indicador',

                            `zona-indicador--${configuracion.variante}`,

                            cargando
                                ? 'zona-indicador--cargando'
                                : ''
                        ]
                            .filter(Boolean)
                            .join(' ');

                        return (
                            <article
                                key={configuracion.clave}

                                className={clases}
                            >
                                <div className="zonas-indicador-cabecera">

                                    <span className="as-stat-label">
                                        {
                                            configuracion.etiqueta
                                        }
                                    </span>

                                    <Icono
                                        className="zonas-indicador-icono"

                                        size={18}

                                        strokeWidth={1.8}

                                        aria-hidden="true"
                                    />

                                </div>

                                <strong
                                    className="as-stat-value"

                                    aria-live="polite"
                                >
                                    {valor}
                                </strong>

                            </article>
                        );
                    }
                )
            }
        </section>
    );
}