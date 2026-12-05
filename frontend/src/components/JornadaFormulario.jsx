import { useEffect, useId, useRef } from 'react';
import {
    CalendarDays,
    Plus,
    Pencil,
    Save,
    X,
    LoaderCircle,
    CircleAlert
} from 'lucide-react';

import {
    LIMITES_JORNADA,
    validarNumeroJornada
} from '../services/jornada.service';

/* ==================================================
   ALTO-SISTEMA
   HU-011 — FORMULARIO DE JORNADAS
   ================================================== */

export default function JornadaFormulario({
    modo = 'CREAR',
    numero = '',
    guardando = false,
    error = '',
    onCambiarNumero,
    onGuardar,
    onCancelar
}) {
    const dialogoRef = useRef(null);
    const numeroRef = useRef(null);
    const id = useId();

    const editando = modo === 'EDITAR';
    const Icono = editando ? Pencil : Plus;
    const valor = String(numero ?? '');

    let numeroValidado = null;
    let errorNumero = '';

    if (valor !== '') {
        try {
            numeroValidado = validarNumeroJornada(valor);
        } catch (errorValidacion) {
            errorNumero = errorValidacion.message;
        }
    }

    useEffect(() => {
        const dialogo = dialogoRef.current;

        if (!dialogo) return undefined;

        if (!dialogo.open) {
            dialogo.showModal();
        }

        numeroRef.current?.focus();
        numeroRef.current?.select();

        return () => {
            if (dialogo.open) {
                dialogo.close();
            }
        };
    }, []);

    function cancelar() {
        if (!guardando) {
            onCancelar?.();
        }
    }

    function manejarCancelacion(evento) {
        evento.preventDefault();
        cancelar();
    }

    function manejarEnvio(evento) {
        evento.preventDefault();

        if (guardando || numeroValidado === null) {
            return;
        }

        onGuardar?.(numeroValidado);
    }

    return (
        <dialog
            ref={dialogoRef}
            className="fixture-dialogo jornada-formulario"
            aria-labelledby={`${id}-titulo`}
            aria-describedby={`${id}-descripcion`}
            onCancel={manejarCancelacion}
        >
            <form onSubmit={manejarEnvio} aria-busy={guardando} noValidate>
                <header className="fixture-dialogo-cabecera">
                    <div className="fixture-dialogo-identidad">
                        <div className="fixture-dialogo-icono">
                            <Icono size={24} aria-hidden="true" />
                        </div>
                        <div>
                            <h2 id={`${id}-titulo`}>
                                {editando ? 'EDITAR JORNADA' : 'NUEVA JORNADA'}
                            </h2>
                            <p id={`${id}-descripcion`}>
                                {editando
                                    ? 'Modificá el número de la jornada sin alterar sus partidos.'
                                    : 'Creá una jornada en la categoría seleccionada.'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="fixture-dialogo-cerrar"
                        onClick={cancelar}
                        disabled={guardando}
                        aria-label="Cerrar formulario"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </header>

                <div className="fixture-dialogo-cuerpo">
                    <div className="fixture-formulario-campo">
                        <label htmlFor={`${id}-numero`}>
                            NÚMERO DE JORNADA
                        </label>
                        <div className="fixture-formulario-entrada">
                            <CalendarDays size={18} aria-hidden="true" />
                            <input
                                ref={numeroRef}
                                id={`${id}-numero`}
                                name="numero"
                                type="text"
                                inputMode="numeric"
                                autoComplete="off"
                                value={valor}
                                placeholder="Ej.: 1"
                                required
                                disabled={guardando}
                                aria-invalid={Boolean(errorNumero || error)}
                                aria-describedby={`${id}-ayuda${errorNumero || error ? ` ${id}-error` : ''}`}
                                onChange={evento => onCambiarNumero?.(evento.target.value)}
                            />
                        </div>
                        <p id={`${id}-ayuda`} className="fixture-formulario-ayuda">
                            Usá un número entero entre 1 y {LIMITES_JORNADA.NUMERO.toLocaleString('es-AR')}.
                            No es necesario asignar fecha ni horario.
                        </p>
                    </div>

                    {numeroValidado !== null && (
                        <div className="fixture-formulario-vista-previa">
                            <span>DENOMINACIÓN</span>
                            <strong>JORNADA {numeroValidado}</strong>
                        </div>
                    )}

                    {(errorNumero || error) && (
                        <div
                            id={`${id}-error`}
                            className="fixture-formulario-error"
                            role="alert"
                        >
                            <CircleAlert size={18} aria-hidden="true" />
                            <span>{errorNumero || error}</span>
                        </div>
                    )}
                </div>

                <footer className="fixture-dialogo-acciones">
                    <button
                        type="button"
                        className="fixture-boton fixture-boton--secundario"
                        onClick={cancelar}
                        disabled={guardando}
                    >
                        <X size={17} aria-hidden="true" />
                        CANCELAR
                    </button>
                    <button
                        type="submit"
                        className="fixture-boton fixture-boton--primario"
                        disabled={guardando || numeroValidado === null}
                    >
                        {guardando ? (
                            <LoaderCircle
                                className="fixture-icono-cargando"
                                size={17}
                                aria-hidden="true"
                            />
                        ) : (
                            <Save size={17} aria-hidden="true" />
                        )}
                        {guardando
                            ? 'GUARDANDO...'
                            : editando
                                ? 'GUARDAR CAMBIOS'
                                : 'CREAR JORNADA'}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}