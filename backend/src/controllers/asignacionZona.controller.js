'use strict';

const asignacionZonaService = require(
    '../services/asignacionZona.service'
);

const {
    AsignacionZonaError
} = asignacionZonaService;


/* ==================================================
   TRATAMIENTO DE ERRORES
   ================================================== */

function responderError(error, res, next) {
    if (error instanceof AsignacionZonaError) {
        return res.status(error.status).json({
            mensaje: error.message
        });
    }

    return next(error);
}


/* ==================================================
   LISTAR DISTRIBUCION COMPLETA
   ================================================== */

async function listarDistribucion(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId
        } = req.params;

        const resultado =
            await asignacionZonaService.listarDistribucion(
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
   LISTAR INTEGRANTES DE UNA ZONA
   ================================================== */

async function listarIntegrantesZona(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            zonaId
        } = req.params;

        const resultado =
            await asignacionZonaService.listarIntegrantesZona(
                torneoId,
                edicionId,
                categoriaId,
                zonaId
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
   ASIGNAR EQUIPOS A UNA ZONA
   ================================================== */

async function asignarEquipos(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            zonaId
        } = req.params;

        const resultado =
            await asignacionZonaService.asignarEquipos(
                torneoId,
                edicionId,
                categoriaId,
                zonaId,
                req.body
            );

        const mensaje = resultado.total === 1

            ? 'Equipo asignado correctamente.'

            : `${resultado.total} equipos asignados correctamente.`;

        const ubicacion =
            `/api/torneos/${torneoId}` +
            `/ediciones/${edicionId}` +
            `/categorias/${categoriaId}` +
            `/zonas/${zonaId}/equipos`;

        return res
            .location(ubicacion)
            .status(201)
            .json({
                mensaje,

                ...resultado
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
   TRASLADAR EQUIPO ENTRE ZONAS
   ================================================== */

async function trasladarEquipo(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            zonaId,
            equipoId
        } = req.params;

        const asignacion =
            await asignacionZonaService.trasladarEquipo(
                torneoId,
                edicionId,
                categoriaId,
                zonaId,
                equipoId,
                req.body
            );

        return res.status(200).json({
            mensaje: 'Equipo trasladado correctamente.',

            asignacion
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
   DESASIGNAR EQUIPO
   ================================================== */

async function desasignarEquipo(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            zonaId,
            equipoId
        } = req.params;

        const distribucion =
            await asignacionZonaService.desasignarEquipo(
                torneoId,
                edicionId,
                categoriaId,
                zonaId,
                equipoId
            );

        return res.status(200).json({
            mensaje: 'Equipo desasignado correctamente. Su inscripción deportiva se conserva.',

            distribucion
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
    listarDistribucion,
    listarIntegrantesZona,
    asignarEquipos,
    trasladarEquipo,
    desasignarEquipo
};