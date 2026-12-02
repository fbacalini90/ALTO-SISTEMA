'use strict';

const inscripcionService = require(
    '../services/inscripcion.service'
);

const {
    InscripcionError
} = inscripcionService;


/* TRATAMIENTO DE ERRORES */

function responderError(res, error) {
    if (error instanceof InscripcionError) {
        return res.status(error.status).json({
            mensaje: error.message
        });
    }

    console.error(
        'Error en el controlador de inscripciones:',
        error
    );

    return res.status(500).json({
        mensaje: 'Ocurrió un error interno al gestionar las inscripciones deportivas.'
    });
}


/* LISTAR INSCRIPCIONES */

async function listarInscripciones(req, res) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId
        } = req.params;

        const resultado =
            await inscripcionService.listarInscripciones(
                torneoId,
                edicionId,
                categoriaId,
                req.query
            );

        return res.status(200).json(resultado);

    } catch (error) {
        return responderError(res, error);
    }
}


/* LISTAR EQUIPOS DISPONIBLES */

async function listarEquiposDisponibles(req, res) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId
        } = req.params;

        const resultado =
            await inscripcionService.listarEquiposDisponibles(
                torneoId,
                edicionId,
                categoriaId,
                req.query
            );

        return res.status(200).json(resultado);

    } catch (error) {
        return responderError(res, error);
    }
}


/* OBTENER INSCRIPCION */

async function obtenerInscripcion(req, res) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            inscripcionId
        } = req.params;

        const inscripcion =
            await inscripcionService.obtenerInscripcion(
                torneoId,
                edicionId,
                categoriaId,
                inscripcionId
            );

        return res.status(200).json({
            inscripcion
        });

    } catch (error) {
        return responderError(res, error);
    }
}


/* CREAR INSCRIPCIONES */

async function crearInscripciones(req, res) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId
        } = req.params;

        const resultado =
            await inscripcionService.crearInscripciones(
                torneoId,
                edicionId,
                categoriaId,
                req.body
            );

        const ubicacionBase =
            `/api/torneos/${Number(torneoId)}` +
            `/ediciones/${Number(edicionId)}` +
            `/categorias/${Number(categoriaId)}` +
            '/inscripciones';

        const ubicacion =
            resultado.total === 1

                ? `${ubicacionBase}/${resultado.inscripciones[0].id}`

                : ubicacionBase;

        const mensaje =
            resultado.total === 1

                ? 'Equipo inscripto correctamente.'

                : `${resultado.total} equipos inscriptos correctamente.`;

        return res
            .location(ubicacion)
            .status(201)
            .json({
                mensaje,
                ...resultado
            });

    } catch (error) {
        return responderError(res, error);
    }
}


/* RETIRAR O REINCORPORAR EQUIPO */

async function cambiarEstadoInscripcion(req, res) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            inscripcionId
        } = req.params;

        const inscripcion =
            await inscripcionService.cambiarEstadoInscripcion(
                torneoId,
                edicionId,
                categoriaId,
                inscripcionId,
                req.body
            );

        const mensaje =
            inscripcion.estado === 'INSCRIPTO'

                ? 'Equipo reincorporado correctamente.'

                : 'Equipo retirado correctamente.';

        return res.status(200).json({
            mensaje,
            inscripcion
        });

    } catch (error) {
        return responderError(res, error);
    }
}


/* ELIMINAR INSCRIPCION */

async function eliminarInscripcion(req, res) {
    try {
        const {
            torneoId,
            edicionId,
            categoriaId,
            inscripcionId
        } = req.params;

        await inscripcionService.eliminarInscripcion(
            torneoId,
            edicionId,
            categoriaId,
            inscripcionId
        );

        return res.status(200).json({
            mensaje: 'Inscripción eliminada correctamente.'
        });

    } catch (error) {
        return responderError(res, error);
    }
}


/* EXPORTACIONES */

module.exports = {
    listarInscripciones,
    listarEquiposDisponibles,
    obtenerInscripcion,
    crearInscripciones,
    cambiarEstadoInscripcion,
    eliminarInscripcion
};