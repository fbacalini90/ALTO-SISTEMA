
import { api } from './api';


/* ==================================================
   ALTO-SISTEMA
   HU-008 — CONTEXTO DEPORTIVO GLOBAL
   SERVICIO FRONTEND
   ================================================== */


/* RUTA DEL SERVICIO */

const RUTA_CONTEXTO = '/contexto';


/* SELECCION INICIAL */

export const CONTEXTO_VACIO = Object.freeze({

    torneoId: null,

    edicionId: null,

    categoriaId: null,

    incluirHistoricos: false

});


/* SERVICIO DE CONTEXTO DEPORTIVO */

export const contextoService = Object.freeze({

    /* RECUPERAR CONTEXTO */

    async obtener(opciones = {}) {

        const respuesta = await api.get(
            RUTA_CONTEXTO,
            opciones
        );

        return respuesta.contexto;

    },


    /* ACTUALIZAR SELECCION */

    async actualizar(seleccion, opciones = {}) {

        const respuesta = await api.put(

            RUTA_CONTEXTO,

            {

                torneoId: seleccion.torneoId,

                edicionId: seleccion.edicionId,

                categoriaId: seleccion.categoriaId,

                incluirHistoricos:
                    seleccion.incluirHistoricos

            },

            opciones

        );

        return respuesta.contexto;

    },


    /* LIMPIAR CONTEXTO */

    async limpiar(opciones = {}) {

        const respuesta = await api.delete(
            RUTA_CONTEXTO,
            opciones
        );

        return respuesta.contexto;

    }

});
