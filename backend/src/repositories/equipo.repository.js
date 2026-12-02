'use strict';

const { pool } = require('../config/database');

const CAMPOS_EQUIPO = `
    id,
    nombre,
    estado,
    fecha_creacion,
    fecha_actualizacion
`;


/* TRANSACCIONES */

async function ejecutarEnTransaccion(operacion) {
    const conexion = await pool.getConnection();

    try {
        await conexion.beginTransaction();

        const resultado = await operacion(conexion);

        await conexion.commit();

        return resultado;

    } catch (error) {
        try {
            await conexion.rollback();

        } catch (errorRollback) {
            console.error(
                'Error al revertir la transacción de equipos:',
                errorRollback.message
            );
        }

        throw error;

    } finally {
        conexion.release();
    }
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


/* LISTAR EQUIPOS */

async function listar(
    {
        busqueda = '',
        estado = null
    } = {},
    conexion = pool
) {
    const condiciones = [];
    const parametros = [];


    /* BUSQUEDA INSENSIBLE A MAYUSCULAS Y ACENTOS */

    if (busqueda) {
        const patron =
            construirPatronBusqueda(busqueda);

        condiciones.push(`
            nombre COLLATE utf8mb4_unicode_ci
                LIKE (
                    CONVERT(? USING utf8mb4)
                    COLLATE utf8mb4_unicode_ci
                ) ESCAPE '!'
        `);

        parametros.push(patron);
    }


    /* FILTRO POR ESTADO */

    if (estado) {
        condiciones.push('estado = ?');

        parametros.push(estado);
    }


    /* CONSULTA PARAMETRIZADA */

    const where = condiciones.length > 0
        ? `WHERE ${condiciones.join(' AND ')}`
        : '';

    const [filas] = await conexion.execute(
        `
            SELECT ${CAMPOS_EQUIPO}
            FROM equipos
            ${where}
            ORDER BY nombre ASC, id ASC
        `,
        parametros
    );

    return filas;
}


/* INDICADORES GENERALES */

async function obtenerIndicadores(conexion = pool) {
    const [filas] = await conexion.execute(`
        SELECT
            COUNT(*) AS total,

            COALESCE(
                SUM(
                    CASE
                        WHEN estado = 'ACTIVO'
                        THEN 1
                        ELSE 0
                    END
                ),
                0
            ) AS activos,

            COALESCE(
                SUM(
                    CASE
                        WHEN estado = 'ARCHIVADO'
                        THEN 1
                        ELSE 0
                    END
                ),
                0
            ) AS archivados

        FROM equipos
    `);

    const indicadores = filas[0];

    return {
        total: Number(indicadores.total),
        activos: Number(indicadores.activos),
        archivados: Number(indicadores.archivados)
    };
}


/* BUSCAR EQUIPO POR ID */

async function buscarPorId(
    id,
    conexion = pool
) {
    const [filas] = await conexion.execute(
        `
            SELECT ${CAMPOS_EQUIPO}
            FROM equipos
            WHERE id = ?
            LIMIT 1
        `,
        [id]
    );

    return filas[0] || null;
}


/* BUSCAR EQUIPO POR NOMBRE */

async function buscarPorNombre(
    nombre,
    conexion = pool
) {
    const [filas] = await conexion.execute(
        `
            SELECT ${CAMPOS_EQUIPO}
            FROM equipos
            WHERE nombre = ?
            LIMIT 1
        `,
        [nombre]
    );

    return filas[0] || null;
}


/* BLOQUEAR EQUIPO PARA ACTUALIZACION */

async function buscarPorIdParaActualizar(
    id,
    conexion
) {
    if (!conexion || conexion === pool) {
        throw new Error(
            'El bloqueo de equipos requiere una conexión transaccional.'
        );
    }

    const [filas] = await conexion.execute(
        `
            SELECT ${CAMPOS_EQUIPO}
            FROM equipos
            WHERE id = ?
            FOR UPDATE
        `,
        [id]
    );

    return filas[0] || null;
}


/* CREAR EQUIPO */

async function crear(
    { nombre },
    conexion = pool
) {
    const [resultado] = await conexion.execute(
        `
            INSERT INTO equipos (
                nombre
            )
            VALUES (?)
        `,
        [nombre]
    );

    return resultado.insertId;
}


/* ACTUALIZAR EQUIPO */

async function actualizar(
    id,
    { nombre },
    conexion = pool
) {
    const [resultado] = await conexion.execute(
        `
            UPDATE equipos
            SET nombre = ?
            WHERE id = ?
        `,
        [nombre, id]
    );

    return resultado.affectedRows;
}


/* ARCHIVAR O REACTIVAR EQUIPO */

async function actualizarEstado(
    id,
    estado,
    conexion = pool
) {
    const [resultado] = await conexion.execute(
        `
            UPDATE equipos
            SET estado = ?
            WHERE id = ?
        `,
        [estado, id]
    );

    return resultado.affectedRows;
}


/* CONTAR INSCRIPCIONES DEPORTIVAS */

async function contarInscripciones(
    equipoId,
    conexion = pool
) {
    const [filas] = await conexion.execute(
        `
            SELECT COUNT(*) AS total
            FROM inscripciones_equipos
            WHERE equipo_id = ?
        `,
        [equipoId]
    );

    return Number(filas[0].total);
}


/* ELIMINAR EQUIPO */

async function eliminar(
    id,
    conexion = pool
) {
    const [resultado] = await conexion.execute(
        `
            DELETE FROM equipos
            WHERE id = ?
        `,
        [id]
    );

    return resultado.affectedRows;
}


/* EXPORTACIONES */

module.exports = {
    ejecutarEnTransaccion,
    listar,
    obtenerIndicadores,
    buscarPorId,
    buscarPorNombre,
    buscarPorIdParaActualizar,
    crear,
    actualizar,
    actualizarEstado,
    contarInscripciones,
    eliminar
};