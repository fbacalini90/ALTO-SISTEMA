import { api, ApiError } from './api';


/* ==================================================
   ALTO-SISTEMA
   HU-009 — EQUIPOS
   SERVICIO FRONTEND DEL CATALOGO GLOBAL
   ================================================== */


/* CONFIGURACION */

const RUTA_EQUIPOS = '/equipos';


export const ESTADOS_EQUIPO = Object.freeze({
    ACTIVO: 'ACTIVO',
    ARCHIVADO: 'ARCHIVADO'
});


export const LIMITES_EQUIPO = Object.freeze({
    NOMBRE: 100,
    BUSQUEDA: 500
});


/* VALIDACION DE IDENTIFICADORES */

function validarId(valor) {

    const texto = String(valor ?? '');

    if (
        !/^\d+$/.test(texto) ||
        Number(texto) < 1 ||
        Number(texto) > 2147483647
    ) {

        throw new ApiError(
            'Identificador de equipo inválido.',
            400
        );

    }

    return String(Number(texto));

}


/* NORMALIZACION DEL NOMBRE */

export function normalizarNombreEquipo(valor) {

    return String(valor ?? '')
        .normalize('NFC')
        .trim()
        .replace(/\s+/gu, ' ')
        .toUpperCase()
        .normalize('NFC');

}


/* NORMALIZACION DE BUSQUEDA */

export function normalizarBusquedaEquipo(valor) {

    return String(valor ?? '')
        .normalize('NFC')
        .trim()
        .replace(/\s+/gu, ' ');

}


/* LONGITUD UNICODE */

export function contarCaracteresEquipo(valor) {

    return Array.from(
        String(valor ?? '')
    ).length;

}


/* VALIDACION DEL NOMBRE */

export function validarNombreEquipo(valor) {

    const nombre =
        normalizarNombreEquipo(valor);

    if (!nombre) {

        throw new ApiError(
            'Ingresá el nombre del equipo.',
            400
        );

    }

    if (
        contarCaracteresEquipo(nombre) >
        LIMITES_EQUIPO.NOMBRE
    ) {

        throw new ApiError(
            `El nombre no puede superar los ${LIMITES_EQUIPO.NOMBRE} caracteres.`,
            400
        );

    }

    return nombre;

}


/* VALIDACION DE ESTADOS */

function validarEstado(estado) {

    if (
        !Object.values(
            ESTADOS_EQUIPO
        ).includes(estado)
    ) {

        throw new ApiError(
            'Estado de equipo inválido.',
            400
        );

    }

    return estado;

}


/* CONSTRUCCION DE RUTAS */

function construirRutaEquipo(equipoId) {

    return `${RUTA_EQUIPOS}/${validarId(equipoId)}`;

}


/* CONSTRUCCION DE FILTROS */

function construirConsulta({
    busqueda = '',
    estado = null
} = {}) {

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


/* ==================================================
   SERVICIO DE EQUIPOS
   ================================================== */

export const equipoService = Object.freeze({

    /* LISTAR EQUIPOS */

    async listar(
        filtros = {},
        opciones = {}
    ) {

        const consulta =
            construirConsulta(filtros);

        return api.get(

            `${RUTA_EQUIPOS}${consulta}`,

            opciones

        );

    },


    /* OBTENER EQUIPO */

    async obtener(
        equipoId,
        opciones = {}
    ) {

        const respuesta =
            await api.get(

                construirRutaEquipo(equipoId),

                opciones

            );

        return respuesta.equipo;

    },


    /* CREAR EQUIPO */

    async crear(
        datos,
        opciones = {}
    ) {

        const nombre =
            validarNombreEquipo(
                datos?.nombre
            );

        return api.post(

            RUTA_EQUIPOS,

            {
                nombre
            },

            opciones

        );

    },


    /* ACTUALIZAR EQUIPO */

    async actualizar(
        equipoId,
        datos,
        opciones = {}
    ) {

        const nombre =
            validarNombreEquipo(
                datos?.nombre
            );

        return api.put(

            construirRutaEquipo(equipoId),

            {
                nombre
            },

            opciones

        );

    },


    /* CAMBIAR ESTADO */

    async cambiarEstado(
        equipoId,
        estado,
        opciones = {}
    ) {

        const ruta =
            construirRutaEquipo(equipoId);

        return api.patch(

            `${ruta}/estado`,

            {
                estado: validarEstado(estado)
            },

            opciones

        );

    },


    /* ARCHIVAR EQUIPO */

    async archivar(
        equipoId,
        opciones = {}
    ) {

        return equipoService.cambiarEstado(

            equipoId,

            ESTADOS_EQUIPO.ARCHIVADO,

            opciones

        );

    },


    /* REACTIVAR EQUIPO */

    async reactivar(
        equipoId,
        opciones = {}
    ) {

        return equipoService.cambiarEstado(

            equipoId,

            ESTADOS_EQUIPO.ACTIVO,

            opciones

        );

    },


    /* ELIMINAR EQUIPO */

    async eliminar(
        equipoId,
        opciones = {}
    ) {

        return api.delete(

            construirRutaEquipo(equipoId),

            opciones

        );

    }

});