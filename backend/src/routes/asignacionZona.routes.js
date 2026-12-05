'use strict';

const express = require('express');

const {
    requireAuth
} = require('../middlewares/auth');

const asignacionZonaController = require(
    '../controllers/asignacionZona.controller'
);


/* ==================================================
   CONFIGURACION DEL ROUTER
   ================================================== */

const router = express.Router({
    mergeParams: true
});


/* ==================================================
   PROTECCION DE RUTAS
   ================================================== */

router.use(requireAuth);


/* ==================================================
   CONSULTAR DISTRIBUCION COMPLETA
   ================================================== */

// Incluye zonas, inscripciones, asignaciones,
// equipos sin asignar e indicadores generales.

router.get(
    '/distribucion',
    asignacionZonaController.listarDistribucion
);


/* ==================================================
   CONSULTAR INTEGRANTES DE UNA ZONA
   ================================================== */

// Incluye equipos vigentes y retirados
// que conservan su asignación.

router.get(
    '/:zonaId/equipos',
    asignacionZonaController.listarIntegrantesZona
);


/* ==================================================
   ASIGNAR EQUIPOS
   ================================================== */

// Permite asignaciones individuales y múltiples
// dentro de una única transacción.

router.post(
    '/:zonaId/equipos',
    asignacionZonaController.asignarEquipos
);


/* ==================================================
   TRASLADAR EQUIPO
   ================================================== */

// La zona de origen se identifica en la URL.
// La zona de destino se recibe en el cuerpo
// de la solicitud.

router.patch(
    '/:zonaId/equipos/:equipoId/traslado',
    asignacionZonaController.trasladarEquipo
);


/* ==================================================
   DESASIGNAR EQUIPO
   ================================================== */

// Elimina solamente la asignación a la zona.
// Conserva la inscripción deportiva.

router.delete(
    '/:zonaId/equipos/:equipoId',
    asignacionZonaController.desasignarEquipo
);


/* ==================================================
   EXPORTACION
   ================================================== */

module.exports = router;