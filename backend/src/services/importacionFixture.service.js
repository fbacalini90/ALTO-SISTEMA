'use strict';

const crypto = require('node:crypto');

const jornadaRepository = require(
    '../repositories/jornada.repository'
);

const partidoRepository = require(
    '../repositories/partido.repository'
);

const partidoService = require(
    './partido.service'
);


/* ==================================================
   CONSTANTES
   ================================================== */

const LIMITES = Object.freeze({
    ID: 2147483647,
    FILAS: 2000,
    NOMBRE: 100
});


/* ==================================================
   ERROR DE NEGOCIO
   ================================================== */

class ImportacionFixtureError extends Error {
    constructor(mensaje, status = 400, detalle = null) {
        super(mensaje);

        this.name = 'ImportacionFixtureError';
        this.status = status;
        this.detalle = detalle;
    }
}


/* ==================================================
   VALIDACIONES GENERALES
   ================================================== */

function enteroPositivo(valor) {
    if (
        typeof valor !== 'number' &&
        typeof valor !== 'string'
    ) {
        return null;
    }

    if (
        typeof valor === 'string' &&
        !/^\d+$/.test(valor.trim())
    ) {
        return null;
    }

    const numero = Number(valor);

    if (
        !Number.isSafeInteger(numero) ||
        numero <= 0 ||
        numero > LIMITES.ID
    ) {
        return null;
    }

    return numero;
}


function validarId(valor, campo) {
    const id = enteroPositivo(valor);

    if (id === null) {
        throw new ImportacionFixtureError(
            `El identificador de ${campo} es inválido.`
        );
    }

    return id;
}


function esObjeto(valor) {
    return (
        valor !== null &&
        typeof valor === 'object' &&
        !Array.isArray(valor)
    );
}


