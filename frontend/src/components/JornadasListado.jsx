import {
    CalendarDays,
    Plus,
    Pencil,
    Trash2,
    LoaderCircle,
    CircleAlert,
    RefreshCw,
    LockKeyhole
} from 'lucide-react';

/* ==================================================
   ALTO-SISTEMA
   HU-011 — LISTADO DE JORNADAS
   ================================================== */

export default function JornadasListado({
    jornadas = [],
    jornadaSeleccionadaId = null,
    cargando = false,
    error = '',
    ocupado = false,
    soloLectura = false,
    onSeleccionar,
    onCrear,
    onEditar,
    onEliminar,
    onReintentar
}) {
    const ordenadas = [...jornadas].sort(
        (a, b) => a.numero - b.numero || a.id - b.id
    );

    return (
        <section
            className="fixture-jornadas"
            aria-label="Jornadas del fixture"
            aria-busy={cargando}
        >
            <header className="fixture-seccion-cabecera">
                <div className="fixture-seccion-titulo">
                    <CalendarDays size={22} aria-hidden="true" />
                    <div>
                        <h2>JORNADAS</h2>
                        <p>Seleccioná una jornada para consultar sus partidos.</p>
                    </div>
                </div>
                {!soloLectura && (
                    <button
                        type="button"
                        className="fixture-boton fixture-boton--primario"
                        disabled={ocupado || cargando || Boolean(error)}
                        onClick={onCrear}
                    >
                        <Plus size={18} aria-hidden="true" />
                        NUEVA JORNADA
                    </button>
                )}
            </header>

            {soloLectura && (
                <div className="fixture-aviso-lectura">
                    <LockKeyhole size={16} aria-hidden="true" />
                    <span>Contexto de solo lectura.</span>
                </div>
            )}

            {cargando ? (
                <div className="fixture-estado" role="status">
                    <LoaderCircle
                        size={28}
                        className="fixture-icono-cargando"
                        aria-hidden="true"
                    />
                    <strong>Cargando jornadas...</strong>
                </div>
            ) : error ? (
                <div className="fixture-estado fixture-estado--error" role="alert">
                    <CircleAlert size={28} aria-hidden="true" />
                    <strong>No se pudieron cargar las jornadas</strong>
                    <p>{error}</p>
                    <button
                        type="button"
                        className="fixture-boton fixture-boton--secundario"
                        disabled={ocupado}
                        onClick={onReintentar}
                    >
                        <RefreshCw size={17} aria-hidden="true" />
                        REINTENTAR
                    </button>
                </div>
            ) : ordenadas.length === 0 ? (
                <div className="fixture-estado">
                    <CalendarDays size={28} aria-hidden="true" />
                    <strong>No hay jornadas registradas</strong>
                    <p>{soloLectura
                        ? 'Esta categoría no tiene jornadas registradas.'
                        : 'Creá una jornada o importá el fixture desde Excel.'}
                    </p>
                </div>
            ) : (
                <ul className="fixture-jornadas-listado">
                    {ordenadas.map(jornada => {
                        const seleccionada = jornada.id === jornadaSeleccionadaId;
                        const tienePartidos = jornada.total_partidos > 0;
                        const tieneActividad = jornada.en_juego > 0 || jornada.finalizados > 0;

                        return (
                            <li
                                key={jornada.id}
                                className={`fixture-jornada${seleccionada ? ' fixture-jornada--seleccionada' : ''}`}
                            >
                                <button
                                    type="button"
                                    className="fixture-jornada-seleccion"
                                    aria-pressed={seleccionada}
                                    disabled={ocupado}
                                    onClick={() => onSeleccionar?.(jornada.id)}
                                >
                                    <strong>JORNADA {jornada.numero}</strong>
                                    <span>
                                        {jornada.total_partidos === 1
                                            ? '1 partido'
                                            : `${jornada.total_partidos} partidos`}
                                    </span>
                                    {tienePartidos && (
                                        <span className="fixture-jornada-estados">
                                            <span>{jornada.no_iniciados} pendientes</span>
                                            <span>{jornada.en_juego} en juego</span>
                                            <span>{jornada.finalizados} finalizados</span>
                                        </span>
                                    )}
                                </button>
                                {!soloLectura && (
                                    <div className="fixture-jornada-acciones">
                                        <button
                                            type="button"
                                            className="fixture-boton-icono"
                                            disabled={ocupado || tieneActividad}
                                            aria-label={`Editar jornada ${jornada.numero}`}
                                            title={tieneActividad
                                                ? 'Tiene partidos iniciados o finalizados'
                                                : 'Editar número de jornada'}
                                            onClick={() => onEditar?.(jornada)}
                                        >
                                            <Pencil size={17} aria-hidden="true" />
                                        </button>
                                        <button
                                            type="button"
                                            className="fixture-boton-icono fixture-boton-icono--peligro"
                                            disabled={ocupado || tienePartidos}
                                            aria-label={`Eliminar jornada ${jornada.numero}`}
                                            title={tienePartidos
                                                ? 'Solo se pueden eliminar jornadas vacías'
                                                : 'Eliminar jornada'}
                                            onClick={() => onEliminar?.(jornada)}
                                        >
                                            <Trash2 size={17} aria-hidden="true" />
                                        </button>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}