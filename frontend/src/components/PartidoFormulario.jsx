import { useEffect, useId, useRef } from 'react';
import {
    Plus,
    Pencil,
    Save,
    X,
    Trash2,
    LoaderCircle,
    CircleAlert
} from 'lucide-react';

import {
    ESTADOS_PARTIDO,
    normalizarDatosPartido,
    normalizarDatosPartidos
} from '../services/partido.service';

/* ==================================================
   ALTO-SISTEMA
   HU-011 — FORMULARIO DE PARTIDOS
   ================================================== */

const CAMPOS = ['equipo_local_id', 'equipo_visitante_id'];

function nuevoEnfrentamiento() {
    return {
        equipo_local_id: '',
        equipo_visitante_id: ''
    };
}

function disponibleParaFormulario(equipo, partidoId) {
    return equipo.disponible === true || (
        partidoId != null &&
        equipo.partido_id === partidoId &&
        equipo.motivo_no_disponible === 'PARTIDO_ASIGNADO' &&
        equipo.inscripcion_estado === 'INSCRIPTO' &&
        equipo.zona_id != null
    );
}

export default function PartidoFormulario({
    modo = 'CREAR',
    jornada,
    partido = null,
    equipos = [],
    enfrentamientos = [],
    guardando = false,
    soloLectura = false,
    error = '',
    onCambiarEnfrentamientos,
    onGuardar,
    onCancelar
}) {
    const dialogoRef = useRef(null);
    const primerCampoRef = useRef(null);
    const id = useId();

    const editando = modo === 'EDITAR';
    const multiple = modo === 'MULTIPLE';

    const titulo = editando
        ? 'EDITAR PARTIDO'
        : multiple
            ? 'CARGAR PARTIDOS'
            : 'NUEVO PARTIDO';

    const Icono = editando ? Pencil : Plus;

    const bloqueado = soloLectura || !jornada?.id || (
        editando && (
            !partido?.id ||
            partido.jornada_id !== jornada.id ||
            partido.estado !== ESTADOS_PARTIDO.NO_INICIADO
        )
    );

    const deshabilitado = guardando || bloqueado;

    const filas = enfrentamientos.length > 0
        ? (multiple ? enfrentamientos : enfrentamientos.slice(0, 1))
        : [nuevoEnfrentamiento()];

    const elegibles = equipos.filter(equipo =>
        disponibleParaFormulario(
            equipo,
            editando ? partido?.id : null
        )
    ).sort((a, b) =>
        a.equipo_nombre.localeCompare(b.equipo_nombre, 'es-AR')
    );

    const porId = new Map(
        equipos.map(equipo => [
            String(equipo.equipo_id),
            equipo
        ])
    );

    const idsElegibles = new Set(
        elegibles.map(equipo => String(equipo.equipo_id))
    );

    const maximoFilas = Math.floor(elegibles.length / 2);

    let datosValidos = null;
    let errorValidacion = '';

    if (
        filas.every(fila =>
            CAMPOS.every(campo =>
                String(fila[campo] ?? '') !== ''
            )
        )
    ) {
        try {
            const datos = multiple
                ? normalizarDatosPartidos({ partidos: filas })
                : normalizarDatosPartido(filas[0]);

            if (
                !filas.every(fila =>
                    CAMPOS.every(campo =>
                        idsElegibles.has(String(fila[campo]))
                    )
                )
            ) {
                throw new Error(
                    'Hay equipos que ya no están disponibles para esta jornada.'
                );
            }

            datosValidos = datos;

        } catch (fallo) {
            errorValidacion = fallo.message;
        }
    }

    /* APERTURA Y CIERRE DEL DIALOGO */

    useEffect(() => {
        const dialogo = dialogoRef.current;

        if (!dialogo) return undefined;

        if (!dialogo.open) {
            dialogo.showModal();
        }

        primerCampoRef.current?.focus();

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

    /* GESTION DE ENFRENTAMIENTOS */

    function cambiar(indice, campo, valor) {
        if (deshabilitado) return;

        onCambiarEnfrentamientos?.(
            filas.map((fila, posicion) =>
                posicion === indice
                    ? { ...fila, [campo]: valor }
                    : fila
            )
        );
    }

    function utilizadoEnOtroCampo(equipoId, indice, campo) {
        return filas.some((fila, posicion) =>
            CAMPOS.some(otro =>
                (posicion !== indice || otro !== campo) &&
                String(fila[otro] ?? '') === String(equipoId)
            )
        );
    }

    function enviar(evento) {
        evento.preventDefault();

        if (!deshabilitado && datosValidos) {
            onGuardar?.(datosValidos);
        }
    }

    /* INTERFAZ */

    return (
        <dialog
            ref={dialogoRef}
            className="fixture-dialogo partido-formulario"
            aria-labelledby={`${id}-titulo`}
            aria-describedby={`${id}-descripcion`}
            onCancel={evento => {
                evento.preventDefault();
                cancelar();
            }}
        >
            <form
                onSubmit={enviar}
                aria-busy={guardando}
                noValidate
            >
                <header className="fixture-dialogo-cabecera">
                    <div className="fixture-dialogo-identidad">
                        <div className="fixture-dialogo-icono">
                            <Icono size={24} aria-hidden="true" />
                        </div>

                        <div>
                            <h2 id={`${id}-titulo`}>
                                {titulo}
                            </h2>

                            <p id={`${id}-descripcion`}>
                                JORNADA {jornada?.numero ?? '—'} · Un partido por equipo.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="fixture-dialogo-cerrar"
                        disabled={guardando}
                        onClick={cancelar}
                        aria-label="Cerrar formulario"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </header>

                <div className="fixture-dialogo-cuerpo">
                    <p className="fixture-formulario-ayuda">
                        {elegibles.length} equipos elegibles.
                        Solo se permiten equipos inscriptos con zona,
                        sin otro partido en esta jornada.
                    </p>

                    {filas.map((fila, indice) => {
                        const local = porId.get(
                            String(fila.equipo_local_id)
                        );

                        const visitante = porId.get(
                            String(fila.equipo_visitante_id)
                        );

                        const tipo =
                            local &&
                            visitante &&
                            local.equipo_id !== visitante.equipo_id &&
                            local.zona_id != null &&
                            visitante.zona_id != null

                                ? (
                                    local.zona_id === visitante.zona_id
                                        ? 'ZONAL'
                                        : 'INTERZONAL'
                                )

                                : null;

                        return (
                            <fieldset
                                key={indice}
                                className="fixture-enfrentamiento"
                                disabled={deshabilitado}
                            >
                                <legend>
                                    PARTIDO {indice + 1}
                                </legend>

                                <div className="fixture-enfrentamiento-equipos">
                                    {CAMPOS.map((campo, posicion) => {
                                        const valor = String(
                                            fila[campo] ?? ''
                                        );

                                        const campoId =
                                            `${id}-${indice}-${posicion}`;

                                        const seleccionado =
                                            porId.get(valor);

                                        return (
                                            <div
                                                className="fixture-formulario-campo"
                                                key={campo}
                                            >
                                                <label htmlFor={campoId}>
                                                    {posicion === 0
                                                        ? 'LOCAL'
                                                        : 'VISITANTE'}
                                                </label>

                                                <select
                                                    id={campoId}
                                                    name={`partido-${indice}-${campo}`}
                                                    ref={indice === 0 && posicion === 0
                                                        ? primerCampoRef
                                                        : null}
                                                    value={valor}
                                                    required
                                                    onChange={evento =>
                                                        cambiar(
                                                            indice,
                                                            campo,
                                                            evento.target.value
                                                        )
                                                    }
                                                >
                                                    <option value="">
                                                        Seleccionar equipo
                                                    </option>

                                                    {valor && !idsElegibles.has(valor) && (
                                                        <option
                                                            value={valor}
                                                            disabled
                                                        >
                                                            {seleccionado?.equipo_nombre
                                                                ?? `Equipo ${valor}`}
                                                            {' (no disponible)'}
                                                        </option>
                                                    )}

                                                    {elegibles.map(equipo => (
                                                        <option
                                                            key={equipo.equipo_id}
                                                            value={String(equipo.equipo_id)}
                                                            disabled={utilizadoEnOtroCampo(
                                                                equipo.equipo_id,
                                                                indice,
                                                                campo
                                                            )}
                                                        >
                                                            {equipo.equipo_nombre}
                                                            {' · '}
                                                            {equipo.zona_nombre}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="fixture-enfrentamiento-pie">
                                    <span className="fixture-formulario-ayuda">
                                        {tipo ?? 'Seleccioná ambos equipos'}
                                    </span>

                                    {multiple && filas.length > 1 && (
                                        <button
                                            type="button"
                                            className="fixture-boton-icono fixture-boton-icono--peligro"
                                            aria-label={`Quitar partido ${indice + 1}`}
                                            onClick={() =>
                                                onCambiarEnfrentamientos?.(
                                                    filas.filter(
                                                        (_, i) => i !== indice
                                                    )
                                                )
                                            }
                                        >
                                            <Trash2
                                                size={17}
                                                aria-hidden="true"
                                            />
                                        </button>
                                    )}
                                </div>
                            </fieldset>
                        );
                    })}

                    {multiple && (
                        <button
                            type="button"
                            className="fixture-boton fixture-boton--secundario"
                            disabled={
                                deshabilitado ||
                                filas.length >= maximoFilas
                            }
                            onClick={() =>
                                onCambiarEnfrentamientos?.([
                                    ...filas,
                                    nuevoEnfrentamiento()
                                ])
                            }
                        >
                            <Plus size={17} aria-hidden="true" />
                            AGREGAR PARTIDO
                        </button>
                    )}

                    {(error ||
                        errorValidacion ||
                        bloqueado ||
                        elegibles.length < 2) && (
                        <div
                            className="fixture-formulario-error"
                            role="alert"
                        >
                            <CircleAlert
                                size={18}
                                aria-hidden="true"
                            />

                            <span>
                                {error || (
                                    bloqueado
                                        ? 'La operación no está permitida.'
                                        : errorValidacion ||
                                            'No hay suficientes equipos disponibles.'
                                )}
                            </span>
                        </div>
                    )}
                </div>

                <footer className="fixture-dialogo-acciones">
                    <button
                        type="button"
                        className="fixture-boton fixture-boton--secundario"
                        disabled={guardando}
                        onClick={cancelar}
                    >
                        <X size={17} aria-hidden="true" />
                        CANCELAR
                    </button>

                    <button
                        type="submit"
                        className="fixture-boton fixture-boton--primario"
                        disabled={deshabilitado || !datosValidos}
                    >
                        {guardando ? (
                            <LoaderCircle
                                size={17}
                                className="fixture-icono-cargando"
                                aria-hidden="true"
                            />
                        ) : (
                            <Save size={17} aria-hidden="true" />
                        )}

                        {guardando
                            ? 'GUARDANDO...'
                            : editando
                                ? 'GUARDAR CAMBIOS'
                                : multiple
                                    ? `CARGAR ${filas.length} ${filas.length === 1
                                        ? 'PARTIDO'
                                        : 'PARTIDOS'}`
                                    : 'CREAR PARTIDO'}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}