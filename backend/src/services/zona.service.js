'use strict';

const zonaRepository = require(
    '../repositories/zona.repository'
);


/* ==================================================
   CONSTANTES
   ================================================== */

const LIMITES = Object.freeze({
    NOMBRE: 100,
    ID: 2147483647
});


/* ==================================================
   ERROR DE NEGOCIO
   ================================================== */

class ZonaError extends Error {
    constructor(mensaje, status = 400) {
        super(mensaje);

        this.name = 'ZonaError';
        this.status = status;
    }
}


/* ==================================================
   VALIDACIONES GENERALES
   ================================================== */

function validarId(valor, campo) {
    if (
        typeof valor !== 'number' &&
        typeof valor !== 'string'
    ) {
        throw new ZonaError(
            `El identificador de ${campo} es inválido.`
        );
    }

    if (
        typeof valor === 'string' &&
        !/^\d+$/.test(valor)
    ) {
        throw new ZonaError(
            `El identificador de ${campo} es inválido.`
        );
    }

    const id = Number(valor);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        id > LIMITES.ID
    ) {
        throw new ZonaError(
            `El identificador de ${campo} es inválido.`
        );
    }

    return id;
}


function validarObjeto(datos, camposPermitidos) {
    if (
        datos === null ||
        typeof datos !== 'object' ||
        Array.isArray(datos)
    ) {
        throw new ZonaError(
            'Los datos proporcionados son inválidos.'
        );
    }

    for (const campo of Object.keys(datos)) {
        if (!camposPermitidos.includes(campo)) {
            throw new ZonaError(
                `El campo ${campo} no está permitido.`
            );
        }
    }
}


/* ==================================================
   VALIDACION DEL CONTEXTO
   ================================================== */

function validarIdsContexto(
    torneoId,
    edicionId,
    categoriaId
) {
    return {
        torneoId: validarId(
            torneoId,
            'torneo'
        ),

        edicionId: validarId(
            edicionId,
            'edición'
        ),

        categoriaId: validarId(
            categoriaId,
            'categoría'
        )
    };
}


/* ==================================================
   NORMALIZACION DEL NOMBRE
   ================================================== */

function normalizarNombre(valor) {
    if (typeof valor !== 'string') {
        throw new ZonaError(
            'El nombre de la zona debe ser un texto.'
        );
    }

    const nombre = valor
        .normalize('NFC')
        .trim()
        .replace(/\s+/gu, ' ')
        .toUpperCase()
        .normalize('NFC');

    if (!nombre) {
        throw new ZonaError(
            'El nombre de la zona es obligatorio.'
        );
    }

    if (
        Array.from(nombre).length >
        LIMITES.NOMBRE
    ) {
        throw new ZonaError(
            `El nombre de la zona no puede superar los ${LIMITES.NOMBRE} caracteres.`
        );
    }

    return nombre;
}


function normalizarDatosZona(datos) {
    validarObjeto(datos, [
        'nombre'
    ]);

    return {
        nombre: normalizarNombre(
            datos.nombre
        )
    };
}


/* ==================================================
   TRATAMIENTO DE ERRORES DE PERSISTENCIA
   ================================================== */

function procesarErrorPersistencia(error) {
    if (error instanceof ZonaError) {
        throw error;
    }

    switch (error.code) {
        case 'ER_DUP_ENTRY':
            throw new ZonaError(
                'Ya existe una zona con ese nombre en esta categoría.',
                409
            );

        case 'ER_ROW_IS_REFERENCED':
        case 'ER_ROW_IS_REFERENCED_2':
            throw new ZonaError(
                'No se puede eliminar la zona porque tiene registros deportivos asociados.',
                409
            );

        case 'ER_NO_REFERENCED_ROW':
        case 'ER_NO_REFERENCED_ROW_2':
            throw new ZonaError(
                'El contexto deportivo ya no se encuentra disponible.',
                409
            );

        case 'ER_LOCK_DEADLOCK':
        case 'ER_LOCK_WAIT_TIMEOUT':
            throw new ZonaError(
                'La operación entró en conflicto con otra modificación. Intentá nuevamente.',
                409
            );

        default:
            throw error;
    }
}


/* ==================================================
   ESTADO DEL CONTEXTO DEPORTIVO
   ================================================== */

function contextoHabilitado(contexto) {
    return (
        contexto.torneo_estado === 'ACTIVO' &&

        ['PLANIFICADA', 'EN_CURSO'].includes(
            contexto.edicion_estado
        ) &&

        contexto.categoria_estado === 'ACTIVA'
    );
}


