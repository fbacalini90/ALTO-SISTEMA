import { api, ApiError } from './api';

import {
    construirRutaContextoFixture,
    construirRutaJornadas,
    validarIdFixture
} from './jornada.service';

/* ==================================================
   ALTO-SISTEMA
   HU-011 — GESTION DE PARTIDOS
   SERVICIO FRONTEND
   ================================================== */

export const ESTADOS_PARTIDO = Object.freeze({
    NO_INICIADO: 'NO_INICIADO',
    EN_JUEGO: 'EN_JUEGO',
    FINALIZADO: 'FINALIZADO'
});

export const TIPOS_PARTIDO = Object.freeze({
    ZONAL: 'ZONAL',
    INTERZONAL: 'INTERZONAL'
});


/* CONSTRUCCION DE RUTAS */

export function construirRutaPartidos(contexto) {
    return `${construirRutaContextoFixture(contexto)}/partidos`;
}


export function construirRutaPartidosJornada(contexto, jornadaId) {
    const ruta = construirRutaJornadas(contexto);
    const id = validarIdFixture(jornadaId, 'jornada');

    return `${ruta}/${id}/partidos`;
}


function construirRutaPartido(contexto, jornadaId, partidoId) {
    const ruta = construirRutaPartidosJornada(contexto, jornadaId);
    const id = validarIdFixture(partidoId, 'partido');

    return `${ruta}/${id}`;
}


/* ==================================================
   VALIDACION DE ENFRENTAMIENTOS
   ================================================== */

export function normalizarDatosPartido(datos) {
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
        throw new ApiError('Los datos del partido son inválidos.', 400);
    }

    for (const campo of Object.keys(datos)) {
        if (!['equipo_local_id', 'equipo_visitante_id'].includes(campo)) {
            throw new ApiError(`El campo ${campo} no está permitido.`, 400);
        }
    }

    const local = validarIdFixture(
        datos.equipo_local_id,
        'equipo local'
    );

    const visitante = validarIdFixture(
        datos.equipo_visitante_id,
        'equipo visitante'
    );

    if (local === visitante) {
        throw new ApiError(
            'Un equipo no puede enfrentarse consigo mismo.',
            400
        );
    }

    return {
        equipo_local_id: local,
        equipo_visitante_id: visitante
    };
}


/* VALIDACION DE CARGA MULTIPLE */

export function normalizarDatosPartidos(datos) {
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
        throw new ApiError(
            'Los datos de los partidos son inválidos.',
            400
        );
    }

    for (const campo of Object.keys(datos)) {
        if (campo !== 'partidos') {
            throw new ApiError(
                `El campo ${campo} no está permitido.`,
                400
            );
        }
    }

    if (!Array.isArray(datos.partidos) || datos.partidos.length === 0) {
        throw new ApiError(
            'Debés proporcionar al menos un partido.',
            400
        );
    }

    const partidos = [];
    const utilizados = new Set();

    for (const [indice, datosPartido] of datos.partidos.entries()) {
        let partido;

        try {
            partido = normalizarDatosPartido(datosPartido);

        } catch (error) {
            if (error instanceof ApiError) {
                throw new ApiError(
                    `Partido ${indice + 1}: ${error.message}`,
                    error.status
                );
            }

            throw error;
        }

        for (const id of [
            partido.equipo_local_id,
            partido.equipo_visitante_id
        ]) {
            if (utilizados.has(id)) {
                throw new ApiError(
                    `El equipo con ID ${id} aparece más de una vez en la carga de esta jornada.`,
                    409
                );
            }

            utilizados.add(id);
        }

        partidos.push(partido);
    }

    return { partidos };
}


/* ==================================================
   SERVICIO DE PARTIDOS
   ================================================== */

export const partidoService = {


    /* LISTAR FIXTURE COMPLETO */

    async listar(contexto, opciones = {}) {
        return api.get(
            construirRutaPartidos(contexto),
            opciones
        );
    },


    /* LISTAR PARTIDOS DE UNA JORNADA */

    async listarPorJornada(contexto, jornadaId, opciones = {}) {
        return api.get(
            construirRutaPartidosJornada(contexto, jornadaId),
            opciones
        );
    },


    /* OBTENER PARTIDO INDIVIDUAL */

    async obtener(contexto, jornadaId, partidoId, opciones = {}) {
        const ruta = construirRutaPartido(
            contexto,
            jornadaId,
            partidoId
        );

        const resultado = await api.get(ruta, opciones);

        return resultado.partido;
    },


    /* CREAR PARTIDO INDIVIDUAL */

    async crear(contexto, jornadaId, datos, opciones = {}) {
        return api.post(
            construirRutaPartidosJornada(contexto, jornadaId),
            normalizarDatosPartido(datos),
            opciones
        );
    },


    /* CREAR PARTIDOS MULTIPLES */

    async crearMultiple(contexto, jornadaId, datos, opciones = {}) {
        const ruta = construirRutaPartidosJornada(
            contexto,
            jornadaId
        );

        return api.post(
            `${ruta}/multiple`,
            normalizarDatosPartidos(datos),
            opciones
        );
    },


    /* ACTUALIZAR PARTIDO */

    async actualizar(
        contexto,
        jornadaId,
        partidoId,
        datos,
        opciones = {}
    ) {
        return api.put(
            construirRutaPartido(contexto, jornadaId, partidoId),
            normalizarDatosPartido(datos),
            opciones
        );
    },


    /* ELIMINAR PARTIDO */

    async eliminar(
        contexto,
        jornadaId,
        partidoId,
        opciones = {}
    ) {
        return api.delete(
            construirRutaPartido(contexto, jornadaId, partidoId),
            opciones
        );
    }
};