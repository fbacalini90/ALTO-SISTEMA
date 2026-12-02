'use strict';

const equipoRepository = require('../repositories/equipo.repository');


/* CONSTANTES */

const ESTADOS = Object.freeze({
    ACTIVO: 'ACTIVO',
    ARCHIVADO: 'ARCHIVADO'
});

const LIMITES = Object.freeze({
    NOMBRE: 100,
    BUSQUEDA: 500,
    ID: 2147483647
});


/* ERROR DE NEGOCIO */

class EquipoError extends Error {
    constructor(mensaje, status = 400) {
        super(mensaje);

        this.name = 'EquipoError';
        this.status = status;
    }
}


/* VALIDACIONES GENERALES */

function validarId(valor, campo = 'equipo') {
    if (
        typeof valor !== 'number' &&
        typeof valor !== 'string'
    ) {
        throw new EquipoError(
            `El identificador de ${campo} es inválido.`
        );
    }

    if (
        typeof valor === 'string' &&
        !/^\d+$/.test(valor)
    ) {
        throw new EquipoError(
            `El identificador de ${campo} es inválido.`
        );
    }

    const id = Number(valor);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        id > LIMITES.ID
    ) {
        throw new EquipoError(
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
        throw new EquipoError(
            'Los datos proporcionados son inválidos.'
        );
    }

    for (const campo of Object.keys(datos)) {
        if (!camposPermitidos.includes(campo)) {
            throw new EquipoError(
                `El campo ${campo} no está permitido.`
            );
        }
    }
}


function longitudTexto(valor) {
    return Array.from(valor).length;
}


/* NORMALIZACION DE CAMPOS */

function normalizarNombre(valor) {
    if (typeof valor !== 'string') {
        throw new EquipoError(
            'El nombre del equipo es obligatorio.'
        );
    }

    const nombre = valor
        .normalize('NFC')
        .trim()
        .replace(/\s+/gu, ' ')
        .toUpperCase()
        .normalize('NFC');

    if (!nombre) {
        throw new EquipoError(
            'El nombre del equipo es obligatorio.'
        );
    }

    if (longitudTexto(nombre) > LIMITES.NOMBRE) {
        throw new EquipoError(
            `El nombre no puede superar los ${LIMITES.NOMBRE} caracteres.`
        );
    }

    return nombre;
}


function normalizarEstado(valor) {
    if (typeof valor !== 'string') {
        throw new EquipoError(
            'El estado del equipo es inválido.'
        );
    }

    const estado = valor.trim().toUpperCase();

    if (!Object.values(ESTADOS).includes(estado)) {
        throw new EquipoError(
            'El estado debe ser ACTIVO o ARCHIVADO.'
        );
    }

    return estado;
}


/* FILTROS */

function normalizarFiltros(filtros = {}) {
    validarObjeto(filtros, [
        'busqueda',
        'estado'
    ]);

    const resultado = {};

    if (filtros.busqueda !== undefined) {
        if (typeof filtros.busqueda !== 'string') {
            throw new EquipoError(
                'La búsqueda debe ser un texto.'
            );
        }

        const busqueda = filtros.busqueda
            .normalize('NFC')
            .trim()
            .replace(/\s+/gu, ' ');

        if (
            longitudTexto(busqueda) >
            LIMITES.BUSQUEDA
        ) {
            throw new EquipoError(
                `La búsqueda no puede superar los ${LIMITES.BUSQUEDA} caracteres.`
            );
        }

        if (busqueda) {
            resultado.busqueda = busqueda;
        }
    }

    if (filtros.estado !== undefined) {
        resultado.estado = normalizarEstado(
            filtros.estado
        );
    }

    return resultado;
}


/* DATOS DE CREACION */

function normalizarDatosCreacion(datos) {
    validarObjeto(datos, ['nombre']);

    return {
        nombre: normalizarNombre(datos.nombre)
    };
}


/* DATOS DE ACTUALIZACION */

function normalizarDatosActualizacion(
    datos,
    equipoActual
) {
    validarObjeto(datos, ['nombre']);

    return {
        nombre: Object.hasOwn(datos, 'nombre')
            ? normalizarNombre(datos.nombre)
            : equipoActual.nombre
    };
}


/* TRATAMIENTO DE ERRORES DE PERSISTENCIA */

function procesarErrorPersistencia(error) {
    if (error instanceof EquipoError) {
        throw error;
    }

    switch (error.code) {
        case 'ER_DUP_ENTRY':
            throw new EquipoError(
                'Ya existe un equipo con ese nombre en el catálogo global.',
                409
            );

        case 'ER_ROW_IS_REFERENCED':
        case 'ER_ROW_IS_REFERENCED_2':
            throw new EquipoError(
                'No se puede eliminar el equipo porque tiene registros asociados. Podés archivarlo.',
                409
            );

        case 'ER_LOCK_DEADLOCK':
        case 'ER_LOCK_WAIT_TIMEOUT':
            throw new EquipoError(
                'La operación entró en conflicto con otra modificación. Intentá nuevamente.',
                409
            );

        default:
            throw error;
    }
}


