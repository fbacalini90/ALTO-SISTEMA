'use strict';

const inscripcionRepository = require(
    '../repositories/inscripcion.repository'
);


/* CONSTANTES */

const ESTADOS = Object.freeze({
    INSCRIPTO: 'INSCRIPTO',
    RETIRADO: 'RETIRADO'
});

const LIMITES = Object.freeze({
    BUSQUEDA: 500,
    ID: 2147483647
});


/* ERROR DE NEGOCIO */

class InscripcionError extends Error {
    constructor(mensaje, status = 400) {
        super(mensaje);

        this.name = 'InscripcionError';
        this.status = status;
    }
}


/* VALIDACIONES GENERALES */

function validarId(valor, campo) {
    if (
        typeof valor !== 'number' &&
        typeof valor !== 'string'
    ) {
        throw new InscripcionError(
            `El identificador de ${campo} es inválido.`
        );
    }

    if (
        typeof valor === 'string' &&
        !/^\d+$/.test(valor)
    ) {
        throw new InscripcionError(
            `El identificador de ${campo} es inválido.`
        );
    }

    const id = Number(valor);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        id > LIMITES.ID
    ) {
        throw new InscripcionError(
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
        throw new InscripcionError(
            'Los datos proporcionados son inválidos.'
        );
    }

    for (const campo of Object.keys(datos)) {
        if (!camposPermitidos.includes(campo)) {
            throw new InscripcionError(
                `El campo ${campo} no está permitido.`
            );
        }
    }
}


function longitudTexto(valor) {
    return Array.from(valor).length;
}


/* VALIDACION DE IDENTIFICADORES DEL CONTEXTO */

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


/* NORMALIZACION DE ESTADO */

function normalizarEstado(valor) {
    if (typeof valor !== 'string') {
        throw new InscripcionError(
            'El estado de la inscripción es inválido.'
        );
    }

    const estado = valor.trim().toUpperCase();

    if (!Object.values(ESTADOS).includes(estado)) {
        throw new InscripcionError(
            'El estado debe ser INSCRIPTO o RETIRADO.'
        );
    }

    return estado;
}


/* NORMALIZACION DE BUSQUEDA */

function normalizarBusqueda(valor) {
    if (typeof valor !== 'string') {
        throw new InscripcionError(
            'La búsqueda debe ser un texto.'
        );
    }

    const busqueda = valor
        .normalize('NFC')
        .trim()
        .replace(/\s+/gu, ' ');

    if (
        longitudTexto(busqueda) >
        LIMITES.BUSQUEDA
    ) {
        throw new InscripcionError(
            `La búsqueda no puede superar los ${LIMITES.BUSQUEDA} caracteres.`
        );
    }

    return busqueda;
}


/* NORMALIZACION DE FILTROS */

function normalizarFiltros(
    filtros = {},
    permitirEstado = true
) {
    const camposPermitidos = permitirEstado
        ? ['busqueda', 'estado']
        : ['busqueda'];

    validarObjeto(
        filtros,
        camposPermitidos
    );

    const resultado = {};

    if (filtros.busqueda !== undefined) {
        const busqueda = normalizarBusqueda(
            filtros.busqueda
        );

        if (busqueda) {
            resultado.busqueda = busqueda;
        }
    }

    if (
        permitirEstado &&
        filtros.estado !== undefined
    ) {
        resultado.estado = normalizarEstado(
            filtros.estado
        );
    }

    return resultado;
}


/* VALIDACION DE INSCRIPCIONES MULTIPLES */

function normalizarDatosInscripcion(datos) {
    validarObjeto(datos, [
        'equipo_ids'
    ]);

    if (
        !Array.isArray(datos.equipo_ids) ||
        datos.equipo_ids.length === 0
    ) {
        throw new InscripcionError(
            'Debés seleccionar al menos un equipo.'
        );
    }

    const equipoIds = datos.equipo_ids.map(
        valor => validarId(
            valor,
            'equipo'
        )
    );

    const idsUnicos = new Set(equipoIds);

    if (idsUnicos.size !== equipoIds.length) {
        throw new InscripcionError(
            'La selección contiene equipos repetidos.'
        );
    }

    return [...idsUnicos].sort(
        (a, b) => a - b
    );
}


