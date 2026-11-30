'use strict';

const express = require('express');

const {
    requireAuth
} = require('../middlewares/auth');

const identidadVisualController = require(
    '../controllers/identidadVisual.controller'
);

const {
    LIMITES_LOGO
} = require('../utils/logo.validator');


/* CONFIGURACION DEL ROUTER */

const router = express.Router({
    mergeParams: true
});

const MIME_ADMITIDOS = Object.freeze([
    'image/png',
    'image/jpeg',
    'image/webp'
]);


/* PROTECCION DE RUTAS */

router.use(requireAuth);


/* VALIDACION DE CABECERAS BINARIAS */

function validarCabecerasLogo(req, res, next) {

    const mime = (
        req.get('Content-Type') ?? ''
    ).split(';')[0].trim().toLowerCase();

    if (!MIME_ADMITIDOS.includes(mime)) {

        return res.status(415).json({
            mensaje: 'Solo se admiten imágenes PNG, JPEG y WEBP.'
        });
    }

    const codificacion = (
        req.get('Content-Encoding') ?? 'identity'
    ).trim().toLowerCase();

    if (codificacion !== 'identity') {

        return res.status(415).json({
            mensaje: 'No se admiten solicitudes binarias comprimidas.'
        });
    }

    return next();
}


/* PROCESAMIENTO BINARIO */

const recibirLogo = express.raw({
    type: () => true,
    limit: LIMITES_LOGO.BYTES,
    inflate: false
});


/* OBTENER IDENTIDAD VISUAL */

router.get(
    '/',
    identidadVisualController.obtenerIdentidad
);


/* ACTUALIZAR COLORES */

router.patch(
    '/colores',
    identidadVisualController.actualizarColores
);


/* OBTENER LOGOTIPO */

router.get(
    '/logo',
    identidadVisualController.obtenerLogo
);


/* CARGAR O SUSTITUIR LOGOTIPO */

router.put(
    '/logo',
    validarCabecerasLogo,
    recibirLogo,
    identidadVisualController.guardarLogo
);


/* ELIMINAR LOGOTIPO PROPIO */

router.delete(
    '/logo',
    identidadVisualController.eliminarLogo
);


/* RESTABLECER IDENTIDAD VISUAL */

router.delete(
    '/',
    identidadVisualController.restablecerIdentidad
);


/* MANEJO DE ERRORES DEL PROCESAMIENTO HTTP */

router.use((error, req, res, next) => {

    if (res.headersSent) {
        return next(error);
    }

    switch (error.type) {

        case 'entity.too.large':

            return res.status(413).json({
                mensaje: 'El logotipo no puede superar los 2 MiB.'
            });

        case 'encoding.unsupported':

            return res.status(415).json({
                mensaje: 'Codificación del archivo no admitida.'
            });

        case 'request.aborted':
        case 'request.size.invalid':

            return res.status(400).json({
                mensaje: 'La recepción del archivo fue incompleta o inválida.'
            });

        default:

            return next(error);
    }
});


/* EXPORTACION */

module.exports = router;