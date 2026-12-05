'use strict';

const { pool } = require('../config/database');

const inscripcionRepository = require(
    './inscripcion.repository'
);


/* ==================================================
   CONSTANTES
   ================================================== */

const COLUMNAS_ZONA = `
    z.id,
    z.categoria_id,
    z.nombre,
    z.fecha_creacion,
    z.fecha_actualizacion
`;


const COLUMNAS_INDICADORES_ZONA = `
    COUNT(a.equipo_id) AS total_asignaciones,

    COALESCE(
        SUM(i.estado = 'INSCRIPTO'),
        0
    ) AS inscriptos,

    COALESCE(
        SUM(i.estado = 'RETIRADO'),
        0
    ) AS retirados
`;


const RELACIONES_ZONA = `
    FROM zonas AS z

    LEFT JOIN asignaciones_zonas AS a
        ON a.zona_id = z.id
       AND a.categoria_id = z.categoria_id

    LEFT JOIN inscripciones_equipos AS i
        ON i.equipo_id = a.equipo_id
       AND i.categoria_id = a.categoria_id
`;


const AGRUPACION_ZONA = `
    GROUP BY
        z.id,
        z.categoria_id,
        z.nombre,
        z.fecha_creacion,
        z.fecha_actualizacion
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

    // Orden de bloqueo:
    // torneo -> edición -> categoría.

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

function formatearZona(zona) {
    if (!zona) {
        return null;
    }

    return {
        ...zona,

        total_asignaciones:
            Number(zona.total_asignaciones),

        inscriptos:
            Number(zona.inscriptos),

        retirados:
            Number(zona.retirados)
    };
}


/* ==================================================
   LISTAR ZONAS
   ================================================== */

async function listar(
    categoriaId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_ZONA},

            ${COLUMNAS_INDICADORES_ZONA}

        ${RELACIONES_ZONA}

        WHERE z.categoria_id = ?

        ${AGRUPACION_ZONA}

        ORDER BY
            z.nombre ASC,
            z.id ASC
    `, [
        categoriaId
    ]);

    return filas.map(formatearZona);
}


/* ==================================================
   INDICADORES GENERALES DE LA CATEGORIA
   ================================================== */

async function obtenerIndicadores(
    categoriaId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT

            (
                SELECT COUNT(*)

                FROM zonas

                WHERE categoria_id = ?
            ) AS zonas,

            COALESCE(
                SUM(
                    i.estado = 'INSCRIPTO'
                ),
                0
            ) AS inscriptos,

            COALESCE(
                SUM(
                    i.estado = 'INSCRIPTO'
                    AND a.zona_id IS NOT NULL
                ),
                0
            ) AS asignados,

            COALESCE(
                SUM(
                    i.estado = 'INSCRIPTO'
                    AND a.zona_id IS NULL
                ),
                0
            ) AS sin_asignar,

            COALESCE(
                SUM(
                    i.estado = 'RETIRADO'
                    AND a.zona_id IS NOT NULL
                ),
                0
            ) AS retirados_asignados

        FROM inscripciones_equipos AS i

        LEFT JOIN asignaciones_zonas AS a
            ON a.equipo_id = i.equipo_id
           AND a.categoria_id = i.categoria_id

        WHERE i.categoria_id = ?
    `, [
        categoriaId,
        categoriaId
    ]);

    const indicadores = filas[0];

    return {
        zonas:
            Number(indicadores.zonas),

        inscriptos:
            Number(indicadores.inscriptos),

        asignados:
            Number(indicadores.asignados),

        sin_asignar:
            Number(indicadores.sin_asignar),

        retirados_asignados:
            Number(indicadores.retirados_asignados)
    };
}


/* ==================================================
   OBTENER ZONA POR ID
   ================================================== */

async function obtenerPorId(
    categoriaId,
    zonaId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_ZONA},

            ${COLUMNAS_INDICADORES_ZONA}

        ${RELACIONES_ZONA}

        WHERE z.categoria_id = ?
          AND z.id = ?

        ${AGRUPACION_ZONA}

        LIMIT 1
    `, [
        categoriaId,
        zonaId
    ]);

    return formatearZona(filas[0]);
}