function validarContextoHabilitado(
    contexto,
    accion
) {
    if (contexto.torneo_estado !== 'ACTIVO') {
        throw new ZonaError(
            `No se puede ${accion} en un torneo archivado.`,
            409
        );
    }

    if (
        !['PLANIFICADA', 'EN_CURSO'].includes(
            contexto.edicion_estado
        )
    ) {
        throw new ZonaError(
            `No se puede ${accion} en una edición que no está habilitada.`,
            409
        );
    }

    if (contexto.categoria_estado !== 'ACTIVA') {
        throw new ZonaError(
            `No se puede ${accion} en una categoría archivada.`,
            409
        );
    }
}


/* ==================================================
   FORMATO DEL CONTEXTO DEPORTIVO
   ================================================== */

function formatearContexto(contexto) {
    return {
        torneo: {
            id: contexto.torneo_id,
            nombre: contexto.torneo_nombre,
            estado: contexto.torneo_estado
        },

        edicion: {
            id: contexto.edicion_id,
            torneo_id: contexto.torneo_id,
            nombre: contexto.edicion_nombre,
            estado: contexto.edicion_estado
        },

        categoria: {
            id: contexto.categoria_id,
            edicion_id: contexto.edicion_id,
            nombre: contexto.categoria_nombre,
            estado: contexto.categoria_estado
        },

        contexto_habilitado:
            contextoHabilitado(contexto)
    };
}


/* ==================================================
   OPERACIONES TRANSACCIONALES
   ================================================== */

async function operarEnContexto(
    ids,
    operacion,
    escritura = false
) {
    try {
        return await zonaRepository.conTransaccion(
            async (conexion) => {
                const contexto = escritura

                    ? await zonaRepository.bloquearContexto(
                        ids.torneoId,
                        ids.edicionId,
                        ids.categoriaId,
                        conexion
                    )

                    : await zonaRepository.obtenerContexto(
                        ids.torneoId,
                        ids.edicionId,
                        ids.categoriaId,
                        conexion
                    );

                if (!contexto) {
                    throw new ZonaError(
                        'La categoría no existe o no pertenece al contexto deportivo indicado.',
                        404
                    );
                }

                return await operacion(
                    conexion,
                    contexto
                );
            }
        );

    } catch (error) {
        procesarErrorPersistencia(error);
    }
}


/* ==================================================
   VALIDACION DE EXISTENCIA
   ================================================== */

async function buscarZona(
    categoriaId,
    zonaId,
    conexion,
    bloquear = false
) {
    const zona = bloquear

        ? await zonaRepository.bloquearZona(
            categoriaId,
            zonaId,
            conexion
        )

        : await zonaRepository.obtenerPorId(
            categoriaId,
            zonaId,
            conexion
        );

    if (!zona) {
        throw new ZonaError(
            'La zona no existe en la categoría indicada.',
            404
        );
    }

    return zona;
}


/* ==================================================
   VALIDACION DE NOMBRE UNICO
   ================================================== */

async function validarNombreDisponible(
    categoriaId,
    nombre,
    conexion,
    zonaIdExcluir = null
) {
    const existente =
        await zonaRepository.buscarPorNombre(
            categoriaId,
            nombre,
            conexion
        );

    if (
        existente &&
        existente.id !== zonaIdExcluir
    ) {
        throw new ZonaError(
            `Ya existe una zona denominada ${nombre} en esta categoría.`,
            409
        );
    }
}


/* ==================================================
   LISTAR ZONAS
   ================================================== */

async function listarZonas(
    torneoId,
    edicionId,
    categoriaId
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            const zonas =
                await zonaRepository.listar(
                    ids.categoriaId,
                    conexion
                );

            const indicadores =
                await zonaRepository.obtenerIndicadores(
                    ids.categoriaId,
                    conexion
                );

            return {
                ...formatearContexto(contexto),

                zonas,

                total: zonas.length,

                indicadores
            };
        }
    );
}


/* ==================================================
   OBTENER ZONA INDIVIDUAL
   ================================================== */

async function obtenerZona(
    torneoId,
    edicionId,
    categoriaId,
    zonaId
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const id = validarId(
        zonaId,
        'zona'
    );

    return operarEnContexto(
        ids,

        async (conexion) => {
            return buscarZona(
                ids.categoriaId,
                id,
                conexion
            );
        }
    );
}


/* ==================================================
   CREAR ZONA
   ================================================== */

