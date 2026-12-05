'use strict';

const express = require('express');

const partidoController = require(
    '../controllers/partido.controller'
);

const importacionFixtureController = require(
    '../controllers/importacionFixture.controller'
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
   LISTAR FIXTURE COMPLETO
   ================================================== */

router.get(
    '/partidos',
    partidoController.listarPartidos
);


/* ==================================================
   PREVISUALIZAR IMPORTACION DE FIXTURE
   ================================================== */

router.post(
    '/partidos/importacion/previsualizar',
    importacionFixtureController.previsualizarImportacion
);


/* ==================================================
   CONFIRMAR IMPORTACION DE FIXTURE
   ================================================== */

router.post(
    '/partidos/importacion/confirmar',
    importacionFixtureController.confirmarImportacion
);


/* ==================================================
   LISTAR PARTIDOS DE UNA JORNADA
   ================================================== */

router.get(
    '/jornadas/:jornadaId/partidos',
    partidoController.listarPartidosJornada
);


/* ==================================================
   OBTENER PARTIDO INDIVIDUAL
   ================================================== */

router.get(
    '/jornadas/:jornadaId/partidos/:partidoId',
    partidoController.obtenerPartido
);


/* ==================================================
   CREAR PARTIDO INDIVIDUAL
   ================================================== */

router.post(
    '/jornadas/:jornadaId/partidos',
    partidoController.crearPartido
);


/* ==================================================
   CREAR PARTIDOS MULTIPLES
   ================================================== */

router.post(
    '/jornadas/:jornadaId/partidos/multiple',
    partidoController.crearPartidos
);


/* ==================================================
   ACTUALIZAR PARTIDO
   ================================================== */

router.put(
    '/jornadas/:jornadaId/partidos/:partidoId',
    partidoController.actualizarPartido
);


/* ==================================================
   ELIMINAR PARTIDO
   ================================================== */

router.delete(
    '/jornadas/:jornadaId/partidos/:partidoId',
    partidoController.eliminarPartido
);


/* ==================================================
   EXPORTACION
   ================================================== */

module.exports = router;