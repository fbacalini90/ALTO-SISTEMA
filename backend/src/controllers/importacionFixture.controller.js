'use strict';

const importacionFixtureService = require(
    '../services/importacionFixture.service'
);

const {
    ImportacionFixtureError
} = importacionFixtureService;


/* ==================================================
   TRATAMIENTO DE ERRORES
   ================================================== */

function responderError(error, res, next) {
    if (error instanceof ImportacionFixtureError) {
        const respuesta = {
            mensaje: error.message
        };

        if (error.detalle !== null) {
            respuesta.detalle = error.detalle;
        }

        return res
            .status(error.status)
            .json(respuesta);
    }

    return next(error);
}


/* ==================================================
   PREVISUALIZAR IMPORTACION
   ================================================== */

async function previsualizarImportacion(
    req,
    res,
    next
) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId
        } = req.params;

        const resultado =
            await importacionFixtureService.previsualizarImportacion(
                torneoId,
                edicionId,
                categoriaId,
                req.body
            );

        const mensaje = resultado.valida

            ? 'El fixture es válido y está listo para importar.'

            : 'El fixture contiene errores que deben corregirse antes de importar.';

        return res.status(200).json({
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
   CONFIRMAR IMPORTACION
   ================================================== */

async function confirmarImportacion(
    req,
    res,
    next
) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId
        } = req.params;

        const resultado =
            await importacionFixtureService.confirmarImportacion(
                torneoId,
                edicionId,
                categoriaId,
                req.body
            );

        const total =
            resultado.resumen.partidos_creados;

        const mensaje = total === 1

            ? 'Se importó correctamente un partido.'

            : `Se importaron correctamente ${total} partidos.`;

        return res.status(201).json({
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
   EXPORTACIONES
   ================================================== */

module.exports = {
    previsualizarImportacion,
    confirmarImportacion
};