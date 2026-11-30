'use strict';

const repository = require(
    '../repositories/identidadVisual.repository'
);

const {
    LogoValidationError,
    validarLogo
} = require('../utils/logo.validator');

/* ERRORES DEL SERVICIO */

class IdentidadVisualError extends Error {
    constructor(mensaje, status = 400) {
        super(mensaje);
        this.name = 'IdentidadVisualError';
        this.status = status;
    }
}


/* CONFIGURACION */

const PALETA_PREDETERMINADA = Object.freeze({
    color_principal: '#3333FF',
    color_secundario: '#FFFFFF',
    color_acento: '#F5C542',
    color_fondo: '#080808',
    color_texto: '#F5F5F5'
});

const CAMPOS_COLORES = Object.freeze(
    Object.keys(PALETA_PREDETERMINADA)
);

const ID_MAXIMO = 2147483647;


/* VALIDACION DE IDENTIFICADORES */

function validarId(valor, nombre) {
    const formatoValido =
        typeof valor === 'number' ||
        (
            typeof valor === 'string' &&
            /^\d+$/.test(valor)
        );

    if (!formatoValido) {
        throw new IdentidadVisualError(
            `${nombre} inválido.`
        );
    }

    const id = Number(valor);

    if (
        !Number.isSafeInteger(id) ||
        id < 1 ||
        id > ID_MAXIMO
    ) {
        throw new IdentidadVisualError(
            `${nombre} inválido.`
        );
    }

    return id;
}


function validarContexto(identificadores) {
    if (
        !identificadores ||
        typeof identificadores !== 'object' ||
        Array.isArray(identificadores)
    ) {
        throw new IdentidadVisualError(
            'Contexto jerárquico inválido.'
        );
    }

    const torneoId = validarId(
        identificadores.torneoId,
        'Torneo'
    );

    const edicionId =
        identificadores.edicionId === undefined
            ? null
            : validarId(
                identificadores.edicionId,
                'Edición'
            );

    const categoriaId =
        identificadores.categoriaId === undefined
            ? null
            : validarId(
                identificadores.categoriaId,
                'Categoría'
            );

    if (categoriaId !== null && edicionId === null) {
        throw new IdentidadVisualError(
            'La categoría requiere una edición.'
        );
    }

    return {
        torneoId,
        edicionId,
        categoriaId
    };
}


/* VALIDACION CROMATICA */

function validarColores(datos) {
    if (
        !datos ||
        typeof datos !== 'object' ||
        Array.isArray(datos)
    ) {
        throw new IdentidadVisualError(
            'Configuración cromática inválida.'
        );
    }

    const campos = Object.keys(datos);

    if (campos.length === 0) {
        throw new IdentidadVisualError(
            'Debe indicar al menos un color.'
        );
    }

    const colores = {};

    for (const campo of campos) {
        if (!CAMPOS_COLORES.includes(campo)) {
            throw new IdentidadVisualError(
                `Propiedad no admitida: ${campo}.`
            );
        }

        const valor = datos[campo];

        if (valor === null) {
            colores[campo] = null;
            continue;
        }

        if (
            typeof valor !== 'string' ||
            !/^#[0-9a-f]{6}$/i.test(valor.trim())
        ) {
            throw new IdentidadVisualError(
                `${campo} debe tener formato HEX #RRGGBB.`
            );
        }

        colores[campo] =
            valor.trim().toUpperCase();
    }

    return colores;
}


/* JERARQUIA */

function obtenerJerarquia(contexto) {
    const niveles = [];

    if (contexto.categoria_id !== null) {
        niveles.push({
            nivel: 'categoria',
            id: contexto.categoria_id
        });
    }

    if (contexto.edicion_id !== null) {
        niveles.push({
            nivel: 'edicion',
            id: contexto.edicion_id
        });
    }

    niveles.push({
        nivel: 'torneo',
        id: contexto.torneo_id
    });

    return niveles;
}


/* MOTOR DE HERENCIA CROMATICA */

function resolverColores(
    identidades,
    jerarquia
) {
    const colores = {};

    for (const campo of CAMPOS_COLORES) {
        colores[campo] = {
            valor: PALETA_PREDETERMINADA[campo],
            origen: 'predeterminado'
        };

        for (const entidad of jerarquia) {
            const identidad =
                identidades[entidad.nivel];

            const valor = identidad?.[campo];

            if (valor !== null && valor !== undefined) {
                colores[campo] = {
                    valor,
                    origen: entidad.nivel
                };

                break;
            }
        }
    }

    return colores;
}


/* MOTOR DE HERENCIA DE LOGOTIPOS */

function resolverLogo(
    identidades,
    jerarquia
) {
    for (const entidad of jerarquia) {
        const identidad =
            identidades[entidad.nivel];

        if (identidad?.tiene_logo) {
            return {
                origen: entidad.nivel,
                entidad_id: entidad.id,
                mime: identidad.logo_mime,
                bytes: identidad.logo_bytes
            };
        }
    }

    return null;
}


/* IDENTIDAD PROPIA */

function resolverIdentidadPropia(
    identidades,
    entidad
) {
    const identidad =
        identidades[entidad.nivel];

    const colores = {};

    for (const campo of CAMPOS_COLORES) {
        colores[campo] =
            identidad?.[campo] ?? null;
    }

    return {
        colores,
        logo: resolverLogo(
            identidades,
            [entidad]
        )
    };
}


/* CONSTRUCCION DE RESPUESTA */

