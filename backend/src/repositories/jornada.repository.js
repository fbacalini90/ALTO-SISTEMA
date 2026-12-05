'use strict';

const { pool } = require('../config/database');

const inscripcionRepository = require(
    './inscripcion.repository'
);


/* ==================================================
   CONSTANTES
   ================================================== */

const COLUMNAS_JORNADA = `
    j.id,
    j.categoria_id,
    j.numero,
    j.fecha_creacion,
    j.fecha_actualizacion
`;


const COLUMNAS_INDICADORES = `
    COUNT(p.id) AS total_partidos,

    COALESCE(
        SUM(p.estado = 'NO_INICIADO'),
        0
    ) AS no_iniciados,

    COALESCE(
        SUM(p.estado = 'EN_JUEGO'),
        0
    ) AS en_juego,

    COALESCE(
        SUM(p.estado = 'FINALIZADO'),
        0
    ) AS finalizados
`;


const RELACIONES_JORNADA = `
    FROM jornadas AS j

    LEFT JOIN partidos AS p
        ON p.jornada_id = j.id
       AND p.categoria_id = j.categoria_id
`;


const AGRUPACION_JORNADA = `
    GROUP BY
        j.id,
        j.categoria_id,
        j.numero,
        j.fecha_creacion,
        j.fecha_actualizacion
`;


/* ==================================================
   TRANSACCIONES
   ================================================== */

async function conTransaccion(operacion) {
    return inscripcionRepository.conTransaccion(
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
    return inscripcionRepository.obtenerContexto(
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

    return inscripcionRepository.bloquearContexto(
        torneoId,
        edicionId,
        categoriaId,
        conexion
    );
}


/* ==================================================
   NORMALIZACION DE RESULTADOS
   ================================================== */

function formatearJornada(jornada) {
    if (!jornada) {
        return null;
    }

    return {
        ...jornada,

        total_partidos:
            Number(jornada.total_partidos),

        no_iniciados:
            Number(jornada.no_iniciados),

        en_juego:
            Number(jornada.en_juego),

        finalizados:
            Number(jornada.finalizados)
    };
}


/* ==================================================
   LISTAR JORNADAS
   ================================================== */

async function listar(
    categoriaId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_JORNADA},

            ${COLUMNAS_INDICADORES}

        ${RELACIONES_JORNADA}

        WHERE j.categoria_id = ?

        ${AGRUPACION_JORNADA}

        ORDER BY
            j.numero ASC,
            j.id ASC
    `, [
        categoriaId
    ]);

    return filas.map(formatearJornada);
}


/* ==================================================
   INDICADORES GENERALES
   ================================================== */

async function obtenerIndicadores(
    categoriaId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT

            (
                SELECT COUNT(*)

                FROM jornadas

                WHERE categoria_id = ?
            ) AS jornadas,

            COUNT(*) AS partidos,

            COALESCE(
                SUM(estado = 'NO_INICIADO'),
                0
            ) AS no_iniciados,

            COALESCE(
                SUM(estado = 'EN_JUEGO'),
                0
            ) AS en_juego,

            COALESCE(
                SUM(estado = 'FINALIZADO'),
                0
            ) AS finalizados

        FROM partidos

        WHERE categoria_id = ?
    `, [
        categoriaId,
        categoriaId
    ]);

    const indicadores = filas[0];

    return {
        jornadas:
            Number(indicadores.jornadas),

        partidos:
            Number(indicadores.partidos),

        no_iniciados:
            Number(indicadores.no_iniciados),

        en_juego:
            Number(indicadores.en_juego),

        finalizados:
            Number(indicadores.finalizados)
    };
}


/* ==================================================
   OBTENER JORNADA POR ID
   ================================================== */