/* TRATAMIENTO DE ERRORES DE PERSISTENCIA */

function procesarErrorPersistencia(error) {
    if (error instanceof InscripcionError) {
        throw error;
    }

    switch (error.code) {
        case 'ER_DUP_ENTRY':
            throw new InscripcionError(
                'Uno o más equipos ya tienen una inscripción en esta categoría.',
                409
            );

        case 'ER_ROW_IS_REFERENCED':
        case 'ER_ROW_IS_REFERENCED_2':
            throw new InscripcionError(
                'No se puede eliminar la inscripción porque tiene registros deportivos asociados. Podés retirar al equipo.',
                409
            );

        case 'ER_NO_REFERENCED_ROW':
        case 'ER_NO_REFERENCED_ROW_2':
            throw new InscripcionError(
                'El equipo o el contexto deportivo ya no se encuentra disponible.',
                409
            );

        case 'ER_LOCK_DEADLOCK':
        case 'ER_LOCK_WAIT_TIMEOUT':
            throw new InscripcionError(
                'La operación entró en conflicto con otra modificación. Intentá nuevamente.',
                409
            );

        default:
            throw error;
    }
}


/* VALIDACION DEL CONTEXTO */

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
        throw new InscripcionError(
            `No se puede ${accion} en un torneo archivado.`,
            409
        );
    }

    if (
        !['PLANIFICADA', 'EN_CURSO'].includes(
            contexto.edicion_estado
        )
    ) {
        throw new InscripcionError(
            `No se puede ${accion} en una edición que no está habilitada.`,
            409
        );
    }

    if (contexto.categoria_estado !== 'ACTIVA') {
        throw new InscripcionError(
            `No se puede ${accion} en una categoría archivada.`,
            409
        );
    }
}


/* FORMATO DEL CONTEXTO DEPORTIVO */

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


/* OPERACIONES TRANSACCIONALES */

