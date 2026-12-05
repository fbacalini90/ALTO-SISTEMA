'use strict';

const express = require('express');

const jornadaController = require(
    '../controllers/jornada.controller'
);


/* ==================================================
   CONFIGURACION DEL ROUTER
   ================================================== */

const router = express.Router({
    mergeParams: true
});


/* ==================================================
   CONTROL DE CACHE
   ================================================== */

router.use((req, res, next) => {
    res.setHeader(
        'Cache-Control',
        'no-store'
    );

    next();
});


/* ==================================================
   LISTAR JORNADAS
   ================================================== */

router.get(
    '/',
    jornadaController.listarJornadas
);


/* ==================================================
   OBTENER JORNADA INDIVIDUAL
   ================================================== */

router.get(
    '/:jornadaId',
    jornadaController.obtenerJornada
);


/* ==================================================
   CREAR JORNADA
   ================================================== */

router.post(
    '/',
    jornadaController.crearJornada
);


/* ==================================================
   ACTUALIZAR JORNADA
   ================================================== */

router.put(
    '/:jornadaId',
    jornadaController.actualizarJornada
);


/* ==================================================
   ELIMINAR JORNADA
   ================================================== */

router.delete(
    '/:jornadaId',
    jornadaController.eliminarJornada
);


/* ==================================================
   EXPORTACION
   ================================================== */

module.exports = router;