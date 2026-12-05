import { api, ApiError } from './api';


/* ==================================================
   ALTO-SISTEMA
   HU-010 — GESTION DE ZONAS
   SERVICIO FRONTEND
   ================================================== */


/* CONSTANTES */

export const LIMITES_ZONA = Object.freeze({
    NOMBRE: 100,
    ID: 2147483647
});


/* NORMALIZACION DEL NOMBRE */

export function normalizarNombreZona(valor) {
    return String(valor ?? '')
        .normalize('NFC')
        .trim()
        .replace(/\s+/gu, ' ')
        .toUpperCase()
        .normalize('NFC');
}


export function contarCaracteresZona(valor) {
    return Array.from(
        String(valor ?? '')
    ).length;
}


/* VALIDACION DEL NOMBRE */

export function validarNombreZona(valor) {
    if (typeof valor !== 'string') {
        throw new ApiError(
            'El nombre de la zona es inválido.',
            400
        );
    }

    const nombre =
        normalizarNombreZona(valor);

    if (!nombre) {
        throw new ApiError(
            'Debés ingresar el nombre de la zona.',
            400
        );
    }

    if (
        contarCaracteresZona(nombre) >
        LIMITES_ZONA.NOMBRE
    ) {
        throw new ApiError(
            `El nombre de la zona no puede superar los ${LIMITES_ZONA.NOMBRE} caracteres.`,
            400
        );
    }

    return nombre;
}


/* VALIDACION DE IDENTIFICADORES */

export function validarIdZona(
    valor,
    campo = 'zona'
) {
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
        id > LIMITES_ZONA.ID
    ) {
        throw new ApiError(
            `El identificador de ${campo} es inválido.`,
            400
        );
    }

    return id;
}


/* CONTEXTO DEPORTIVO */

export function construirRutaZonas(contexto) {
    if (
        !contexto ||
        typeof contexto !== 'object' ||
        Array.isArray(contexto)
    ) {
        throw new ApiError(
            'Debés seleccionar un contexto deportivo completo.',
            400
        );
    }

    const torneoId = validarIdZona(
        contexto.torneoId,
        'torneo'
    );

    const edicionId = validarIdZona(
        contexto.edicionId,
        'edición'
    );

    const categoriaId = validarIdZona(
        contexto.categoriaId,
        'categoría'
    );

    return (
        `/torneos/${torneoId}` +

        `/ediciones/${edicionId}` +

        `/categorias/${categoriaId}/zonas`
    );
}


/* NORMALIZACION DE DATOS */

function normalizarDatosZona(datos) {
    if (
        !datos ||
        typeof datos !== 'object' ||
        Array.isArray(datos)
    ) {
        throw new ApiError(
            'Los datos de la zona son inválidos.',
            400
        );
    }

    for (const campo of Object.keys(datos)) {
        if (campo !== 'nombre') {
            throw new ApiError(
                `El campo ${campo} no está permitido.`,
                400
            );
        }
    }

    return {
        nombre: validarNombreZona(
            datos.nombre
        )
    };
}


/* ==================================================
   SERVICIO DE ZONAS
   ================================================== */

export const zonaService = {


    /* LISTAR ZONAS */

    async listar(
        contexto,
        opciones = {}
    ) {
        const ruta =
            construirRutaZonas(contexto);

        return api.get(
            ruta,
            opciones
        );
    },


    /* OBTENER ZONA INDIVIDUAL */

    async obtener(
        contexto,
        zonaId,
        opciones = {}
    ) {
        const ruta =
            construirRutaZonas(contexto);

        const id =
            validarIdZona(zonaId);

        const resultado = await api.get(
            `${ruta}/${id}`,
            opciones
        );

        return resultado.zona;
    },


    /* CREAR ZONA */

    async crear(
        contexto,
        datos,
        opciones = {}
    ) {
        const ruta =
            construirRutaZonas(contexto);

        const cuerpo =
            normalizarDatosZona(datos);

        return api.post(
            ruta,
            cuerpo,
            opciones
        );
    },


    /* MODIFICAR ZONA */

    async actualizar(
        contexto,
        zonaId,
        datos,
        opciones = {}
    ) {
        const ruta =
            construirRutaZonas(contexto);

        const id =
            validarIdZona(zonaId);

        const cuerpo =
            normalizarDatosZona(datos);

        return api.put(
            `${ruta}/${id}`,
            cuerpo,
            opciones
        );
    },


    /* ELIMINAR ZONA */

    async eliminar(
        contexto,
        zonaId,
        opciones = {}
    ) {
        const ruta =
            construirRutaZonas(contexto);

        const id =
            validarIdZona(zonaId);

        return api.delete(
            `${ruta}/${id}`,
            opciones
        );
    }

};