function construirIdentidad(
    contexto,
    identidades
) {
    const jerarquia = obtenerJerarquia(contexto);

    const entidad = jerarquia[0];
    const superiores = jerarquia.slice(1);

    return {
        nivel: entidad.nivel,
        contexto,

        propia: resolverIdentidadPropia(
            identidades,
            entidad
        ),

        efectiva: {
            colores: resolverColores(
                identidades,
                jerarquia
            ),

            logo: resolverLogo(
                identidades,
                jerarquia
            )
        },

        heredada: {
            colores: resolverColores(
                identidades,
                superiores
            ),

            logo: resolverLogo(
                identidades,
                superiores
            )
        }
    };
}


async function consultarIdentidad(
    contexto,
    conexion
) {
    const identidades =
        await repository.obtenerIdentidades(
            contexto,
            conexion
        );

    return construirIdentidad(
        contexto,
        identidades
    );
}


/* OPERACIONES TRANSACCIONALES */

async function operarEnContexto(
    identificadores,
    operacion
) {
    const ids = validarContexto(
        identificadores
    );

    try {
        return await repository.conTransaccion(
            async (conexion) => {
                const contexto =
                    await repository.bloquearContexto(
                        ids,
                        conexion
                    );

                if (!contexto) {
                    throw new IdentidadVisualError(
                        'Entidad o contexto no encontrado.',
                        404
                    );
                }

                const entidad =
                    obtenerJerarquia(contexto)[0];

                return operacion(
                    contexto,
                    entidad,
                    conexion
                );
            }
        );

    } catch (error) {
        if (
            error.code === 'ER_LOCK_DEADLOCK' ||
            error.code === 'ER_LOCK_WAIT_TIMEOUT'
        ) {
            throw new IdentidadVisualError(
                'La identidad visual está siendo modificada. Volvé a intentar.',
                409
            );
        }

        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            throw new IdentidadVisualError(
                'La entidad propietaria ya no existe.',
                409
            );
        }

        throw error;
    }
}


/* CONSULTA DE IDENTIDAD VISUAL */

async function obtenerIdentidad(identificadores) {
    return operarEnContexto(
        identificadores,
        async (contexto, entidad, conexion) => {
            return consultarIdentidad(
                contexto,
                conexion
            );
        }
    );
}


/* ACTUALIZACION CROMATICA */

async function actualizarColores(
    identificadores,
    datos
) {
    const colores = validarColores(datos);

    return operarEnContexto(
        identificadores,
        async (contexto, entidad, conexion) => {
            await repository.actualizarColores(
                entidad.nivel,
                entidad.id,
                colores,
                conexion
            );

            return consultarIdentidad(
                contexto,
                conexion
            );
        }
    );
}


/* CONSULTA BINARIA DE LOGOTIPOS */

async function obtenerLogo(
    identificadores,
    modo = 'efectivo'
) {
    if (
        !['propio', 'efectivo', 'heredado'].includes(modo)
    ) {
        throw new IdentidadVisualError(
            'Modo de logotipo inválido.'
        );
    }

    return operarEnContexto(
        identificadores,
        async (contexto, entidad, conexion) => {
            const jerarquia =
                obtenerJerarquia(contexto);

            const identidades =
                await repository.obtenerIdentidades(
                    contexto,
                    conexion
                );

            let niveles = jerarquia;

            if (modo === 'propio') {
                niveles = [entidad];
            }

            if (modo === 'heredado') {
                niveles = jerarquia.slice(1);
            }

            const logo = resolverLogo(
                identidades,
                niveles
            );

            if (!logo) {
                throw new IdentidadVisualError(
                    'No existe un logotipo disponible.',
                    404
                );
            }

            const archivo =
                await repository.obtenerLogo(
                    logo.origen,
                    logo.entidad_id,
                    conexion
                );

            if (!archivo) {
                throw new IdentidadVisualError(
                    'Logotipo no encontrado.',
                    404
                );
            }

            return {
                datos: archivo.datos,
                mime: archivo.mime,
                origen: logo.origen
            };
        }
    );
}

/* ALMACENAMIENTO Y SUSTITUCION DE LOGOTIPO */

async function guardarLogo(
    identificadores,
    datos,
    mime
) {
    const ids = validarContexto(identificadores);

    let archivo;

    try {
        archivo = await validarLogo(
            datos,
            mime
        );

    } catch (error) {
        if (error instanceof LogoValidationError) {
            throw new IdentidadVisualError(
                error.message,
                error.status
            );
        }

        throw error;
    }

    return operarEnContexto(
        {
            torneoId: ids.torneoId,
            edicionId: ids.edicionId ?? undefined,
            categoriaId: ids.categoriaId ?? undefined
        },
        async (contexto, entidad, conexion) => {
            await repository.guardarLogo(
                entidad.nivel,
                entidad.id,
                archivo.datos,
                archivo.mime,
                conexion
            );

            return consultarIdentidad(
                contexto,
                conexion
            );
        }
    );
}

/* ELIMINACION DE LOGOTIPO PROPIO */

async function eliminarLogo(identificadores) {
    return operarEnContexto(
        identificadores,
        async (contexto, entidad, conexion) => {
            await repository.eliminarLogo(
                entidad.nivel,
                entidad.id,
                conexion
            );

            return consultarIdentidad(
                contexto,
                conexion
            );
        }
    );
}


/* RESTABLECIMIENTO COMPLETO */

async function restablecerIdentidad(identificadores) {
    return operarEnContexto(
        identificadores,
        async (contexto, entidad, conexion) => {
            await repository.restablecerIdentidad(
                entidad.nivel,
                entidad.id,
                conexion
            );

            return consultarIdentidad(
                contexto,
                conexion
            );
        }
    );
}


/* EXPORTACIONES */

module.exports = {
    IdentidadVisualError,
    PALETA_PREDETERMINADA,
    obtenerIdentidad,
    actualizarColores,
    obtenerLogo,
    guardarLogo,
    eliminarLogo,
    restablecerIdentidad
};