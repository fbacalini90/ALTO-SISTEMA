'use strict';

const service = require(
    '../services/identidadVisual.service'
);

const { IdentidadVisualError } = service;


/* CONTEXTO JERARQUICO */

function obtenerIdentificadores(req) {
    return {
        torneoId: req.params.torneoId,
        edicionId: req.params.edicionId,
        categoriaId: req.params.categoriaId
    };
}


/* MANEJO DE ERRORES */

function responderError(res, error) {

    if (error instanceof IdentidadVisualError) {
        return res.status(error.status).json({
            mensaje: error.message
        });
    }

    console.error(
        'Error de identidad visual:',
        error
    );

    return res.status(500).json({
        mensaje: 'Error interno de identidad visual.'
    });
}


/* CONSULTA DE IDENTIDAD */

async function obtenerIdentidad(req, res) {

    try {
        const identidad = await service.obtenerIdentidad(
            obtenerIdentificadores(req)
        );

        return res.status(200).json({
            identidad
        });

    } catch (error) {
        return responderError(res, error);
    }
}


/* ACTUALIZACION DE COLORES */

async function actualizarColores(req, res) {

    try {
        const identidad = await service.actualizarColores(
            obtenerIdentificadores(req),
            req.body
        );

        return res.status(200).json({
            mensaje: 'Colores actualizados correctamente.',
            identidad
        });

    } catch (error) {
        return responderError(res, error);
    }
}


/* CONSULTA DE LOGOTIPO */

async function obtenerLogo(req, res) {

    try {
        const modo = req.query.modo ?? 'efectivo';

        const logo = await service.obtenerLogo(
            obtenerIdentificadores(req),
            modo
        );

        res.status(200);

        res.set({
            'Content-Type': logo.mime,
            'Content-Length': String(logo.datos.length),
            'Content-Disposition': 'inline',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff'
        });

        return res.end(logo.datos);

    } catch (error) {
        return responderError(res, error);
    }
}


/* CARGA Y SUSTITUCION DE LOGOTIPO */

async function guardarLogo(req, res) {

    try {
        const mime = (
            req.get('Content-Type') ?? ''
        ).split(';')[0].trim().toLowerCase();

        const identidad = await service.guardarLogo(
            obtenerIdentificadores(req),
            req.body,
            mime
        );

        return res.status(200).json({
            mensaje: 'Logotipo guardado correctamente.',
            identidad
        });

    } catch (error) {
        return responderError(res, error);
    }
}


/* ELIMINACION DE LOGOTIPO PROPIO */

async function eliminarLogo(req, res) {

    try {
        const identidad = await service.eliminarLogo(
            obtenerIdentificadores(req)
        );

        return res.status(200).json({
            mensaje: 'Logotipo propio eliminado correctamente.',
            identidad
        });

    } catch (error) {
        return responderError(res, error);
    }
}


/* RESTABLECIMIENTO COMPLETO */

async function restablecerIdentidad(req, res) {

    try {
        const identidad = await service.restablecerIdentidad(
            obtenerIdentificadores(req)
        );

        return res.status(200).json({
            mensaje: 'Identidad visual restablecida correctamente.',
            identidad
        });

    } catch (error) {
        return responderError(res, error);
    }
}


/* EXPORTACIONES */

module.exports = {
    obtenerIdentidad,
    actualizarColores,
    obtenerLogo,
    guardarLogo,
    eliminarLogo,
    restablecerIdentidad
};