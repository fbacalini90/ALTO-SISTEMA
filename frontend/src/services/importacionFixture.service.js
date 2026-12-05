import { api, ApiError } from './api';

import { construirRutaPartidos } from './partido.service';

import { LIMITES_FIXTURE_EXCEL } from '../utils/fixtureExcel';

/* ==================================================
   ALTO-SISTEMA
   HU-011 — IMPORTACION EXCEL DE FIXTURE
   SERVICIO FRONTEND
   ================================================== */

function construirRutaImportacion(contexto) {
    return `${construirRutaPartidos(contexto)}/importacion`;
}

function normalizarSolicitud(datos, confirmacion = false) {
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
        throw new ApiError('Los datos de importación son inválidos.', 400);
    }

    const camposPermitidos = confirmacion
        ? ['filas', 'huella']
        : ['filas'];

    for (const campo of Object.keys(datos)) {
        if (!camposPermitidos.includes(campo)) {
            throw new ApiError(`El campo ${campo} no está permitido.`, 400);
        }
    }

    if (!Array.isArray(datos.filas) || datos.filas.length === 0) {
        throw new ApiError('El archivo debe contener al menos un partido.', 400);
    }

    if (datos.filas.length > LIMITES_FIXTURE_EXCEL.FILAS) {
        throw new ApiError(
            `La importación no puede superar los ${LIMITES_FIXTURE_EXCEL.FILAS} partidos por operación.`,
            400
        );
    }

    // Se conservan las filas originales, incluso las inválidas.
    // El servidor devolverá los errores individuales de cada fila.
    const solicitud = { filas: datos.filas };

    if (confirmacion) {
        if (
            typeof datos.huella !== 'string' ||
            !/^[a-f0-9]{64}$/.test(datos.huella)
        ) {
            throw new ApiError(
                'Debés previsualizar el fixture antes de confirmar su importación.',
                400
            );
        }

        solicitud.huella = datos.huella;
    }

    return solicitud;
}

/* ==================================================
   SERVICIO DE IMPORTACION
   ================================================== */

export const importacionFixtureService = {

    async previsualizar(contexto, datos, opciones = {}) {
        return api.post(
            `${construirRutaImportacion(contexto)}/previsualizar`,
            normalizarSolicitud(datos),
            opciones
        );
    },

    async confirmar(contexto, datos, opciones = {}) {
        return api.post(
            `${construirRutaImportacion(contexto)}/confirmar`,
            normalizarSolicitud(datos, true),
            opciones
        );
    }
};