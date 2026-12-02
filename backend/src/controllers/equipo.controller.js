'use strict';

const equipoService = require('../services/equipo.service');

const {
    EquipoError
} = equipoService;


/* TRATAMIENTO DE ERRORES */

function responderError(res, error) {
    if (error instanceof EquipoError) {
        return res.status(error.status).json({
            mensaje: error.message
        });
    }

    console.error(
        'Error en el controlador de equipos:',
        error
    );

    return res.status(500).json({
        mensaje: 'Ocurrió un error interno al gestionar los equipos.'
    });
}


/* LISTAR EQUIPOS */

async function listarEquipos(req, res) {
    try {
        const resultado =
            await equipoService.listarEquipos(
                req.query
            );

        return res.status(200).json(resultado);

    } catch (error) {
        return responderError(res, error);
    }
}


/* OBTENER EQUIPO */

async function obtenerEquipo(req, res) {
    try {
        const { equipoId } = req.params;

        const equipo =
            await equipoService.obtenerEquipo(
                equipoId
            );

        return res.status(200).json({
            equipo
        });

    } catch (error) {
        return responderError(res, error);
    }
}


/* CREAR EQUIPO */

async function crearEquipo(req, res) {
    try {
        const equipo =
            await equipoService.crearEquipo(
                req.body
            );

        const ubicacion =
            `/api/equipos/${equipo.id}`;

        return res
            .location(ubicacion)
            .status(201)
            .json({
                mensaje: 'Equipo creado correctamente.',
                equipo
            });

    } catch (error) {
        return responderError(res, error);
    }
}


/* ACTUALIZAR EQUIPO */

async function actualizarEquipo(req, res) {
    try {
        const { equipoId } = req.params;

        const equipo =
            await equipoService.actualizarEquipo(
                equipoId,
                req.body
            );

        return res.status(200).json({
            mensaje: 'Equipo actualizado correctamente.',
            equipo
        });

    } catch (error) {
        return responderError(res, error);
    }
}


/* ARCHIVAR O REACTIVAR EQUIPO */

async function cambiarEstadoEquipo(req, res) {
    try {
        const { equipoId } = req.params;

        const equipo =
            await equipoService.cambiarEstadoEquipo(
                equipoId,
                req.body
            );

        const mensaje =
            equipo.estado === 'ACTIVO'
                ? 'Equipo activado correctamente.'
                : 'Equipo archivado correctamente.';

        return res.status(200).json({
            mensaje,
            equipo
        });

    } catch (error) {
        return responderError(res, error);
    }
}


/* ELIMINAR EQUIPO */

async function eliminarEquipo(req, res) {
    try {
        const { equipoId } = req.params;

        await equipoService.eliminarEquipo(
            equipoId
        );

        return res.status(200).json({
            mensaje: 'Equipo eliminado correctamente.'
        });

    } catch (error) {
        return responderError(res, error);
    }
}


/* EXPORTACIONES */

module.exports = {
    listarEquipos,
    obtenerEquipo,
    crearEquipo,
    actualizarEquipo,
    cambiarEstadoEquipo,
    eliminarEquipo
};