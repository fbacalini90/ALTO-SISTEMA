'use strict';

const { pool } = require('../config/database');


/* CONFIGURACION DE NIVELES */

const NIVELES = Object.freeze({
    torneo: Object.freeze({
        tabla: 'identidad_visual_torneos',
        columnaId: 'torneo_id'
    }),

    edicion: Object.freeze({
        tabla: 'identidad_visual_ediciones',
        columnaId: 'edicion_id'
    }),

    categoria: Object.freeze({
        tabla: 'identidad_visual_categorias',
        columnaId: 'categoria_id'
    })
});


const CAMPOS_COLORES = Object.freeze([
    'color_principal',
    'color_secundario',
    'color_acento',
    'color_fondo',
    'color_texto'
]);


function obtenerConfiguracion(nivel) {

    if (!Object.hasOwn(NIVELES, nivel)) {
        throw new Error('Nivel de identidad visual inválido.');
    }

    return NIVELES[nivel];
}


/* TRANSACCIONES */

async function conTransaccion(operacion) {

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
                'Error al revertir la transacción de identidad visual:',
                errorRollback
            );

        }

        throw error;

    } finally {

        conexion.release();

    }
}


/* CONTEXTO JERARQUICO */

// Orden de consulta y bloqueo:
// TORNEO -> EDICION -> CATEGORIA.

async function consultarContexto(
    identificadores,
    conexion,
    bloquear
) {

    const {
        torneoId,
        edicionId = null,
        categoriaId = null
    } = identificadores;

    if (categoriaId !== null && edicionId === null) {
        throw new Error('Contexto jerárquico inválido.');
    }

    const clausulaBloqueo = bloquear
        ? 'FOR UPDATE'
        : '';


    /* TORNEO */

    const [torneos] = await conexion.execute(`
        SELECT id, nombre, estado
        FROM torneos
        WHERE id = ?
        ${clausulaBloqueo}
    `, [
        torneoId
    ]);

    const torneo = torneos[0];

    if (!torneo) {
        return null;
    }

    const contexto = {
        torneo_id: torneo.id,
        torneo_nombre: torneo.nombre,
        torneo_estado: torneo.estado,

        edicion_id: null,
        edicion_nombre: null,
        edicion_estado: null,

        categoria_id: null,
        categoria_nombre: null,
        categoria_estado: null
    };

    if (edicionId === null) {
        return contexto;
    }


    /* EDICION */

    const [ediciones] = await conexion.execute(`
        SELECT id, nombre, estado
        FROM ediciones
        WHERE torneo_id = ?
          AND id = ?
        ${clausulaBloqueo}
    `, [
        torneoId,
        edicionId
    ]);

    const edicion = ediciones[0];

    if (!edicion) {
        return null;
    }

    contexto.edicion_id = edicion.id;
    contexto.edicion_nombre = edicion.nombre;
    contexto.edicion_estado = edicion.estado;

    if (categoriaId === null) {
        return contexto;
    }


    /* CATEGORIA */

    const [categorias] = await conexion.execute(`
        SELECT id, nombre, estado
        FROM categorias
        WHERE edicion_id = ?
          AND id = ?
        ${clausulaBloqueo}
    `, [
        edicionId,
        categoriaId
    ]);

    const categoria = categorias[0];

    if (!categoria) {
        return null;
    }

    contexto.categoria_id = categoria.id;
    contexto.categoria_nombre = categoria.nombre;
    contexto.categoria_estado = categoria.estado;

    return contexto;
}


async function obtenerContexto(
    identificadores,
    conexion = pool
) {

    return consultarContexto(
        identificadores,
        conexion,
        false
    );
}


// Usar exclusivamente dentro de conTransaccion.

async function bloquearContexto(
    identificadores,
    conexion
) {

    return consultarContexto(
        identificadores,
        conexion,
        true
    );
}


/* METADATOS DE IDENTIDAD VISUAL */

// No recupera el contenido binario del logotipo.

async function obtenerIdentidad(
    nivel,
    id,
    conexion = pool
) {

    const {
        tabla,
        columnaId
    } = obtenerConfiguracion(nivel);

    const [filas] = await conexion.execute(`
        SELECT
            ${columnaId} AS entidad_id,
            color_principal,
            color_secundario,
            color_acento,
            color_fondo,
            color_texto,
            (logo_datos IS NOT NULL) AS tiene_logo,
            logo_mime,
            OCTET_LENGTH(logo_datos) AS logo_bytes,
            fecha_creacion,
            fecha_actualizacion
        FROM ${tabla}
        WHERE ${columnaId} = ?
        LIMIT 1
    `, [
        id
    ]);

    const identidad = filas[0];

    if (!identidad) {
        return null;
    }

    return {
        ...identidad,
        tiene_logo: Number(identidad.tiene_logo) === 1,
        logo_bytes: identidad.logo_bytes === null
            ? null
            : Number(identidad.logo_bytes)
    };
}


