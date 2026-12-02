
'use strict';

const contextoRepository = require(
    '../repositories/contexto.repository'
);


/* ==================================================
   ALTO-SISTEMA
   HU-008 — CONTEXTO DEPORTIVO GLOBAL
   SERVICIO
   ================================================== */


/* CONSTANTES */

const ID_MAXIMO = 2147483647;

const CAMPOS_SELECCION = Object.freeze([
    'torneoId',
    'edicionId',
    'categoriaId',
    'incluirHistoricos'
]);

const CONTEXTO_VACIO = Object.freeze({
    torneoId: null,
    edicionId: null,
    categoriaId: null,
    incluirHistoricos: false
});


/* ERRORES DEL SERVICIO */

class ContextoError extends Error {

    constructor(mensaje, status = 400) {

        super(mensaje);

        this.name = 'ContextoError';
        this.status = status;

    }

}


/* VALIDACION DE IDENTIFICADORES */

function esIdValido(valor) {

    return (
        Number.isSafeInteger(valor) &&
        valor > 0 &&
        valor <= ID_MAXIMO
    );

}


function validarId(valor, campo) {

    if (valor === null) {
        return null;
    }

    if (!esIdValido(valor)) {

        throw new ContextoError(
            `El campo ${campo} no es válido.`
        );

    }

    return valor;

}


/* VALIDACION DE SOLICITUDES */

function validarSeleccion(datos) {

    if (
        !datos ||
        typeof datos !== 'object' ||
        Array.isArray(datos)
    ) {

        throw new ContextoError(
            'La selección deportiva no es válida.'
        );

    }

    const campos = Object.keys(datos);

    const camposDesconocidos = campos.filter(
        campo => !CAMPOS_SELECCION.includes(campo)
    );

    if (camposDesconocidos.length > 0) {

        throw new ContextoError(
            'La solicitud contiene campos no permitidos.'
        );

    }

    for (const campo of CAMPOS_SELECCION) {

        if (!Object.hasOwn(datos, campo)) {

            throw new ContextoError(
                `Falta el campo ${campo}.`
            );

        }

    }

    const torneoId = validarId(
        datos.torneoId,
        'torneoId'
    );

    const edicionId = validarId(
        datos.edicionId,
        'edicionId'
    );

    const categoriaId = validarId(
        datos.categoriaId,
        'categoriaId'
    );

    if (
        typeof datos.incluirHistoricos !== 'boolean'
    ) {

        throw new ContextoError(
            'El filtro de históricos debe ser verdadero o falso.'
        );

    }

    if (edicionId !== null && torneoId === null) {

        throw new ContextoError(
            'Debés seleccionar un torneo antes de una edición.'
        );

    }

    if (categoriaId !== null && edicionId === null) {

        throw new ContextoError(
            'Debés seleccionar una edición antes de una categoría.'
        );

    }

    return {
        torneoId,
        edicionId,
        categoriaId,
        incluirHistoricos: datos.incluirHistoricos
    };

}


/* NORMALIZACION DE LA SESION EXISTENTE */

function normalizarSeleccionGuardada(datos) {

    const torneoId = esIdValido(datos?.torneoId)
        ? datos.torneoId
        : null;

    const edicionId =
        torneoId !== null &&
        esIdValido(datos?.edicionId)
            ? datos.edicionId
            : null;

    const categoriaId =
        edicionId !== null &&
        esIdValido(datos?.categoriaId)
            ? datos.categoriaId
            : null;

    return {
        torneoId,
        edicionId,
        categoriaId,
        incluirHistoricos:
            datos?.incluirHistoricos === true
    };

}


/* IDENTIFICACION DE ESTADOS HISTORICOS */

function esHistorico(entidad, nivel) {

    if (!entidad) {
        return false;
    }

    switch (nivel) {

        case 'torneo':

            return entidad.estado === 'ARCHIVADO';

        case 'edicion':

            return entidad.estado === 'FINALIZADA';

        case 'categoria':

            return entidad.estado === 'ARCHIVADA';

        default:

            return false;

    }

}


/* FILTRADO DEL CATALOGO */

