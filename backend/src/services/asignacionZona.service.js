'use strict';

const asignacionZonaRepository = require(
    '../repositories/asignacionZona.repository'
);


/* ==================================================
   CONSTANTES
   ================================================== */

const LIMITES = Object.freeze({
    ID: 2147483647
});

const ESTADOS_INSCRIPCION = Object.freeze({
    INSCRIPTO: 'INSCRIPTO',
    RETIRADO: 'RETIRADO'
});


/* ==================================================
   ERROR DE NEGOCIO
   ================================================== */

class AsignacionZonaError extends Error {
    constructor(mensaje, status = 400) {
        super(mensaje);

        this.name = 'AsignacionZonaError';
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
        throw new AsignacionZonaError(
            `El identificador de ${campo} es inválido.`
        );
    }

    if (
        typeof valor === 'string' &&
        !/^\d+$/.test(valor)
    ) {
        throw new AsignacionZonaError(
            `El identificador de ${campo} es inválido.`
        );
    }

    const id = Number(valor);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        id > LIMITES.ID
    ) {
        throw new AsignacionZonaError(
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
        throw new AsignacionZonaError(
            'Los datos proporcionados son inválidos.'
        );
    }

    for (const campo of Object.keys(datos)) {
        if (!camposPermitidos.includes(campo)) {
            throw new AsignacionZonaError(
                `El campo ${campo} no está permitido.`
            );
        }
    }
}


/* ==================================================
   VALIDACION DEL CONTEXTO DEPORTIVO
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
   NORMALIZACION DE ASIGNACIONES MULTIPLES
   ================================================== */

