'use strict';

const jornadaRepository = require(
    '../repositories/jornada.repository'
);


/* ==================================================
   CONSTANTES
   ================================================== */

const LIMITES = Object.freeze({
    ID: 2147483647,
    NUMERO: 2147483647
});


/* ==================================================
   ERROR DE NEGOCIO
   ================================================== */

class JornadaError extends Error {
    constructor(mensaje, status = 400) {
        super(mensaje);

        this.name = 'JornadaError';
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
        throw new JornadaError(
            `El identificador de ${campo} es inválido.`
        );
    }

    if (
        typeof valor === 'string' &&
        !/^\d+$/.test(valor)
    ) {
        throw new JornadaError(
            `El identificador de ${campo} es inválido.`
        );
    }

    const id = Number(valor);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        id > LIMITES.ID
    ) {
        throw new JornadaError(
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
        throw new JornadaError(
            'Los datos proporcionados son inválidos.'
        );
    }

    for (const campo of Object.keys(datos)) {
        if (!camposPermitidos.includes(campo)) {
            throw new JornadaError(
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
   VALIDACION DEL NUMERO DE JORNADA
   ================================================== */

function validarNumeroJornada(valor) {
    if (
        typeof valor !== 'number' &&
        typeof valor !== 'string'
    ) {
        throw new JornadaError(
            'El número de jornada debe ser un entero positivo.'
        );
    }

    if (
        typeof valor === 'string' &&
        !/^\d+$/.test(valor)
    ) {
        throw new JornadaError(
            'El número de jornada debe ser un entero positivo.'
        );
    }

    const numero = Number(valor);

    if (
        !Number.isSafeInteger(numero) ||
        numero <= 0 ||
        numero > LIMITES.NUMERO
    ) {
        throw new JornadaError(
            'El número de jornada debe ser un entero positivo válido.'
        );
    }

    return numero;
}


function normalizarDatosJornada(datos) {
    validarObjeto(datos, [
        'numero'
    ]);

    return {
        numero: validarNumeroJornada(
            datos.numero
        )
    };
}


/* ==================================================
   TRATAMIENTO DE ERRORES DE PERSISTENCIA
   ================================================== */

function procesarErrorPersistencia(error) {
    if (error instanceof JornadaError) {
        throw error;
    }

    switch (error.code) {
        case 'ER_DUP_ENTRY':
            throw new JornadaError(
                'Ya existe una jornada con ese número en esta categoría.',
                409
            );

        case 'ER_ROW_IS_REFERENCED':
        case 'ER_ROW_IS_REFERENCED_2':
            throw new JornadaError(
                'No se puede eliminar la jornada porque tiene partidos asociados.',
                409
            );

        case 'ER_NO_REFERENCED_ROW':
        case 'ER_NO_REFERENCED_ROW_2':
            throw new JornadaError(
                'El contexto deportivo ya no se encuentra disponible.',
                409
            );

        case 'ER_CHECK_CONSTRAINT_VIOLATED':
            throw new JornadaError(
                'El número de jornada no cumple las restricciones establecidas.'
            );

        case 'ER_LOCK_DEADLOCK':
        case 'ER_LOCK_WAIT_TIMEOUT':
            throw new JornadaError(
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
        throw new JornadaError(
            `No se puede ${accion} en un torneo archivado.`,
            409
        );
    }

    if (
        !['PLANIFICADA', 'EN_CURSO'].includes(
            contexto.edicion_estado
        )
    ) {
        throw new JornadaError(
            `No se puede ${accion} en una edición que no está habilitada.`,
            409
        );
    }

    if (contexto.categoria_estado !== 'ACTIVA') {
        throw new JornadaError(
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
        return await jornadaRepository.conTransaccion(
            async (conexion) => {
                const contexto = escritura

                    ? await jornadaRepository.bloquearContexto(
                        ids.torneoId,
                        ids.edicionId,
                        ids.categoriaId,
                        conexion
                    )

                    : await jornadaRepository.obtenerContexto(
                        ids.torneoId,
                        ids.edicionId,
                        ids.categoriaId,
                        conexion
                    );

                if (!contexto) {
                    throw new JornadaError(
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

async function buscarJornada(
    categoriaId,
    jornadaId,
    conexion,
    bloquear = false
) {
    const jornada = bloquear

        ? await jornadaRepository.bloquearJornada(
            categoriaId,
            jornadaId,
            conexion
        )

        : await jornadaRepository.obtenerPorId(
            categoriaId,
            jornadaId,
            conexion
        );

    if (!jornada) {
        throw new JornadaError(
            'La jornada no existe en la categoría indicada.',
            404
        );
    }

    return jornada;
}


/* ==================================================
   VALIDACION DE NUMERO DISPONIBLE
   ================================================== */

async function validarNumeroDisponible(
    categoriaId,
    numero,
    conexion,
    jornadaIdExcluir = null
) {
    const existente =
        await jornadaRepository.buscarPorNumero(
            categoriaId,
            numero,
            conexion
        );

    if (
        existente &&
        existente.id !== jornadaIdExcluir
    ) {
        throw new JornadaError(
            `La jornada ${numero} ya existe en esta categoría.`,
            409
        );
    }
}


/* ==================================================
   LISTAR JORNADAS
   ================================================== */

async function listarJornadas(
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
            const jornadas =
                await jornadaRepository.listar(
                    ids.categoriaId,
                    conexion
                );

            const indicadores =
                await jornadaRepository.obtenerIndicadores(
                    ids.categoriaId,
                    conexion
                );

            return {
                ...formatearContexto(contexto),

                jornadas,

                total: jornadas.length,

                indicadores
            };
        }
    );
}


/* ==================================================
   OBTENER JORNADA INDIVIDUAL
   ================================================== */

async function obtenerJornada(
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

        async (conexion) => {
            return buscarJornada(
                ids.categoriaId,
                id,
                conexion
            );
        }
    );
}


/* ==================================================
   CREAR JORNADA
   ================================================== */

async function crearJornada(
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
        numero
    } = normalizarDatosJornada(datos);

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            validarContextoHabilitado(
                contexto,
                'crear jornadas'
            );


            /* VALIDAR NUMERO DISPONIBLE */

            await validarNumeroDisponible(
                ids.categoriaId,
                numero,
                conexion
            );


            /* CREAR JORNADA */

            const jornadaId =
                await jornadaRepository.crear(
                    ids.categoriaId,
                    numero,
                    conexion
                );


            /* RECUPERAR JORNADA CREADA */

            return buscarJornada(
                ids.categoriaId,
                jornadaId,
                conexion
            );
        },

        true
    );
}


/* ==================================================
   ACTUALIZAR JORNADA
   ================================================== */

async function actualizarJornada(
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

    const id = validarId(
        jornadaId,
        'jornada'
    );

    const {
        numero
    } = normalizarDatosJornada(datos);

    return operarEnContexto(
        ids,

        async (conexion, contexto) => {
            validarContextoHabilitado(
                contexto,
                'modificar jornadas'
            );


            /* BLOQUEAR JORNADA EXISTENTE */

            const jornada =
                await buscarJornada(
                    ids.categoriaId,
                    id,
                    conexion,
                    true
                );


            /* EVITAR ESCRITURAS INNECESARIAS */

            if (jornada.numero === numero) {
                return buscarJornada(
                    ids.categoriaId,
                    id,
                    conexion
                );
            }


            /* PROTEGER ACTIVIDAD DEPORTIVA */

            const partidoIniciado =
                await jornadaRepository.buscarPartidoIniciadoParaActualizar(
                    ids.categoriaId,
                    id,
                    conexion
                );

            if (partidoIniciado) {
                throw new JornadaError(
                    `No se puede modificar el número de la jornada ${jornada.numero} porque tiene partidos iniciados o finalizados.`,
                    409
                );
            }


            /* VALIDAR NUMERO DISPONIBLE */

            await validarNumeroDisponible(
                ids.categoriaId,
                numero,
                conexion,
                id
            );


            /* ACTUALIZAR NUMERO DE JORNADA */

            const actualizadas =
                await jornadaRepository.actualizar(
                    ids.categoriaId,
                    id,
                    numero,
                    conexion
                );

            if (actualizadas !== 1) {
                throw new JornadaError(
                    'No se pudo actualizar la jornada. Intentá nuevamente.',
                    409
                );
            }


            /* RECUPERAR JORNADA ACTUALIZADA */

            return buscarJornada(
                ids.categoriaId,
                id,
                conexion
            );
        },

        true
    );
}


/* ==================================================
   ELIMINAR JORNADA
   ================================================== */

async function eliminarJornada(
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
            validarContextoHabilitado(
                contexto,
                'eliminar jornadas'
            );


            /* BLOQUEAR JORNADA EXISTENTE */

            const jornada =
                await buscarJornada(
                    ids.categoriaId,
                    id,
                    conexion,
                    true
                );


            /* VERIFICAR PARTIDOS ASOCIADOS */

            const partido =
                await jornadaRepository.buscarPartidoParaActualizar(
                    ids.categoriaId,
                    id,
                    conexion
                );

            if (partido) {
                throw new JornadaError(
                    `No se puede eliminar la jornada ${jornada.numero} porque tiene partidos asociados al fixture.`,
                    409
                );
            }


            /*
                HU-011:

                Las jornadas solamente pueden
                eliminarse cuando están vacías.

                No se eliminan partidos ni
                participaciones mediante cascada.

                Se conserva la integridad del
                historial deportivo.
            */


            /* ELIMINAR JORNADA VACIA */

            const eliminadas =
                await jornadaRepository.eliminar(
                    ids.categoriaId,
                    id,
                    conexion
                );

            if (eliminadas === 0) {
                throw new JornadaError(
                    'La jornada no existe en la categoría indicada.',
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
    JornadaError,
    LIMITES,

    listarJornadas,
    obtenerJornada,

    crearJornada,
    actualizarJornada,
    eliminarJornada
};