async function obtenerPorId(
    categoriaId,
    jornadaId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_JORNADA},

            ${COLUMNAS_INDICADORES}

        ${RELACIONES_JORNADA}

        WHERE j.categoria_id = ?
          AND j.id = ?

        ${AGRUPACION_JORNADA}

        LIMIT 1
    `, [
        categoriaId,
        jornadaId
    ]);

    return formatearJornada(filas[0]);
}


/* ==================================================
   BUSCAR JORNADA POR NUMERO
   ================================================== */

async function buscarPorNumero(
    categoriaId,
    numero,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_JORNADA}

        FROM jornadas AS j

        WHERE j.categoria_id = ?
          AND j.numero = ?

        LIMIT 1
    `, [
        categoriaId,
        numero
    ]);

    return filas[0] ?? null;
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

    // El contexto deportivo debe estar bloqueado
    // antes de ejecutar esta operación.

    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_JORNADA}

        FROM jornadas AS j

        WHERE j.categoria_id = ?
          AND j.id = ?

        FOR UPDATE
    `, [
        categoriaId,
        jornadaId
    ]);

    return filas[0] ?? null;
}


/* ==================================================
   CREAR JORNADA
   ================================================== */

async function crear(
    categoriaId,
    numero,
    conexion
) {
    exigirConexionTransaccional(conexion);

    const [resultado] = await conexion.execute(`
        INSERT INTO jornadas (
            categoria_id,
            numero
        )

        VALUES (?, ?)
    `, [
        categoriaId,
        numero
    ]);

    return resultado.insertId;
}


/* ==================================================
   ACTUALIZAR NUMERO DE JORNADA
   ================================================== */

async function actualizar(
    categoriaId,
    jornadaId,
    numero,
    conexion
) {
    exigirConexionTransaccional(conexion);

    const [resultado] = await conexion.execute(`
        UPDATE jornadas

        SET numero = ?

        WHERE categoria_id = ?
          AND id = ?
    `, [
        numero,
        categoriaId,
        jornadaId
    ]);

    return resultado.affectedRows;
}


/* ==================================================
   BUSCAR Y BLOQUEAR PARTIDO DE UNA JORNADA
   ================================================== */

async function buscarPartidoParaActualizar(
    categoriaId,
    jornadaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // El contexto y la jornada deben estar bloqueados.

    const [filas] = await conexion.execute(`
        SELECT
            id,
            categoria_id,
            jornada_id,
            estado

        FROM partidos

        WHERE jornada_id = ?
          AND categoria_id = ?

        LIMIT 1

        FOR UPDATE
    `, [
        jornadaId,
        categoriaId
    ]);

    return filas[0] ?? null;
}


/* ==================================================
   BUSCAR PARTIDO CON ACTIVIDAD DEPORTIVA
   ================================================== */

async function buscarPartidoIniciadoParaActualizar(
    categoriaId,
    jornadaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // Se consideran tanto los partidos en juego
    // como los partidos finalizados.

    const [filas] = await conexion.execute(`
        SELECT
            id,
            categoria_id,
            jornada_id,
            estado

        FROM partidos

        WHERE jornada_id = ?
          AND categoria_id = ?

          AND estado IN (
              'EN_JUEGO',
              'FINALIZADO'
          )

        LIMIT 1

        FOR UPDATE
    `, [
        jornadaId,
        categoriaId
    ]);

    return filas[0] ?? null;
}


/* ==================================================
   ELIMINAR JORNADA
   ================================================== */

async function eliminar(
    categoriaId,
    jornadaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // El servicio debe comprobar previamente
    // que la jornada no tenga partidos asociados.
    //
    // MySQL proporciona una segunda protección
    // mediante las claves foráneas restrictivas.

    const [resultado] = await conexion.execute(`
        DELETE FROM jornadas

        WHERE categoria_id = ?
          AND id = ?
    `, [
        categoriaId,
        jornadaId
    ]);

    return resultado.affectedRows;
}


/* ==================================================
   EXPORTACIONES
   ================================================== */

module.exports = {
    conTransaccion,
    obtenerContexto,
    bloquearContexto,

    listar,
    obtenerIndicadores,
    obtenerPorId,
    buscarPorNumero,
    bloquearJornada,

    crear,
    actualizar,

    buscarPartidoParaActualizar,
    buscarPartidoIniciadoParaActualizar,

    eliminar
};