import {
    Swords,
    Plus,
    ListPlus,
    Pencil,
    Trash2,
    LoaderCircle,
    CircleAlert,
    RefreshCw,
    LockKeyhole
} from 'lucide-react';

import {
    ESTADOS_PARTIDO,
    TIPOS_PARTIDO
} from '../services/partido.service';

/* ==================================================
   ALTO-SISTEMA
   HU-011 — LISTADO DE PARTIDOS
   ================================================== */

const ETIQUETAS_ESTADO = {
    [ESTADOS_PARTIDO.NO_INICIADO]: 'NO INICIADO',
    [ESTADOS_PARTIDO.EN_JUEGO]: 'EN JUEGO',
    [ESTADOS_PARTIDO.FINALIZADO]: 'FINALIZADO'
};

export default function PartidosListado({
    jornada = null,
    partidos = [],
    equipos = [],
    cargando = false,
    error = '',
    ocupado = false,
    soloLectura = false,
    onCrear,
    onCrearMultiple,
    onEditar,
    onEliminar,
    onReintentar
}) {
    const disponibles = equipos.filter(
        equipo => equipo.disponible === true
    );

    const ordenados = [...partidos].sort(
        (a, b) => a.id - b.id
    );

    const interzonales = ordenados.filter(
        p => p.tipo === TIPOS_PARTIDO.INTERZONAL
    ).length;

    const bloquearAlta =
        ocupado ||
        cargando ||
        Boolean(error) ||
        disponibles.length < 2;

    return (
        <section
            className="fixture-partidos"
            aria-label="Partidos de la jornada"
            aria-busy={cargando}
        >
            <header className="fixture-seccion-cabecera">
                <div className="fixture-seccion-titulo">
                    <Swords size={22} aria-hidden="true" />

                    <div>
                        <h2>
                            {jornada
                                ? `JORNADA ${jornada.numero}`
                                : 'PARTIDOS'}
                        </h2>

                        <p>Enfrentamientos de la jornada seleccionada.</p>
                    </div>
                </div>

                {jornada && !soloLectura && (
                    <div className="fixture-partidos-acciones">
                        <button
                            type="button"
                            className="fixture-boton fixture-boton--primario"
                            disabled={bloquearAlta}
                            onClick={onCrear}
                        >
                            <Plus size={18} aria-hidden="true" />
                            NUEVO PARTIDO
                        </button>

                        <button
                            type="button"
                            className="fixture-boton fixture-boton--secundario"
                            disabled={bloquearAlta}
                            onClick={onCrearMultiple}
                        >
                            <ListPlus size={18} aria-hidden="true" />
                            CARGA MÚLTIPLE
                        </button>
                    </div>
                )}
            </header>

            {cargando ? (
                <div className="fixture-estado" role="status">
                    <LoaderCircle
                        size={28}
                        className="fixture-icono-cargando"
                        aria-hidden="true"
                    />

                    <strong>Cargando partidos...</strong>
                </div>
            ) : error ? (
                <div
                    className="fixture-estado fixture-estado--error"
                    role="alert"
                >
                    <CircleAlert size={28} aria-hidden="true" />

                    <strong>No se pudieron cargar los partidos</strong>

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
            ) : !jornada ? (
                <div className="fixture-estado">
                    <Swords size={28} aria-hidden="true" />

                    <strong>Seleccioná una jornada</strong>

                    <p>Acá podrás consultar sus enfrentamientos.</p>
                </div>
            ) : (
                <>
                    <div className="fixture-partidos-resumen">
                        <span>
                            <strong>{ordenados.length}</strong> partidos
                        </span>

                        <span>
                            <strong>
                                {ordenados.length - interzonales}
                            </strong> zonales
                        </span>

                        <span>
                            <strong>{interzonales}</strong> interzonales
                        </span>

                        {!soloLectura && (
                            <span>
                                <strong>{disponibles.length}</strong> equipos disponibles
                            </span>
                        )}
                    </div>

                    {soloLectura ? (
                        <div className="fixture-aviso-lectura">
                            <LockKeyhole size={16} aria-hidden="true" />

                            <span>Contexto de solo lectura.</span>
                        </div>
                    ) : disponibles.length < 2 && (
                        <p className="fixture-formulario-ayuda">
                            No hay dos equipos disponibles para cargar otro encuentro.
                        </p>
                    )}

                    {ordenados.length === 0 ? (
                        <div className="fixture-estado">
                            <Swords size={28} aria-hidden="true" />

                            <strong>No hay partidos registrados</strong>

                            <p>
                                Esta jornada todavía no tiene enfrentamientos.
                            </p>
                        </div>
                    ) : (
                        <ul className="fixture-partidos-listado">
                            {ordenados.map(partido => {
                                const modificable =
                                    partido.estado ===
                                    ESTADOS_PARTIDO.NO_INICIADO;

                                return (
                                    <li
                                        key={partido.id}
                                        className="fixture-partido"
                                    >
                                        <div className="fixture-partido-cabecera">
                                            <span
                                                className={`fixture-partido-tipo${partido.tipo === TIPOS_PARTIDO.INTERZONAL
                                                    ? ' fixture-partido-tipo--interzonal'
                                                    : ''}`}
                                            >
                                                {partido.tipo}
                                            </span>

                                            <span
                                                className={`fixture-partido-estado fixture-partido-estado--${partido.estado.toLowerCase()}`}
                                            >
                                                {ETIQUETAS_ESTADO[partido.estado]
                                                    ?? partido.estado}
                                            </span>
                                        </div>

                                        <div className="fixture-partido-enfrentamiento">
                                            {['local', 'visitante'].map(condicion => (
                                                <div
                                                    key={condicion}
                                                    className={`fixture-partido-equipo fixture-partido-equipo--${condicion}`}
                                                >
                                                    <span className="fixture-partido-condicion">
                                                        {condicion.toUpperCase()}
                                                    </span>

                                                    <strong>
                                                        {partido[`equipo_${condicion}_nombre`]}
                                                    </strong>

                                                    <span className="fixture-partido-zona">
                                                        {partido[`zona_${condicion}_nombre`]}
                                                    </span>

                                                    {partido[`inscripcion_${condicion}_estado`] === 'RETIRADO' && (
                                                        <span className="fixture-partido-retirado">
                                                            RETIRADO
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>

                                        {!soloLectura && (
                                            <div className="fixture-partido-acciones">
                                                <button
                                                    type="button"
                                                    className="fixture-boton-icono"
                                                    disabled={ocupado || !modificable}
                                                    aria-label={`Editar ${partido.equipo_local_nombre} vs. ${partido.equipo_visitante_nombre}`}
                                                    title={modificable
                                                        ? 'Editar partido'
                                                        : 'Partido iniciado o finalizado'}
                                                    onClick={() =>
                                                        onEditar?.(partido)
                                                    }
                                                >
                                                    <Pencil
                                                        size={17}
                                                        aria-hidden="true"
                                                    />
                                                </button>

                                                <button
                                                    type="button"
                                                    className="fixture-boton-icono fixture-boton-icono--peligro"
                                                    disabled={ocupado || !modificable}
                                                    aria-label={`Eliminar ${partido.equipo_local_nombre} vs. ${partido.equipo_visitante_nombre}`}
                                                    title={modificable
                                                        ? 'Eliminar partido'
                                                        : 'Partido iniciado o finalizado'}
                                                    onClick={() =>
                                                        onEliminar?.(partido)
                                                    }
                                                >
                                                    <Trash2
                                                        size={17}
                                                        aria-hidden="true"
                                                    />
                                                </button>
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}

                    {!soloLectura && disponibles.length > 0 && (
                        <div className="fixture-equipos-disponibles">
                            <h3>EQUIPOS SIN PARTIDO</h3>

                            <ul>
                                {disponibles.map(equipo => (
                                    <li key={equipo.equipo_id}>
                                        <strong>
                                            {equipo.equipo_nombre}
                                        </strong>

                                        <span>
                                            {equipo.zona_nombre}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}