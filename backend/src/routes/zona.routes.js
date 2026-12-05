'use strict';

const express = require('express');

const {
    requireAuth
} = require('../middlewares/auth');

const zonaController = require(
    '../controllers/zona.controller'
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
   CONSULTAS
   ================================================== */

// Listar zonas e indicadores de la categoría.

router.get(
    '/',
    zonaController.listarZonas
);


// Obtener una zona individual.

router.get(
    '/:zonaId',
    zonaController.obtenerZona
);


/* ==================================================
   CREACION
   ================================================== */

// Crear una zona dentro de la categoría.

router.post(
    '/',
    zonaController.crearZona
);


/* ==================================================
   ACTUALIZACION
   ================================================== */

// Modificar la denominación de una zona.

router.put(
    '/:zonaId',
    zonaController.actualizarZona
);


/* ==================================================
   ELIMINACION
   ================================================== */

// Eliminar una zona sin dependencias deportivas.

router.delete(
    '/:zonaId',
    zonaController.eliminarZona
);


/* ==================================================
   EXPORTACION
   ================================================== */

module.exports = router;