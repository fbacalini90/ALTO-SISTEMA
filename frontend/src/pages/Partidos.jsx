import { useId, useRef, useState } from 'react';
import { LayoutGrid, CalendarDays, ClipboardList } from 'lucide-react';

import { useContextoDeportivo } from '../contexts/ContextoDeportivo';
import GestionFixture from '../components/GestionFixture';

import './Partidos.css';

/* ==================================================
   ALTO-SISTEMA
   HU-011 — PANTALLA PRINCIPAL DE PARTIDOS
   ================================================== */

const PESTANAS = Object.freeze([
    { id: 'FIXTURE', etiqueta: 'FIXTURE', Icono: LayoutGrid },
    { id: 'PROGRAMACION', etiqueta: 'PROGRAMACIÓN', Icono: CalendarDays },
    { id: 'RESULTADOS', etiqueta: 'RESULTADOS', Icono: ClipboardList }
]);

const PENDIENTES = {
    PROGRAMACION: {
        titulo: 'PROGRAMACIÓN DE PARTIDOS',
        descripcion: 'La asignación de fechas y horarios se incorporará en HU-012.'
    },
    RESULTADOS: {
        titulo: 'RESULTADOS DEPORTIVOS',
        descripcion: 'La carga de resultados y acontecimientos deportivos se incorporará en HU-013.'
    }
};

export default function Partidos() {
    const { ocupado: operacionContexto } = useContextoDeportivo();
    const identificador = useId();
    const pestanasRef = useRef({});
    const [pestanaActiva, setPestanaActiva] = useState('FIXTURE');
    const [pestanasBloqueadas, setPestanasBloqueadas] = useState(false);

    const navegacionBloqueada = pestanasBloqueadas || Boolean(operacionContexto);

    function idPestana(id) {
        return `${identificador}-tab-${id}`;
    }

    function idPanel(id) {
        return `${identificador}-panel-${id}`;
    }

    function cambiarPestana(id) {
        if (navegacionBloqueada || id === pestanaActiva ||
            !PESTANAS.some(pestana => pestana.id === id)) return;

        setPestanaActiva(id);
    }

    /* NAVEGACION MEDIANTE TECLADO */

    function controlarTeclado(evento) {
        if (navegacionBloqueada) return;

        const indice = PESTANAS.findIndex(pestana => pestana.id === pestanaActiva);
        let destino;

        switch (evento.key) {
            case 'ArrowRight':
                destino = (indice + 1) % PESTANAS.length;
                break;

            case 'ArrowLeft':
                destino = (indice - 1 + PESTANAS.length) % PESTANAS.length;
                break;

            case 'Home':
                destino = 0;
                break;

            case 'End':
                destino = PESTANAS.length - 1;
                break;

            default:
                return;
        }

        evento.preventDefault();

        const id = PESTANAS[destino].id;

        cambiarPestana(id);
        pestanasRef.current[id]?.focus();
    }

    /* INTERFAZ */

    return (
        <div className="as-page partidos-page">
            <header className="as-page-header">
                <div>
                    <h1>PARTIDOS</h1>
                    <p>Administración de jornadas y enfrentamientos deportivos.</p>
                </div>
            </header>

            <div
                className="partidos-pestanas"
                role="tablist"
                aria-label="Secciones del módulo Partidos"
                aria-orientation="horizontal"
                onKeyDown={controlarTeclado}
            >
                {PESTANAS.map(({ id, etiqueta, Icono }) => {
                    const activa = pestanaActiva === id;

                    return (
                        <button
                            key={id}
                            type="button"
                            role="tab"
                            ref={elemento => {
                                pestanasRef.current[id] = elemento;
                            }}
                            id={idPestana(id)}
                            className={`partidos-pestana${activa ? ' partidos-pestana-activa' : ''}`}
                            aria-selected={activa}
                            aria-controls={idPanel(id)}
                            tabIndex={activa ? 0 : -1}
                            disabled={navegacionBloqueada && !activa}
                            onClick={() => cambiarPestana(id)}
                        >
                            <Icono aria-hidden="true" />
                            <span>{etiqueta}</span>
                        </button>
                    );
                })}
            </div>

            {pestanasBloqueadas && (
                <p className="partidos-pestanas-aviso" role="status">
                    Finalizá o cancelá la operación actual para cambiar de pestaña.
                </p>
            )}

            {PESTANAS.map(({ id, Icono }) => (
                <section
                    key={id}
                    id={idPanel(id)}
                    className="partidos-pestana-panel"
                    role="tabpanel"
                    aria-labelledby={idPestana(id)}
                    hidden={pestanaActiva !== id}
                >
                    {pestanaActiva === id && (
                        id === 'FIXTURE' ? (
                            <GestionFixture
                                onBloquearPestanas={setPestanasBloqueadas}
                            />
                        ) : (
                            <div className="as-panel partidos-pendiente">
                                <Icono size={32} aria-hidden="true" />

                                <span className="as-status as-status-pending">
                                    PENDIENTE DE IMPLEMENTACIÓN
                                </span>

                                <h2>{PENDIENTES[id].titulo}</h2>

                                <p className="as-text-description">
                                    {PENDIENTES[id].descripcion}
                                </p>

                                <button
                                    type="button"
                                    className="as-button as-button-secondary"
                                    disabled={navegacionBloqueada}
                                    onClick={() => {
                                        cambiarPestana('FIXTURE');
                                        pestanasRef.current.FIXTURE?.focus();
                                    }}
                                >
                                    VOLVER A FIXTURE
                                </button>
                            </div>
                        )
                    )}
                </section>
            ))}
        </div>
    );
}