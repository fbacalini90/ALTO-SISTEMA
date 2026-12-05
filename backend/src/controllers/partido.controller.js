'use strict';

const partidoService = require(
    '../services/partido.service'
);

const {
    PartidoError
} = partidoService;


/* ==================================================
   TRATAMIENTO DE ERRORES
   ================================================== */

function responderError(error, res, next) {
    if (error instanceof PartidoError) {
        return res.status(error.status).json({
            mensaje: error.message
        });
    }

    return next(error);
}


/* ==================================================
   LISTAR FIXTURE COMPLETO
   ================================================== */

async function listarPartidos(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId
        } = req.params;

        const resultado =
            await partidoService.listarPartidos(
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
   LISTAR PARTIDOS DE UNA JORNADA
   ================================================== */

async function listarPartidosJornada(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            jornadaId
        } = req.params;

        const resultado =
            await partidoService.listarPartidosJornada(
                torneoId,
                edicionId,
                categoriaId,
                jornadaId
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
   OBTENER PARTIDO INDIVIDUAL
   ================================================== */

async function obtenerPartido(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            jornadaId,
            partidoId
        } = req.params;

        const partido =
            await partidoService.obtenerPartido(
                torneoId,
                edicionId,
                categoriaId,
                jornadaId,
                partidoId
            );

        return res.status(200).json({
            partido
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
   CREAR PARTIDO INDIVIDUAL
   ================================================== */

async function crearPartido(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            jornadaId
        } = req.params;

        const partido =
            await partidoService.crearPartido(
                torneoId,
                edicionId,
                categoriaId,
                jornadaId,
                req.body
            );

        const ubicacion =
            `/api/torneos/${torneoId}` +
            `/ediciones/${edicionId}` +
            `/categorias/${categoriaId}` +
            `/jornadas/${jornadaId}` +
            `/partidos/${partido.id}`;

        return res
            .location(ubicacion)
            .status(201)
            .json({
                mensaje: 'Partido creado correctamente.',
                partido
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
   CREAR PARTIDOS MULTIPLES
   ================================================== */

async function crearPartidos(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            jornadaId
        } = req.params;

        const resultado =
            await partidoService.crearPartidos(
                torneoId,
                edicionId,
                categoriaId,
                jornadaId,
                req.body
            );

        const mensaje = resultado.total === 1

            ? 'Partido creado correctamente.'

            : `${resultado.total} partidos creados correctamente.`;

        return res.status(201).json({
            mensaje,

            partidos: resultado.partidos,

            total: resultado.total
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
   ACTUALIZAR PARTIDO
   ================================================== */

async function actualizarPartido(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            jornadaId,
            partidoId
        } = req.params;

        const partido =
            await partidoService.actualizarPartido(
                torneoId,
                edicionId,
                categoriaId,
                jornadaId,
                partidoId,
                req.body
            );

        return res.status(200).json({
            mensaje: 'Partido actualizado correctamente.',

            partido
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
   ELIMINAR PARTIDO
   ================================================== */

async function eliminarPartido(req, res, next) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            jornadaId,
            partidoId
        } = req.params;

        await partidoService.eliminarPartido(
            torneoId,
            edicionId,
            categoriaId,
            jornadaId,
            partidoId
        );

        return res.status(200).json({
            mensaje: 'Partido eliminado correctamente.'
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
    listarPartidos,
    listarPartidosJornada,
    obtenerPartido,

    crearPartido,
    crearPartidos,
    actualizarPartido,
    eliminarPartido
};