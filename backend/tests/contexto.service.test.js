
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');


/* ==================================================
   ALTO-SISTEMA
   HU-008 — CONTEXTO DEPORTIVO GLOBAL
   PRUEBAS UNITARIAS DEL SERVICIO
   ================================================== */


/* SELECCIONES DE REFERENCIA */

const VACIO = Object.freeze({
    torneoId: null,
    edicionId: null,
    categoriaId: null,
    incluirHistoricos: false
});

const COMPLETO = Object.freeze({
    torneoId: 1,
    edicionId: 10,
    categoriaId: 100,
    incluirHistoricos: false
});


/* ENTORNO SIMULADO */

let torneos;
let ediciones;
let categorias;
let llamadas;
let errorRepositorio;


/* REPOSITORIO SIMULADO */

const repository = {

    async obtenerCatalogo({
        torneoId = null,
        edicionId = null
    } = {}) {

        llamadas.push({
            torneoId,
            edicionId
        });

        if (errorRepositorio) {
            throw errorRepositorio;
        }

        const edicionesDelTorneo =
            ediciones.filter(
                edicion =>
                    edicion.torneo_id === torneoId
            );

        const edicionValida =
            edicionesDelTorneo.some(
                edicion => edicion.id === edicionId
            );

        return {

            torneos: structuredClone(torneos),

            ediciones: structuredClone(
                edicionesDelTorneo
            ),

            categorias: edicionValida

                ? structuredClone(
                    categorias.filter(
                        categoria =>
                            categoria.edicion_id === edicionId
                    )
                )

                : []

        };

    }

};


/* INYECCION DEL REPOSITORIO */

const rutaRepositorio = require.resolve(
    '../src/repositories/contexto.repository'
);

const cacheOriginal =
    require.cache[rutaRepositorio];

require.cache[rutaRepositorio] = {
    id: rutaRepositorio,
    filename: rutaRepositorio,
    loaded: true,
    exports: repository
};

const service = require(
    '../src/services/contexto.service'
);

if (cacheOriginal) {

    require.cache[rutaRepositorio] =
        cacheOriginal;

} else {

    delete require.cache[rutaRepositorio];

}

const { ContextoError } = service;


/* REINICIO DEL ENTORNO */

test.beforeEach(() => {

    torneos = [

        {
            id: 1,
            nombre: 'ALTO TORNEO',
            estado: 'ACTIVO'
        },

        {
            id: 2,
            nombre: 'OTRO TORNEO',
            estado: 'ACTIVO'
        },

        {
            id: 3,
            nombre: 'TORNEO HISTORICO',
            estado: 'ARCHIVADO'
        },

        {
            id: 4,
            nombre: 'TORNEO SIN EDICIONES',
            estado: 'ACTIVO'
        }

    ];

    ediciones = [

        {
            id: 10,
            torneo_id: 1,
            nombre: 'NOCTURNO 2027',
            estado: 'EN_CURSO'
        },

        {
            id: 11,
            torneo_id: 1,
            nombre: 'DIURNO 2027',
            estado: 'PLANIFICADA'
        },

        {
            id: 12,
            torneo_id: 1,
            nombre: 'NOCTURNO 2026',
            estado: 'FINALIZADA'
        },

        {
            id: 20,
            torneo_id: 2,
            nombre: 'EDICION 2027',
            estado: 'EN_CURSO'
        },

        {
            id: 30,
            torneo_id: 3,
            nombre: 'EDICION HISTORICA',
            estado: 'FINALIZADA'
        }

    ];

    categorias = [

        {
            id: 100,
            edicion_id: 10,
            nombre: 'LIBRE',
            estado: 'ACTIVA'
        },

        {
            id: 101,
            edicion_id: 10,
            nombre: 'SENIOR +35',
            estado: 'ACTIVA'
        },

        {
            id: 102,
            edicion_id: 10,
            nombre: 'CATEGORIA ARCHIVADA',
            estado: 'ARCHIVADA'
        },

        {
            id: 120,
            edicion_id: 12,
            nombre: 'LIBRE 2026',
            estado: 'ACTIVA'
        },

        {
            id: 200,
            edicion_id: 20,
            nombre: 'FEMENINO',
            estado: 'ACTIVA'
        }

    ];

    llamadas = [];

    errorRepositorio = null;

});


