import { useEffect, useId, useRef } from 'react';
import {
    Trash2,
    CircleAlert,
    LoaderCircle,
    X
} from 'lucide-react';

import { ESTADOS_PARTIDO } from '../services/partido.service';

/* ==================================================
   ALTO-SISTEMA
   HU-011 — CONFIRMACIONES DEL FIXTURE
   ================================================== */

export default function FixtureConfirmacion({
    confirmacion,
    procesando = false,
    soloLectura = false,
    error = '',
    onConfirmar,
    onCancelar
}) {
    const dialogoRef = useRef(null);
    const cancelarRef = useRef(null);
    const id = useId();

    const tipo = confirmacion?.tipo;
    const jornada = confirmacion?.jornada;
    const partido = confirmacion?.partido;

    const esJornada = tipo === 'ELIMINAR_JORNADA';
    const esPartido = tipo === 'ELIMINAR_PARTIDO';

    const operacionValida = esJornada
        ? Boolean(jornada?.id) && jornada.total_partidos === 0
        : esPartido && Boolean(partido?.id) &&
            Boolean(partido.jornada_id) &&
            partido.estado === ESTADOS_PARTIDO.NO_INICIADO;

    const titulo = esJornada
        ? 'ELIMINAR JORNADA'
        : esPartido
            ? 'ELIMINAR PARTIDO'
            : 'CONFIRMACIÓN';

    useEffect(() => {
        const dialogo = dialogoRef.current;
        if (!dialogo) return undefined;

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

    function cancelar() {
        if (!procesando) {
            onCancelar?.();
        }
    }

    function manejarEnvio(evento) {
        evento.preventDefault();

        if (procesando || soloLectura || !operacionValida) return;

        onConfirmar?.();
    }

    return (
        <dialog
            ref={dialogoRef}
            className="fixture-dialogo fixture-confirmacion"
            aria-labelledby={`${id}-titulo`}
            aria-describedby={`${id}-descripcion`}
            onCancel={evento => {
                evento.preventDefault();
                cancelar();
            }}
        >
            <form onSubmit={manejarEnvio} aria-busy={procesando}>
                <header className="fixture-dialogo-cabecera">
                    <div className="fixture-dialogo-identidad">
                        <div className="fixture-dialogo-icono fixture-dialogo-icono--peligro">
                            <Trash2 size={24} aria-hidden="true" />
                        </div>
                        <div>
                            <h2 id={`${id}-titulo`}>{titulo}</h2>
                            <p id={`${id}-descripcion`}>
                                Esta acción no se puede deshacer.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="fixture-dialogo-cerrar"
                        aria-label="Cerrar confirmación"
                        disabled={procesando}
                        onClick={cancelar}
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </header>

                <div className="fixture-dialogo-cuerpo">
                    <div className="fixture-formulario-vista-previa">
                        {esJornada ? (
                            <>
                                <span>JORNADA A ELIMINAR</span>
                                <strong>JORNADA {jornada?.numero}</strong>
                            </>
                        ) : esPartido ? (
                            <>
                                <span>JORNADA {partido?.jornada_numero}</span>
                                <strong>{partido?.equipo_local_nombre} vs. {partido?.equipo_visitante_nombre}</strong>
                            </>
                        ) : (
                            <strong>Operación no disponible</strong>
                        )}
                    </div>

                    <p className="fixture-formulario-ayuda">
                        {esJornada
                            ? 'Solo se pueden eliminar jornadas sin partidos.'
                            : esPartido
                                ? 'Los equipos volverán a estar disponibles para otros enfrentamientos de esta jornada.'
                                : 'No se reconoce la operación solicitada.'}
                    </p>

                    {(error || soloLectura || !operacionValida) && (
                        <div className="fixture-formulario-error" role="alert">
                            <CircleAlert size={18} aria-hidden="true" />
                            <span>{error || (soloLectura
                                ? 'El contexto deportivo es de solo lectura.'
                                : 'La eliminación no está permitida.')}</span>
                        </div>
                    )}
                </div>

                <footer className="fixture-dialogo-acciones">
                    <button
                        ref={cancelarRef}
                        type="button"
                        className="fixture-boton fixture-boton--secundario"
                        disabled={procesando}
                        onClick={cancelar}
                    >
                        <X size={17} aria-hidden="true" />
                        CANCELAR
                    </button>
                    <button
                        type="submit"
                        className="fixture-boton fixture-boton--peligro"
                        disabled={procesando || soloLectura || !operacionValida}
                    >
                        {procesando ? (
                            <LoaderCircle
                                size={17}
                                className="fixture-icono-cargando"
                                aria-hidden="true"
                            />
                        ) : (
                            <Trash2 size={17} aria-hidden="true" />
                        )}
                        {procesando ? 'ELIMINANDO...' : titulo}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}