/* ==================================================
   BUSCAR ZONA POR NOMBRE
   ================================================== */

async function buscarPorNombre(
    categoriaId,
    nombre,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_ZONA}

        FROM zonas AS z

        WHERE z.categoria_id = ?

          AND z.nombre = (
              CONVERT(? USING utf8mb4)
              COLLATE utf8mb4_unicode_ci
          )

        LIMIT 1
    `, [
        categoriaId,
        nombre
    ]);

    return filas[0] ?? null;
}


/* ==================================================
   BLOQUEAR ZONA
   ================================================== */

async function bloquearZona(
    categoriaId,
    zonaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // El contexto deportivo debe estar bloqueado
    // antes de ejecutar esta operación.

    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_ZONA}

        FROM zonas AS z

        WHERE z.categoria_id = ?
          AND z.id = ?

        FOR UPDATE
    `, [
        categoriaId,
        zonaId
    ]);

    return filas[0] ?? null;
}


/* ==================================================
   CREAR ZONA
   ================================================== */

async function crear(
    categoriaId,
    nombre,
    conexion
) {
    exigirConexionTransaccional(conexion);

    const [resultado] = await conexion.execute(`
        INSERT INTO zonas (
            categoria_id,
            nombre
        )

        VALUES (?, ?)
    `, [
        categoriaId,
        nombre
    ]);

    return resultado.insertId;
}


/* ==================================================
   ACTUALIZAR ZONA
   ================================================== */

async function actualizar(
    categoriaId,
    zonaId,
    nombre,
    conexion
) {
    exigirConexionTransaccional(conexion);

    const [resultado] = await conexion.execute(`
        UPDATE zonas

        SET nombre = ?

        WHERE categoria_id = ?
          AND id = ?
    `, [
        nombre,
        categoriaId,
        zonaId
    ]);

    return resultado.affectedRows;
}


/* ==================================================
   CONTAR ASIGNACIONES DE UNA ZONA
   ================================================== */

async function contarAsignaciones(
    categoriaId,
    zonaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // El contexto y la zona deben estar bloqueados.
    //
    // Se cuentan TODAS las asignaciones, incluyendo
    // las correspondientes a equipos retirados.

    const [filas] = await conexion.execute(`
        SELECT COUNT(*) AS total

        FROM asignaciones_zonas

        WHERE zona_id = ?
          AND categoria_id = ?
    `, [
        zonaId,
        categoriaId
    ]);

    return Number(filas[0].total);
}

/* ==================================================
   BUSCAR Y BLOQUEAR PARTICIPACION EN PARTIDO
   ================================================== */

async function buscarParticipacionPartidoParaActualizar(
    categoriaId,
    zonaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // El contexto y la zona deben estar bloqueados.
    // Se consideran todos los estados del partido.

    const [filas] = await conexion.execute(`
        SELECT
            partido_id,
            categoria_id,
            jornada_id,
            equipo_id,
            zona_id,
            condicion

        FROM participaciones_partidos

        WHERE zona_id = ?
          AND categoria_id = ?

        LIMIT 1

        FOR UPDATE
    `, [
        zonaId,
        categoriaId
    ]);

    return filas[0] ?? null;
}

/* ==================================================
   ELIMINAR ZONA
   ================================================== */

async function eliminar(
    categoriaId,
    zonaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // El servicio debe comprobar previamente
    // que la zona no tenga asignaciones ni partidos asociados.
    //
    // MySQL proporciona una segunda protección
    // mediante las claves foráneas restrictivas.

    const [resultado] = await conexion.execute(`
        DELETE FROM zonas

        WHERE categoria_id = ?
          AND id = ?
    `, [
        categoriaId,
        zonaId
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
    buscarPorNombre,
    bloquearZona,
    crear,
    actualizar,
    contarAsignaciones,
    buscarParticipacionPartidoParaActualizar,
    eliminar
};