/* OPERACIONES TRANSACCIONALES */

async function operarEnTransaccion(operacion) {
    try {
        return await equipoRepository.ejecutarEnTransaccion(
            operacion
        );

    } catch (error) {
        procesarErrorPersistencia(error);
    }
}


/* VALIDACION DE EXISTENCIA */

async function buscarEquipo(
    equipoId,
    conexion,
    bloquear = false
) {
    const equipo = bloquear
        ? await equipoRepository.buscarPorIdParaActualizar(
            equipoId,
            conexion
        )
        : await equipoRepository.buscarPorId(
            equipoId,
            conexion
        );

    if (!equipo) {
        throw new EquipoError(
            'El equipo no existe.',
            404
        );
    }

    return equipo;
}


/* LISTAR EQUIPOS */

async function listarEquipos(filtros = {}) {
    const filtrosNormalizados =
        normalizarFiltros(filtros);

    return operarEnTransaccion(
        async (conexion) => {
            const equipos =
                await equipoRepository.listar(
                    filtrosNormalizados,
                    conexion
                );

            const indicadores =
                await equipoRepository.obtenerIndicadores(
                    conexion
                );

            return {
                equipos,
                total: equipos.length,
                indicadores
            };
        }
    );
}


/* OBTENER EQUIPO */

async function obtenerEquipo(equipoId) {
    const id = validarId(equipoId);

    return operarEnTransaccion(
        async (conexion) => {
            return buscarEquipo(
                id,
                conexion
            );
        }
    );
}


/* CREAR EQUIPO */

async function crearEquipo(datos) {
    const datosNormalizados =
        normalizarDatosCreacion(datos);

    return operarEnTransaccion(
        async (conexion) => {
            const equipoId =
                await equipoRepository.crear(
                    datosNormalizados,
                    conexion
                );

            return buscarEquipo(
                equipoId,
                conexion
            );
        }
    );
}


/* ACTUALIZAR EQUIPO */

async function actualizarEquipo(
    equipoId,
    datos
) {
    const id = validarId(equipoId);

    validarObjeto(datos, ['nombre']);

    return operarEnTransaccion(
        async (conexion) => {
            const equipoActual =
                await buscarEquipo(
                    id,
                    conexion,
                    true
                );

            const datosNormalizados =
                normalizarDatosActualizacion(
                    datos,
                    equipoActual
                );

            if (
                datosNormalizados.nombre ===
                equipoActual.nombre
            ) {
                return equipoActual;
            }

            await equipoRepository.actualizar(
                id,
                datosNormalizados,
                conexion
            );

            return buscarEquipo(
                id,
                conexion
            );
        }
    );
}


/* ARCHIVAR O REACTIVAR EQUIPO */

async function cambiarEstadoEquipo(
    equipoId,
    datos
) {
    const id = validarId(equipoId);

    validarObjeto(datos, ['estado']);

    const nuevoEstado = normalizarEstado(
        datos.estado
    );

    return operarEnTransaccion(
        async (conexion) => {
            const equipoActual =
                await buscarEquipo(
                    id,
                    conexion,
                    true
                );

            if (equipoActual.estado === nuevoEstado) {
                return equipoActual;
            }

            await equipoRepository.actualizarEstado(
                id,
                nuevoEstado,
                conexion
            );

            return buscarEquipo(
                id,
                conexion
            );
        }
    );
}


/* ELIMINAR EQUIPO */

async function eliminarEquipo(equipoId) {
    const id = validarId(equipoId);

    return operarEnTransaccion(
        async (conexion) => {
            await buscarEquipo(
                id,
                conexion,
                true
            );

            const inscripciones =
                await equipoRepository.contarInscripciones(
                    id,
                    conexion
                );

            if (inscripciones > 0) {
                throw new EquipoError(
                    'No se puede eliminar el equipo porque tiene inscripciones deportivas asociadas. Podés archivarlo.',
                    409
                );
            }

            const eliminados =
                await equipoRepository.eliminar(
                    id,
                    conexion
                );

            if (eliminados === 0) {
                throw new EquipoError(
                    'El equipo no existe.',
                    404
                );
            }
        }
    );
}


/* EXPORTACIONES */

module.exports = {
    EquipoError,
    ESTADOS,
    listarEquipos,
    obtenerEquipo,
    crearEquipo,
    actualizarEquipo,
    cambiarEstadoEquipo,
    eliminarEquipo
};