/* FUNCIONES AUXILIARES */

function obtenerIds(entidades) {

    return entidades.map(
        entidad => entidad.id
    );

}


async function comprobarError(
    operacion,
    status
) {

    await assert.rejects(

        operacion,

        error => {

            assert.ok(
                error instanceof ContextoError
            );

            assert.equal(
                error.status,
                status
            );

            return true;

        }

    );

}


/* ==================================================
   A — CONTEXTO INICIAL
   ================================================== */

test('Una sesion nueva comienza sin contexto', async () => {

    const resultado =
        await service.obtenerContexto();

    assert.deepEqual(
        resultado.seleccion,
        VACIO
    );

    assert.equal(resultado.torneo, null);
    assert.equal(resultado.edicion, null);
    assert.equal(resultado.categoria, null);
    assert.equal(resultado.completo, false);
    assert.equal(resultado.historico, false);

});


test('El contexto inicial excluye torneos archivados', async () => {

    const resultado =
        await service.obtenerContexto();

    assert.deepEqual(
        obtenerIds(resultado.opciones.torneos),
        [1, 2, 4]
    );

    assert.deepEqual(
        resultado.opciones.ediciones,
        []
    );

    assert.deepEqual(
        resultado.opciones.categorias,
        []
    );

});


test('El contexto inicial realiza una sola consulta', async () => {

    await service.obtenerContexto();

    assert.deepEqual(llamadas, [
        {
            torneoId: null,
            edicionId: null
        }
    ]);

});


/* ==================================================
   B — SELECCION JERARQUICA
   ================================================== */

test('Permite seleccionar solamente un torneo', async () => {

    const resultado =
        await service.actualizarContexto({
            ...VACIO,
            torneoId: 1
        });

    assert.equal(resultado.torneo.id, 1);
    assert.equal(resultado.edicion, null);
    assert.equal(resultado.categoria, null);
    assert.equal(resultado.completo, false);

    assert.deepEqual(
        obtenerIds(resultado.opciones.ediciones),
        [10, 11]
    );

});


test('Permite seleccionar torneo y edicion', async () => {

    const resultado =
        await service.actualizarContexto({
            ...VACIO,
            torneoId: 1,
            edicionId: 10
        });

    assert.equal(resultado.torneo.id, 1);
    assert.equal(resultado.edicion.id, 10);
    assert.equal(resultado.categoria, null);
    assert.equal(resultado.completo, false);

    assert.deepEqual(
        obtenerIds(resultado.opciones.categorias),
        [100, 101]
    );

});


test('Permite establecer un contexto completo', async () => {

    const resultado =
        await service.actualizarContexto(
            COMPLETO
        );

    assert.deepEqual(
        resultado.seleccion,
        COMPLETO
    );

    assert.equal(resultado.completo, true);
    assert.equal(resultado.torneo.id, 1);
    assert.equal(resultado.edicion.id, 10);
    assert.equal(resultado.categoria.id, 100);

});


test('Permite cambiar de categoria', async () => {

    const resultado =
        await service.actualizarContexto({
            ...COMPLETO,
            categoriaId: 101
        });

    assert.equal(
        resultado.categoria.nombre,
        'SENIOR +35'
    );

    assert.equal(resultado.completo, true);

});


test('Admite un torneo sin ediciones', async () => {

    const resultado =
        await service.actualizarContexto({
            ...VACIO,
            torneoId: 4
        });

    assert.equal(resultado.torneo.id, 4);
    assert.equal(resultado.completo, false);

    assert.deepEqual(
        resultado.opciones.ediciones,
        []
    );

});


test('Admite una edicion sin categorias', async () => {

    const resultado =
        await service.actualizarContexto({
            ...VACIO,
            torneoId: 1,
            edicionId: 11
        });

    assert.equal(resultado.edicion.id, 11);
    assert.equal(resultado.completo, false);

    assert.deepEqual(
        resultado.opciones.categorias,
        []
    );

});


/* ==================================================
   C — HISTORICOS
   ================================================== */

test('El filtro incluye torneos archivados', async () => {

    const resultado =
        await service.actualizarContexto({
            ...VACIO,
            incluirHistoricos: true
        });

    assert.deepEqual(
        obtenerIds(resultado.opciones.torneos),
        [1, 2, 3, 4]
    );

});


