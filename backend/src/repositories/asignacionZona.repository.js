'use strict';

const { pool } = require('../config/database');

const zonaRepository = require(
    './zona.repository'
);

const inscripcionRepository = require(
    './inscripcion.repository'
);


/* ==================================================
   CONSTANTES
   ================================================== */

const COLUMNAS_DISTRIBUCION = `
    i.id AS inscripcion_id,

    i.equipo_id,
    i.categoria_id,
    i.estado AS inscripcion_estado,

    e.nombre AS equipo_nombre,
    e.estado AS equipo_estado,

    a.zona_id,
    z.nombre AS zona_nombre,

    a.fecha_creacion AS fecha_asignacion,

    a.fecha_actualizacion
        AS fecha_actualizacion_asignacion
`;


const RELACIONES_DISTRIBUCION = `
    FROM inscripciones_equipos AS i

    INNER JOIN equipos AS e
        ON e.id = i.equipo_id

    LEFT JOIN asignaciones_zonas AS a
        ON a.equipo_id = i.equipo_id
       AND a.categoria_id = i.categoria_id

    LEFT JOIN zonas AS z
        ON z.id = a.zona_id
       AND z.categoria_id = a.categoria_id
`;


/* ==================================================
   TRANSACCIONES
   ================================================== */

async function conTransaccion(operacion) {
    return zonaRepository.conTransaccion(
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
    return zonaRepository.obtenerContexto(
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

    return zonaRepository.bloquearContexto(
        torneoId,
        edicionId,
        categoriaId,
        conexion
    );
}


/* ==================================================
   LISTAR DISTRIBUCION COMPLETA
   ================================================== */

async function listarPorCategoria(
    categoriaId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_DISTRIBUCION}

        ${RELACIONES_DISTRIBUCION}

        WHERE i.categoria_id = ?

        ORDER BY
            e.nombre ASC,
            i.id ASC
    `, [
        categoriaId
    ]);

    return filas;
}


/* ==================================================
   LISTAR INTEGRANTES DE UNA ZONA
   ================================================== */

async function listarPorZona(
    categoriaId,
    zonaId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_DISTRIBUCION}

        ${RELACIONES_DISTRIBUCION}

        WHERE i.categoria_id = ?
          AND a.zona_id = ?

        ORDER BY
            e.nombre ASC,
            i.id ASC
    `, [
        categoriaId,
        zonaId
    ]);

    return filas;
}


/* ==================================================
   LISTAR EQUIPOS VIGENTES SIN ZONA
   ================================================== */

async function listarSinAsignar(
    categoriaId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_DISTRIBUCION}

        ${RELACIONES_DISTRIBUCION}

        WHERE i.categoria_id = ?

          AND i.estado = 'INSCRIPTO'

          AND a.zona_id IS NULL

        ORDER BY
            e.nombre ASC,
            i.id ASC
    `, [
        categoriaId
    ]);

    return filas;
}


/* ==================================================
   OBTENER DISTRIBUCION INDIVIDUAL
   ================================================== */

async function obtenerPorEquipo(
    categoriaId,
    equipoId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            ${COLUMNAS_DISTRIBUCION}

        ${RELACIONES_DISTRIBUCION}

        WHERE i.categoria_id = ?
          AND i.equipo_id = ?

        LIMIT 1
    `, [
        categoriaId,
        equipoId
    ]);

    return filas[0] ?? null;
}


/* ==================================================
   CONSULTAR ZONAS E INDICADORES
   ================================================== */

async function listarZonas(
    categoriaId,
    conexion = pool
) {
    return zonaRepository.listar(
        categoriaId,
        conexion
    );
}


async function obtenerZona(
    categoriaId,
    zonaId,
    conexion = pool
) {
    return zonaRepository.obtenerPorId(
        categoriaId,
        zonaId,
        conexion
    );
}


