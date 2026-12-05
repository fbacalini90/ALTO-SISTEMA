import { api, ApiError } from './api';

/* ==================================================
   ALTO-SISTEMA
   HU-011 — GESTION DE JORNADAS
   SERVICIO FRONTEND
   ================================================== */

export const LIMITES_JORNADA = Object.freeze({
    ID: 2147483647,
    NUMERO: 2147483647
});

function esEnteroPositivo(valor, maximo) {
    return (
        (typeof valor === 'number' ||
            (typeof valor === 'string' && /^\d+$/.test(valor))) &&
        Number.isSafeInteger(Number(valor)) &&
        Number(valor) > 0 &&
        Number(valor) <= maximo
    );
}

export function validarIdFixture(valor, campo = 'jornada') {
    if (!esEnteroPositivo(valor, LIMITES_JORNADA.ID)) {
        throw new ApiError(
            `El identificador de ${campo} es inválido.`,
            400
        );
    }

    return Number(valor);
}

export function validarNumeroJornada(valor) {
    if (!esEnteroPositivo(valor, LIMITES_JORNADA.NUMERO)) {
        throw new ApiError(
            'El número de jornada debe ser un entero positivo válido.',
            400
        );
    }

    return Number(valor);
}

/* CONTEXTO DEPORTIVO COMPARTIDO CON FIXTURE */

export function construirRutaContextoFixture(contexto) {
    if (!contexto || typeof contexto !== 'object' || Array.isArray(contexto)) {
        throw new ApiError(
            'Debés seleccionar un contexto deportivo completo.',
            400
        );
    }

    const torneoId = validarIdFixture(contexto.torneoId, 'torneo');
    const edicionId = validarIdFixture(contexto.edicionId, 'edición');
    const categoriaId = validarIdFixture(contexto.categoriaId, 'categoría');

    return `/torneos/${torneoId}/ediciones/${edicionId}/categorias/${categoriaId}`;
}

export function construirRutaJornadas(contexto) {
    return `${construirRutaContextoFixture(contexto)}/jornadas`;
}

function normalizarDatosJornada(datos) {
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
        throw new ApiError('Los datos de la jornada son inválidos.', 400);
    }

    for (const campo of Object.keys(datos)) {
        if (campo !== 'numero') {
            throw new ApiError(`El campo ${campo} no está permitido.`, 400);
        }
    }

    return { numero: validarNumeroJornada(datos.numero) };
}

/* ==================================================
   SERVICIO DE JORNADAS
   ================================================== */

export const jornadaService = {
    async listar(contexto, opciones = {}) {
        return api.get(construirRutaJornadas(contexto), opciones);
    },

    async obtener(contexto, jornadaId, opciones = {}) {
        const ruta = construirRutaJornadas(contexto);
        const id = validarIdFixture(jornadaId);
        const resultado = await api.get(`${ruta}/${id}`, opciones);

        return resultado.jornada;
    },

    async crear(contexto, datos, opciones = {}) {
        return api.post(
            construirRutaJornadas(contexto),
            normalizarDatosJornada(datos),
            opciones
        );
    },

    async actualizar(contexto, jornadaId, datos, opciones = {}) {
        const ruta = construirRutaJornadas(contexto);
        const id = validarIdFixture(jornadaId);

        return api.put(
            `${ruta}/${id}`,
            normalizarDatosJornada(datos),
            opciones
        );
    },

    async eliminar(contexto, jornadaId, opciones = {}) {
        const ruta = construirRutaJornadas(contexto);
        const id = validarIdFixture(jornadaId);

        return api.delete(`${ruta}/${id}`, opciones);
    }
};