test('El filtro incluye ediciones finalizadas', async () => {

    const resultado =
        await service.actualizarContexto({
            ...VACIO,
            torneoId: 1,
            incluirHistoricos: true
        });

    assert.deepEqual(
        obtenerIds(resultado.opciones.ediciones),
        [10, 11, 12]
    );

});


test('El filtro incluye categorias archivadas', async () => {

    const resultado =
        await service.actualizarContexto({
            ...COMPLETO,
            incluirHistoricos: true
        });

    assert.deepEqual(
        obtenerIds(resultado.opciones.categorias),
        [100, 101, 102]
    );

});


test('Permite seleccionar un torneo archivado con el filtro activo', async () => {

    const resultado =
        await service.actualizarContexto({
            ...VACIO,
            torneoId: 3,
            incluirHistoricos: true
        });

    assert.equal(resultado.historico, true);
    assert.equal(resultado.torneo.id, 3);

});


test('Permite seleccionar una edicion finalizada', async () => {

    const resultado =
        await service.actualizarContexto({
            torneoId: 1,
            edicionId: 12,
            categoriaId: 120,
            incluirHistoricos: true
        });

    assert.equal(resultado.completo, true);
    assert.equal(resultado.historico, true);

});


test('Permite seleccionar una categoria archivada', async () => {

    const resultado =
        await service.actualizarContexto({
            ...COMPLETO,
            categoriaId: 102,
            incluirHistoricos: true
        });

    assert.equal(resultado.completo, true);
    assert.equal(resultado.historico, true);

});


test('Rechaza torneos archivados sin filtro de historicos', async () => {

    await comprobarError(

        () => service.actualizarContexto({
            ...VACIO,
            torneoId: 3
        }),

        409

    );

});


test('Rechaza ediciones finalizadas sin filtro de historicos', async () => {

    await comprobarError(

        () => service.actualizarContexto({
            ...VACIO,
            torneoId: 1,
            edicionId: 12
        }),

        409

    );

});


test('Rechaza categorias archivadas sin filtro de historicos', async () => {

    await comprobarError(

        () => service.actualizarContexto({
            ...COMPLETO,
            categoriaId: 102
        }),

        409

    );

});


test('Permite desactivar historicos con una seleccion operativa', async () => {

    const resultado =
        await service.actualizarContexto(
            COMPLETO
        );

    assert.equal(
        resultado.seleccion.incluirHistoricos,
        false
    );

    assert.equal(resultado.historico, false);

});


/* ==================================================
   D — VALIDACION DE JERARQUIAS
   ================================================== */

test('Rechaza un torneo inexistente', async () => {

    await comprobarError(

        () => service.actualizarContexto({
            ...VACIO,
            torneoId: 999
        }),

        409

    );

});


test('Rechaza una edicion de otro torneo', async () => {

    await comprobarError(

        () => service.actualizarContexto({
            ...VACIO,
            torneoId: 1,
            edicionId: 20
        }),

        409

    );

});


test('Rechaza una categoria de otra edicion', async () => {

    await comprobarError(

        () => service.actualizarContexto({
            ...COMPLETO,
            categoriaId: 200
        }),

        409

    );

});


test('Rechaza una edicion inexistente', async () => {

    await comprobarError(

        () => service.actualizarContexto({
            ...VACIO,
            torneoId: 1,
            edicionId: 999
        }),

        409

    );

});


test('Rechaza una categoria inexistente', async () => {

    await comprobarError(

        () => service.actualizarContexto({
            ...COMPLETO,
            categoriaId: 999
        }),

        409

    );

});


test('Rechaza una edicion sin torneo', async () => {

    await comprobarError(

        () => service.actualizarContexto({
            ...VACIO,
            edicionId: 10
        }),

        400

    );

});


test('Rechaza una categoria sin edicion', async () => {

    await comprobarError(

        () => service.actualizarContexto({
            ...VACIO,
            torneoId: 1,
            categoriaId: 100
        }),

        400

    );

});


/* ==================================================
   E — VALIDACION DE SOLICITUDES
   ================================================== */

