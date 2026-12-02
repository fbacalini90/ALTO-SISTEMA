'use strict';

const express = require('express');

const {
    requireAuth
} = require('../middlewares/auth');

const equipoController = require(
    '../controllers/equipo.controller'
);


/* CONFIGURACION DEL ROUTER */

const router = express.Router();


/* PROTECCION DE RUTAS */

router.use(requireAuth);


/* LISTAR EQUIPOS */

router.get(
    '/',
    equipoController.listarEquipos
);


/* OBTENER EQUIPO */

router.get(
    '/:equipoId',
    equipoController.obtenerEquipo
);


/* CREAR EQUIPO */

router.post(
    '/',
    equipoController.crearEquipo
);


/* ACTUALIZAR EQUIPO */

router.put(
    '/:equipoId',
    equipoController.actualizarEquipo
);


/* ARCHIVAR O REACTIVAR EQUIPO */

router.patch(
    '/:equipoId/estado',
    equipoController.cambiarEstadoEquipo
);


/* ELIMINAR EQUIPO */

router.delete(
    '/:equipoId',
    equipoController.eliminarEquipo
);


/* EXPORTACION */

module.exports = router;