function validarObjeto(datos, camposPermitidos) {
    if (!esObjeto(datos)) {
        throw new ImportacionFixtureError(
            'Los datos proporcionados son inválidos.'
        );
    }

    for (const campo of Object.keys(datos)) {
        if (!camposPermitidos.includes(campo)) {
            throw new ImportacionFixtureError(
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


function validarContextoHabilitado(contexto) {
    if (
        contexto.torneo_estado !== 'ACTIVO' ||

        !['PLANIFICADA', 'EN_CURSO'].includes(
            contexto.edicion_estado
        ) ||

        contexto.categoria_estado !== 'ACTIVA'
    ) {
        throw new ImportacionFixtureError(
            'El contexto deportivo no está habilitado para importar fixtures.',
            409
        );
    }
}


/* ==================================================
   NORMALIZACION DE NOMBRES
   ================================================== */

function normalizarNombre(valor) {
    if (typeof valor !== 'string') {
        return null;
    }

    const nombre = valor
        .normalize('NFC')
        .trim()
        .replace(/\s+/gu, ' ')
        .toUpperCase()
        .normalize('NFC');

    if (
        !nombre ||
        Array.from(nombre).length > LIMITES.NOMBRE
    ) {
        return null;
    }

    return nombre;
}


function construirClaveNombre(nombre) {
    return nombre
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toUpperCase();
}


/* ==================================================
   VALIDACION DE LA SOLICITUD
   ================================================== */

function validarSolicitud(datos, confirmacion = false) {
    validarObjeto(
        datos,

        confirmacion
            ? ['filas', 'huella']
            : ['filas']
    );

    if (
        !Array.isArray(datos.filas) ||
        datos.filas.length === 0
    ) {
        throw new ImportacionFixtureError(
            'El archivo debe contener al menos un partido.'
        );
    }

    if (datos.filas.length > LIMITES.FILAS) {
        throw new ImportacionFixtureError(
            `La importación no puede superar los ${LIMITES.FILAS} partidos por operación.`
        );
    }

    if (
        confirmacion &&
        (
            typeof datos.huella !== 'string' ||
            !/^[a-f0-9]{64}$/.test(datos.huella)
        )
    ) {
        throw new ImportacionFixtureError(
            'Debés previsualizar el fixture antes de confirmar su importación.'
        );
    }
}


/* ==================================================
   TRATAMIENTO DE ERRORES
   ================================================== */

function procesarErrorPersistencia(error) {
    if (error instanceof ImportacionFixtureError) {
        throw error;
    }

    if (error instanceof partidoService.PartidoError) {
        throw new ImportacionFixtureError(
            error.message,
            error.status
        );
    }

    switch (error.code) {
        case 'ER_DUP_ENTRY':
            throw new ImportacionFixtureError(
                'Se detectaron jornadas o participaciones duplicadas. Volvé a previsualizar el fixture.',
                409
            );

        case 'ER_ROW_IS_REFERENCED':
        case 'ER_ROW_IS_REFERENCED_2':
        case 'ER_NO_REFERENCED_ROW':
        case 'ER_NO_REFERENCED_ROW_2':
            throw new ImportacionFixtureError(
                'El contexto deportivo fue modificado durante la importación.',
                409
            );

        case 'ER_LOCK_DEADLOCK':
        case 'ER_LOCK_WAIT_TIMEOUT':
            throw new ImportacionFixtureError(
                'La importación entró en conflicto con otra operación. Intentá nuevamente.',
                409
            );

        default:
            throw error;
    }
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
                    throw new ImportacionFixtureError(
                        'La categoría no existe o no pertenece al contexto deportivo indicado.',
                        404
                    );
                }

                validarContextoHabilitado(contexto);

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
   CONSTRUIR INDICE DE EQUIPOS
   ================================================== */

function construirIndiceEquipos(distribucion) {
    const indice = new Map();

    for (const equipo of distribucion) {
        const nombre = normalizarNombre(
            equipo.equipo_nombre
        );

        if (!nombre) {
            throw new Error(
                'Se detectó un nombre de equipo incompatible con el catálogo.'
            );
        }

        const clave = construirClaveNombre(
            nombre
        );

        if (!indice.has(clave)) {
            indice.set(clave, []);
        }

        indice.get(clave).push(equipo);
    }

    return indice;
}


/* ==================================================
   RESOLVER EQUIPO POR NOMBRE
   ================================================== */

function resolverEquipo(
    nombre,
    condicion,
    indice,
    errores
) {
    if (!nombre) {
        errores.push(
            `El nombre del equipo ${condicion} es inválido.`
        );

        return null;
    }

    const clave = construirClaveNombre(nombre);

    const coincidencias =
        indice.get(clave) || [];

    if (coincidencias.length === 0) {
        errores.push(
            `El equipo ${nombre} no está inscripto en esta categoría.`
        );

        return null;
    }

    if (coincidencias.length !== 1) {
        errores.push(
            `El nombre ${nombre} tiene coincidencias ambiguas.`
        );

        return null;
    }

    const equipo = coincidencias[0];

    if (
        equipo.inscripcion_estado !== 'INSCRIPTO'
    ) {
        errores.push(
            `El equipo ${equipo.equipo_nombre} está retirado.`
        );
    }

    if (equipo.zona_id == null) {
        errores.push(
            `El equipo ${equipo.equipo_nombre} no tiene una zona asignada.`
        );
    }

    return equipo;
}


/* ==================================================
   CONSTRUIR INDICE DE PARTICIPACIONES EXISTENTES
   ================================================== */

function construirIndiceOcupados(partidos) {
    const ocupados = new Map();

    for (const partido of partidos) {
        const numero = partido.jornada_numero;

        if (!ocupados.has(numero)) {
            ocupados.set(numero, new Set());
        }

        const equipos = ocupados.get(numero);

        equipos.add(partido.equipo_local_id);
        equipos.add(partido.equipo_visitante_id);
    }

    return ocupados;
}


/* ==================================================
   VALIDAR FILA INDIVIDUAL
   ================================================== */

function validarFila(
    datos,
    indice,
    jornadasPorNumero,
    equiposPorNombre,
    equiposOcupados
) {
    const errores = [];

    const fila = {
        fila: indice + 2,

        jornada: null,
        jornada_id: null,

        local: null,
        visitante: null,

        equipo_local_id: null,
        equipo_visitante_id: null,

        zona_local_id: null,
        zona_visitante_id: null,

        zona_local_nombre: null,
        zona_visitante_nombre: null,

        tipo: null,

        errores
    };

    if (!esObjeto(datos)) {
        errores.push(
            'La estructura de la fila es inválida.'
        );

        return fila;
    }

    const camposPermitidos = [
        'fila',
        'jornada',
        'local',
        'visitante'
    ];

    for (const campo of Object.keys(datos)) {
        if (!camposPermitidos.includes(campo)) {
            errores.push(
                `El campo ${campo} no está permitido.`
            );
        }
    }


    /* IDENTIFICAR FILA ORIGINAL DE EXCEL */

    if (datos.fila !== undefined) {
        const numeroFila = enteroPositivo(
            datos.fila
        );

        if (
            numeroFila === null ||
            numeroFila < 2 ||
            numeroFila > 1048576
        ) {
            errores.push(
                'El número de fila del archivo es inválido.'
            );

        } else {
            fila.fila = numeroFila;
        }
    }


    /* VALIDAR JORNADA */

    fila.jornada = enteroPositivo(
        datos.jornada
    );

    if (fila.jornada === null) {
        errores.push(
            'La jornada debe ser un número entero positivo.'
        );

    } else {
        fila.jornada_id =
            jornadasPorNumero.get(
                fila.jornada
            )?.id ?? null;
    }


    /* NORMALIZAR NOMBRES */

    fila.local = normalizarNombre(
        datos.local
    );

    fila.visitante = normalizarNombre(
        datos.visitante
    );


    /* RESOLVER EQUIPOS */

    const local = resolverEquipo(
        fila.local,
        'local',
        equiposPorNombre,
        errores
    );

    const visitante = resolverEquipo(
        fila.visitante,
        'visitante',
        equiposPorNombre,
        errores
    );


    /* INCORPORAR INFORMACION DE EQUIPOS */

    if (local) {
        fila.local = local.equipo_nombre;

        fila.equipo_local_id =
            local.equipo_id;

        fila.zona_local_id =
            local.zona_id;

        fila.zona_local_nombre =
            local.zona_nombre;
    }

    if (visitante) {
        fila.visitante =
            visitante.equipo_nombre;

        fila.equipo_visitante_id =
            visitante.equipo_id;

        fila.zona_visitante_id =
            visitante.zona_id;

        fila.zona_visitante_nombre =
            visitante.zona_nombre;
    }


    /* VALIDAR ENFRENTAMIENTO */

    if (
        local &&
        visitante &&
        local.equipo_id === visitante.equipo_id
    ) {
        errores.push(
            'Un equipo no puede enfrentarse consigo mismo.'
        );
    }


    /* DETERMINAR TIPO DE PARTIDO */

    if (
        fila.zona_local_id != null &&
        fila.zona_visitante_id != null
    ) {
        fila.tipo =
            fila.zona_local_id ===
            fila.zona_visitante_id

                ? 'ZONAL'

                : 'INTERZONAL';
    }


    /* COMPROBAR PARTIDOS YA EXISTENTES */

    const ocupados =
        equiposOcupados.get(
            fila.jornada
        ) || new Set();

    for (const equipo of [local, visitante]) {
        if (
            equipo &&
            ocupados.has(equipo.equipo_id)
        ) {
            errores.push(
                `El equipo ${equipo.equipo_nombre} ya tiene un partido asignado en la jornada ${fila.jornada}.`
            );
        }
    }

    return fila;
}


/* ==================================================
   VALIDAR DUPLICADOS DENTRO DE LA IMPORTACION
   ================================================== */

function validarDuplicados(filas) {
    const participaciones = new Map();

    for (const fila of filas) {
        if (fila.jornada === null) {
            continue;
        }

        const equipos = [
            {
                id: fila.equipo_local_id,
                nombre: fila.local
            },
            {
                id: fila.equipo_visitante_id,
                nombre: fila.visitante
            }
        ];

        const registrados = new Set();

        for (const equipo of equipos) {
            if (
                equipo.id === null ||
                registrados.has(equipo.id)
            ) {
                continue;
            }

            registrados.add(equipo.id);

            const clave =
                `${fila.jornada}:${equipo.id}`;

            if (!participaciones.has(clave)) {
                participaciones.set(
                    clave,
                    {
                        nombre: equipo.nombre,
                        jornada: fila.jornada,
                        filas: []
                    }
                );
            }

            participaciones
                .get(clave)
                .filas
                .push(fila);
        }
    }

    for (const registro of participaciones.values()) {
        if (registro.filas.length <= 1) {
            continue;
        }

        const mensaje =
            `El equipo ${registro.nombre} aparece más de una vez en la jornada ${registro.jornada} del archivo.`;

        for (const fila of registro.filas) {
            fila.errores.push(mensaje);
        }
    }
}


/* ==================================================
   CONSTRUIR RESUMEN DE IMPORTACION
   ================================================== */

function construirResumen(filas) {
    const jornadas = new Set();
    const jornadasNuevas = new Set();

    for (const fila of filas) {
        if (fila.jornada === null) {
            continue;
        }

        jornadas.add(fila.jornada);

        if (fila.jornada_id === null) {
            jornadasNuevas.add(
                fila.jornada
            );
        }
    }

    return {
        filas: filas.length,

        filas_validas: filas.filter(
            fila => fila.errores.length === 0
        ).length,

        filas_invalidas: filas.filter(
            fila => fila.errores.length > 0
        ).length,

        jornadas: jornadas.size,

        jornadas_nuevas: jornadasNuevas.size,

        jornadas_existentes:
            jornadas.size -
            jornadasNuevas.size,

        partidos_zonales: filas.filter(
            fila => fila.tipo === 'ZONAL'
        ).length,

        partidos_interzonales: filas.filter(
            fila => fila.tipo === 'INTERZONAL'
        ).length
    };
}


/* ==================================================
   GENERAR HUELLA DE PREVISUALIZACION
   ================================================== */

function generarHuella(ids, filas) {
    const contenido = JSON.stringify({
        torneo_id: ids.torneoId,
        edicion_id: ids.edicionId,
        categoria_id: ids.categoriaId,
        filas
    });

    return crypto
        .createHash('sha256')
        .update(contenido, 'utf8')
        .digest('hex');
}


/* ==================================================
   ANALIZAR FIXTURE EN CONEXION EXISTENTE
   ================================================== */

async function analizarFixture(
    ids,
    datos,
    conexion
) {
    const jornadas =
        await jornadaRepository.listar(
            ids.categoriaId,
            conexion
        );

    const distribucion =
        await partidoRepository.listarDistribucion(
            ids.categoriaId,
            conexion
        );

    const partidos =
        await partidoRepository.listarPorCategoria(
            ids.categoriaId,
            conexion
        );


    /* CONSTRUIR INDICES */

    const jornadasPorNumero = new Map(
        jornadas.map(
            jornada => [
                jornada.numero,
                jornada
            ]
        )
    );

    const equiposPorNombre =
        construirIndiceEquipos(
            distribucion
        );

    const equiposOcupados =
        construirIndiceOcupados(
            partidos
        );


    /* VALIDAR TODAS LAS FILAS */

    const filas = datos.filas.map(
        (fila, indice) =>
            validarFila(
                fila,
                indice,
                jornadasPorNumero,
                equiposPorNombre,
                equiposOcupados
            )
    );


    /* VALIDAR DUPLICADOS INTERNOS */

    validarDuplicados(filas);


    /* CONSTRUIR RESULTADO */

    const resumen =
        construirResumen(filas);

    const valida =
        resumen.filas_invalidas === 0;

    return {
        valida,

        filas,

        resumen,

        huella: valida

            ? generarHuella(ids, filas)

            : null
    };
}


/* ==================================================
   PREVISUALIZAR IMPORTACION
   ================================================== */

async function previsualizarImportacion(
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

    validarSolicitud(datos);

    return operarEnContexto(
        ids,

        async (conexion) => {
            return analizarFixture(
                ids,
                datos,
                conexion
            );
        }
    );
}


/* ==================================================
   AGRUPAR FILAS POR JORNADA
   ================================================== */

function agruparPorJornada(filas) {
    const grupos = new Map();

    for (const fila of filas) {
        if (!grupos.has(fila.jornada)) {
            grupos.set(
                fila.jornada,
                {
                    numero: fila.jornada,

                    jornada_id:
                        fila.jornada_id,

                    partidos: []
                }
            );
        }

        grupos
            .get(fila.jornada)
            .partidos
            .push({
                equipo_local_id:
                    fila.equipo_local_id,

                equipo_visitante_id:
                    fila.equipo_visitante_id
            });
    }

    return [...grupos.values()].sort(
        (a, b) => a.numero - b.numero
    );
}


/* ==================================================
   CONFIRMAR IMPORTACION
   ================================================== */

async function confirmarImportacion(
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

    validarSolicitud(
        datos,
        true
    );

    return operarEnContexto(
        ids,

        async (conexion) => {
            /*
                El contexto deportivo se encuentra
                bloqueado durante toda la operación.

                La previsualización nunca sustituye
                las validaciones de confirmación.
            */

            const analisis =
                await analizarFixture(
                    ids,
                    datos,
                    conexion
                );


            /* RECHAZAR IMPORTACION INVALIDA */

            if (!analisis.valida) {
                throw new ImportacionFixtureError(
                    'El fixture contiene errores. No se importó ningún partido.',
                    409,
                    analisis
                );
            }


            /* VERIFICAR HUELLA DE PREVISUALIZACION */

            if (analisis.huella !== datos.huella) {
                throw new ImportacionFixtureError(
                    'Los datos del fixture o del contexto deportivo cambiaron. Debés revisar la nueva previsualización.',
                    409,
                    analisis
                );
            }


            /* AGRUPAR PARTIDOS */

            const grupos =
                agruparPorJornada(
                    analisis.filas
                );

            const jornadasCreadas = [];

            const partidosCreados = [];


            /* PROCESAR JORNADAS */

            for (const grupo of grupos) {
                let jornadaId =
                    grupo.jornada_id;


                /* CREAR JORNADA SI NO EXISTE */

                if (jornadaId === null) {
                    jornadaId =
                        await jornadaRepository.crear(
                            ids.categoriaId,
                            grupo.numero,
                            conexion
                        );

                    if (
                        !Number.isSafeInteger(jornadaId) ||
                        jornadaId <= 0
                    ) {
                        throw new Error(
                            'No se pudo obtener el identificador de la jornada creada.'
                        );
                    }

                    jornadasCreadas.push({
                        id: jornadaId,
                        numero: grupo.numero
                    });
                }


                /* CREAR PARTIDOS EN LA MISMA TRANSACCION */

                const resultado =
                    await partidoService.crearPartidosEnTransaccion(
                        ids.torneoId,
                        ids.edicionId,
                        ids.categoriaId,
                        jornadaId,
                        {
                            partidos:
                                grupo.partidos
                        },
                        conexion
                    );

                if (
                    resultado.total !==
                    grupo.partidos.length
                ) {
                    throw new Error(
                        'La cantidad de partidos creados no coincide con la importación.'
                    );
                }

                partidosCreados.push(
                    ...resultado.partidos
                );
            }


            /* VERIFICACION FINAL */

            if (
                partidosCreados.length !==
                analisis.filas.length
            ) {
                throw new Error(
                    'No se pudo completar la totalidad del fixture.'
                );
            }


            /* RESULTADO DE LA OPERACION */

            return {
                jornadas_creadas:
                    jornadasCreadas,

                partidos:
                    partidosCreados,

                resumen: {
                    jornadas_procesadas:
                        grupos.length,

                    jornadas_creadas:
                        jornadasCreadas.length,

                    jornadas_existentes:
                        grupos.length -
                        jornadasCreadas.length,

                    partidos_creados:
                        partidosCreados.length,

                    partidos_zonales:
                        analisis.resumen.partidos_zonales,

                    partidos_interzonales:
                        analisis.resumen.partidos_interzonales
                }
            };
        },

        true
    );
}


/* ==================================================
   EXPORTACIONES
   ================================================== */

module.exports = {
    ImportacionFixtureError,
    LIMITES,

    previsualizarImportacion,
    confirmarImportacion
};