/* IDENTIDADES DE LA JERARQUIA */

// Recibe un contexto previamente validado.
// El servicio resolverá la herencia propiedad por propiedad.

async function obtenerIdentidades(
    contexto,
    conexion
) {

    const identidades = {
        torneo: null,
        edicion: null,
        categoria: null
    };

    identidades.torneo = await obtenerIdentidad(
        'torneo',
        contexto.torneo_id,
        conexion
    );

    if (contexto.edicion_id !== null) {

        identidades.edicion = await obtenerIdentidad(
            'edicion',
            contexto.edicion_id,
            conexion
        );
    }

    if (contexto.categoria_id !== null) {

        identidades.categoria = await obtenerIdentidad(
            'categoria',
            contexto.categoria_id,
            conexion
        );
    }

    return identidades;
}


/* ACTUALIZACION DE COLORES */

// El servicio debe validar los valores HEX
// y bloquear el contexto antes de escribir.
//
// Un valor NULL restablece la herencia.
// Los campos omitidos permanecen sin modificaciones.

async function actualizarColores(
    nivel,
    id,
    colores,
    conexion
) {

    const {
        tabla,
        columnaId
    } = obtenerConfiguracion(nivel);

    const camposRecibidos = Object.keys(colores);

    if (
        camposRecibidos.some(
            campo => !CAMPOS_COLORES.includes(campo)
        )
    ) {
        throw new Error('Propiedad cromática inválida.');
    }

    const campos = CAMPOS_COLORES.filter(
        campo => Object.hasOwn(colores, campo)
    );

    if (campos.length === 0) {
        return 0;
    }

    const valores = campos.map(
        campo => colores[campo]
    );

    const marcadores = campos.map(
        () => '?'
    ).join(', ');

    const actualizaciones = campos.map(
        campo => `${campo} = ?`
    ).join(', ');

    const [resultado] = await conexion.execute(`
        INSERT INTO ${tabla} (
            ${columnaId},
            ${campos.join(', ')}
        )
        VALUES (?, ${marcadores})
        ON DUPLICATE KEY UPDATE
            ${actualizaciones}
    `, [
        id,
        ...valores,
        ...valores
    ]);

    return resultado.affectedRows;
}


/* RECUPERACION DE LOGOTIPO PROPIO */

// Recupera el binario exclusivamente cuando se solicita.
// El servicio determinará el nivel de origen del logo.

async function obtenerLogo(
    nivel,
    id,
    conexion = pool
) {

    const {
        tabla,
        columnaId
    } = obtenerConfiguracion(nivel);

    const [filas] = await conexion.execute(`
        SELECT
            logo_datos AS datos,
            logo_mime AS mime
        FROM ${tabla}
        WHERE ${columnaId} = ?
          AND logo_datos IS NOT NULL
        LIMIT 1
    `, [
        id
    ]);

    return filas[0] ?? null;
}


/* ALMACENAMIENTO Y SUSTITUCION DE LOGOTIPO */

// El servicio debe validar el contenido real,
// formato, tamaño y dimensiones de la imagen.

async function guardarLogo(
    nivel,
    id,
    datos,
    mime,
    conexion
) {

    const {
        tabla,
        columnaId
    } = obtenerConfiguracion(nivel);

    const [resultado] = await conexion.execute(`
        INSERT INTO ${tabla} (
            ${columnaId},
            logo_datos,
            logo_mime
        )
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE
            logo_datos = ?,
            logo_mime = ?
    `, [
        id,
        datos,
        mime,
        datos,
        mime
    ]);

    return resultado.affectedRows;
}


/* ELIMINACION DE LOGOTIPO PROPIO */

// Conserva los colores personalizados.
// La identidad volverá a resolver el logo por herencia.

async function eliminarLogo(
    nivel,
    id,
    conexion
) {

    const {
        tabla,
        columnaId
    } = obtenerConfiguracion(nivel);

    const [resultado] = await conexion.execute(`
        UPDATE ${tabla}
        SET
            logo_datos = NULL,
            logo_mime = NULL
        WHERE ${columnaId} = ?
    `, [
        id
    ]);

    return resultado.affectedRows;
}


/* RESTABLECIMIENTO COMPLETO */

// Elimina únicamente la configuración visual propia.
// No elimina la entidad deportiva ni sus descendientes.

async function restablecerIdentidad(
    nivel,
    id,
    conexion
) {

    const {
        tabla,
        columnaId
    } = obtenerConfiguracion(nivel);

    const [resultado] = await conexion.execute(`
        DELETE FROM ${tabla}
        WHERE ${columnaId} = ?
    `, [
        id
    ]);

    return resultado.affectedRows;
}


/* EXPORTACIONES */

module.exports = {
    conTransaccion,
    obtenerContexto,
    bloquearContexto,
    obtenerIdentidad,
    obtenerIdentidades,
    actualizarColores,
    obtenerLogo,
    guardarLogo,
    eliminarLogo,
    restablecerIdentidad
};