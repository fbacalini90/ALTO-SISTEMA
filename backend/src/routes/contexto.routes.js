
'use strict';

const express = require('express');

const { requireAuth } = require(
    '../middlewares/auth'
);

const contextoController = require(
    '../controllers/contexto.controller'
);


/* ==================================================
   ALTO-SISTEMA
   HU-008 — CONTEXTO DEPORTIVO GLOBAL
   RUTAS
   ================================================== */

const router = express.Router();


/* PROTECCION DE AUTENTICACION */

router.use(requireAuth);


/* RECUPERAR CONTEXTO DEPORTIVO */

router.get(
    '/',
    contextoController.obtener
);


/* ACTUALIZAR CONTEXTO DEPORTIVO */

router.put(
    '/',
    contextoController.actualizar
);


/* LIMPIAR CONTEXTO DEPORTIVO */

router.delete(
    '/',
    contextoController.limpiar
);


/* EXPORTACIONES */

module.exports = router;
