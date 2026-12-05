'use strict';

const { pool } = require('../config/database');

const categoriaRepository = require(
    './categoria.repository'
);

const equipoRepository = require(
    './equipo.repository'
);


/* CONSTANTES */

const COLUMNAS_INSCRIPCION = `
    i.id,
    i.equipo_id,
    i.categoria_id,
    i.estado,
    i.fecha_creacion,
    i.fecha_actualizacion,
    e.nombre AS equipo_nombre,
    e.estado AS equipo_estado
`;


/* TRANSACCIONES */

async function conTransaccion(operacion) {
    return categoriaRepository.conTransaccion(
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


/* CONTEXTO JERARQUICO */

async function obtenerContexto(
    torneoId,
    edicionId,
    categoriaId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            t.id AS torneo_id,
            t.nombre AS torneo_nombre,
            t.estado AS torneo_estado,

            ed.id AS edicion_id,
            ed.nombre AS edicion_nombre,
            ed.estado AS edicion_estado,

            c.id AS categoria_id,
            c.nombre AS categoria_nombre,
            c.estado AS categoria_estado

        FROM torneos AS t

        INNER JOIN ediciones AS ed
            ON ed.torneo_id = t.id

        INNER JOIN categorias AS c
            ON c.edicion_id = ed.id

        WHERE t.id = ?
          AND ed.id = ?
          AND c.id = ?

        LIMIT 1
    `, [
        torneoId,
        edicionId,
        categoriaId
    ]);

    return filas[0] ?? null;
}


/* BLOQUEO DEL CONTEXTO JERARQUICO */

async function bloquearContexto(
    torneoId,
    edicionId,
    categoriaId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // Orden de bloqueo:
    // torneo -> edición -> categoría.

    const contexto =
        await categoriaRepository.bloquearContexto(
            torneoId,
            edicionId,
            conexion
        );

    if (!contexto) {
        return null;
    }

    const [categorias] = await conexion.execute(`
        SELECT
            id,
            nombre,
            estado

        FROM categorias

        WHERE edicion_id = ?
          AND id = ?

        FOR UPDATE
    `, [
        edicionId,
        categoriaId
    ]);

    const categoria = categorias[0];

    if (!categoria) {
        return null;
    }

    return {
        ...contexto,

        categoria_id: categoria.id,
        categoria_nombre: categoria.nombre,
        categoria_estado: categoria.estado
    };
}


/* BLOQUEO DE EQUIPOS */

async function bloquearEquipos(
    equipoIds,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // Orden ascendente para reducir interbloqueos.
    // El servicio debe validar los identificadores
    // antes de ejecutar esta operación.

    const idsOrdenados = [
        ...new Set(equipoIds)
    ].sort((a, b) => a - b);

    const equipos = [];

    for (const equipoId of idsOrdenados) {
        const equipo =
            await equipoRepository.buscarPorIdParaActualizar(
                equipoId,
                conexion
            );

        if (equipo) {
            equipos.push(equipo);
        }
    }

    return equipos;
}


/* BUSQUEDA DE TEXTO */

function construirPatronBusqueda(valor) {
    const texto = String(valor)
        .replace(
            /[!%_]/g,
            caracter => `!${caracter}`
        );

    return `%${texto}%`;
}


/* LISTAR INSCRIPCIONES */

async function listar(
    categoriaId,
    filtros = {},
    conexion = pool
) {
    const condiciones = [
        'i.categoria_id = ?'
    ];

    const parametros = [
        categoriaId
    ];


    /* BUSQUEDA POR NOMBRE */

    if (filtros.busqueda) {
        condiciones.push(`
            e.nombre COLLATE utf8mb4_unicode_ci
                LIKE (
                    CONVERT(? USING utf8mb4)
                    COLLATE utf8mb4_unicode_ci
                ) ESCAPE '!'
        `);

        parametros.push(
            construirPatronBusqueda(
                filtros.busqueda
            )
        );
    }


    /* FILTRO POR ESTADO */

    if (filtros.estado) {
        condiciones.push(
            'i.estado = ?'
        );

        parametros.push(
            filtros.estado
        );
    }


    /* CONSULTA PARAMETRIZADA */

    const [filas] = await conexion.execute(`
        SELECT ${COLUMNAS_INSCRIPCION}

        FROM inscripciones_equipos AS i

        INNER JOIN equipos AS e
            ON e.id = i.equipo_id

        WHERE ${condiciones.join(' AND ')}

        ORDER BY
            e.nombre ASC,
            i.id ASC
    `, parametros);

    return filas;
}


/* OBTENER INDICADORES */

async function obtenerIndicadores(
    categoriaId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT
            COUNT(*) AS total,

            COALESCE(
                SUM(estado = 'INSCRIPTO'),
                0
            ) AS inscriptos,

            COALESCE(
                SUM(estado = 'RETIRADO'),
                0
            ) AS retirados

        FROM inscripciones_equipos

        WHERE categoria_id = ?
    `, [
        categoriaId
    ]);

    const indicadores = filas[0];

    return {
        total: Number(indicadores.total),
        inscriptos: Number(indicadores.inscriptos),
        retirados: Number(indicadores.retirados)
    };
}


/* LISTAR EQUIPOS DISPONIBLES PARA INSCRIBIR */

async function listarDisponibles(
    categoriaId,
    filtros = {},
    conexion = pool
) {
    const condiciones = [
        "e.estado = 'ACTIVO'",

        `
            NOT EXISTS (
                SELECT 1

                FROM inscripciones_equipos AS i

                WHERE i.equipo_id = e.id
                  AND i.categoria_id = ?
            )
        `
    ];

    const parametros = [
        categoriaId
    ];


    /* BUSQUEDA POR NOMBRE */

    if (filtros.busqueda) {
        condiciones.push(`
            e.nombre COLLATE utf8mb4_unicode_ci
                LIKE (
                    CONVERT(? USING utf8mb4)
                    COLLATE utf8mb4_unicode_ci
                ) ESCAPE '!'
        `);

        parametros.push(
            construirPatronBusqueda(
                filtros.busqueda
            )
        );
    }


    const [filas] = await conexion.execute(`
        SELECT
            e.id,
            e.nombre,
            e.estado,
            e.fecha_creacion,
            e.fecha_actualizacion

        FROM equipos AS e

        WHERE ${condiciones.join(' AND ')}

        ORDER BY
            e.nombre ASC,
            e.id ASC
    `, parametros);

    return filas;
}


/* OBTENER INSCRIPCION POR ID */

async function obtenerPorId(
    categoriaId,
    inscripcionId,
    conexion = pool,
    bloquear = false
) {
    if (bloquear) {
        exigirConexionTransaccional(conexion);
    }

    // La variante con bloqueo debe ejecutarse
    // después de bloquear el contexto y el equipo.

    const clausulaBloqueo = bloquear
        ? 'FOR UPDATE'
        : '';

    const [filas] = await conexion.execute(`
        SELECT ${COLUMNAS_INSCRIPCION}

        FROM inscripciones_equipos AS i

        INNER JOIN equipos AS e
            ON e.id = i.equipo_id

        WHERE i.categoria_id = ?
          AND i.id = ?

        LIMIT 1

        ${clausulaBloqueo}
    `, [
        categoriaId,
        inscripcionId
    ]);

    return filas[0] ?? null;
}


/* BUSCAR INSCRIPCION POR EQUIPO */

async function buscarPorEquipo(
    categoriaId,
    equipoId,
    conexion = pool
) {
    const [filas] = await conexion.execute(`
        SELECT ${COLUMNAS_INSCRIPCION}

        FROM inscripciones_equipos AS i

        INNER JOIN equipos AS e
            ON e.id = i.equipo_id

        WHERE i.categoria_id = ?
          AND i.equipo_id = ?

        LIMIT 1
    `, [
        categoriaId,
        equipoId
    ]);

    return filas[0] ?? null;
}


/* BUSCAR Y BLOQUEAR INSCRIPCION POR EQUIPO */

async function buscarPorEquipoParaActualizar(
    categoriaId,
    equipoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    const [filas] = await conexion.execute(`
        SELECT
            id,
            equipo_id,
            categoria_id,
            estado,
            fecha_creacion,
            fecha_actualizacion

        FROM inscripciones_equipos

        WHERE categoria_id = ?
          AND equipo_id = ?

        FOR UPDATE
    `, [
        categoriaId,
        equipoId
    ]);

    return filas[0] ?? null;
}


/* BLOQUEAR INSCRIPCION */

async function bloquearInscripcion(
    categoriaId,
    inscripcionId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    const [filas] = await conexion.execute(`
        SELECT
            id,
            equipo_id,
            categoria_id,
            estado,
            fecha_creacion,
            fecha_actualizacion

        FROM inscripciones_equipos

        WHERE categoria_id = ?
          AND id = ?

        FOR UPDATE
    `, [
        categoriaId,
        inscripcionId
    ]);

    return filas[0] ?? null;
}


/* CREAR INSCRIPCION */

async function crear(
    categoriaId,
    equipoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    const [resultado] = await conexion.execute(`
        INSERT INTO inscripciones_equipos (
            categoria_id,
            equipo_id
        )
        VALUES (?, ?)
    `, [
        categoriaId,
        equipoId
    ]);

    return resultado.insertId;
}


/* RETIRAR O REINCORPORAR EQUIPO */

async function cambiarEstado(
    categoriaId,
    inscripcionId,
    estado,
    conexion
) {
    exigirConexionTransaccional(conexion);

    const [resultado] = await conexion.execute(`
        UPDATE inscripciones_equipos

        SET estado = ?

        WHERE categoria_id = ?
          AND id = ?
    `, [
        estado,
        categoriaId,
        inscripcionId
    ]);

    return resultado.affectedRows;
}

/* BUSCAR Y BLOQUEAR ASIGNACION A ZONA */

async function buscarAsignacionZonaParaActualizar(
    categoriaId,
    equipoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // Ejecutar después de bloquear el contexto,
    // el equipo y la inscripción correspondiente.

    const [filas] = await conexion.execute(`
        SELECT
            equipo_id,
            categoria_id,
            zona_id,
            fecha_creacion,
            fecha_actualizacion

        FROM asignaciones_zonas

        WHERE equipo_id = ?
          AND categoria_id = ?

        FOR UPDATE
    `, [
        equipoId,
        categoriaId
    ]);

    return filas[0] ?? null;
}

/* BUSCAR Y BLOQUEAR PARTICIPACION EN PARTIDO */

async function buscarParticipacionPartidoParaActualizar(
    categoriaId,
    equipoId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    // Ejecutar después de bloquear el contexto,
    // el equipo y la inscripción correspondiente.

    const [filas] = await conexion.execute(`
        SELECT
            partido_id,
            categoria_id,
            jornada_id,
            equipo_id,
            zona_id,
            condicion

        FROM participaciones_partidos

        WHERE equipo_id = ?
          AND categoria_id = ?

        LIMIT 1

        FOR UPDATE
    `, [
        equipoId,
        categoriaId
    ]);

    return filas[0] ?? null;
}

/* ELIMINAR INSCRIPCION */

async function eliminar(
    categoriaId,
    inscripcionId,
    conexion
) {
    exigirConexionTransaccional(conexion);

    const [resultado] = await conexion.execute(`
        DELETE FROM inscripciones_equipos

        WHERE categoria_id = ?
          AND id = ?
    `, [
        categoriaId,
        inscripcionId
    ]);

    return resultado.affectedRows;
}


/* EXPORTACIONES */

module.exports = {
    conTransaccion,
    obtenerContexto,
    bloquearContexto,
    bloquearEquipos,
    listar,
    obtenerIndicadores,
    listarDisponibles,
    obtenerPorId,
    buscarPorEquipo,
    buscarPorEquipoParaActualizar,
    bloquearInscripcion,
    crear,
    cambiarEstado,
    buscarAsignacionZonaParaActualizar,
    buscarParticipacionPartidoParaActualizar,
    eliminar
};