function normalizarDatosAsignacion(datos) {
    validarObjeto(datos, [
        'equipo_ids'
    ]);

    if (
        !Array.isArray(datos.equipo_ids) ||
        datos.equipo_ids.length === 0
    ) {
        throw new AsignacionZonaError(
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
        throw new AsignacionZonaError(
            'La selección contiene equipos repetidos.'
        );
    }

    return [...idsUnicos].sort(
        (a, b) => a - b
    );
}


/* ==================================================
   NORMALIZACION DE TRASLADOS
   ================================================== */

function normalizarDatosTraslado(datos) {
    validarObjeto(datos, [
        'zona_destino_id'
    ]);

    return {
        zonaDestinoId: validarId(
            datos.zona_destino_id,
            'zona de destino'
        )
    };
}


/* ==================================================
   TRATAMIENTO DE ERRORES DE PERSISTENCIA
   ================================================== */

function procesarErrorPersistencia(error) {
    if (error instanceof AsignacionZonaError) {
        throw error;
    }

    switch (error.code) {
        case 'ER_DUP_ENTRY':
            throw new AsignacionZonaError(
                'Uno o más equipos ya tienen una zona asignada en esta categoría.',
                409
            );

        case 'ER_ROW_IS_REFERENCED':
        case 'ER_ROW_IS_REFERENCED_2':
            throw new AsignacionZonaError(
                'La asignación tiene registros deportivos asociados y no puede modificarse.',
                409
            );

        case 'ER_NO_REFERENCED_ROW':
        case 'ER_NO_REFERENCED_ROW_2':
            throw new AsignacionZonaError(
                'La zona o la inscripción deportiva ya no se encuentra disponible.',
                409
            );

        case 'ER_LOCK_DEADLOCK':
        case 'ER_LOCK_WAIT_TIMEOUT':
            throw new AsignacionZonaError(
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
        throw new AsignacionZonaError(
            `No se puede ${accion} en un torneo archivado.`,
            409
        );
    }

    if (
        !['PLANIFICADA', 'EN_CURSO'].includes(
            contexto.edicion_estado
        )
    ) {
        throw new AsignacionZonaError(
            `No se puede ${accion} en una edición que no está habilitada.`,
            409
        );
    }

    if (contexto.categoria_estado !== 'ACTIVA') {
        throw new AsignacionZonaError(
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
        return await asignacionZonaRepository.conTransaccion(
            async (conexion) => {
                const contexto = escritura

                    ? await asignacionZonaRepository.bloquearContexto(
                        ids.torneoId,
                        ids.edicionId,
                        ids.categoriaId,
                        conexion
                    )

                    : await asignacionZonaRepository.obtenerContexto(
                        ids.torneoId,
                        ids.edicionId,
                        ids.categoriaId,
                        conexion
                    );

                if (!contexto) {
                    throw new AsignacionZonaError(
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
   BUSCAR ZONA
   ================================================== */

async function buscarZona(
    categoriaId,
    zonaId,
    conexion
) {
    const zona =
        await asignacionZonaRepository.obtenerZona(
            categoriaId,
            zonaId,
            conexion
        );

    if (!zona) {
        throw new AsignacionZonaError(
            'La zona no existe en la categoría indicada.',
            404
        );
    }

    return zona;
}


/* ==================================================
   BLOQUEAR EQUIPOS E INSCRIPCIONES
   ================================================== */

async function bloquearParticipantes(
    categoriaId,
    equipoIds,
    conexion
) {
    const idsOrdenados = [
        ...new Set(equipoIds)
    ].sort((a, b) => a - b);


    /* BLOQUEAR TODOS LOS EQUIPOS */

    const equipos =
        await asignacionZonaRepository.bloquearEquipos(
            idsOrdenados,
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


    /* VALIDAR EXISTENCIA DE LOS EQUIPOS */

    for (const equipoId of idsOrdenados) {
        if (!equiposPorId.has(equipoId)) {
            throw new AsignacionZonaError(
                `El equipo con ID ${equipoId} no existe.`,
                404
            );
        }
    }


    /* BLOQUEAR Y VALIDAR INSCRIPCIONES */

    const participantes = new Map();

    for (const equipoId of idsOrdenados) {
        const equipo =
            equiposPorId.get(equipoId);

        const inscripcion =
            await asignacionZonaRepository.bloquearInscripcion(
                categoriaId,
                equipoId,
                conexion
            );

        if (!inscripcion) {
            throw new AsignacionZonaError(
                `El equipo ${equipo.nombre} no está inscripto en esta categoría.`,
                409
            );
        }

        if (
            inscripcion.estado !==
            ESTADOS_INSCRIPCION.INSCRIPTO
        ) {
            throw new AsignacionZonaError(
                `El equipo ${equipo.nombre} está retirado. Debés reincorporarlo antes de modificar su asignación.`,
                409
            );
        }

        /*
            El estado de la inscripción determina
            la participación deportiva.

            Un equipo archivado globalmente puede
            conservar una inscripción vigente.
        */

        participantes.set(
            equipoId,
            {
                equipo,
                inscripcion
            }
        );
    }

    return participantes;
}


/* ==================================================
   BLOQUEAR ZONAS REQUERIDAS
   ================================================== */

async function bloquearZonasRequeridas(
    categoriaId,
    zonaIds,
    conexion
) {
    const idsOrdenados = [
        ...new Set(zonaIds)
    ].sort((a, b) => a - b);

    const zonas =
        await asignacionZonaRepository.bloquearZonas(
            categoriaId,
            idsOrdenados,
            conexion
        );

    const zonasPorId = new Map(
        zonas.map(
            zona => [
                zona.id,
                zona
            ]
        )
    );

    for (const zonaId of idsOrdenados) {
        if (!zonasPorId.has(zonaId)) {
            throw new AsignacionZonaError(
                'La zona no existe en la categoría indicada.',
                404
            );
        }
    }

    return zonasPorId;
}


/* ==================================================
   BLOQUEAR ASIGNACIONES
   ================================================== */

async function bloquearAsignaciones(
    categoriaId,
    equipoIds,
    conexion
) {
    const idsOrdenados = [
        ...new Set(equipoIds)
    ].sort((a, b) => a - b);

    const asignaciones = new Map();

    for (const equipoId of idsOrdenados) {
        const asignacion =
            await asignacionZonaRepository.bloquearAsignacion(
                categoriaId,
                equipoId,
                conexion
            );

        asignaciones.set(
            equipoId,
            asignacion
        );
    }

    return asignaciones;
}


/* ==================================================
   VALIDAR ZONA DE ORIGEN
   ================================================== */

function validarZonaOrigen(
    asignacion,
    zonaOrigenId,
    equipo
) {
    if (!asignacion) {
        throw new AsignacionZonaError(
            `El equipo ${equipo.nombre} no tiene una zona asignada.`,
            409
        );
    }

    if (
        asignacion.zona_id !==
        zonaOrigenId
    ) {
        throw new AsignacionZonaError(
            `La zona asignada al equipo ${equipo.nombre} no coincide con la zona de origen indicada. Actualizá la distribución e intentá nuevamente.`,
            409
        );
    }
}

/* ==================================================
   PROTEGER ASIGNACION CON PARTIDOS
   ================================================== */

async function validarAusenciaDePartidos(
    categoriaId,
    equipo,
    conexion,
    accion
) {
    const participacion =
        await asignacionZonaRepository.buscarParticipacionPartidoParaActualizar(
            categoriaId,
            equipo.id,
            conexion
        );

    if (participacion) {
        throw new AsignacionZonaError(
            `No se puede ${accion} al equipo ${equipo.nombre} porque tiene partidos asociados al fixture de esta categoría.`,
            409
        );
    }
}

/* ==================================================
   RECUPERAR DISTRIBUCION INDIVIDUAL
   ================================================== */

async function recuperarDistribucion(
    categoriaId,
    equipoId,
    zonaEsperadaId,
    conexion
) {
    const registro =
        await asignacionZonaRepository.obtenerPorEquipo(
            categoriaId,
            equipoId,
            conexion
        );

    if (
        !registro ||
        registro.zona_id !== zonaEsperadaId
    ) {
        throw new AsignacionZonaError(
            'No se pudo verificar la distribución del equipo. Intentá nuevamente.',
            409
        );
    }

    return registro;
}


/* ==================================================
   LISTAR DISTRIBUCION COMPLETA
   ================================================== */

async function listarDistribucion(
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
                await asignacionZonaRepository.listarZonas(
                    ids.categoriaId,
                    conexion
                );

            const distribucion =
                await asignacionZonaRepository.listarPorCategoria(
                    ids.categoriaId,
                    conexion
                );

            const indicadores =
                await asignacionZonaRepository.obtenerIndicadores(
                    ids.categoriaId,
                    conexion
                );

            const sinAsignar =
                distribucion.filter(
                    registro =>
                        registro.inscripcion_estado ===
                            ESTADOS_INSCRIPCION.INSCRIPTO &&

                        registro.zona_id === null
                );

            return {
                ...formatearContexto(contexto),

                zonas,

                distribucion,

                sin_asignar: sinAsignar,

                indicadores,

                total: distribucion.length
            };
        }
    );
}


/* ==================================================
   LISTAR INTEGRANTES DE UNA ZONA
   ================================================== */

async function listarIntegrantesZona(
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
            const zona =
                await buscarZona(
                    ids.categoriaId,
                    id,
                    conexion
                );

            const equipos =
                await asignacionZonaRepository.listarPorZona(
                    ids.categoriaId,
                    id,
                    conexion
                );

            return {
                ...formatearContexto(contexto),

                zona,

                equipos,

                total: equipos.length
            };
        }
    );
}


/* ==================================================
   ASIGNAR EQUIPOS A UNA ZONA
   ================================================== */

async function asignarEquipos(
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

    const equipoIds =
        normalizarDatosAsignacion(datos);

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            validarContextoHabilitado(
                contexto,
                'asignar equipos a zonas'
            );


            /* BLOQUEAR EQUIPOS E INSCRIPCIONES */

            const participantes =
                await bloquearParticipantes(
                    ids.categoriaId,
                    equipoIds,
                    conexion
                );


            /* BLOQUEAR ZONA DE DESTINO */

            await bloquearZonasRequeridas(
                ids.categoriaId,
                [id],
                conexion
            );


            /* BLOQUEAR ASIGNACIONES */

            const existentes =
                await bloquearAsignaciones(
                    ids.categoriaId,
                    equipoIds,
                    conexion
                );


            /* VALIDAR TODAS LAS ASIGNACIONES */

            for (const equipoId of equipoIds) {
                const existente =
                    existentes.get(equipoId);

                if (!existente) {
                    continue;
                }

                const {
                    equipo
                } = participantes.get(equipoId);

                if (existente.zona_id === id) {
                    throw new AsignacionZonaError(
                        `El equipo ${equipo.nombre} ya está asignado a esta zona.`,
                        409
                    );
                }

                throw new AsignacionZonaError(
                    `El equipo ${equipo.nombre} ya pertenece a otra zona. Debés utilizar la operación de traslado.`,
                    409
                );
            }


            /* CREAR TODAS LAS ASIGNACIONES */

            for (const equipoId of equipoIds) {
                const creadas =
                    await asignacionZonaRepository.crear(
                        ids.categoriaId,
                        equipoId,
                        id,
                        conexion
                    );

                if (creadas !== 1) {
                    throw new AsignacionZonaError(
                        'No se pudo completar la asignación de equipos.',
                        409
                    );
                }
            }


            /* RECUPERAR ASIGNACIONES CREADAS */

            const asignaciones = [];

            for (const equipoId of equipoIds) {
                const registro =
                    await recuperarDistribucion(
                        ids.categoriaId,
                        equipoId,
                        id,
                        conexion
                    );

                asignaciones.push(registro);
            }

            return {
                asignaciones,

                total: asignaciones.length
            };
        },

        true
    );
}


/* ==================================================
   TRASLADAR EQUIPO ENTRE ZONAS
   ================================================== */

async function trasladarEquipo(
    torneoId,
    edicionId,
    categoriaId,
    zonaOrigenId,
    equipoId,
    datos
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const origenId = validarId(
        zonaOrigenId,
        'zona de origen'
    );

    const idEquipo = validarId(
        equipoId,
        'equipo'
    );

    const {
        zonaDestinoId
    } = normalizarDatosTraslado(datos);

    if (origenId === zonaDestinoId) {
        throw new AsignacionZonaError(
            'La zona de origen y la zona de destino deben ser diferentes.'
        );
    }

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            validarContextoHabilitado(
                contexto,
                'trasladar equipos entre zonas'
            );


            /* BLOQUEAR EQUIPO E INSCRIPCION */

            const participantes =
                await bloquearParticipantes(
                    ids.categoriaId,
                    [idEquipo],
                    conexion
                );

            const {
                equipo
            } = participantes.get(idEquipo);


            /* BLOQUEAR AMBAS ZONAS */

            await bloquearZonasRequeridas(
                ids.categoriaId,
                [
                    origenId,
                    zonaDestinoId
                ],
                conexion
            );


            /* BLOQUEAR ASIGNACION EXISTENTE */

            const existentes =
                await bloquearAsignaciones(
                    ids.categoriaId,
                    [idEquipo],
                    conexion
                );

            const asignacion =
                existentes.get(idEquipo);


            /* VALIDAR ZONA DE ORIGEN */

            validarZonaOrigen(
                asignacion,
                origenId,
                equipo
            );

            await validarAusenciaDePartidos(
                ids.categoriaId,
                equipo,
                conexion,
                'trasladar'
            );

            /* REALIZAR TRASLADO */

            const actualizadas =
                await asignacionZonaRepository.trasladar(
                    ids.categoriaId,
                    idEquipo,
                    origenId,
                    zonaDestinoId,
                    conexion
                );

            if (actualizadas !== 1) {
                throw new AsignacionZonaError(
                    'No se pudo trasladar el equipo. Actualizá la distribución e intentá nuevamente.',
                    409
                );
            }


            /* RECUPERAR DISTRIBUCION ACTUALIZADA */

            return recuperarDistribucion(
                ids.categoriaId,
                idEquipo,
                zonaDestinoId,
                conexion
            );
        },

        true
    );
}


/* ==================================================
   DESASIGNAR EQUIPO
   ================================================== */

async function desasignarEquipo(
    torneoId,
    edicionId,
    categoriaId,
    zonaId,
    equipoId
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const idZona = validarId(
        zonaId,
        'zona'
    );

    const idEquipo = validarId(
        equipoId,
        'equipo'
    );

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            validarContextoHabilitado(
                contexto,
                'desasignar equipos'
            );


            /* BLOQUEAR EQUIPO E INSCRIPCION */

            const participantes =
                await bloquearParticipantes(
                    ids.categoriaId,
                    [idEquipo],
                    conexion
                );

            const {
                equipo
            } = participantes.get(idEquipo);


            /* BLOQUEAR ZONA */

            await bloquearZonasRequeridas(
                ids.categoriaId,
                [idZona],
                conexion
            );


            /* BLOQUEAR ASIGNACION */

            const existentes =
                await bloquearAsignaciones(
                    ids.categoriaId,
                    [idEquipo],
                    conexion
                );

            const asignacion =
                existentes.get(idEquipo);


            /* VALIDAR ZONA DE ORIGEN */

            validarZonaOrigen(
                asignacion,
                idZona,
                equipo
            );

            /*
                HU-010 / HU-011:

                La desasignación elimina solamente
                la relación entre la inscripción
                deportiva y la zona.

                No elimina la inscripción.
                No elimina el equipo global.
                No modifica su estado deportivo.

                Si existen partidos asociados,
                se bloquea la desasignación.
            */


            await validarAusenciaDePartidos(
                ids.categoriaId,
                equipo,
                conexion,
                'desasignar'
            );

            /* ELIMINAR ASIGNACION */

            const eliminadas =
                await asignacionZonaRepository.eliminar(
                    ids.categoriaId,
                    idEquipo,
                    idZona,
                    conexion
                );

            if (eliminadas !== 1) {
                throw new AsignacionZonaError(
                    'No se pudo desasignar el equipo. Actualizá la distribución e intentá nuevamente.',
                    409
                );
            }


            /* VERIFICAR INSCRIPCION CONSERVADA */

            return recuperarDistribucion(
                ids.categoriaId,
                idEquipo,
                null,
                conexion
            );
        },

        true
    );
}


/* ==================================================
   EXPORTACIONES
   ================================================== */

module.exports = {
    AsignacionZonaError,

    ESTADOS_INSCRIPCION,

    listarDistribucion,
    listarIntegrantesZona,

    asignarEquipos,
    trasladarEquipo,
    desasignarEquipo
};