for (const [nombre, valor] of [

    ['cero', 0],
    ['negativo', -1],
    ['decimal', 1.5],
    ['texto numerico', '1'],
    ['texto invalido', 'abc'],
    ['booleano', true],
    ['objeto', {}],
    ['arreglo', []],
    ['indefinido', undefined],
    ['NaN', NaN],
    ['infinito', Infinity],
    ['fuera de rango', 2147483648]

]) {

    for (const campo of [

        'torneoId',
        'edicionId',
        'categoriaId'

    ]) {

        test(
            `Rechaza ${campo} invalido: ${nombre}`,
            async () => {

                await comprobarError(

                    () => service.actualizarContexto({
                        ...COMPLETO,
                        [campo]: valor
                    }),

                    400

                );

                assert.equal(
                    llamadas.length,
                    0
                );

            }
        );

    }

}


for (const campo of Object.keys(VACIO)) {

    test(
        `Rechaza una solicitud sin ${campo}`,
        async () => {

            const datos = {
                ...VACIO
            };

            delete datos[campo];

            await comprobarError(

                () => service.actualizarContexto(
                    datos
                ),

                400

            );

        }
    );

}


test('Rechaza campos desconocidos', async () => {

    await comprobarError(

        () => service.actualizarContexto({
            ...VACIO,
            usuarioId: 999
        }),

        400

    );

});


for (const [nombre, valor] of [

    ['texto', 'true'],
    ['numero', 1],
    ['nulo', null],
    ['objeto', {}]

]) {

    test(
        `Rechaza filtro de historicos invalido: ${nombre}`,
        async () => {

            await comprobarError(

                () => service.actualizarContexto({
                    ...VACIO,
                    incluirHistoricos: valor
                }),

                400

            );

        }
    );

}


for (const [nombre, valor] of [

    ['nulo', null],
    ['indefinido', undefined],
    ['texto', 'contexto'],
    ['numero', 1],
    ['arreglo', []]

]) {

    test(
        `Rechaza cuerpo de solicitud invalido: ${nombre}`,
        async () => {

            await comprobarError(

                () => service.actualizarContexto(
                    valor
                ),

                400

            );

        }
    );

}


/* ==================================================
   F — RECUPERACION Y REVALIDACION
   ================================================== */

test('Recupera una seleccion guardada valida', async () => {

    const resultado =
        await service.obtenerContexto(
            COMPLETO
        );

    assert.deepEqual(
        resultado.seleccion,
        COMPLETO
    );

    assert.equal(resultado.completo, true);

});


test('Normaliza una seleccion guardada invalida', async () => {

    const resultado =
        await service.obtenerContexto({
            torneoId: 'incorrecto',
            edicionId: 10,
            categoriaId: 100,
            incluirHistoricos: 'true'
        });

    assert.deepEqual(
        resultado.seleccion,
        VACIO
    );

});


test('Actualiza el nombre del torneo seleccionado', async () => {

    torneos[0].nombre =
        'ALTO TORNEO RENOMBRADO';

    const resultado =
        await service.obtenerContexto(
            COMPLETO
        );

    assert.equal(
        resultado.torneo.nombre,
        'ALTO TORNEO RENOMBRADO'
    );

    assert.deepEqual(
        resultado.seleccion,
        COMPLETO
    );

});


test('Actualiza el nombre de la edicion seleccionada', async () => {

    ediciones[0].nombre =
        'NOCTURNO RENOMBRADO';

    const resultado =
        await service.obtenerContexto(
            COMPLETO
        );

    assert.equal(
        resultado.edicion.nombre,
        'NOCTURNO RENOMBRADO'
    );

});


test('Actualiza el nombre de la categoria seleccionada', async () => {

    categorias[0].nombre =
        'LIBRE RENOMBRADA';

    const resultado =
        await service.obtenerContexto(
            COMPLETO
        );

    assert.equal(
        resultado.categoria.nombre,
        'LIBRE RENOMBRADA'
    );

});


test('Invalida todo el contexto si desaparece el torneo', async () => {

    torneos = torneos.filter(
        torneo => torneo.id !== 1
    );

    const resultado =
        await service.obtenerContexto(
            COMPLETO
        );

    assert.deepEqual(
        resultado.seleccion,
        VACIO
    );

    assert.deepEqual(
        resultado.opciones.ediciones,
        []
    );

    assert.deepEqual(
        resultado.opciones.categorias,
        []
    );

});


