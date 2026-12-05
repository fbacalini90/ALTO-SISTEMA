'use strict';

const { pool } = require('../config/database');

const jornadaRepository = require(
    './jornada.repository'
);

const inscripcionRepository = require(
    './inscripcion.repository'
);

const asignacionZonaRepository = require(
    './asignacionZona.repository'
);


/* ==================================================
   CONSTANTES
   ================================================== */

const ESTADOS_PARTIDO = Object.freeze({
    NO_INICIADO: 'NO_INICIADO',
    EN_JUEGO: 'EN_JUEGO',
    FINALIZADO: 'FINALIZADO'
});

const CONDICIONES = Object.freeze({
    LOCAL: 'LOCAL',
    VISITANTE: 'VISITANTE'
});


const COLUMNAS_PARTIDO = `
    p.id,
    p.categoria_id,
    p.jornada_id,
    j.numero AS jornada_numero,
    p.estado,
    p.fecha_creacion,
    p.fecha_actualizacion,

    pl.equipo_id AS equipo_local_id,
    el.nombre AS equipo_local_nombre,
    el.estado AS equipo_local_estado,
    il.estado AS inscripcion_local_estado,

    pl.zona_id AS zona_local_id,
    zl.nombre AS zona_local_nombre,

    pv.equipo_id AS equipo_visitante_id,
    ev.nombre AS equipo_visitante_nombre,
    ev.estado AS equipo_visitante_estado,
    iv.estado AS inscripcion_visitante_estado,

    pv.zona_id AS zona_visitante_id,
    zv.nombre AS zona_visitante_nombre
`;


const RELACIONES_PARTIDO = `
    FROM partidos AS p

    INNER JOIN jornadas AS j
        ON j.id = p.jornada_id
       AND j.categoria_id = p.categoria_id

    LEFT JOIN participaciones_partidos AS pl
        ON pl.partido_id = p.id
       AND pl.categoria_id = p.categoria_id
       AND pl.jornada_id = p.jornada_id
       AND pl.condicion = 'LOCAL'

    LEFT JOIN participaciones_partidos AS pv
        ON pv.partido_id = p.id
       AND pv.categoria_id = p.categoria_id
       AND pv.jornada_id = p.jornada_id
       AND pv.condicion = 'VISITANTE'

    LEFT JOIN equipos AS el
        ON el.id = pl.equipo_id

    LEFT JOIN equipos AS ev
        ON ev.id = pv.equipo_id

    LEFT JOIN inscripciones_equipos AS il
        ON il.equipo_id = pl.equipo_id
       AND il.categoria_id = pl.categoria_id

    LEFT JOIN inscripciones_equipos AS iv
        ON iv.equipo_id = pv.equipo_id
       AND iv.categoria_id = pv.categoria_id

    LEFT JOIN zonas AS zl
        ON zl.id = pl.zona_id
       AND zl.categoria_id = pl.categoria_id

    LEFT JOIN zonas AS zv
        ON zv.id = pv.zona_id
       AND zv.categoria_id = pv.categoria_id
`;


/* ==================================================
   TRANSACCIONES
   ================================================== */

async function conTransaccion(operacion) {
    return jornadaRepository.conTransaccion(
        operacion
    );
}


function exigirConexionTransaccional(conexion) {
    if (!conexion || conexion === pool) {
        throw new Error(
            'La operación requiere una conexión transaccional.'
        );
    }
}


/* ==================================================
   CONTEXTO DEPORTIVO
   ================================================== */

async function obtenerContexto(
    torneoId,
    edicionId,
    categoriaId,
    conexion = pool
) {
    return jornadaRepository.obtenerContexto(
        torneoId,
        edicionId,
        categoriaId,
        conexion
    );
}


async function bloquearContexto(
    torneoId,
    edicionId,
    categoriaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    return jornadaRepository.bloquearContexto(
        torneoId,
        edicionId,
        categoriaId,
        conexion
    );
}


/* ==================================================
   NORMALIZACION DE RESULTADOS
   ================================================== */

function formatearPartido(partido) {
    if (!partido) {
        return null;
    }

    /*
        Un partido debe tener exactamente
        un local y un visitante.

        No se ocultan registros incompletos:
        se informa un error de integridad.
    */

    if (
        partido.equipo_local_id == null ||
        partido.equipo_visitante_id == null ||
        partido.zona_local_id == null ||
        partido.zona_visitante_id == null ||

        partido.equipo_local_id ===
            partido.equipo_visitante_id
    ) {
        throw new Error(
            `El partido ${partido.id} presenta una inconsistencia en sus participaciones.`
        );
    }

    return {
        ...partido,

        tipo:
            partido.zona_local_id ===
            partido.zona_visitante_id

                ? 'ZONAL'

                : 'INTERZONAL'
    };
}


/* ==================================================
   LISTAR PARTIDOS DE UNA CATEGORIA
   ================================================== */