async function operarEnContexto(
    ids,
    operacion,
    escritura = false
) {
    try {
        return await inscripcionRepository.conTransaccion(
            async (conexion) => {
                const contexto = escritura

                    ? await inscripcionRepository.bloquearContexto(
                        ids.torneoId,
                        ids.edicionId,
                        ids.categoriaId,
                        conexion
                    )

                    : await inscripcionRepository.obtenerContexto(
                        ids.torneoId,
                        ids.edicionId,
                        ids.categoriaId,
                        conexion
                    );

                if (!contexto) {
                    throw new InscripcionError(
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


/* VALIDACION DE EXISTENCIA */

async function buscarInscripcion(
    categoriaId,
    inscripcionId,
    conexion,
    bloquear = false
) {
    const inscripcion =
        await inscripcionRepository.obtenerPorId(
            categoriaId,
            inscripcionId,
            conexion,
            bloquear
        );

    if (!inscripcion) {
        throw new InscripcionError(
            'La inscripción no existe en la categoría indicada.',
            404
        );
    }

    return inscripcion;
}


/* BLOQUEO COORDINADO DE INSCRIPCIONES */

async function bloquearInscripcionConEquipo(
    categoriaId,
    inscripcionId,
    conexion
) {
    // El contexto deportivo ya debe estar bloqueado.
    // Primero identificamos el equipo asociado.

    const inscripcionActual =
        await buscarInscripcion(
            categoriaId,
            inscripcionId,
            conexion
        );


    // Bloqueamos el equipo antes que la inscripción.

    const equipos =
        await inscripcionRepository.bloquearEquipos(
            [inscripcionActual.equipo_id],
            conexion
        );

    const equipo = equipos[0];

    if (!equipo) {
        throw new InscripcionError(
            'El equipo asociado ya no se encuentra disponible.',
            409
        );
    }


    // Bloqueamos la inscripción y obtenemos
    // su estado actual.

    const inscripcion =
        await inscripcionRepository.bloquearInscripcion(
            categoriaId,
            inscripcionId,
            conexion
        );

    if (!inscripcion) {
        throw new InscripcionError(
            'La inscripción no existe en la categoría indicada.',
            404
        );
    }

    if (inscripcion.equipo_id !== equipo.id) {
        throw new InscripcionError(
            'La inscripción fue modificada durante la operación. Intentá nuevamente.',
            409
        );
    }

    return {
        equipo,
        inscripcion
    };
}


/* LISTAR INSCRIPCIONES */

async function listarInscripciones(
    torneoId,
    edicionId,
    categoriaId,
    filtros = {}
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const filtrosNormalizados =
        normalizarFiltros(filtros);

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            const inscripciones =
                await inscripcionRepository.listar(
                    ids.categoriaId,
                    filtrosNormalizados,
                    conexion
                );

            const indicadores =
                await inscripcionRepository.obtenerIndicadores(
                    ids.categoriaId,
                    conexion
                );

            return {
                ...formatearContexto(contexto),

                inscripciones,

                total: inscripciones.length,

                indicadores
            };
        }
    );
}


/* LISTAR EQUIPOS DISPONIBLES */

async function listarEquiposDisponibles(
    torneoId,
    edicionId,
    categoriaId,
    filtros = {}
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const filtrosNormalizados =
        normalizarFiltros(
            filtros,
            false
        );

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            const equipos =
                contextoHabilitado(contexto)

                    ? await inscripcionRepository.listarDisponibles(
                        ids.categoriaId,
                        filtrosNormalizados,
                        conexion
                    )

                    : [];

            return {
                ...formatearContexto(contexto),

                equipos,

                total: equipos.length
            };
        }
    );
}


/* OBTENER INSCRIPCION */

async function obtenerInscripcion(
    torneoId,
    edicionId,
    categoriaId,
    inscripcionId
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const id = validarId(
        inscripcionId,
        'inscripción'
    );

    return operarEnContexto(
        ids,

        async (conexion) => {
            return buscarInscripcion(
                ids.categoriaId,
                id,
                conexion
            );
        }
    );
}


/* CREAR INSCRIPCIONES */

async function crearInscripciones(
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

    const equipoIds =
        normalizarDatosInscripcion(datos);

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            validarContextoHabilitado(
                contexto,
                'inscribir equipos'
            );


            /* BLOQUEAR TODOS LOS EQUIPOS */

            const equipos =
                await inscripcionRepository.bloquearEquipos(
                    equipoIds,
                    conexion
                );

            const equiposPorId = new Map(
                equipos.map(
                    equipo => [
                        equipo.id,
                        equipo
                    ]
                )
            );


            /* VALIDAR EXISTENCIA Y ESTADO */

            for (const equipoId of equipoIds) {
                const equipo =
                    equiposPorId.get(equipoId);

                if (!equipo) {
                    throw new InscripcionError(
                        `El equipo con ID ${equipoId} no existe.`,
                        404
                    );
                }

                if (equipo.estado !== 'ACTIVO') {
                    throw new InscripcionError(
                        `El equipo ${equipo.nombre} está archivado y no puede ser inscripto.`,
                        409
                    );
                }
            }


            /* VALIDAR TODAS LAS INSCRIPCIONES */

            for (const equipoId of equipoIds) {
                const existente =
                    await inscripcionRepository.buscarPorEquipoParaActualizar(
                        ids.categoriaId,
                        equipoId,
                        conexion
                    );

                if (!existente) {
                    continue;
                }

                const equipo =
                    equiposPorId.get(equipoId);

                if (
                    existente.estado ===
                    ESTADOS.RETIRADO
                ) {
                    throw new InscripcionError(
                        `El equipo ${equipo.nombre} tiene una inscripción retirada. Debés reincorporarlo.`,
                        409
                    );
                }

                throw new InscripcionError(
                    `El equipo ${equipo.nombre} ya está inscripto en esta categoría.`,
                    409
                );
            }


            /* CREAR TODAS LAS INSCRIPCIONES */

            const inscripcionIds = [];

            for (const equipoId of equipoIds) {
                const inscripcionId =
                    await inscripcionRepository.crear(
                        ids.categoriaId,
                        equipoId,
                        conexion
                    );

                inscripcionIds.push(
                    inscripcionId
                );
            }


            /* OBTENER INSCRIPCIONES CREADAS */

            const inscripciones = [];

            for (const inscripcionId of inscripcionIds) {
                const inscripcion =
                    await buscarInscripcion(
                        ids.categoriaId,
                        inscripcionId,
                        conexion,
                        true
                    );

                inscripciones.push(
                    inscripcion
                );
            }

            return {
                inscripciones,

                total: inscripciones.length
            };
        },

        true
    );
}


