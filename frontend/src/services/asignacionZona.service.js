import { api, ApiError } from './api';

import {
    construirRutaZonas,
    validarIdZona
} from './zona.service';


/* ==================================================
   ALTO-SISTEMA
   HU-010 — ASIGNACIONES A ZONAS
   SERVICIO FRONTEND
   ================================================== */


/* CONSTANTES */

export const ESTADOS_PARTICIPACION_ZONA = Object.freeze({
    INSCRIPTO: 'INSCRIPTO',
    RETIRADO: 'RETIRADO'
});


/* ==================================================
   VALIDACION DE EQUIPOS SELECCIONADOS
   ================================================== */

export function validarSeleccionEquipos(equipoIds) {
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
        valor => validarIdZona(
            valor,
            'equipo'
        )
    );

    const idsUnicos = new Set(ids);

    if (idsUnicos.size !== ids.length) {
        throw new ApiError(
            'La selección contiene equipos repetidos.',
            400
        );
    }

    return [...idsUnicos].sort(
        (a, b) => a - b
    );
}


/* ==================================================
   NORMALIZACION DE BUSQUEDAS
   ================================================== */

export function normalizarBusquedaZona(valor) {
    return String(valor ?? '')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .trim()
        .replace(/\s+/gu, ' ')
        .toLocaleLowerCase('es-AR');
}


/* ==================================================
   ESTADO DE PARTICIPACION DEPORTIVA
   ================================================== */

export function esParticipanteVigente(registro) {
    return (
        registro?.inscripcion_estado ===
        ESTADOS_PARTICIPACION_ZONA.INSCRIPTO
    );
}


export function esParticipanteRetirado(registro) {
    return (
        registro?.inscripcion_estado ===
        ESTADOS_PARTICIPACION_ZONA.RETIRADO
    );
}


export function tieneZonaAsignada(registro) {
    return (
        registro?.zona_id !== null &&
        registro?.zona_id !== undefined
    );
}


/* ==================================================
   SERVICIO DE ASIGNACIONES
   ================================================== */

export const asignacionZonaService = {


    /* LISTAR DISTRIBUCION COMPLETA */

    async listarDistribucion(
        contexto,
        opciones = {}
    ) {
        const ruta =
            construirRutaZonas(contexto);

        return api.get(
            `${ruta}/distribucion`,
            opciones
        );
    },


    /* LISTAR INTEGRANTES DE UNA ZONA */

    async listarIntegrantes(
        contexto,
        zonaId,
        opciones = {}
    ) {
        const ruta =
            construirRutaZonas(contexto);

        const id =
            validarIdZona(zonaId);

        return api.get(
            `${ruta}/${id}/equipos`,
            opciones
        );
    },


    /* ASIGNAR UNO O VARIOS EQUIPOS */

    async asignar(
        contexto,
        zonaId,
        equipoIds,
        opciones = {}
    ) {
        const ruta =
            construirRutaZonas(contexto);

        const id =
            validarIdZona(zonaId);

        const ids =
            validarSeleccionEquipos(
                equipoIds
            );

        return api.post(
            `${ruta}/${id}/equipos`,

            {
                equipo_ids: ids
            },

            opciones
        );
    },


    /* ASIGNACION INDIVIDUAL */

    async asignarEquipo(
        contexto,
        zonaId,
        equipoId,
        opciones = {}
    ) {
        return asignacionZonaService.asignar(
            contexto,
            zonaId,
            [equipoId],
            opciones
        );
    },


    /* TRASLADAR EQUIPO ENTRE ZONAS */

    async trasladar(
        contexto,
        zonaOrigenId,
        equipoId,
        zonaDestinoId,
        opciones = {}
    ) {
        const ruta =
            construirRutaZonas(contexto);

        const origen = validarIdZona(
            zonaOrigenId,
            'zona de origen'
        );

        const destino = validarIdZona(
            zonaDestinoId,
            'zona de destino'
        );

        const equipo = validarIdZona(
            equipoId,
            'equipo'
        );

        if (origen === destino) {
            throw new ApiError(
                'La zona de origen y la zona de destino deben ser diferentes.',
                400
            );
        }

        return api.patch(
            `${ruta}/${origen}/equipos/${equipo}/traslado`,

            {
                zona_destino_id: destino
            },

            opciones
        );
    },


    /* DESASIGNAR EQUIPO */

    async desasignar(
        contexto,
        zonaId,
        equipoId,
        opciones = {}
    ) {
        const ruta =
            construirRutaZonas(contexto);

        const zona =
            validarIdZona(zonaId);

        const equipo = validarIdZona(
            equipoId,
            'equipo'
        );

        return api.delete(
            `${ruta}/${zona}/equipos/${equipo}`,
            opciones
        );
    }

};