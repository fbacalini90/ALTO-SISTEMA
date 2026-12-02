
'use strict';

const contextoService = require(
    '../services/contexto.service'
);

const { conBloqueoSesion } = require(
    '../utils/sesion.lock'
);


/* ==================================================
   ALTO-SISTEMA
   HU-008 — CONTEXTO DEPORTIVO GLOBAL
   CONTROLADOR
   ================================================== */


/* RECARGA DE LA SESION */

async function recargarSesion(req) {

    try {

        await new Promise((resolve, reject) => {

            req.session.reload(error => {

                if (error) {
                    reject(error);
                    return;
                }

                resolve();

            });

        });

    } catch (error) {

        if (
            error.message === 'failed to load session' ||
            error.code === 'ENOENT'
        ) {

            throw new contextoService.ContextoError(
                'La sesión ya no está disponible.',
                401
            );

        }

        throw error;

    }

    if (
        !req.session?.usuarioId ||
        req.session.usuarioId !== req.usuario?.id
    ) {

        throw new contextoService.ContextoError(
            'La sesión ya no es válida.',
            401
        );

    }

}


/* PERSISTENCIA DE LA SELECCION */

async function guardarSeleccion(req, seleccion) {

    req.session.contextoDeportivo = {

        torneoId: seleccion.torneoId,

        edicionId: seleccion.edicionId,

        categoriaId: seleccion.categoriaId,

        incluirHistoricos:
            seleccion.incluirHistoricos

    };

    req.session.touch();

    await new Promise((resolve, reject) => {

        req.session.save(error => {

            if (error) {
                reject(error);
                return;
            }

            resolve();

        });

    });

}


/* MANEJO DE ERRORES */

function responderError(req, res, error) {

    // Impide que express-session guarde
    // una copia obsoleta de la sesión.

    req.session = null;

    if (
        error instanceof contextoService.ContextoError
    ) {

        return res.status(error.status).json({
            mensaje: error.message
        });

    }

    console.error(
        'Error de contexto deportivo:',
        error.message
    );

    return res.status(500).json({
        mensaje:
            'No se pudo completar la operación de contexto deportivo.'
    });

}


/* EJECUCION PROTEGIDA */

async function ejecutarOperacion(
    req,
    res,
    operacion,
    mensaje = null
) {

    try {

        return await conBloqueoSesion(

            req.sessionID,

            async () => {

                try {

                    /* RECUPERAR LA SESION VIGENTE */

                    await recargarSesion(req);


                    /* RESOLVER EL CONTEXTO */

                    const contexto =
                        await operacion();


                    /* PERSISTIR ANTES DE LIBERAR */

                    await guardarSeleccion(
                        req,
                        contexto.seleccion
                    );


                    /* RESPUESTA */

                    if (mensaje) {

                        return res.json({
                            mensaje,
                            contexto
                        });

                    }

                    return res.json({
                        contexto
                    });

                } catch (error) {

                    return responderError(
                        req,
                        res,
                        error
                    );

                }

            }

        );

    } catch (error) {

        return responderError(
            req,
            res,
            error
        );

    }

}


/* RECUPERAR CONTEXTO */

async function obtener(req, res) {

    return ejecutarOperacion(

        req,

        res,

        () => contextoService.obtenerContexto(
            req.session.contextoDeportivo
        )

    );

}


/* ACTUALIZAR CONTEXTO */

async function actualizar(req, res) {

    return ejecutarOperacion(

        req,

        res,

        () => contextoService.actualizarContexto(
            req.body
        ),

        'Contexto deportivo actualizado correctamente.'

    );

}


/* LIMPIAR CONTEXTO */

async function limpiar(req, res) {

    return ejecutarOperacion(

        req,

        res,

        () => contextoService.limpiarContexto(),

        'Contexto deportivo restablecido correctamente.'

    );

}


/* EXPORTACIONES */

module.exports = {
    obtener,
    actualizar,
    limpiar
};
