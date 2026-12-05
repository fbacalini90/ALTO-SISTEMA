'use strict';

const zonaService = require(
    '../services/zona.service'
);

const {
    ZonaError
} = zonaService;


/* ==================================================
   TRATAMIENTO DE ERRORES
   ================================================== */

function responderError(error, res, next) {
    if (error instanceof ZonaError) {
        return res.status(error.status).json({
            mensaje: error.message
        });
    }

    return next(error);
}


/* ==================================================
   LISTAR ZONAS
   ================================================== */

async function listarZonas(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId
        } = req.params;

        const resultado =
            await zonaService.listarZonas(
                torneoId,
                edicionId,
                categoriaId
            );

        return res.status(200).json(resultado);

    } catch (error) {
        return responderError(
            error,
            res,
            next
        );
    }
}


/* ==================================================
   OBTENER ZONA INDIVIDUAL
   ================================================== */

async function obtenerZona(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            zonaId
        } = req.params;

        const zona =
            await zonaService.obtenerZona(
                torneoId,
                edicionId,
                categoriaId,
                zonaId
            );

        return res.status(200).json({
            zona
        });

    } catch (error) {
        return responderError(
            error,
            res,
            next
        );
    }
}


/* ==================================================
   CREAR ZONA
   ================================================== */

async function crearZona(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId
        } = req.params;

        const zona =
            await zonaService.crearZona(
                torneoId,
                edicionId,
                categoriaId,
                req.body
            );

        const ubicacion =
            `/api/torneos/${torneoId}` +
            `/ediciones/${edicionId}` +
            `/categorias/${categoriaId}` +
            `/zonas/${zona.id}`;

        return res
            .location(ubicacion)
            .status(201)
            .json({
                mensaje: 'Zona creada correctamente.',
                zona
            });

    } catch (error) {
        return responderError(
            error,
            res,
            next
        );
    }
}


/* ==================================================
   ACTUALIZAR ZONA
   ================================================== */

async function actualizarZona(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            zonaId
        } = req.params;

        const zona =
            await zonaService.actualizarZona(
                torneoId,
                edicionId,
                categoriaId,
                zonaId,
                req.body
            );

        return res.status(200).json({
            mensaje: 'Zona actualizada correctamente.',
            zona
        });

    } catch (error) {
        return responderError(
            error,
            res,
            next
        );
    }
}


/* ==================================================
   ELIMINAR ZONA
   ================================================== */

async function eliminarZona(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            zonaId
        } = req.params;

        await zonaService.eliminarZona(
            torneoId,
            edicionId,
            categoriaId,
            zonaId
        );

        return res.status(200).json({
            mensaje: 'Zona eliminada correctamente.'
        });

    } catch (error) {
        return responderError(
            error,
            res,
            next
        );
    }
}


/* ==================================================
   EXPORTACIONES
   ================================================== */

module.exports = {
    listarZonas,
    obtenerZona,
    crearZona,
    actualizarZona,
    eliminarZona
};