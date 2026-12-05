'use strict';

const partidoRepository = require(
    '../repositories/partido.repository'
);


/* ==================================================
   CONSTANTES
   ================================================== */

const LIMITES = Object.freeze({
    ID: 2147483647
});

const ESTADOS_PARTIDO = Object.freeze({
    NO_INICIADO: 'NO_INICIADO',
    EN_JUEGO: 'EN_JUEGO',
    FINALIZADO: 'FINALIZADO'
});

const ESTADOS_INSCRIPCION = Object.freeze({
    INSCRIPTO: 'INSCRIPTO',
    RETIRADO: 'RETIRADO'
});


/* ==================================================
   ERROR DE NEGOCIO
   ================================================== */

class PartidoError extends Error {
    constructor(mensaje, status = 400) {
        super(mensaje);

        this.name = 'PartidoError';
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
        throw new PartidoError(
            `El identificador de ${campo} es inválido.`
        );
    }

    if (
        typeof valor === 'string' &&
        !/^\d+$/.test(valor)
    ) {
        throw new PartidoError(
            `El identificador de ${campo} es inválido.`
        );
    }

    const id = Number(valor);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        id > LIMITES.ID
    ) {
        throw new PartidoError(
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
        throw new PartidoError(
            'Los datos proporcionados son inválidos.'
        );
    }

    for (const campo of Object.keys(datos)) {
        if (!camposPermitidos.includes(campo)) {
            throw new PartidoError(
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
   NORMALIZACION DE PARTIDO INDIVIDUAL
   ================================================== */

function normalizarDatosPartido(datos) {
    validarObjeto(datos, [
        'equipo_local_id',
        'equipo_visitante_id'
    ]);

    const equipoLocalId = validarId(
        datos.equipo_local_id,
        'equipo local'
    );

    const equipoVisitanteId = validarId(
        datos.equipo_visitante_id,
        'equipo visitante'
    );

    if (equipoLocalId === equipoVisitanteId) {
        throw new PartidoError(
            'Un equipo no puede enfrentarse consigo mismo.'
        );
    }

    return {
        equipo_local_id: equipoLocalId,
        equipo_visitante_id: equipoVisitanteId
    };
}


/* ==================================================
   NORMALIZACION DE CARGA MULTIPLE
   ================================================== */

function normalizarDatosPartidos(datos) {
    validarObjeto(datos, [
        'partidos'
    ]);

    if (
        !Array.isArray(datos.partidos) ||
        datos.partidos.length === 0
    ) {
        throw new PartidoError(
            'Debés proporcionar al menos un partido.'
        );
    }

    const partidos = [];

    const equiposUtilizados = new Set();

    for (
        let indice = 0;
        indice < datos.partidos.length;
        indice++
    ) {
        let partido;

        try {
            partido = normalizarDatosPartido(
                datos.partidos[indice]
            );

        } catch (error) {
            if (error instanceof PartidoError) {
                throw new PartidoError(
                    `Partido ${indice + 1}: ${error.message}`,
                    error.status
                );
            }

            throw error;
        }

        const equipos = [
            partido.equipo_local_id,
            partido.equipo_visitante_id
        ];

        for (const equipoId of equipos) {
            if (equiposUtilizados.has(equipoId)) {
                throw new PartidoError(
                    `El equipo con ID ${equipoId} aparece más de una vez en la carga de esta jornada.`,
                    409
                );
            }

            equiposUtilizados.add(equipoId);
        }

        partidos.push(partido);
    }

    return partidos;
}


/* ==================================================
   TRATAMIENTO DE ERRORES DE PERSISTENCIA
   ================================================== */

function procesarErrorPersistencia(error) {
    if (error instanceof PartidoError) {
        throw error;
    }

    switch (error.code) {
        case 'ER_DUP_ENTRY':
            throw new PartidoError(
                'Uno o más equipos ya tienen un partido asignado en esta jornada.',
                409
            );

        case 'ER_ROW_IS_REFERENCED':
        case 'ER_ROW_IS_REFERENCED_2':
            throw new PartidoError(
                'El partido tiene registros deportivos asociados y no puede eliminarse o modificarse.',
                409
            );

        case 'ER_NO_REFERENCED_ROW':
        case 'ER_NO_REFERENCED_ROW_2':
            throw new PartidoError(
                'La jornada, los equipos o las zonas ya no se encuentran disponibles.',
                409
            );

        case 'ER_LOCK_DEADLOCK':
        case 'ER_LOCK_WAIT_TIMEOUT':
            throw new PartidoError(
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
        throw new PartidoError(
            `No se puede ${accion} en un torneo archivado.`,
            409
        );
    }

    if (
        !['PLANIFICADA', 'EN_CURSO'].includes(
            contexto.edicion_estado
        )
    ) {
        throw new PartidoError(
            `No se puede ${accion} en una edición que no está habilitada.`,
            409
        );
    }

    if (contexto.categoria_estado !== 'ACTIVA') {
        throw new PartidoError(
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
        return await partidoRepository.conTransaccion(
            async (conexion) => {
                const contexto = escritura

                    ? await partidoRepository.bloquearContexto(
                        ids.torneoId,
                        ids.edicionId,
                        ids.categoriaId,
                        conexion
                    )

                    : await partidoRepository.obtenerContexto(
                        ids.torneoId,
                        ids.edicionId,
                        ids.categoriaId,
                        conexion
                    );

                if (!contexto) {
                    throw new PartidoError(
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
   BUSCAR JORNADA
   ================================================== */

async function buscarJornada(
    categoriaId,
    jornadaId,
    conexion,
    bloquear = false
) {
    const jornada = bloquear

        ? await partidoRepository.bloquearJornada(
            categoriaId,
            jornadaId,
            conexion
        )

        : await partidoRepository.obtenerJornada(
            categoriaId,
            jornadaId,
            conexion
        );

    if (!jornada) {
        throw new PartidoError(
            'La jornada no existe en la categoría indicada.',
            404
        );
    }

    return jornada;
}


/* ==================================================
   BUSCAR PARTIDO
   ================================================== */

async function buscarPartido(
    categoriaId,
    jornadaId,
    partidoId,
    conexion,
    bloquear = false
) {
    const partido = bloquear

        ? await partidoRepository.bloquearPartido(
            categoriaId,
            jornadaId,
            partidoId,
            conexion
        )

        : await partidoRepository.obtenerPorId(
            categoriaId,
            jornadaId,
            partidoId,
            conexion
        );

    if (!partido) {
        throw new PartidoError(
            'El partido no existe en la jornada indicada.',
            404
        );
    }

    return partido;
}


/* ==================================================
   PROTEGER ESTADO DEL PARTIDO
   ================================================== */

function validarPartidoEditable(
    partido,
    accion
) {
    if (
        partido.estado !==
        ESTADOS_PARTIDO.NO_INICIADO
    ) {
        throw new PartidoError(
            `No se puede ${accion} un partido iniciado o finalizado.`,
            409
        );
    }
}


/* ==================================================
   EXTRAER EQUIPOS DE LOS ENFRENTAMIENTOS
   ================================================== */

function obtenerIdsEquipos(partidos) {
    const ids = new Set();

    for (const partido of partidos) {
        ids.add(partido.equipo_local_id);
        ids.add(partido.equipo_visitante_id);
    }

    return [...ids].sort(
        (a, b) => a - b
    );
}


/* ==================================================
   BLOQUEAR Y VALIDAR PARTICIPANTES
   ================================================== */

async function bloquearParticipantes(
    categoriaId,
    equipoIds,
    conexion
) {
    const idsOrdenados = [
        ...new Set(equipoIds)
    ].sort((a, b) => a - b);


    /* BLOQUEAR EQUIPOS */

    const equipos =
        await partidoRepository.bloquearEquipos(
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


    /* VALIDAR EXISTENCIA */

    for (const equipoId of idsOrdenados) {
        if (!equiposPorId.has(equipoId)) {
            throw new PartidoError(
                `El equipo con ID ${equipoId} no existe.`,
                404
            );
        }
    }


    /* BLOQUEAR INSCRIPCIONES */

    for (const equipoId of idsOrdenados) {
        const equipo =
            equiposPorId.get(equipoId);

        const inscripcion =
            await partidoRepository.bloquearInscripcion(
                categoriaId,
                equipoId,
                conexion
            );

        if (!inscripcion) {
            throw new PartidoError(
                `El equipo ${equipo.nombre} no está inscripto en esta categoría.`,
                409
            );
        }

        if (
            inscripcion.estado !==
            ESTADOS_INSCRIPCION.INSCRIPTO
        ) {
            throw new PartidoError(
                `El equipo ${equipo.nombre} está retirado y no puede incorporarse al fixture.`,
                409
            );
        }

        /*
            Una inscripción vigente puede
            corresponder a un equipo archivado
            en el catálogo global.

            Se conserva el criterio de HU-010.
        */
    }


    /* RECUPERAR DISTRIBUCION ACTUAL */

    const distribucion =
        await partidoRepository.listarDistribucion(
            categoriaId,
            conexion
        );

    const distribucionPorEquipo = new Map(
        distribucion.map(
            registro => [
                registro.equipo_id,
                registro
            ]
        )
    );

    const zonaIds = new Set();

    for (const equipoId of idsOrdenados) {
        const equipo =
            equiposPorId.get(equipoId);

        const registro =
            distribucionPorEquipo.get(equipoId);

        if (
            !registro ||
            registro.zona_id == null
        ) {
            throw new PartidoError(
                `El equipo ${equipo.nombre} no tiene una zona asignada.`,
                409
            );
        }

        zonaIds.add(registro.zona_id);
    }


    /* BLOQUEAR ZONAS */

    const zonasOrdenadas = [...zonaIds].sort(
        (a, b) => a - b
    );

    const zonas =
        await partidoRepository.bloquearZonas(
            categoriaId,
            zonasOrdenadas,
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

    for (const zonaId of zonasOrdenadas) {
        if (!zonasPorId.has(zonaId)) {
            throw new PartidoError(
                'Una de las zonas del enfrentamiento ya no está disponible.',
                409
            );
        }
    }


    /* BLOQUEAR Y VERIFICAR ASIGNACIONES */

    const participantes = new Map();

    for (const equipoId of idsOrdenados) {
        const equipo =
            equiposPorId.get(equipoId);

        const registro =
            distribucionPorEquipo.get(equipoId);

        const asignacion =
            await partidoRepository.bloquearAsignacion(
                categoriaId,
                equipoId,
                conexion
            );

        if (
            !asignacion ||
            asignacion.zona_id !== registro.zona_id ||
            !zonasPorId.has(asignacion.zona_id)
        ) {
            throw new PartidoError(
                `La asignación del equipo ${equipo.nombre} fue modificada. Actualizá el fixture e intentá nuevamente.`,
                409
            );
        }

        participantes.set(
            equipoId,
            {
                equipo_id: equipoId,
                equipo_nombre: equipo.nombre,
                zona_id: asignacion.zona_id,
                zona_nombre:
                    zonasPorId.get(
                        asignacion.zona_id
                    ).nombre
            }
        );
    }

    return participantes;
}


/* ==================================================
   VALIDAR DISPONIBILIDAD EN LA JORNADA
   ================================================== */

async function validarDisponibilidad(
    categoriaId,
    jornadaId,
    participantes,
    conexion,
    partidoIdExcluir = null
) {
    const participaciones =
        await partidoRepository.listarParticipacionesJornadaParaActualizar(
            categoriaId,
            jornadaId,
            conexion
        );

    const equiposOcupados = new Map();

    for (const participacion of participaciones) {
        if (
            participacion.partido_id ===
            partidoIdExcluir
        ) {
            continue;
        }

        equiposOcupados.set(
            participacion.equipo_id,
            participacion
        );
    }

    for (const [
        equipoId,
        participante
    ] of participantes) {
        if (equiposOcupados.has(equipoId)) {
            throw new PartidoError(
                `El equipo ${participante.equipo_nombre} ya tiene un partido asignado en esta jornada.`,
                409
            );
        }
    }
}


/* ==================================================
   VERIFICAR INTEGRIDAD DE PARTICIPACIONES
   ================================================== */

function verificarParticipaciones(participaciones) {
    if (participaciones.length !== 2) {
        throw new Error(
            'El partido no contiene exactamente dos participaciones.'
        );
    }

    const local = participaciones.find(
        participacion =>
            participacion.condicion === 'LOCAL'
    );

    const visitante = participaciones.find(
        participacion =>
            participacion.condicion === 'VISITANTE'
    );

    if (
        !local ||
        !visitante ||
        local.equipo_id === visitante.equipo_id
    ) {
        throw new Error(
            'El partido presenta participaciones inconsistentes.'
        );
    }

    return {
        local,
        visitante
    };
}


/* ==================================================
   CONSTRUIR DISPONIBILIDAD DE EQUIPOS
   ================================================== */

function construirDisponibilidad(
    distribucion,
    partidos,
    habilitado
) {
    const ocupados = new Map();

    for (const partido of partidos) {
        ocupados.set(
            partido.equipo_local_id,
            partido.id
        );

        ocupados.set(
            partido.equipo_visitante_id,
            partido.id
        );
    }

    return distribucion.map(
        registro => {
            const partidoId =
                ocupados.get(
                    registro.equipo_id
                ) ?? null;

            const vigente =
                registro.inscripcion_estado ===
                ESTADOS_INSCRIPCION.INSCRIPTO;

            const asignado =
                registro.zona_id != null;

            let motivoNoDisponible = null;

            if (!habilitado) {
                motivoNoDisponible =
                    'CONTEXTO_HISTORICO';

            } else if (!vigente) {
                motivoNoDisponible =
                    'EQUIPO_RETIRADO';

            } else if (!asignado) {
                motivoNoDisponible =
                    'SIN_ZONA';

            } else if (partidoId !== null) {
                motivoNoDisponible =
                    'PARTIDO_ASIGNADO';
            }

            return {
                ...registro,

                partido_id: partidoId,

                disponible:
                    motivoNoDisponible === null,

                motivo_no_disponible:
                    motivoNoDisponible
            };
        }
    );
}


/* ==================================================
   CONSTRUIR INDICADORES
   ================================================== */

function construirIndicadores(partidos) {
    return {
        partidos:
            partidos.length,

        zonales:
            partidos.filter(
                partido =>
                    partido.tipo === 'ZONAL'
            ).length,

        interzonales:
            partidos.filter(
                partido =>
                    partido.tipo === 'INTERZONAL'
            ).length,

        no_iniciados:
            partidos.filter(
                partido =>
                    partido.estado ===
                    ESTADOS_PARTIDO.NO_INICIADO
            ).length,

        en_juego:
            partidos.filter(
                partido =>
                    partido.estado ===
                    ESTADOS_PARTIDO.EN_JUEGO
            ).length,

        finalizados:
            partidos.filter(
                partido =>
                    partido.estado ===
                    ESTADOS_PARTIDO.FINALIZADO
            ).length
    };
}


/* ==================================================
   LISTAR FIXTURE COMPLETO
   ================================================== */

async function listarPartidos(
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
            const partidos =
                await partidoRepository.listarPorCategoria(
                    ids.categoriaId,
                    conexion
                );

            return {
                ...formatearContexto(contexto),

                partidos,

                total: partidos.length,

                indicadores:
                    construirIndicadores(partidos)
            };
        }
    );
}


/* ==================================================
   LISTAR PARTIDOS DE UNA JORNADA
   ================================================== */

async function listarPartidosJornada(
    torneoId,
    edicionId,
    categoriaId,
    jornadaId
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const id = validarId(
        jornadaId,
        'jornada'
    );

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            const jornada =
                await buscarJornada(
                    ids.categoriaId,
                    id,
                    conexion
                );

            const partidos =
                await partidoRepository.listarPorJornada(
                    ids.categoriaId,
                    id,
                    conexion
                );

            const distribucion =
                await partidoRepository.listarDistribucion(
                    ids.categoriaId,
                    conexion
                );

            const equipos =
                construirDisponibilidad(
                    distribucion,
                    partidos,
                    contextoHabilitado(contexto)
                );

            const disponibles =
                equipos.filter(
                    equipo => equipo.disponible
                );

            return {
                ...formatearContexto(contexto),

                jornada,

                partidos,

                equipos,

                disponibles,

                total: partidos.length,

                indicadores: {
                    ...construirIndicadores(
                        partidos
                    ),

                    equipos_disponibles:
                        disponibles.length
                }
            };
        }
    );
}


/* ==================================================
   OBTENER PARTIDO INDIVIDUAL
   ================================================== */

async function obtenerPartido(
    torneoId,
    edicionId,
    categoriaId,
    jornadaId,
    partidoId
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const idJornada = validarId(
        jornadaId,
        'jornada'
    );

    const idPartido = validarId(
        partidoId,
        'partido'
    );

    return operarEnContexto(
        ids,

        async (conexion) => {
            await buscarJornada(
                ids.categoriaId,
                idJornada,
                conexion
            );

            return buscarPartido(
                ids.categoriaId,
                idJornada,
                idPartido,
                conexion
            );
        }
    );
}

/* ==================================================
   CREACION DE PARTIDOS EN CONEXION EXISTENTE
   ================================================== */

async function crearPartidosEnConexion(
    categoriaId,
    jornadaId,
    enfrentamientos,
    conexion
) {
    /*
        El contexto deportivo debe estar bloqueado
        y habilitado previamente.

        Esta función no inicia ni confirma
        transacciones propias.
    */


    /* BLOQUEAR JORNADA */

    await buscarJornada(
        categoriaId,
        jornadaId,
        conexion,
        true
    );


    /* BLOQUEAR TODOS LOS PARTICIPANTES */

    const equipoIds =
        obtenerIdsEquipos(
            enfrentamientos
        );

    const participantes =
        await bloquearParticipantes(
            categoriaId,
            equipoIds,
            conexion
        );


    /* VALIDAR DISPONIBILIDAD COMPLETA */

    await validarDisponibilidad(
        categoriaId,
        jornadaId,
        participantes,
        conexion
    );


    /* CREAR TODOS LOS PARTIDOS */

    const partidosCreados = [];

    for (const enfrentamiento of enfrentamientos) {
        const local =
            participantes.get(
                enfrentamiento.equipo_local_id
            );

        const visitante =
            participantes.get(
                enfrentamiento.equipo_visitante_id
            );


        /* CREAR PARTIDO */

        const partidoId =
            await partidoRepository.crear(
                categoriaId,
                jornadaId,
                conexion
            );

        if (
            !Number.isSafeInteger(partidoId) ||
            partidoId <= 0
        ) {
            throw new Error(
                'No se obtuvo un identificador válido para el partido creado.'
            );
        }


        /* CREAR AMBAS PARTICIPACIONES */

        const creadas =
            await partidoRepository.crearParticipaciones(
                categoriaId,
                jornadaId,
                partidoId,
                local,
                visitante,
                conexion
            );

        if (creadas !== 2) {
            throw new Error(
                'No se pudieron registrar ambas participaciones del partido.'
            );
        }

        partidosCreados.push(partidoId);
    }


    /* RECUPERAR PARTIDOS CREADOS */

    const partidos = [];

    for (const partidoId of partidosCreados) {
        const partido =
            await buscarPartido(
                categoriaId,
                jornadaId,
                partidoId,
                conexion
            );

        partidos.push(partido);
    }

    return {
        partidos,

        total: partidos.length
    };
}


/* ==================================================
   CREACION TRANSACCIONAL DE PARTIDOS
   ================================================== */

async function crearPartidosNormalizados(
    ids,
    jornadaId,
    enfrentamientos
) {
    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            validarContextoHabilitado(
                contexto,
                'crear partidos'
            );

            return crearPartidosEnConexion(
                ids.categoriaId,
                jornadaId,
                enfrentamientos,
                conexion
            );
        },

        true
    );
}


/* ==================================================
   CREAR PARTIDOS EN TRANSACCION EXTERNA
   HU-011 - IMPORTACION DE FIXTURE
   ================================================== */

async function crearPartidosEnTransaccion(
    torneoId,
    edicionId,
    categoriaId,
    jornadaId,
    datos,
    conexion
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const idJornada = validarId(
        jornadaId,
        'jornada'
    );

    const enfrentamientos =
        normalizarDatosPartidos(datos);

    if (!conexion) {
        throw new Error(
            'La importación requiere una conexión transaccional existente.'
        );
    }

    try {
        const contexto =
            await partidoRepository.bloquearContexto(
                ids.torneoId,
                ids.edicionId,
                ids.categoriaId,
                conexion
            );

        if (!contexto) {
            throw new PartidoError(
                'La categoría no existe o no pertenece al contexto deportivo indicado.',
                404
            );
        }

        validarContextoHabilitado(
            contexto,
            'importar partidos'
        );

        return await crearPartidosEnConexion(
            ids.categoriaId,
            idJornada,
            enfrentamientos,
            conexion
        );

    } catch (error) {
        procesarErrorPersistencia(error);
    }
}

/* ==================================================
   CREAR PARTIDO INDIVIDUAL
   ================================================== */

async function crearPartido(
    torneoId,
    edicionId,
    categoriaId,
    jornadaId,
    datos
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const idJornada = validarId(
        jornadaId,
        'jornada'
    );

    const enfrentamiento =
        normalizarDatosPartido(datos);

    const resultado =
        await crearPartidosNormalizados(
            ids,
            idJornada,
            [enfrentamiento]
        );

    return resultado.partidos[0];
}


/* ==================================================
   CREAR PARTIDOS MULTIPLES
   ================================================== */

async function crearPartidos(
    torneoId,
    edicionId,
    categoriaId,
    jornadaId,
    datos
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const idJornada = validarId(
        jornadaId,
        'jornada'
    );

    const enfrentamientos =
        normalizarDatosPartidos(datos);

    return crearPartidosNormalizados(
        ids,
        idJornada,
        enfrentamientos
    );
}


/* ==================================================
   ACTUALIZAR PARTIDO
   ================================================== */

async function actualizarPartido(
    torneoId,
    edicionId,
    categoriaId,
    jornadaId,
    partidoId,
    datos
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const idJornada = validarId(
        jornadaId,
        'jornada'
    );

    const idPartido = validarId(
        partidoId,
        'partido'
    );

    const enfrentamiento =
        normalizarDatosPartido(datos);

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            validarContextoHabilitado(
                contexto,
                'modificar partidos'
            );


            /* BLOQUEAR JORNADA */

            await buscarJornada(
                ids.categoriaId,
                idJornada,
                conexion,
                true
            );


            /* BLOQUEAR PARTIDO */

            const partido =
                await buscarPartido(
                    ids.categoriaId,
                    idJornada,
                    idPartido,
                    conexion,
                    true
                );

            validarPartidoEditable(
                partido,
                'modificar'
            );


            /* RECUPERAR PARTICIPACIONES ACTUALES */

            const actuales =
                await partidoRepository.listarParticipacionesPartidoParaActualizar(
                    ids.categoriaId,
                    idJornada,
                    idPartido,
                    conexion
                );

            const {
                local: localActual,
                visitante: visitanteActual
            } = verificarParticipaciones(
                actuales
            );


            /* EVITAR ESCRITURAS INNECESARIAS */

            if (
                localActual.equipo_id ===
                    enfrentamiento.equipo_local_id &&

                visitanteActual.equipo_id ===
                    enfrentamiento.equipo_visitante_id
            ) {
                return buscarPartido(
                    ids.categoriaId,
                    idJornada,
                    idPartido,
                    conexion
                );
            }


            /* VALIDAR NUEVOS PARTICIPANTES */

            const equipoIds =
                obtenerIdsEquipos([
                    enfrentamiento
                ]);

            const participantes =
                await bloquearParticipantes(
                    ids.categoriaId,
                    equipoIds,
                    conexion
                );


            /* EXCLUIR EL PARTIDO QUE SE EDITA */

            await validarDisponibilidad(
                ids.categoriaId,
                idJornada,
                participantes,
                conexion,
                idPartido
            );


            /* ELIMINAR PARTICIPACIONES ANTERIORES */

            const eliminadas =
                await partidoRepository.eliminarParticipaciones(
                    ids.categoriaId,
                    idJornada,
                    idPartido,
                    conexion
                );

            if (eliminadas !== 2) {
                throw new Error(
                    'No se pudieron reemplazar las participaciones anteriores.'
                );
            }


            /* REGISTRAR NUEVO ENFRENTAMIENTO */

            const local =
                participantes.get(
                    enfrentamiento.equipo_local_id
                );

            const visitante =
                participantes.get(
                    enfrentamiento.equipo_visitante_id
                );

            const creadas =
                await partidoRepository.crearParticipaciones(
                    ids.categoriaId,
                    idJornada,
                    idPartido,
                    local,
                    visitante,
                    conexion
                );

            if (creadas !== 2) {
                throw new Error(
                    'No se pudieron registrar las nuevas participaciones.'
                );
            }


            /*
                Actualizar solamente la marca interna
                de modificación.

                El partido ya se encuentra bloqueado
                y su estado fue validado.

                No se exige una fila modificada porque
                dos operaciones pueden ocurrir dentro
                del mismo segundo.
            */

            await partidoRepository.actualizarFecha(
                ids.categoriaId,
                idJornada,
                idPartido,
                conexion
            );


            /* RECUPERAR PARTIDO ACTUALIZADO */

            return buscarPartido(
                ids.categoriaId,
                idJornada,
                idPartido,
                conexion
            );
        },

        true
    );
}


/* ==================================================
   ELIMINAR PARTIDO
   ================================================== */

async function eliminarPartido(
    torneoId,
    edicionId,
    categoriaId,
    jornadaId,
    partidoId
) {
    const ids = validarIdsContexto(
        torneoId,
        edicionId,
        categoriaId
    );

    const idJornada = validarId(
        jornadaId,
        'jornada'
    );

    const idPartido = validarId(
        partidoId,
        'partido'
    );

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            validarContextoHabilitado(
                contexto,
                'eliminar partidos'
            );


            /* BLOQUEAR JORNADA */

            await buscarJornada(
                ids.categoriaId,
                idJornada,
                conexion,
                true
            );


            /* BLOQUEAR PARTIDO */

            const partido =
                await buscarPartido(
                    ids.categoriaId,
                    idJornada,
                    idPartido,
                    conexion,
                    true
                );

            validarPartidoEditable(
                partido,
                'eliminar'
            );


            /* VERIFICAR PARTICIPACIONES */

            const participaciones =
                await partidoRepository.listarParticipacionesPartidoParaActualizar(
                    ids.categoriaId,
                    idJornada,
                    idPartido,
                    conexion
                );

            verificarParticipaciones(
                participaciones
            );


            /* ELIMINAR PARTICIPACIONES */

            const participacionesEliminadas =
                await partidoRepository.eliminarParticipaciones(
                    ids.categoriaId,
                    idJornada,
                    idPartido,
                    conexion
                );

            if (participacionesEliminadas !== 2) {
                throw new Error(
                    'No se pudieron eliminar ambas participaciones del partido.'
                );
            }


            /* ELIMINAR PARTIDO */

            const partidosEliminados =
                await partidoRepository.eliminar(
                    ids.categoriaId,
                    idJornada,
                    idPartido,
                    conexion
                );

            if (partidosEliminados !== 1) {
                throw new PartidoError(
                    'No se pudo eliminar el partido. Intentá nuevamente.',
                    409
                );
            }


            /*
                HU-011:

                La eliminación libera automáticamente
                a ambos equipos para disputar otro
                encuentro en la misma jornada.

                No elimina equipos, inscripciones,
                zonas ni jornadas.

                Toda la operación es transaccional.
            */
        },

        true
    );
}


/* ==================================================
   EXPORTACIONES
   ================================================== */

module.exports = {
    PartidoError,
    LIMITES,
    ESTADOS_PARTIDO,
    ESTADOS_INSCRIPCION,

    listarPartidos,
    listarPartidosJornada,
    obtenerPartido,

    crearPartido,
    crearPartidos,
    crearPartidosEnTransaccion,
    actualizarPartido,
    eliminarPartido
};