function filtrarEntidades(
    entidades,
    nivel,
    incluirHistoricos
) {

    if (incluirHistoricos) {
        return entidades;
    }

    return entidades.filter(
        entidad => !esHistorico(entidad, nivel)
    );

}


/* BUSQUEDA DE ENTIDADES */

function buscarEntidad(entidades, id) {

    if (id === null) {
        return null;
    }

    return entidades.find(
        entidad => entidad.id === id
    ) ?? null;

}


/* RESOLUCION DEL CONTEXTO */

async function resolverContexto(
    seleccion,
    { estricto = false } = {}
) {

    const catalogo =
        await contextoRepository.obtenerCatalogo({
            torneoId: seleccion.torneoId,
            edicionId: seleccion.edicionId
        });


    /* VALIDACION DEL TORNEO */

    const torneo = buscarEntidad(
        catalogo.torneos,
        seleccion.torneoId
    );

    if (
        estricto &&
        seleccion.torneoId !== null &&
        !torneo
    ) {

        throw new ContextoError(
            'El torneo seleccionado ya no está disponible.',
            409
        );

    }


    /* VALIDACION DE LA EDICION */

    const edicion = torneo

        ? buscarEntidad(
            catalogo.ediciones,
            seleccion.edicionId
        )

        : null;

    if (
        estricto &&
        seleccion.edicionId !== null &&
        !edicion
    ) {

        throw new ContextoError(
            'La edición no existe o no pertenece al torneo seleccionado.',
            409
        );

    }


    /* VALIDACION DE LA CATEGORIA */

    const categoria = edicion

        ? buscarEntidad(
            catalogo.categorias,
            seleccion.categoriaId
        )

        : null;

    if (
        estricto &&
        seleccion.categoriaId !== null &&
        !categoria
    ) {

        throw new ContextoError(
            'La categoría no existe o no pertenece a la edición seleccionada.',
            409
        );

    }


    /* ESTADO HISTORICO DEL CONTEXTO */

    const historico = (
        esHistorico(torneo, 'torneo') ||
        esHistorico(edicion, 'edicion') ||
        esHistorico(categoria, 'categoria')
    );

    let incluirHistoricos =
        seleccion.incluirHistoricos;

    if (historico && !incluirHistoricos) {

        if (estricto) {

            throw new ContextoError(
                'No podés excluir los históricos mientras exista una competición histórica seleccionada.',
                409
            );

        }

        incluirHistoricos = true;

    }


    /* SELECCION VALIDADA */

    const seleccionValidada = {

        torneoId: torneo?.id ?? null,

        edicionId: edicion?.id ?? null,

        categoriaId: categoria?.id ?? null,

        incluirHistoricos

    };


    /* OPCIONES DISPONIBLES */

    const opciones = {

        torneos: filtrarEntidades(
            catalogo.torneos,
            'torneo',
            incluirHistoricos
        ),

        ediciones: torneo

            ? filtrarEntidades(
                catalogo.ediciones,
                'edicion',
                incluirHistoricos
            )

            : [],

        categorias: edicion

            ? filtrarEntidades(
                catalogo.categorias,
                'categoria',
                incluirHistoricos
            )

            : []

    };


    /* RESPUESTA CONSOLIDADA */

    return {

        seleccion: seleccionValidada,

        torneo,

        edicion,

        categoria,

        completo: Boolean(
            torneo &&
            edicion &&
            categoria
        ),

        historico,

        opciones

    };

}


/* RECUPERAR CONTEXTO DE LA SESION */

async function obtenerContexto(seleccionGuardada) {

    const seleccion =
        normalizarSeleccionGuardada(
            seleccionGuardada
        );

    return resolverContexto(seleccion);

}


/* ACTUALIZAR CONTEXTO */

async function actualizarContexto(datos) {

    const seleccion = validarSeleccion(datos);

    return resolverContexto(
        seleccion,
        {
            estricto: true
        }
    );

}


/* LIMPIAR CONTEXTO */

async function limpiarContexto() {

    return resolverContexto({
        ...CONTEXTO_VACIO
    });

}


/* EXPORTACIONES */

module.exports = {
    ContextoError,
    obtenerContexto,
    actualizarContexto,
    limpiarContexto
};
