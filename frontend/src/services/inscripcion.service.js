import { api, ApiError } from './api';

import {
    normalizarBusquedaEquipo,
    contarCaracteresEquipo,
    LIMITES_EQUIPO
} from './equipo.service';


/* ==================================================
   ALTO-SISTEMA
   HU-009 — EQUIPOS E INSCRIPCIONES
   SERVICIO FRONTEND DE INSCRIPCIONES DEPORTIVAS
   ================================================== */


/* CONSTANTES */

export const ESTADOS_INSCRIPCION = Object.freeze({
    INSCRIPTO: 'INSCRIPTO',
    RETIRADO: 'RETIRADO'
});


/* VALIDACION DE IDENTIFICADORES */

function validarId(valor, campo) {

    if (
        typeof valor !== 'number' &&
        typeof valor !== 'string'
    ) {

        throw new ApiError(
            `El identificador de ${campo} es inválido.`,
            400
        );

    }

    if (
        typeof valor === 'string' &&
        !/^\d+$/.test(valor)
    ) {

        throw new ApiError(
            `El identificador de ${campo} es inválido.`,
            400
        );

    }

    const id = Number(valor);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        id > 2147483647
    ) {

        throw new ApiError(
            `El identificador de ${campo} es inválido.`,
            400
        );

    }

    return id;

}


/* VALIDACION DEL CONTEXTO DEPORTIVO */

export function validarContextoInscripcion(contexto) {

    return {

        torneoId: validarId(
            contexto?.torneoId,
            'torneo'
        ),

        edicionId: validarId(
            contexto?.edicionId,
            'edición'
        ),

        categoriaId: validarId(
            contexto?.categoriaId,
            'categoría'
        )

    };

}


/* VALIDACION DE ESTADOS */

function validarEstado(valor) {

    if (typeof valor !== 'string') {

        throw new ApiError(
            'El estado de la inscripción es inválido.',
            400
        );

    }

    const estado = valor
        .trim()
        .toUpperCase();

    if (
        !Object.values(
            ESTADOS_INSCRIPCION
        ).includes(estado)
    ) {

        throw new ApiError(
            'El estado debe ser INSCRIPTO o RETIRADO.',
            400
        );

    }

    return estado;

}


/* CONSTRUCCION DE RUTAS */

function construirRutaBase(contexto) {

    const {
        torneoId,
        edicionId,
        categoriaId
    } = validarContextoInscripcion(
        contexto
    );

    return (
        `/torneos/${torneoId}` +
        `/ediciones/${edicionId}` +
        `/categorias/${categoriaId}` +
        '/inscripciones'
    );

}


function construirRutaInscripcion(
    contexto,
    inscripcionId
) {

    const ruta =
        construirRutaBase(contexto);

    const id =
        validarId(
            inscripcionId,
            'inscripción'
        );

    return `${ruta}/${id}`;

}


/* CONSTRUCCION DE FILTROS */

function construirConsulta(
    {
        busqueda = '',
        estado = null
    } = {},
    permitirEstado = true
) {

    const parametros =
        new URLSearchParams();

    const texto =
        normalizarBusquedaEquipo(busqueda);

    if (
        contarCaracteresEquipo(texto) >
        LIMITES_EQUIPO.BUSQUEDA
    ) {

        throw new ApiError(
            `La búsqueda no puede superar los ${LIMITES_EQUIPO.BUSQUEDA} caracteres.`,
            400
        );

    }

    if (texto) {

        parametros.set(
            'busqueda',
            texto
        );

    }

    if (
        permitirEstado &&
        estado !== null &&
        estado !== ''
    ) {

        parametros.set(
            'estado',
            validarEstado(estado)
        );

    }

    const consulta =
        parametros.toString();

    return consulta
        ? `?${consulta}`
        : '';

}


/* VALIDACION DE INSCRIPCIONES MULTIPLES */

function validarEquiposSeleccionados(equipoIds) {

    if (
        !Array.isArray(equipoIds) ||
        equipoIds.length === 0
    ) {

        throw new ApiError(
            'Debés seleccionar al menos un equipo.',
            400
        );

    }

    const ids = equipoIds.map(
        valor => validarId(
            valor,
            'equipo'
        )
    );

    const idsUnicos =
        new Set(ids);

    if (
        idsUnicos.size !== ids.length
    ) {

        throw new ApiError(
            'La selección contiene equipos repetidos.',
            400
        );

    }

    return ids.sort(
        (a, b) => a - b
    );

}


/* ==================================================
   SERVICIO DE INSCRIPCIONES
   ================================================== */

export const inscripcionService = Object.freeze({

    /* LISTAR INSCRIPCIONES */

    async listar(
        contexto,
        filtros = {},
        opciones = {}
    ) {

        const ruta =
            construirRutaBase(contexto);

        const consulta =
            construirConsulta(filtros);

        return api.get(

            `${ruta}${consulta}`,

            opciones

        );

    },


    /* LISTAR EQUIPOS DISPONIBLES */

    async listarDisponibles(
        contexto,
        filtros = {},
        opciones = {}
    ) {

        const ruta =
            construirRutaBase(contexto);

        const consulta =
            construirConsulta(
                filtros,
                false
            );

        return api.get(

            `${ruta}/disponibles${consulta}`,

            opciones

        );

    },


    /* OBTENER INSCRIPCION */

    async obtener(
        contexto,
        inscripcionId,
        opciones = {}
    ) {

        const respuesta =
            await api.get(

                construirRutaInscripcion(
                    contexto,
                    inscripcionId
                ),

                opciones

            );

        return respuesta.inscripcion;

    },


    /* INSCRIBIR UNO O VARIOS EQUIPOS */

    async crear(
        contexto,
        equipoIds,
        opciones = {}
    ) {

        const ruta =
            construirRutaBase(contexto);

        const ids =
            validarEquiposSeleccionados(
                equipoIds
            );

        return api.post(

            ruta,

            {
                equipo_ids: ids
            },

            opciones

        );

    },


    /* INSCRIPCION INDIVIDUAL */

    async inscribir(
        contexto,
        equipoId,
        opciones = {}
    ) {

        return inscripcionService.crear(

            contexto,

            [equipoId],

            opciones

        );

    },


    /* CAMBIAR ESTADO */

    async cambiarEstado(
        contexto,
        inscripcionId,
        estado,
        opciones = {}
    ) {

        const ruta =
            construirRutaInscripcion(
                contexto,
                inscripcionId
            );

        return api.patch(

            `${ruta}/estado`,

            {
                estado: validarEstado(estado)
            },

            opciones

        );

    },


    /* RETIRAR EQUIPO */

    async retirar(
        contexto,
        inscripcionId,
        opciones = {}
    ) {

        return inscripcionService.cambiarEstado(

            contexto,

            inscripcionId,

            ESTADOS_INSCRIPCION.RETIRADO,

            opciones

        );

    },


    /* REINCORPORAR EQUIPO */

    async reincorporar(
        contexto,
        inscripcionId,
        opciones = {}
    ) {

        return inscripcionService.cambiarEstado(

            contexto,

            inscripcionId,

            ESTADOS_INSCRIPCION.INSCRIPTO,

            opciones

        );

    },


    /* ELIMINAR INSCRIPCION */

    async eliminar(
        contexto,
        inscripcionId,
        opciones = {}
    ) {

        return api.delete(

            construirRutaInscripcion(
                contexto,
                inscripcionId
            ),

            opciones

        );

    }

});