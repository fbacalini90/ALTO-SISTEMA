'use strict';

const jornadaService = require(
    '../services/jornada.service'
);

const {
    JornadaError
} = jornadaService;


/* ==================================================
   TRATAMIENTO DE ERRORES
   ================================================== */

function responderError(error, res, next) {
    if (error instanceof JornadaError) {
        return res.status(error.status).json({
            mensaje: error.message
        });
    }

    return next(error);
}


/* ==================================================
   LISTAR JORNADAS
   ================================================== */

async function listarJornadas(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId
        } = req.params;

        const resultado =
            await jornadaService.listarJornadas(
                torneoId,
                edicionId,
                categoriaId
            );

        return res.status(200).json(
            resultado
        );

    } catch (error) {
        return responderError(
            error,
            res,
            next
        );
    }
}


/* ==================================================
   OBTENER JORNADA INDIVIDUAL
   ================================================== */

async function obtenerJornada(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            jornadaId
        } = req.params;

        const jornada =
            await jornadaService.obtenerJornada(
                torneoId,
                edicionId,
                categoriaId,
                jornadaId
            );

        return res.status(200).json({
            jornada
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
   CREAR JORNADA
   ================================================== */

async function crearJornada(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId
        } = req.params;

        const jornada =
            await jornadaService.crearJornada(
                torneoId,
                edicionId,
                categoriaId,
                req.body
            );

        const ubicacion =
            `/api/torneos/${torneoId}` +
            `/ediciones/${edicionId}` +
            `/categorias/${categoriaId}` +
            `/jornadas/${jornada.id}`;

        return res
            .location(ubicacion)
            .status(201)
            .json({
                mensaje: 'Jornada creada correctamente.',
                jornada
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
   ACTUALIZAR JORNADA
   ================================================== */

async function actualizarJornada(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            jornadaId
        } = req.params;

        const jornada =
            await jornadaService.actualizarJornada(
                torneoId,
                edicionId,
                categoriaId,
                jornadaId,
                req.body
            );

        return res.status(200).json({
            mensaje: 'Jornada actualizada correctamente.',
            jornada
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
   ELIMINAR JORNADA
   ================================================== */

async function eliminarJornada(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            jornadaId
        } = req.params;

        await jornadaService.eliminarJornada(
            torneoId,
            edicionId,
            categoriaId,
            jornadaId
        );

        return res.status(200).json({
            mensaje: 'Jornada eliminada correctamente.'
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
    listarJornadas,
    obtenerJornada,
    crearJornada,
    actualizarJornada,
    eliminarJornada
};