async function listarPorCategoria(
    categoriaId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_PARTIDO}

        ${RELACIONES_PARTIDO}

        WHERE p.categoria_id = ?

        ORDER BY
            j.numero ASC,
            p.id ASC
    `, [
        categoriaId
    ]);

    return filas.map(formatearPartido);
}


/* ==================================================
   LISTAR PARTIDOS DE UNA JORNADA
   ================================================== */

async function listarPorJornada(
    categoriaId,
    jornadaId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_PARTIDO}

        ${RELACIONES_PARTIDO}

        WHERE p.categoria_id = ?
          AND p.jornada_id = ?

        ORDER BY
            p.id ASC
    `, [
        categoriaId,
        jornadaId
    ]);

    return filas.map(formatearPartido);
}


/* ==================================================
   OBTENER PARTIDO INDIVIDUAL
   ================================================== */

async function obtenerPorId(
    categoriaId,
    jornadaId,
    partidoId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_PARTIDO}

        ${RELACIONES_PARTIDO}

        WHERE p.categoria_id = ?
          AND p.jornada_id = ?
          AND p.id = ?

        LIMIT 1
    `, [
        categoriaId,
        jornadaId,
        partidoId
    ]);

    return formatearPartido(filas[0]);
}


/* ==================================================
   OBTENER JORNADA
   ================================================== */

async function obtenerJornada(
    categoriaId,
    jornadaId,
    conexion = pool
) {
    return jornadaRepository.obtenerPorId(
        categoriaId,
        jornadaId,
        conexion
    );
}


/* ==================================================
   BLOQUEAR JORNADA
   ================================================== */

async function bloquearJornada(
    categoriaId,
    jornadaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    return jornadaRepository.bloquearJornada(
        categoriaId,
        jornadaId,
        conexion
    );
}


/* ==================================================
   LISTAR DISTRIBUCION DE EQUIPOS
   ================================================== */

async function listarDistribucion(
    categoriaId,
    conexion = pool
) {
    return asignacionZonaRepository.listarPorCategoria(
        categoriaId,
        conexion
    );
}


/* ==================================================
   BLOQUEAR EQUIPOS
   ================================================== */

async function bloquearEquipos(
    equipoIds,
    conexion
) {
    exigirConexionTransaccional(conexion);

    return inscripcionRepository.bloquearEquipos(
        equipoIds,
        conexion
    );
}


/* ==================================================
   BLOQUEAR INSCRIPCION DE UN EQUIPO
   ================================================== */

async function bloquearInscripcion(
    categoriaId,
    equipoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    return inscripcionRepository.buscarPorEquipoParaActualizar(
        categoriaId,
        equipoId,
        conexion
    );
}


/* ==================================================
   BLOQUEAR ZONAS
   ================================================== */

async function bloquearZonas(
    categoriaId,
    zonaIds,
    conexion
) {
    exigirConexionTransaccional(conexion);

    return asignacionZonaRepository.bloquearZonas(
        categoriaId,
        zonaIds,
        conexion
    );
}


/* ==================================================
   BLOQUEAR ASIGNACION A ZONA
   ================================================== */

async function bloquearAsignacion(
    categoriaId,
    equipoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    return asignacionZonaRepository.bloquearAsignacion(
        categoriaId,
        equipoId,
        conexion
    );
}


/* ==================================================
   BLOQUEAR PARTIDO
   ================================================== */

async function bloquearPartido(
    categoriaId,
    jornadaId,
    partidoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    const [filas] = await conexion.execute(`
        SELECT
            id,
            categoria_id,
            jornada_id,
            estado,
            fecha_creacion,
            fecha_actualizacion

        FROM partidos

        WHERE categoria_id = ?
          AND jornada_id = ?
          AND id = ?

        FOR UPDATE
    `, [
        categoriaId,
        jornadaId,
        partidoId
    ]);

    return filas[0] ?? null;
}


/* ==================================================
   LISTAR PARTICIPACIONES DE UNA JORNADA
   ================================================== */

async function listarParticipacionesJornadaParaActualizar(
    categoriaId,
    jornadaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    /*
        El contexto y la jornada deben estar
        bloqueados previamente.

        Permite detectar equipos que ya tienen
        un encuentro en esta jornada.
    */

    const [filas] = await conexion.execute(`
        SELECT
            partido_id,
            categoria_id,
            jornada_id,
            equipo_id,
            zona_id,
            condicion

        FROM participaciones_partidos

        WHERE categoria_id = ?
          AND jornada_id = ?

        ORDER BY
            equipo_id ASC

        FOR UPDATE
    `, [
        categoriaId,
        jornadaId
    ]);

    return filas;
}


/* ==================================================
   LISTAR PARTICIPACIONES DE UN PARTIDO
   ================================================== */

async function listarParticipacionesPartidoParaActualizar(
    categoriaId,
    jornadaId,
    partidoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    const [filas] = await conexion.execute(`
        SELECT
            partido_id,
            categoria_id,
            jornada_id,
            equipo_id,
            zona_id,
            condicion

        FROM participaciones_partidos

        WHERE categoria_id = ?
          AND jornada_id = ?
          AND partido_id = ?

        ORDER BY
            equipo_id ASC

        FOR UPDATE
    `, [
        categoriaId,
        jornadaId,
        partidoId
    ]);

    return filas;
}


/* ==================================================
   CREAR PARTIDO
   ================================================== */

async function crear(
    categoriaId,
    jornadaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    const [resultado] = await conexion.execute(`
        INSERT INTO partidos (
            categoria_id,
            jornada_id,
            estado
        )

        VALUES (?, ?, ?)
    `, [
        categoriaId,
        jornadaId,
        ESTADOS_PARTIDO.NO_INICIADO
    ]);

    return resultado.insertId;
}


/* ==================================================
   CREAR PARTICIPACIONES DEL PARTIDO
   ================================================== */

async function crearParticipaciones(
    categoriaId,
    jornadaId,
    partidoId,
    local,
    visitante,
    conexion
) {
    exigirConexionTransaccional(conexion);

    /*
        El servicio debe validar previamente:

        - Existencia de ambos equipos.
        - Inscripciones vigentes.
        - Asignaciones a zonas.
        - Equipos diferentes.
        - Disponibilidad en la jornada.

        Ambas participaciones se insertan
        mediante una única sentencia SQL.

        La creación del partido y sus participantes
        debe integrar la misma transacción.
    */

    const [resultado] = await conexion.execute(`
        INSERT INTO participaciones_partidos (
            partido_id,
            categoria_id,
            jornada_id,
            equipo_id,
            zona_id,
            condicion
        )

        VALUES
            (?, ?, ?, ?, ?, ?),
            (?, ?, ?, ?, ?, ?)
    `, [
        partidoId,
        categoriaId,
        jornadaId,
        local.equipo_id,
        local.zona_id,
        CONDICIONES.LOCAL,

        partidoId,
        categoriaId,
        jornadaId,
        visitante.equipo_id,
        visitante.zona_id,
        CONDICIONES.VISITANTE
    ]);

    return resultado.affectedRows;
}


/* ==================================================
   ACTUALIZAR MARCA DE MODIFICACION
   ================================================== */

async function actualizarFecha(
    categoriaId,
    jornadaId,
    partidoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    /*
        Se actualiza únicamente el timestamp
        interno de auditoría.

        No representa la fecha calendario
        de disputa del partido.
    */

    const [resultado] = await conexion.execute(`
        UPDATE partidos

        SET fecha_actualizacion = CURRENT_TIMESTAMP

        WHERE categoria_id = ?
          AND jornada_id = ?
          AND id = ?
          AND estado = 'NO_INICIADO'
    `, [
        categoriaId,
        jornadaId,
        partidoId
    ]);

    return resultado.affectedRows;
}


/* ==================================================
   ELIMINAR PARTICIPACIONES
   ================================================== */

async function eliminarParticipaciones(
    categoriaId,
    jornadaId,
    partidoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    /*
        Operación interna utilizada para editar
        o eliminar partidos no iniciados.

        El servicio debe bloquear y validar
        previamente el estado del partido.

        Nunca debe ejecutarse fuera de la
        transacción que completa la operación.
    */

    const [resultado] = await conexion.execute(`
        DELETE FROM participaciones_partidos

        WHERE categoria_id = ?
          AND jornada_id = ?
          AND partido_id = ?
    `, [
        categoriaId,
        jornadaId,
        partidoId
    ]);

    return resultado.affectedRows;
}


/* ==================================================
   ELIMINAR PARTIDO
   ================================================== */

async function eliminar(
    categoriaId,
    jornadaId,
    partidoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    /*
        Las participaciones deben eliminarse
        previamente dentro de la misma transacción.

        Solo se admiten partidos no iniciados.
    */

    const [resultado] = await conexion.execute(`
        DELETE FROM partidos

        WHERE categoria_id = ?
          AND jornada_id = ?
          AND id = ?

          AND estado = 'NO_INICIADO'
    `, [
        categoriaId,
        jornadaId,
        partidoId
    ]);

    return resultado.affectedRows;
}


/* ==================================================
   EXPORTACIONES
   ================================================== */

module.exports = {
    ESTADOS_PARTIDO,
    CONDICIONES,

    conTransaccion,
    obtenerContexto,
    bloquearContexto,

    listarPorCategoria,
    listarPorJornada,
    obtenerPorId,

    obtenerJornada,
    bloquearJornada,

    listarDistribucion,

    bloquearEquipos,
    bloquearInscripcion,
    bloquearZonas,
    bloquearAsignacion,

    bloquearPartido,

    listarParticipacionesJornadaParaActualizar,
    listarParticipacionesPartidoParaActualizar,

    crear,
    crearParticipaciones,
    actualizarFecha,

    eliminarParticipaciones,
    eliminar
};