/* RETIRAR O REINCORPORAR EQUIPO */

async function cambiarEstadoInscripcion(
    torneoId,
    edicionId,
    categoriaId,
    inscripcionId,
    datos
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const id = validarId(
        inscripcionId,
        'inscripción'
    );

    validarObjeto(
        datos,
        ['estado']
    );

    const nuevoEstado = normalizarEstado(
        datos.estado
    );

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            const accion =
                nuevoEstado === ESTADOS.INSCRIPTO

                    ? 'reincorporar equipos'

                    : 'retirar equipos';

            validarContextoHabilitado(
                contexto,
                accion
            );

            const {
                equipo,
                inscripcion
            } =
                await bloquearInscripcionConEquipo(
                    ids.categoriaId,
                    id,
                    conexion
                );


            /* EVITAR ACTUALIZACIONES INNECESARIAS */

            if (
                inscripcion.estado === nuevoEstado
            ) {
                return buscarInscripcion(
                    ids.categoriaId,
                    id,
                    conexion,
                    true
                );
            }


            /* VALIDAR REINCORPORACION */

            if (
                nuevoEstado === ESTADOS.INSCRIPTO &&
                equipo.estado !== 'ACTIVO'
            ) {
                throw new InscripcionError(
                    `El equipo ${equipo.nombre} está archivado. Debés reactivarlo en el catálogo global antes de reincorporarlo.`,
                    409
                );
            }


            /* ACTUALIZAR ESTADO */

            await inscripcionRepository.cambiarEstado(
                ids.categoriaId,
                id,
                nuevoEstado,
                conexion
            );

            return buscarInscripcion(
                ids.categoriaId,
                id,
                conexion,
                true
            );
        },

        true
    );
}


/* ELIMINAR INSCRIPCION */

async function eliminarInscripcion(
    torneoId,
    edicionId,
    categoriaId,
    inscripcionId
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const id = validarId(
        inscripcionId,
        'inscripción'
    );

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            validarContextoHabilitado(
                contexto,
                'eliminar inscripciones'
            );

            const {
                equipo,
                inscripcion
            } =
                await bloquearInscripcionConEquipo(
                    ids.categoriaId,
                    id,
                    conexion
                );

            /* VALIDAR PARTICIPACIONES EN PARTIDOS */

            const participacion =
                await inscripcionRepository.buscarParticipacionPartidoParaActualizar(
                    ids.categoriaId,
                    inscripcion.equipo_id,
                    conexion
                );

            if (participacion) {
                throw new InscripcionError(
                    `No se puede eliminar la inscripción del equipo ${equipo.nombre} porque tiene partidos asociados al fixture. Podés retirar al equipo conservando su historial deportivo.`,
                    409
                );
            }

            /* VALIDAR ASIGNACION A ZONA */

            const asignacion =
                await inscripcionRepository.buscarAsignacionZonaParaActualizar(
                    ids.categoriaId,
                    inscripcion.equipo_id,
                    conexion
                );

            if (asignacion) {
                throw new InscripcionError(
                    `No se puede eliminar la inscripción del equipo ${equipo.nombre} porque está asignado a una zona. Debés desasignarlo previamente o retirar al equipo.`,
                    409
                );
            }


            /*
                HU-010 / HU-011:

                Las asignaciones a zonas y las
                participaciones en partidos se protegen
                mediante validaciones de negocio y
                claves foráneas restrictivas.

                Las futuras dependencias de resultados
                y estadísticas deberán conservar
                la integridad del historial deportivo.

                No se eliminan registros deportivos
                asociados mediante cascada.
            */

            const eliminadas =
                await inscripcionRepository.eliminar(
                    ids.categoriaId,
                    id,
                    conexion
                );

            if (eliminadas === 0) {
                throw new InscripcionError(
                    'La inscripción no existe en la categoría indicada.',
                    404
                );
            }
        },

        true
    );
}


/* EXPORTACIONES */

module.exports = {
    InscripcionError,
    ESTADOS,
    listarInscripciones,
    listarEquiposDisponibles,
    obtenerInscripcion,
    crearInscripciones,
    cambiarEstadoInscripcion,
    eliminarInscripcion
};