test('Conserva el torneo si desaparece la edicion', async () => {

    ediciones = ediciones.filter(
        edicion => edicion.id !== 10
    );

    const resultado =
        await service.obtenerContexto(
            COMPLETO
        );

    assert.deepEqual(
        resultado.seleccion,
        {
            ...VACIO,
            torneoId: 1
        }
    );

    assert.equal(resultado.completo, false);

});


test('Conserva torneo y edicion si desaparece la categoria', async () => {

    categorias = categorias.filter(
        categoria => categoria.id !== 100
    );

    const resultado =
        await service.obtenerContexto(
            COMPLETO
        );

    assert.deepEqual(
        resultado.seleccion,
        {
            ...VACIO,
            torneoId: 1,
            edicionId: 10
        }
    );

    assert.equal(resultado.categoria, null);
    assert.equal(resultado.completo, false);

});


test('No sustituye automaticamente una categoria eliminada', async () => {

    categorias = categorias.filter(
        categoria => categoria.id !== 100
    );

    const resultado =
        await service.obtenerContexto(
            COMPLETO
        );

    assert.ok(
        resultado.opciones.categorias.some(
            categoria => categoria.id === 101
        )
    );

    assert.equal(
        resultado.seleccion.categoriaId,
        null
    );

});


test('Revalida una jerarquia guardada incompatible', async () => {

    const resultado =
        await service.obtenerContexto({
            torneoId: 1,
            edicionId: 20,
            categoriaId: 200,
            incluirHistoricos: false
        });

    assert.deepEqual(
        resultado.seleccion,
        {
            ...VACIO,
            torneoId: 1
        }
    );

});


test('Conserva un torneo que pasa a estar archivado', async () => {

    torneos[0].estado = 'ARCHIVADO';

    const resultado =
        await service.obtenerContexto(
            COMPLETO
        );

    assert.equal(resultado.completo, true);
    assert.equal(resultado.historico, true);

    assert.equal(
        resultado.seleccion.incluirHistoricos,
        true
    );

});


test('Conserva una edicion que pasa a estar finalizada', async () => {

    ediciones[0].estado = 'FINALIZADA';

    const resultado =
        await service.obtenerContexto(
            COMPLETO
        );

    assert.equal(resultado.completo, true);
    assert.equal(resultado.historico, true);

    assert.equal(
        resultado.seleccion.incluirHistoricos,
        true
    );

});


test('Conserva una categoria que pasa a estar archivada', async () => {

    categorias[0].estado = 'ARCHIVADA';

    const resultado =
        await service.obtenerContexto(
            COMPLETO
        );

    assert.equal(resultado.completo, true);
    assert.equal(resultado.historico, true);

    assert.equal(
        resultado.seleccion.incluirHistoricos,
        true
    );

});


/* ==================================================
   G — LIMPIEZA Y ERRORES
   ================================================== */

test('Limpiar contexto restablece la seleccion inicial', async () => {

    const resultado =
        await service.limpiarContexto();

    assert.deepEqual(
        resultado.seleccion,
        VACIO
    );

    assert.equal(resultado.completo, false);
    assert.equal(resultado.historico, false);

    assert.deepEqual(
        resultado.opciones.ediciones,
        []
    );

    assert.deepEqual(
        resultado.opciones.categorias,
        []
    );

});


test('Propaga errores temporales del repositorio', async () => {

    errorRepositorio = new Error(
        'Conexion no disponible'
    );

    await assert.rejects(

        () => service.obtenerContexto(
            COMPLETO
        ),

        error => error === errorRepositorio

    );

});


test('Propaga errores durante la actualizacion', async () => {

    errorRepositorio = new Error(
        'Error temporal de MySQL'
    );

    await assert.rejects(

        () => service.actualizarContexto(
            COMPLETO
        ),

        error => error === errorRepositorio

    );

});


test('No modifica el objeto original de seleccion', async () => {

    const seleccion = {
        ...COMPLETO
    };

    const anterior = {
        ...seleccion
    };

    await service.actualizarContexto(
        seleccion
    );

    assert.deepEqual(
        seleccion,
        anterior
    );

});
