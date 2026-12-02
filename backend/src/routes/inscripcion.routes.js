'use strict';

const express = require('express');

const {
    requireAuth
} = require('../middlewares/auth');

const inscripcionController = require(
    '../controllers/inscripcion.controller'
);


/* CONFIGURACION DEL ROUTER */

const router = express.Router({
    mergeParams: true
});


/* PROTECCION DE RUTAS */

router.use(requireAuth);


/* LISTAR INSCRIPCIONES */

router.get(
    '/',
    inscripcionController.listarInscripciones
);


/* LISTAR EQUIPOS DISPONIBLES */

router.get(
    '/disponibles',
    inscripcionController.listarEquiposDisponibles
);


/* OBTENER INSCRIPCION */

router.get(
    '/:inscripcionId',
    inscripcionController.obtenerInscripcion
);


/* CREAR INSCRIPCIONES */

router.post(
    '/',
    inscripcionController.crearInscripciones
);


/* RETIRAR O REINCORPORAR EQUIPO */

router.patch(
    '/:inscripcionId/estado',
    inscripcionController.cambiarEstadoInscripcion
);


/* ELIMINAR INSCRIPCION */

router.delete(
    '/:inscripcionId',
    inscripcionController.eliminarInscripcion
);


/* EXPORTACION */

module.exports = router;