async function crearZona(
    torneoId,
    edicionId,
    categoriaId,
    datos
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const {
        nombre
    } = normalizarDatosZona(datos);

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            validarContextoHabilitado(
                contexto,
                'crear zonas'
            );


            /* VALIDAR NOMBRE DISPONIBLE */

            await validarNombreDisponible(
                ids.categoriaId,
                nombre,
                conexion
            );


            /* CREAR ZONA */

            const zonaId =
                await zonaRepository.crear(
                    ids.categoriaId,
                    nombre,
                    conexion
                );


            /* RECUPERAR ZONA CREADA */

            return buscarZona(
                ids.categoriaId,
                zonaId,
                conexion
            );
        },

        true
    );
}


/* ==================================================
   ACTUALIZAR ZONA
   ================================================== */

async function actualizarZona(
    torneoId,
    edicionId,
    categoriaId,
    zonaId,
    datos
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const id = validarId(
        zonaId,
        'zona'
    );

    const {
        nombre
    } = normalizarDatosZona(datos);

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            validarContextoHabilitado(
                contexto,
                'modificar zonas'
            );


            /* BLOQUEAR ZONA EXISTENTE */

            const zona =
                await buscarZona(
                    ids.categoriaId,
                    id,
                    conexion,
                    true
                );


            /* EVITAR ESCRITURAS INNECESARIAS */

            if (zona.nombre === nombre) {
                return buscarZona(
                    ids.categoriaId,
                    id,
                    conexion
                );
            }


            /* VALIDAR NOMBRE DISPONIBLE */

            await validarNombreDisponible(
                ids.categoriaId,
                nombre,
                conexion,
                id
            );


            /* ACTUALIZAR DENOMINACION */

            const actualizadas =
                await zonaRepository.actualizar(
                    ids.categoriaId,
                    id,
                    nombre,
                    conexion
                );

            if (actualizadas === 0) {
                throw new ZonaError(
                    'No se pudo actualizar la zona. Intentá nuevamente.',
                    409
                );
            }


            /* RECUPERAR ZONA ACTUALIZADA */

            return buscarZona(
                ids.categoriaId,
                id,
                conexion
            );
        },

        true
    );
}


/* ==================================================
   ELIMINAR ZONA
   ================================================== */

async function eliminarZona(
    torneoId,
    edicionId,
    categoriaId,
    zonaId
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const id = validarId(
        zonaId,
        'zona'
    );

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            validarContextoHabilitado(
                contexto,
                'eliminar zonas'
            );


            /* BLOQUEAR ZONA EXISTENTE */

            const zona =
                await buscarZona(
                    ids.categoriaId,
                    id,
                    conexion,
                    true
                );


            /* VERIFICAR DEPENDENCIAS */

            const totalAsignaciones =
                await zonaRepository.contarAsignaciones(
                    ids.categoriaId,
                    id,
                    conexion
                );

            if (totalAsignaciones > 0) {
                const detalle = totalAsignaciones === 1

                    ? '1 equipo asignado'

                    : `${totalAsignaciones} equipos asignados`;

                throw new ZonaError(
                    `No se puede eliminar la zona ${zona.nombre} porque tiene ${detalle}.`,
                    409
                );
            }


            /* VERIFICAR PARTICIPACIONES EN PARTIDOS */

            const participacion =
                await zonaRepository.buscarParticipacionPartidoParaActualizar(
                    ids.categoriaId,
                    id,
                    conexion
                );

            if (participacion) {
                throw new ZonaError(
                    `No se puede eliminar la zona ${zona.nombre} porque tiene partidos asociados al fixture.`,
                    409
                );
            }


            /*
                HU-010 / HU-011:

                Las zonas solamente pueden eliminarse
                cuando no tienen asignaciones ni
                participaciones en partidos.

                Los equipos retirados conservan su
                asignación y también constituyen
                una dependencia deportiva.

                No se eliminan registros deportivos
                mediante cascada.
            */


            /* ELIMINAR ZONA VACIA */

            const eliminadas =
                await zonaRepository.eliminar(
                    ids.categoriaId,
                    id,
                    conexion
                );

            if (eliminadas === 0) {
                throw new ZonaError(
                    'La zona no existe en la categoría indicada.',
                    404
                );
            }
        },

        true
    );
}


/* ==================================================
   EXPORTACIONES
   ================================================== */

module.exports = {
    ZonaError,
    LIMITES,
    listarZonas,
    obtenerZona,
    crearZona,
    actualizarZona,
    eliminarZona
};