async function obtenerIndicadores(
    categoriaId,
    conexion = pool
) {
    return zonaRepository.obtenerIndicadores(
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

    // El contexto deportivo debe estar
    // bloqueado previamente.
    //
    // El repositorio de inscripciones
    // ordena los identificadores de forma ascendente.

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

    // Ejecutar después de bloquear el contexto
    // y los equipos correspondientes.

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

    // Orden ascendente para mantener
    // una secuencia de bloqueo determinista.

    const idsOrdenados = [
        ...new Set(zonaIds)
    ].sort((a, b) => a - b);

    const zonas = [];

    for (const zonaId of idsOrdenados) {
        const zona =
            await zonaRepository.bloquearZona(
                categoriaId,
                zonaId,
                conexion
            );

        if (zona) {
            zonas.push(zona);
        }
    }

    return zonas;
}


/* ==================================================
   BLOQUEAR ASIGNACION EXISTENTE
   ================================================== */

async function bloquearAsignacion(
    categoriaId,
    equipoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    return inscripcionRepository.buscarAsignacionZonaParaActualizar(
        categoriaId,
        equipoId,
        conexion
    );
}

/* ==================================================
   BUSCAR Y BLOQUEAR PARTICIPACION EN PARTIDO
   ================================================== */

async function buscarParticipacionPartidoParaActualizar(
    categoriaId,
    equipoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // Ejecutar después de bloquear el contexto, el equipo,
    // la inscripción, las zonas y la asignación existente.

    return inscripcionRepository.buscarParticipacionPartidoParaActualizar(
        categoriaId,
        equipoId,
        conexion
    );
}

/* ==================================================
   CREAR ASIGNACION
   ================================================== */

async function crear(
    categoriaId,
    equipoId,
    zonaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // El servicio debe validar previamente:
    //
    // - Contexto deportivo habilitado.
    // - Inscripción vigente.
    // - Zona perteneciente a la categoría.
    // - Ausencia de una asignación previa.
    //
    // MySQL garantiza la integridad referencial
    // y la unicidad de la asignación.

    const [resultado] = await conexion.execute(`
        INSERT INTO asignaciones_zonas (
            equipo_id,
            categoria_id,
            zona_id
        )

        VALUES (?, ?, ?)
    `, [
        equipoId,
        categoriaId,
        zonaId
    ]);

    return resultado.affectedRows;
}


/* ==================================================
   TRASLADAR EQUIPO ENTRE ZONAS
   ================================================== */

async function trasladar(
    categoriaId,
    equipoId,
    zonaOrigenId,
    zonaDestinoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // La zona de origen se incluye en el WHERE
    // para evitar modificar una asignación distinta
    // de la validada por el servicio.

    const [resultado] = await conexion.execute(`
        UPDATE asignaciones_zonas

        SET zona_id = ?

        WHERE equipo_id = ?
          AND categoria_id = ?
          AND zona_id = ?
    `, [
        zonaDestinoId,
        equipoId,
        categoriaId,
        zonaOrigenId
    ]);

    return resultado.affectedRows;
}


/* ==================================================
   DESASIGNAR EQUIPO
   ================================================== */

async function eliminar(
    categoriaId,
    equipoId,
    zonaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // Solo se elimina la relación con la zona.
    //
    // La inscripción deportiva y el equipo
    // del catálogo global permanecen intactos.

    const [resultado] = await conexion.execute(`
        DELETE FROM asignaciones_zonas

        WHERE equipo_id = ?
          AND categoria_id = ?
          AND zona_id = ?
    `, [
        equipoId,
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

    listarPorCategoria,
    listarPorZona,
    listarSinAsignar,
    obtenerPorEquipo,

    listarZonas,
    obtenerZona,
    obtenerIndicadores,

    bloquearEquipos,
    bloquearInscripcion,
    bloquearZonas,
    bloquearAsignacion,
    buscarParticipacionPartidoParaActualizar,

    crear,
    trasladar,
    eliminar
};