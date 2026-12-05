'use strict';

const {
    test,
    beforeEach
} = require('node:test');

const assert = require('node:assert/strict');


/* ==================================================
   REPOSITORIO SIMULADO
   ================================================== */

const conexionSimulada = Object.freeze({
    prueba: true
});

let contextos;
let equipos;
let inscripciones;
let asignacionesZonas;
let participacionesPartidos;
let llamadas;
let fallos;
let siguienteId;


/* FUNCIONES AUXILIARES */

function registrar(metodo, argumentos = []) {
    llamadas.push({
        metodo,
        argumentos
    });

    const fallo = fallos[metodo];

    if (typeof fallo === 'function') {
        fallo(cantidadLlamadas(metodo));

    } else if (fallo) {
        throw fallo;
    }
}


function cantidadLlamadas(metodo) {
    return llamadas.filter(
        llamada => llamada.metodo === metodo
    ).length;
}


function verificarConexion(conexion) {
    assert.equal(
        conexion,
        conexionSimulada,
        'La operación debe utilizar la conexión transaccional.'
    );
}


function copiar(registro) {
    return registro
        ? { ...registro }
        : null;
}


function buscarContexto(
    torneoId,
    edicionId,
    categoriaId
) {
    return contextos.find(contexto =>
        contexto.torneo_id === torneoId &&
        contexto.edicion_id === edicionId &&
        contexto.categoria_id === categoriaId
    );
}


function buscarEquipo(equipoId) {
    return equipos.find(
        equipo => equipo.id === equipoId
    );
}


function buscarInscripcion(
    categoriaId,
    inscripcionId
) {
    return inscripciones.find(inscripcion =>
        inscripcion.categoria_id === categoriaId &&
        inscripcion.id === inscripcionId
    );
}


function buscarInscripcionPorEquipo(
    categoriaId,
    equipoId
) {
    return inscripciones.find(inscripcion =>
        inscripcion.categoria_id === categoriaId &&
        inscripcion.equipo_id === equipoId
    );
}


function completarInscripcion(inscripcion) {
    if (!inscripcion) {
        return null;
    }

    const equipo = buscarEquipo(
        inscripcion.equipo_id
    );

    if (!equipo) {
        return null;
    }

    return {
        ...inscripcion,

        equipo_nombre: equipo.nombre,
        equipo_estado: equipo.estado
    };
}


function normalizarComparacion(valor) {
    return String(valor ?? '')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase();
}


function errorMySQL(codigo) {
    return Object.assign(
        new Error('Error simulado de MySQL'),
        {
            code: codigo
        }
    );
}


/* IMPLEMENTACION SIMULADA */

const repositorioSimulado = {

    async conTransaccion(operacion) {
        registrar('conTransaccion');

        const anteriores =
            inscripciones.map(copiar);

        try {
            const resultado =
                await operacion(
                    conexionSimulada
                );

            registrar('commit');

            return resultado;

        } catch (error) {
            inscripciones = anteriores;

            registrar('rollback');

            throw error;
        }
    },


    async obtenerContexto(
        torneoId,
        edicionId,
        categoriaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'obtenerContexto',
            [
                torneoId,
                edicionId,
                categoriaId
            ]
        );

        return copiar(
            buscarContexto(
                torneoId,
                edicionId,
                categoriaId
            )
        );
    },


    async bloquearContexto(
        torneoId,
        edicionId,
        categoriaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'bloquearContexto',
            [
                torneoId,
                edicionId,
                categoriaId
            ]
        );

        return copiar(
            buscarContexto(
                torneoId,
                edicionId,
                categoriaId
            )
        );
    },


    async bloquearEquipos(
        equipoIds,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'bloquearEquipos',
            [
                [...equipoIds]
            ]
        );

        return [...new Set(equipoIds)]
            .sort((a, b) => a - b)
            .map(buscarEquipo)
            .filter(Boolean)
            .map(copiar);
    },


    async listar(
        categoriaId,
        filtros,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'listar',
            [
                categoriaId,
                filtros
            ]
        );

        const busqueda =
            normalizarComparacion(
                filtros?.busqueda
            );

        return inscripciones
            .filter(inscripcion =>
                inscripcion.categoria_id === categoriaId
            )
            .map(completarInscripcion)
            .filter(Boolean)
            .filter(inscripcion => {
                const coincideEstado =
                    !filtros?.estado ||
                    inscripcion.estado === filtros.estado;

                const coincideBusqueda =
                    !busqueda ||

                    normalizarComparacion(
                        inscripcion.equipo_nombre
                    ).includes(busqueda);

                return coincideEstado &&
                    coincideBusqueda;
            })
            .sort((a, b) =>
                a.equipo_nombre.localeCompare(
                    b.equipo_nombre,
                    'es'
                ) || a.id - b.id
            );
    },


    async obtenerIndicadores(
        categoriaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'obtenerIndicadores',
            [categoriaId]
        );

        const registros = inscripciones.filter(
            inscripcion =>
                inscripcion.categoria_id === categoriaId
        );

        return {
            total: registros.length,

            inscriptos: registros.filter(
                inscripcion =>
                    inscripcion.estado === 'INSCRIPTO'
            ).length,

            retirados: registros.filter(
                inscripcion =>
                    inscripcion.estado === 'RETIRADO'
            ).length
        };
    },


    async listarDisponibles(
        categoriaId,
        filtros,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'listarDisponibles',
            [
                categoriaId,
                filtros
            ]
        );

        const busqueda =
            normalizarComparacion(
                filtros?.busqueda
            );

        return equipos
            .filter(equipo =>
                equipo.estado === 'ACTIVO' &&

                !buscarInscripcionPorEquipo(
                    categoriaId,
                    equipo.id
                ) &&

                (
                    !busqueda ||

                    normalizarComparacion(
                        equipo.nombre
                    ).includes(busqueda)
                )
            )
            .sort((a, b) =>
                a.nombre.localeCompare(
                    b.nombre,
                    'es'
                ) || a.id - b.id
            )
            .map(copiar);
    },


    async obtenerPorId(
        categoriaId,
        inscripcionId,
        conexion,
        bloquear = false
    ) {
        verificarConexion(conexion);

        registrar(
            'obtenerPorId',
            [
                categoriaId,
                inscripcionId,
                bloquear
            ]
        );

        return completarInscripcion(
            buscarInscripcion(
                categoriaId,
                inscripcionId
            )
        );
    },


    async buscarPorEquipo(
        categoriaId,
        equipoId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'buscarPorEquipo',
            [
                categoriaId,
                equipoId
            ]
        );

        return completarInscripcion(
            buscarInscripcionPorEquipo(
                categoriaId,
                equipoId
            )
        );
    },


    async buscarPorEquipoParaActualizar(
        categoriaId,
        equipoId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'buscarPorEquipoParaActualizar',
            [
                categoriaId,
                equipoId
            ]
        );

        return copiar(
            buscarInscripcionPorEquipo(
                categoriaId,
                equipoId
            )
        );
    },


    async bloquearInscripcion(
        categoriaId,
        inscripcionId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'bloquearInscripcion',
            [
                categoriaId,
                inscripcionId
            ]
        );

        return copiar(
            buscarInscripcion(
                categoriaId,
                inscripcionId
            )
        );
    },


    async crear(
        categoriaId,
        equipoId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'crear',
            [
                categoriaId,
                equipoId
            ]
        );

        if (
            buscarInscripcionPorEquipo(
                categoriaId,
                equipoId
            )
        ) {
            throw errorMySQL(
                'ER_DUP_ENTRY'
            );
        }

        if (!buscarEquipo(equipoId)) {
            throw errorMySQL(
                'ER_NO_REFERENCED_ROW_2'
            );
        }

        const id = siguienteId++;

        inscripciones.push({
            id,

            equipo_id: equipoId,

            categoria_id: categoriaId,

            estado: 'INSCRIPTO',

            fecha_creacion:
                '2026-12-02 10:00:00',

            fecha_actualizacion:
                '2026-12-02 10:00:00'
        });

        return id;
    },


    async cambiarEstado(
        categoriaId,
        inscripcionId,
        estado,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'cambiarEstado',
            [
                categoriaId,
                inscripcionId,
                estado
            ]
        );

        const inscripcion =
            buscarInscripcion(
                categoriaId,
                inscripcionId
            );

        if (!inscripcion) {
            return 0;
        }

        inscripcion.estado = estado;

        return 1;
    },

    async buscarParticipacionPartidoParaActualizar(
        categoriaId,
        equipoId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'buscarParticipacionPartidoParaActualizar',
            [categoriaId, equipoId]
        );

        return copiar(
            participacionesPartidos.find(
                participacion =>
                    participacion.categoria_id === categoriaId &&
                    participacion.equipo_id === equipoId
            )
        );
    },    

    async buscarAsignacionZonaParaActualizar(
        categoriaId,
        equipoId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'buscarAsignacionZonaParaActualizar',
            [categoriaId, equipoId]
        );

        return copiar(
            asignacionesZonas.find(
                asignacion =>
                    asignacion.categoria_id === categoriaId &&
                    asignacion.equipo_id === equipoId
            )
        );
    },

    async eliminar(
        categoriaId,
        inscripcionId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'eliminar',
            [
                categoriaId,
                inscripcionId
            ]
        );

        const indice = inscripciones.findIndex(
            inscripcion =>
                inscripcion.categoria_id === categoriaId &&

                inscripcion.id === inscripcionId
        );

        if (indice === -1) {
            return 0;
        }

        inscripciones.splice(indice, 1);

        return 1;
    }
};


/* ==================================================
   INYECCION DEL REPOSITORIO
   ================================================== */

const rutaRepositorio = require.resolve(
    '../src/repositories/inscripcion.repository'
);

const moduloAnterior =
    require.cache[rutaRepositorio];

require.cache[rutaRepositorio] = {
    id: rutaRepositorio,
    filename: rutaRepositorio,
    loaded: true,
    exports: repositorioSimulado
};

let servicio;

try {
    servicio = require(
        '../src/services/inscripcion.service'
    );

} finally {
    if (moduloAnterior) {
        require.cache[rutaRepositorio] =
            moduloAnterior;

    } else {
        delete require.cache[rutaRepositorio];
    }
}


const {
    InscripcionError,
    listarInscripciones,
    listarEquiposDisponibles,
    obtenerInscripcion,
    crearInscripciones,
    cambiarEstadoInscripcion,
    eliminarInscripcion
} = servicio;


/* ==================================================
   PREPARACION DE CADA PRUEBA
   ================================================== */

beforeEach(() => {
    asignacionesZonas = [];
    participacionesPartidos = [];
    llamadas = [];

    fallos = Object.create(null);

    siguienteId = 1000;

    const contextoBase = {
        torneo_id: 1,
        torneo_nombre: 'NOCTURNO',
        torneo_estado: 'ACTIVO',

        edicion_id: 10,
        edicion_nombre: 'NOCTURNO 2027',
        edicion_estado: 'PLANIFICADA',

        categoria_id: 100,
        categoria_nombre: 'LIBRE',
        categoria_estado: 'ACTIVA'
    };

    contextos = [
        {
            ...contextoBase
        },
        {
            ...contextoBase,

            categoria_id: 101,
            categoria_nombre: 'SENIOR'
        },
        {
            ...contextoBase,

            edicion_id: 11,
            edicion_nombre: 'NOCTURNO 2028',
            edicion_estado: 'EN_CURSO',

            categoria_id: 200
        },
        {
            ...contextoBase,

            torneo_id: 2,
            torneo_nombre: 'DIURNO',

            edicion_id: 20,
            edicion_nombre: 'DIURNO 2027',

            categoria_id: 300
        }
    ];

    equipos = [
        {
            id: 1,
            nombre: 'LOS PIBES',
            estado: 'ACTIVO'
        },
        {
            id: 2,
            nombre: 'ATLÉTICO UNIÓN',
            estado: 'ACTIVO'
        },
        {
            id: 3,
            nombre: 'EL REJUNTE',
            estado: 'ARCHIVADO'
        },
        {
            id: 4,
            nombre: 'LA BANDA',
            estado: 'ACTIVO'
        },
        {
            id: 5,
            nombre: 'LOS AMIGOS',
            estado: 'ACTIVO'
        },
        {
            id: 6,
            nombre: 'EL FORTÍN',
            estado: 'ACTIVO'
        }
    ];

    inscripciones = [
        {
            id: 10,
            equipo_id: 1,
            categoria_id: 100,
            estado: 'INSCRIPTO'
        },
        {
            id: 11,
            equipo_id: 2,
            categoria_id: 100,
            estado: 'RETIRADO'
        },
        {
            id: 12,
            equipo_id: 3,
            categoria_id: 100,
            estado: 'INSCRIPTO'
        },
        {
            id: 13,
            equipo_id: 1,
            categoria_id: 101,
            estado: 'INSCRIPTO'
        },
        {
            id: 14,
            equipo_id: 1,
            categoria_id: 200,
            estado: 'INSCRIPTO'
        },
        {
            id: 15,
            equipo_id: 1,
            categoria_id: 300,
            estado: 'INSCRIPTO'
        }
    ];
});


/* ==================================================
   FUNCIONES AUXILIARES DE PRUEBA
   ================================================== */

async function esperarError(
    operacion,
    estadoEsperado
) {
    await assert.rejects(
        async () => operacion(),

        error => {
            assert.ok(
                error instanceof InscripcionError
            );

            assert.equal(
                error.status,
                estadoEsperado
            );

            assert.ok(error.message);

            return true;
        }
    );
}


function simularErrorMySQL(
    metodo,
    codigo
) {
    fallos[metodo] = errorMySQL(codigo);
}


function verificarOrden(
    metodoAnterior,
    metodoPosterior
) {
    const metodos = llamadas.map(
        llamada => llamada.metodo
    );

    assert.ok(
        metodos.includes(metodoAnterior)
    );

    assert.ok(
        metodos.includes(metodoPosterior)
    );

    assert.ok(
        metodos.indexOf(metodoAnterior) <
        metodos.indexOf(metodoPosterior),

        `${metodoAnterior} debe ejecutarse antes de ${metodoPosterior}.`
    );
}


function obtenerContextoPrincipal() {
    return buscarContexto(
        1,
        10,
        100
    );
}


function crearSeleccion(equipoIds) {
    return crearInscripciones(
        1,
        10,
        100,
        {
            equipo_ids: equipoIds
        }
    );
}


function retirar(inscripcionId = 10) {
    return cambiarEstadoInscripcion(
        1,
        10,
        100,
        inscripcionId,
        {
            estado: 'RETIRADO'
        }
    );
}


function reincorporar(inscripcionId = 11) {
    return cambiarEstadoInscripcion(
        1,
        10,
        100,
        inscripcionId,
        {
            estado: 'INSCRIPTO'
        }
    );
}


/* ==================================================
   01 - LISTADO Y CONTEXTO
   ================================================== */

test('Lista las inscripciones de la categoría solicitada', async () => {
    const resultado =
        await listarInscripciones(1, 10, 100);

    assert.equal(resultado.torneo.id, 1);
    assert.equal(resultado.edicion.id, 10);
    assert.equal(resultado.categoria.id, 100);

    assert.equal(resultado.total, 3);
    assert.equal(resultado.contexto_habilitado, true);

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 3,
            inscriptos: 2,
            retirados: 1
        }
    );
});


test('Lista inscripciones por orden alfabético', async () => {
    const resultado =
        await listarInscripciones(1, 10, 100);

    assert.deepEqual(
        resultado.inscripciones.map(
            inscripcion =>
                inscripcion.equipo_nombre
        ),
        [
            'ATLÉTICO UNIÓN',
            'EL REJUNTE',
            'LOS PIBES'
        ]
    );
});


test('Acepta identificadores del contexto como texto', async () => {
    const resultado =
        await listarInscripciones(
            '1',
            '10',
            '100'
        );

    assert.equal(resultado.total, 3);
});


test('Devuelve indicadores en cero en una categoría vacía', async () => {
    inscripciones = [];

    const resultado =
        await listarInscripciones(1, 10, 100);

    assert.deepEqual(
        resultado.inscripciones,
        []
    );

    assert.equal(resultado.total, 0);

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 0,
            inscriptos: 0,
            retirados: 0
        }
    );
});


test('No mezcla inscripciones de distintas categorías', async () => {
    const resultado =
        await listarInscripciones(1, 10, 101);

    assert.equal(resultado.total, 1);

    assert.equal(
        resultado.inscripciones[0].id,
        13
    );
});


test('No mezcla inscripciones de distintas ediciones', async () => {
    const resultado =
        await listarInscripciones(1, 11, 200);

    assert.equal(resultado.total, 1);

    assert.equal(
        resultado.inscripciones[0].id,
        14
    );
});


test('No mezcla inscripciones de distintos torneos', async () => {
    const resultado =
        await listarInscripciones(2, 20, 300);

    assert.equal(resultado.total, 1);

    assert.equal(
        resultado.inscripciones[0].id,
        15
    );
});


test('Mantiene visibles los equipos globales archivados que siguen inscriptos', async () => {
    const resultado =
        await listarInscripciones(1, 10, 100);

    const inscripcion =
        resultado.inscripciones.find(
            item => item.id === 12
        );

    assert.ok(inscripcion);

    assert.equal(
        inscripcion.equipo_estado,
        'ARCHIVADO'
    );

    assert.equal(
        inscripcion.estado,
        'INSCRIPTO'
    );
});


for (const ids of [
    [999, 10, 100],
    [1, 999, 100],
    [1, 10, 999],
    [2, 10, 100],
    [1, 20, 300],
    [1, 10, 200],
    [1, 11, 100]
]) {
    test(
        `Rechaza contexto inexistente o incorrecto: ${ids.join('/')}`,

        async () => {
            await esperarError(
                () => listarInscripciones(...ids),
                404
            );

            await esperarError(
                () => listarEquiposDisponibles(...ids),
                404
            );

            await esperarError(
                () => crearInscripciones(
                    ...ids,
                    { equipo_ids: [4] }
                ),
                404
            );

            assert.equal(
                cantidadLlamadas('crear'),
                0
            );
        }
    );
}


/* ==================================================
   02 - FILTROS Y BUSQUEDAS
   ================================================== */

test('Filtra inscripciones vigentes', async () => {
    const resultado =
        await listarInscripciones(
            1, 10, 100,
            {
                estado: 'INSCRIPTO'
            }
        );

    assert.equal(resultado.total, 2);

    assert.ok(
        resultado.inscripciones.every(
            item => item.estado === 'INSCRIPTO'
        )
    );
});


test('Filtra inscripciones retiradas', async () => {
    const resultado =
        await listarInscripciones(
            1, 10, 100,
            {
                estado: 'RETIRADO'
            }
        );

    assert.equal(resultado.total, 1);

    assert.equal(
        resultado.inscripciones[0].id,
        11
    );
});


test('Los indicadores no dependen del filtro aplicado', async () => {
    const resultado =
        await listarInscripciones(
            1, 10, 100,
            {
                estado: 'RETIRADO'
            }
        );

    assert.equal(resultado.total, 1);

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 3,
            inscriptos: 2,
            retirados: 1
        }
    );
});


test('Busca nombres sin distinguir mayúsculas y acentos', async () => {
    const resultado =
        await listarInscripciones(
            1, 10, 100,
            {
                busqueda: 'atletico union'
            }
        );

    assert.equal(resultado.total, 1);

    assert.equal(
        resultado.inscripciones[0].id,
        11
    );
});


test('Normaliza espacios y Unicode NFC en la búsqueda', async () => {
    await listarInscripciones(
        1, 10, 100,
        {
            busqueda: '  ATLE\u0301TICO    UNIÓN  '
        }
    );

    const llamada = llamadas.find(
        item => item.metodo === 'listar'
    );

    assert.equal(
        llamada.argumentos[1].busqueda,
        'ATLÉTICO UNIÓN'
    );
});


test('Normaliza estados escritos en minúsculas', async () => {
    const resultado =
        await listarInscripciones(
            1, 10, 100,
            {
                estado: '  retirado  '
            }
        );

    assert.equal(resultado.total, 1);
});


test('Combina búsqueda y estado', async () => {
    const resultado =
        await listarInscripciones(
            1, 10, 100,
            {
                busqueda: 'los pibes',
                estado: 'RETIRADO'
            }
        );

    assert.equal(resultado.total, 0);
    assert.equal(resultado.indicadores.total, 3);
});


test('Ignora búsquedas compuestas solamente por espacios', async () => {
    const resultado =
        await listarInscripciones(
            1, 10, 100,
            {
                busqueda: '   '
            }
        );

    assert.equal(resultado.total, 3);
});


test('Acepta búsquedas de exactamente 500 caracteres', async () => {
    const resultado =
        await listarInscripciones(
            1, 10, 100,
            {
                busqueda: 'A'.repeat(500)
            }
        );

    assert.equal(resultado.total, 0);
});


for (const filtros of [
    null,
    [],
    { estado: 'ACTIVO' },
    { estado: 'ARCHIVADO' },
    { estado: '' },
    { estado: null },
    { busqueda: 123 },
    { busqueda: null },
    { busqueda: 'A'.repeat(501) },
    { equipo_id: 1 },
    { categoria_id: 101 }
]) {
    test(
        `Rechaza filtros inválidos: ${JSON.stringify(filtros)}`,

        async () => {
            await esperarError(
                () => listarInscripciones(
                    1, 10, 100,
                    filtros
                ),
                400
            );

            assert.equal(
                cantidadLlamadas('conTransaccion'),
                0
            );
        }
    );
}


/* ==================================================
   03 - IDENTIFICADORES
   ================================================== */

for (const idInvalido of [
    0,
    -1,
    1.5,
    '',
    'abc',
    '1e2',
    '1.5',
    null,
    true,
    undefined,
    NaN,
    Infinity,
    2147483648
]) {
    test(
        `Rechaza identificador inválido: ${String(idInvalido)}`,

        async () => {
            await esperarError(
                () => listarInscripciones(
                    idInvalido, 10, 100
                ),
                400
            );

            await esperarError(
                () => listarInscripciones(
                    1, idInvalido, 100
                ),
                400
            );

            await esperarError(
                () => listarInscripciones(
                    1, 10, idInvalido
                ),
                400
            );

            await esperarError(
                () => obtenerInscripcion(
                    1, 10, 100, idInvalido
                ),
                400
            );

            await esperarError(
                () => crearSeleccion([idInvalido]),
                400
            );

            await esperarError(
                () => retirar(idInvalido === undefined
                    ? null
                    : idInvalido),
                400
            );

            await esperarError(
                () => eliminarInscripcion(
                    1, 10, 100, idInvalido
                ),
                400
            );

            assert.equal(
                cantidadLlamadas('conTransaccion'),
                0
            );
        }
    );
}


/* ==================================================
   04 - CONSULTA INDIVIDUAL
   ================================================== */

test('Obtiene una inscripción existente', async () => {
    const resultado =
        await obtenerInscripcion(
            1, 10, 100, 10
        );

    assert.equal(resultado.id, 10);
    assert.equal(resultado.equipo_id, 1);
    assert.equal(resultado.categoria_id, 100);

    assert.equal(
        resultado.equipo_nombre,
        'LOS PIBES'
    );
});


test('Permite consultar una inscripción retirada', async () => {
    const resultado =
        await obtenerInscripcion(
            1, 10, 100, 11
        );

    assert.equal(
        resultado.estado,
        'RETIRADO'
    );
});


test('Acepta identificadores de inscripción como texto', async () => {
    const resultado =
        await obtenerInscripcion(
            '1', '10', '100', '10'
        );

    assert.equal(resultado.id, 10);
});


test('Rechaza una inscripción inexistente', async () => {
    await esperarError(
        () => obtenerInscripcion(
            1, 10, 100, 999
        ),
        404
    );
});


for (const id of [13, 14, 15]) {
    test(
        `Impide consultar una inscripción ajena al contexto: ${id}`,

        async () => {
            await esperarError(
                () => obtenerInscripcion(
                    1, 10, 100, id
                ),
                404
            );
        }
    );
}


/* ==================================================
   05 - EQUIPOS DISPONIBLES
   ================================================== */

test('Lista solamente equipos activos sin inscripción previa', async () => {
    const resultado =
        await listarEquiposDisponibles(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.equipos.map(
            equipo => equipo.id
        ),
        [6, 4, 5]
    );

    assert.equal(resultado.total, 3);
});


test('Excluye equipos con una inscripción vigente', async () => {
    const resultado =
        await listarEquiposDisponibles(
            1, 10, 100
        );

    assert.ok(
        !resultado.equipos.some(
            equipo => equipo.id === 1
        )
    );
});


test('Excluye equipos con una inscripción retirada', async () => {
    const resultado =
        await listarEquiposDisponibles(
            1, 10, 100
        );

    assert.ok(
        !resultado.equipos.some(
            equipo => equipo.id === 2
        )
    );
});


test('Excluye equipos archivados aunque no tengan inscripción previa', async () => {
    const resultado =
        await listarEquiposDisponibles(
            1, 10, 101
        );

    assert.ok(
        !resultado.equipos.some(
            equipo => equipo.id === 3
        )
    );
});


test('Permite inscribir un equipo que participa en otra categoría', async () => {
    const resultado =
        await listarEquiposDisponibles(
            1, 10, 101
        );

    assert.ok(
        resultado.equipos.some(
            equipo => equipo.id === 2
        )
    );
});


test('Permite buscar equipos disponibles por nombre', async () => {
    const resultado =
        await listarEquiposDisponibles(
            1, 10, 100,
            {
                busqueda: 'el fortin'
            }
        );

    assert.equal(resultado.total, 1);

    assert.equal(
        resultado.equipos[0].id,
        6
    );
});


test('No admite filtros de estado en equipos disponibles', async () => {
    await esperarError(
        () => listarEquiposDisponibles(
            1, 10, 100,
            {
                estado: 'ACTIVO'
            }
        ),
        400
    );
});


test('Devuelve una lista vacía si no quedan equipos disponibles', async () => {
    await crearSeleccion([4, 5, 6]);

    const resultado =
        await listarEquiposDisponibles(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.equipos,
        []
    );

    assert.equal(resultado.total, 0);
});


/* ==================================================
   06 - INSCRIPCIONES INDIVIDUALES Y MULTIPLES
   ================================================== */

test('Crea una inscripción individual en estado INSCRIPTO', async () => {
    const resultado =
        await crearSeleccion([4]);

    assert.equal(resultado.total, 1);

    const inscripcion =
        resultado.inscripciones[0];

    assert.equal(inscripcion.id, 1000);
    assert.equal(inscripcion.equipo_id, 4);
    assert.equal(inscripcion.categoria_id, 100);

    assert.equal(
        inscripcion.estado,
        'INSCRIPTO'
    );
});


test('Crea múltiples inscripciones en una única transacción', async () => {
    const resultado =
        await crearSeleccion([4, 5, 6]);

    assert.equal(resultado.total, 3);

    assert.deepEqual(
        resultado.inscripciones.map(
            item => item.equipo_id
        ),
        [4, 5, 6]
    );

    assert.equal(
        cantidadLlamadas('conTransaccion'),
        1
    );

    assert.equal(
        cantidadLlamadas('crear'),
        3
    );

    assert.equal(
        cantidadLlamadas('commit'),
        1
    );
});


test('Normaliza los identificadores de los equipos', async () => {
    const resultado =
        await crearSeleccion([
            '4',
            '5'
        ]);

    assert.deepEqual(
        resultado.inscripciones.map(
            item => item.equipo_id
        ),
        [4, 5]
    );
});


test('Ordena los equipos por ID antes de bloquearlos', async () => {
    await crearSeleccion([6, 4, 5]);

    const bloqueo = llamadas.find(
        llamada =>
            llamada.metodo === 'bloquearEquipos'
    );

    assert.deepEqual(
        bloqueo.argumentos[0],
        [4, 5, 6]
    );
});


test('Permite inscripciones durante una edición en curso', async () => {
    const resultado =
        await crearInscripciones(
            1, 11, 200,
            {
                equipo_ids: [4]
            }
        );

    assert.equal(resultado.total, 1);

    assert.equal(
        resultado.inscripciones[0].categoria_id,
        200
    );
});


test('Permite que un equipo participe en distintas categorías', async () => {
    const resultado =
        await crearInscripciones(
            1, 10, 101,
            {
                equipo_ids: [2]
            }
        );

    assert.equal(resultado.total, 1);

    assert.ok(
        buscarInscripcionPorEquipo(100, 2)
    );

    assert.ok(
        buscarInscripcionPorEquipo(101, 2)
    );
});


test('Permite que un equipo participe en distintas ediciones', async () => {
    await crearInscripciones(
        1, 10, 100,
        {
            equipo_ids: [4]
        }
    );

    await crearInscripciones(
        1, 11, 200,
        {
            equipo_ids: [4]
        }
    );

    assert.ok(
        buscarInscripcionPorEquipo(100, 4)
    );

    assert.ok(
        buscarInscripcionPorEquipo(200, 4)
    );
});


test('Permite que un equipo participe en distintos torneos', async () => {
    await crearSeleccion([5]);

    await crearInscripciones(
        2, 20, 300,
        {
            equipo_ids: [5]
        }
    );

    assert.ok(
        buscarInscripcionPorEquipo(100, 5)
    );

    assert.ok(
        buscarInscripcionPorEquipo(300, 5)
    );
});


test('Inscribir equipos no modifica el catálogo global', async () => {
    const anteriores =
        equipos.map(copiar);

    await crearSeleccion([4, 5]);

    assert.deepEqual(
        equipos,
        anteriores
    );
});


for (const datos of [
    undefined,
    null,
    [],
    {},
    { equipo_ids: [] },
    { equipo_ids: null },
    { equipo_ids: 4 },
    { equipo_ids: '4' },
    { equipo_ids: [4, 4] },
    { equipo_ids: [4, '4'] },
    { equipo_ids: [4, null] },
    { equipo_ids: [4], estado: 'RETIRADO' },
    { equipo_ids: [4], categoria_id: 101 },
    { equipo_ids: [4], equipo_id: 5 }
]) {
    test(
        `Rechaza datos de inscripción inválidos: ${JSON.stringify(datos)}`,

        async () => {
            await esperarError(
                () => crearInscripciones(
                    1, 10, 100,
                    datos
                ),
                400
            );

            assert.equal(
                cantidadLlamadas('crear'),
                0
            );

            assert.equal(
                cantidadLlamadas('conTransaccion'),
                0
            );
        }
    );
}


/* ==================================================
   07 - PREVENCION DE DUPLICADOS
   ================================================== */

test('Impide inscribir un equipo inexistente', async () => {
    await esperarError(
        () => crearSeleccion([999]),
        404
    );

    assert.equal(
        cantidadLlamadas('crear'),
        0
    );
});


test('Impide inscribir un equipo global archivado', async () => {
    await esperarError(
        () => crearInscripciones(
            1, 10, 101,
            {
                equipo_ids: [3]
            }
        ),
        409
    );

    assert.equal(
        cantidadLlamadas('crear'),
        0
    );
});


test('Impide duplicar una inscripción vigente', async () => {
    await esperarError(
        () => crearSeleccion([1]),
        409
    );

    assert.equal(
        cantidadLlamadas('crear'),
        0
    );
});


test('Impide duplicar una inscripción retirada', async () => {
    await esperarError(
        () => crearSeleccion([2]),
        409
    );

    assert.equal(
        cantidadLlamadas('crear'),
        0
    );

    assert.equal(
        buscarInscripcion(100, 11).estado,
        'RETIRADO'
    );
});


for (const caso of [
    {
        nombre: 'equipo inexistente',
        ids: [4, 999],
        status: 404
    },
    {
        nombre: 'equipo archivado',
        ids: [4, 3],
        status: 409
    },
    {
        nombre: 'inscripción vigente duplicada',
        ids: [4, 1],
        status: 409
    },
    {
        nombre: 'inscripción retirada duplicada',
        ids: [4, 2],
        status: 409
    }
]) {
    test(
        `Rechaza toda la inscripción múltiple ante ${caso.nombre}`,

        async () => {
            const anteriores =
                inscripciones.map(copiar);

            await esperarError(
                () => crearSeleccion(caso.ids),
                caso.status
            );

            assert.deepEqual(
                inscripciones,
                anteriores
            );

            assert.equal(
                cantidadLlamadas('crear'),
                0
            );

            assert.equal(
                cantidadLlamadas('rollback'),
                1
            );
        }
    );
}


test('Una inscripción creada deja de estar disponible', async () => {
    await crearSeleccion([4]);

    const resultado =
        await listarEquiposDisponibles(
            1, 10, 100
        );

    assert.ok(
        !resultado.equipos.some(
            equipo => equipo.id === 4
        )
    );
});


/* ==================================================
   08 - RESTRICCIONES ADMINISTRATIVAS
   ================================================== */

for (const restriccion of [
    {
        nombre: 'torneo archivado',
        campo: 'torneo_estado',
        estado: 'ARCHIVADO'
    },
    {
        nombre: 'edición finalizada',
        campo: 'edicion_estado',
        estado: 'FINALIZADA'
    },
    {
        nombre: 'categoría archivada',
        campo: 'categoria_estado',
        estado: 'ARCHIVADA'
    }
]) {
    test(
        `Permite consultar inscripciones de ${restriccion.nombre}`,

        async () => {
            obtenerContextoPrincipal()[
                restriccion.campo
            ] = restriccion.estado;

            const resultado =
                await listarInscripciones(
                    1, 10, 100
                );

            assert.equal(resultado.total, 3);

            assert.equal(
                resultado.contexto_habilitado,
                false
            );

            const inscripcion =
                await obtenerInscripcion(
                    1, 10, 100, 10
                );

            assert.equal(inscripcion.id, 10);
        }
    );


    test(
        `No ofrece equipos disponibles en ${restriccion.nombre}`,

        async () => {
            obtenerContextoPrincipal()[
                restriccion.campo
            ] = restriccion.estado;

            const resultado =
                await listarEquiposDisponibles(
                    1, 10, 100
                );

            assert.equal(resultado.total, 0);

            assert.deepEqual(
                resultado.equipos,
                []
            );

            assert.equal(
                resultado.contexto_habilitado,
                false
            );

            assert.equal(
                cantidadLlamadas('listarDisponibles'),
                0
            );
        }
    );


    test(
        `Impide nuevas inscripciones en ${restriccion.nombre}`,

        async () => {
            obtenerContextoPrincipal()[
                restriccion.campo
            ] = restriccion.estado;

            await esperarError(
                () => crearSeleccion([4]),
                409
            );

            assert.equal(
                cantidadLlamadas('crear'),
                0
            );
        }
    );


    test(
        `Impide retirar equipos en ${restriccion.nombre}`,

        async () => {
            obtenerContextoPrincipal()[
                restriccion.campo
            ] = restriccion.estado;

            await esperarError(
                () => retirar(),
                409
            );

            assert.equal(
                cantidadLlamadas('cambiarEstado'),
                0
            );
        }
    );


    test(
        `Impide reincorporar equipos en ${restriccion.nombre}`,

        async () => {
            obtenerContextoPrincipal()[
                restriccion.campo
            ] = restriccion.estado;

            await esperarError(
                () => reincorporar(),
                409
            );

            assert.equal(
                cantidadLlamadas('cambiarEstado'),
                0
            );
        }
    );


    test(
        `Impide eliminar inscripciones en ${restriccion.nombre}`,

        async () => {
            obtenerContextoPrincipal()[
                restriccion.campo
            ] = restriccion.estado;

            await esperarError(
                () => eliminarInscripcion(
                    1, 10, 100, 10
                ),
                409
            );

            assert.equal(
                cantidadLlamadas('eliminar'),
                0
            );
        }
    );
}


/* ==================================================
   09 - RETIRO DE EQUIPOS
   ================================================== */

test('Retira un equipo conservando su inscripción original', async () => {
    const resultado = await retirar();

    assert.equal(resultado.id, 10);
    assert.equal(resultado.equipo_id, 1);

    assert.equal(
        resultado.estado,
        'RETIRADO'
    );

    assert.equal(inscripciones.length, 6);
});


test('Retirar un equipo no modifica su estado global', async () => {
    await retirar();

    assert.equal(
        buscarEquipo(1).estado,
        'ACTIVO'
    );
});


test('Retirar un equipo no afecta otras categorías', async () => {
    await retirar();

    assert.equal(
        buscarInscripcion(101, 13).estado,
        'INSCRIPTO'
    );
});


test('Retirar un equipo no afecta otras ediciones', async () => {
    await retirar();

    assert.equal(
        buscarInscripcion(200, 14).estado,
        'INSCRIPTO'
    );
});


test('Retirar un equipo no afecta otros torneos', async () => {
    await retirar();

    assert.equal(
        buscarInscripcion(300, 15).estado,
        'INSCRIPTO'
    );
});


test('Permite retirar una inscripción cuyo equipo global está archivado', async () => {
    const resultado = await retirar(12);

    assert.equal(
        resultado.estado,
        'RETIRADO'
    );

    assert.equal(
        resultado.equipo_estado,
        'ARCHIVADO'
    );
});


test('Retirar no devuelve el equipo a la lista de disponibles', async () => {
    await retirar();

    const resultado =
        await listarEquiposDisponibles(
            1, 10, 100
        );

    assert.ok(
        !resultado.equipos.some(
            equipo => equipo.id === 1
        )
    );
});


test('Una inscripción retirada permanece consultable', async () => {
    await retirar();

    const resultado =
        await obtenerInscripcion(
            1, 10, 100, 10
        );

    assert.equal(
        resultado.estado,
        'RETIRADO'
    );
});


test('Evita escrituras al retirar un equipo que ya estaba retirado', async () => {
    const resultado = await retirar(11);

    assert.equal(
        resultado.estado,
        'RETIRADO'
    );

    assert.equal(
        cantidadLlamadas('cambiarEstado'),
        0
    );
});


/* ==================================================
   10 - REINCORPORACION
   ================================================== */

test('Reincorpora un equipo utilizando su inscripción original', async () => {
    const resultado =
        await reincorporar();

    assert.equal(resultado.id, 11);
    assert.equal(resultado.equipo_id, 2);

    assert.equal(
        resultado.estado,
        'INSCRIPTO'
    );

    assert.equal(inscripciones.length, 6);

    assert.equal(
        cantidadLlamadas('crear'),
        0
    );
});


test('Retiro y reincorporación conservan la identidad deportiva', async () => {
    const original =
        copiar(
            buscarInscripcion(100, 10)
        );

    await retirar(10);

    const resultado =
        await reincorporar(10);

    assert.equal(resultado.id, original.id);

    assert.equal(
        resultado.equipo_id,
        original.equipo_id
    );

    assert.equal(
        resultado.categoria_id,
        original.categoria_id
    );

    assert.equal(
        resultado.estado,
        'INSCRIPTO'
    );

    assert.equal(
        cantidadLlamadas('crear'),
        0
    );
});


test('Impide reincorporar un equipo global archivado', async () => {
    buscarEquipo(2).estado =
        'ARCHIVADO';

    await esperarError(
        () => reincorporar(),
        409
    );

    assert.equal(
        buscarInscripcion(100, 11).estado,
        'RETIRADO'
    );
});


test('Permite reincorporar un equipo después de su reactivación global', async () => {
    buscarEquipo(2).estado =
        'ARCHIVADO';

    await esperarError(
        () => reincorporar(),
        409
    );

    buscarEquipo(2).estado =
        'ACTIVO';

    const resultado =
        await reincorporar();

    assert.equal(resultado.id, 11);

    assert.equal(
        resultado.estado,
        'INSCRIPTO'
    );
});


test('Evita escrituras al solicitar el estado vigente INSCRIPTO', async () => {
    const resultado =
        await reincorporar(10);

    assert.equal(
        resultado.estado,
        'INSCRIPTO'
    );

    assert.equal(
        cantidadLlamadas('cambiarEstado'),
        0
    );
});


test('Conserva una inscripción vigente aunque el equipo global esté archivado', async () => {
    const resultado =
        await reincorporar(12);

    assert.equal(
        resultado.estado,
        'INSCRIPTO'
    );

    assert.equal(
        cantidadLlamadas('cambiarEstado'),
        0
    );
});


test('Normaliza estados de inscripción escritos en minúsculas', async () => {
    const resultado =
        await cambiarEstadoInscripcion(
            1, 10, 100, 10,
            {
                estado: '  retirado  '
            }
        );

    assert.equal(
        resultado.estado,
        'RETIRADO'
    );
});


for (const datos of [
    null,
    undefined,
    [],
    {},
    { estado: '' },
    { estado: null },
    { estado: 123 },
    { estado: 'ACTIVO' },
    { estado: 'ARCHIVADO' },
    { estado: 'RETIRADO', equipo_id: 2 },
    { estado: 'INSCRIPTO', categoria_id: 101 }
]) {
    test(
        `Rechaza cambio de estado inválido: ${JSON.stringify(datos)}`,

        async () => {
            await esperarError(
                () => cambiarEstadoInscripcion(
                    1, 10, 100, 10,
                    datos
                ),
                400
            );

            assert.equal(
                cantidadLlamadas('cambiarEstado'),
                0
            );
        }
    );
}


for (const id of [13, 14, 15, 999]) {
    test(
        `Impide cambiar el estado de una inscripción ajena o inexistente: ${id}`,

        async () => {
            await esperarError(
                () => retirar(id),
                404
            );

            await esperarError(
                () => reincorporar(id),
                404
            );

            assert.equal(
                cantidadLlamadas('cambiarEstado'),
                0
            );
        }
    );
}


/* ==================================================
   11 - ELIMINACION DEFINITIVA
   ================================================== */

test('Elimina una inscripción vigente sin dependencias deportivas', async () => {
    await eliminarInscripcion(
        1, 10, 100, 10
    );

    assert.equal(
        buscarInscripcion(100, 10),
        undefined
    );

    assert.ok(buscarEquipo(1));
});


test('Elimina una inscripción retirada sin dependencias deportivas', async () => {
    await eliminarInscripcion(
        1, 10, 100, 11
    );

    assert.equal(
        buscarInscripcion(100, 11),
        undefined
    );

    assert.ok(buscarEquipo(2));
});


test('Eliminar una inscripción no elimina el equipo global', async () => {
    const anteriores =
        equipos.map(copiar);

    await eliminarInscripcion(
        1, 10, 100, 10
    );

    assert.deepEqual(
        equipos,
        anteriores
    );
});


test('Eliminar una inscripción no afecta otras competiciones', async () => {
    const anteriores = inscripciones
        .filter(
            item => item.categoria_id !== 100
        )
        .map(copiar);

    await eliminarInscripcion(
        1, 10, 100, 10
    );

    assert.deepEqual(
        inscripciones.filter(
            item => item.categoria_id !== 100
        ),
        anteriores
    );
});


test('Una inscripción eliminada libera al equipo activo para una nueva alta', async () => {
    await eliminarInscripcion(
        1, 10, 100, 10
    );

    const resultado =
        await listarEquiposDisponibles(
            1, 10, 100
        );

    assert.ok(
        resultado.equipos.some(
            equipo => equipo.id === 1
        )
    );
});


test('Eliminar una inscripción no reactiva un equipo global archivado', async () => {
    await eliminarInscripcion(
        1, 10, 100, 12
    );

    const resultado =
        await listarEquiposDisponibles(
            1, 10, 100
        );

    assert.ok(
        !resultado.equipos.some(
            equipo => equipo.id === 3
        )
    );

    assert.equal(
        buscarEquipo(3).estado,
        'ARCHIVADO'
    );
});


for (const id of [13, 14, 15, 999]) {
    test(
        `Impide eliminar una inscripción ajena o inexistente: ${id}`,

        async () => {
            await esperarError(
                () => eliminarInscripcion(
                    1, 10, 100, id
                ),
                404
            );

            assert.equal(
                cantidadLlamadas('eliminar'),
                0
            );
        }
    );
}


/* ==================================================
   12 - ERRORES DE PERSISTENCIA
   ================================================== */

test('Convierte una inscripción duplicada de MySQL en HTTP 409', async () => {
    simularErrorMySQL(
        'crear',
        'ER_DUP_ENTRY'
    );

    await esperarError(
        () => crearSeleccion([4]),
        409
    );
});


for (const codigo of [
    'ER_ROW_IS_REFERENCED',
    'ER_ROW_IS_REFERENCED_2'
]) {
    test(
        `Impide eliminar inscripciones con dependencias: ${codigo}`,

        async () => {
            simularErrorMySQL(
                'eliminar',
                codigo
            );

            await esperarError(
                () => eliminarInscripcion(
                    1, 10, 100, 10
                ),
                409
            );

            assert.ok(
                buscarInscripcion(100, 10)
            );
        }
    );
}


for (const codigo of [
    'ER_NO_REFERENCED_ROW',
    'ER_NO_REFERENCED_ROW_2'
]) {
    test(
        `Gestiona pérdida de referencias: ${codigo}`,

        async () => {
            simularErrorMySQL(
                'crear',
                codigo
            );

            await esperarError(
                () => crearSeleccion([4]),
                409
            );
        }
    );
}


for (const codigo of [
    'ER_LOCK_DEADLOCK',
    'ER_LOCK_WAIT_TIMEOUT'
]) {
    test(
        `Gestiona conflictos concurrentes: ${codigo}`,

        async () => {
            simularErrorMySQL(
                'bloquearEquipos',
                codigo
            );

            await esperarError(
                () => crearSeleccion([4]),
                409
            );

            assert.equal(
                cantidadLlamadas('crear'),
                0
            );
        }
    );
}


test('Conserva los errores inesperados de persistencia', async () => {
    const errorOriginal =
        new Error('Fallo inesperado');

    fallos.crear = errorOriginal;

    await assert.rejects(
        () => crearSeleccion([4]),

        error => {
            assert.equal(
                error,
                errorOriginal
            );

            return true;
        }
    );
});


/* ==================================================
   13 - TRANSACCIONES Y BLOQUEOS
   ================================================== */

test('Las consultas utilizan transacciones sin bloqueo de escritura', async () => {
    await listarInscripciones(
        1, 10, 100
    );

    assert.equal(
        cantidadLlamadas('conTransaccion'),
        1
    );

    assert.equal(
        cantidadLlamadas('obtenerContexto'),
        1
    );

    assert.equal(
        cantidadLlamadas('bloquearContexto'),
        0
    );

    assert.equal(
        cantidadLlamadas('commit'),
        1
    );
});


test('La inscripción bloquea el contexto antes que los equipos', async () => {
    await crearSeleccion([4, 5]);

    verificarOrden(
        'bloquearContexto',
        'bloquearEquipos'
    );

    verificarOrden(
        'bloquearEquipos',
        'buscarPorEquipoParaActualizar'
    );

    verificarOrden(
        'buscarPorEquipoParaActualizar',
        'crear'
    );
});


test('Valida todas las inscripciones antes de realizar la primera escritura', async () => {
    await crearSeleccion([4, 5, 6]);

    const metodos = llamadas.map(
        item => item.metodo
    );

    assert.equal(
        cantidadLlamadas(
            'buscarPorEquipoParaActualizar'
        ),
        3
    );

    assert.ok(
        metodos.lastIndexOf(
            'buscarPorEquipoParaActualizar'
        ) < metodos.indexOf('crear')
    );
});


test('El retiro respeta el orden de bloqueo establecido', async () => {
    await retirar();

    verificarOrden(
        'bloquearContexto',
        'bloquearEquipos'
    );

    verificarOrden(
        'bloquearEquipos',
        'bloquearInscripcion'
    );

    verificarOrden(
        'bloquearInscripcion',
        'cambiarEstado'
    );
});


test('La reincorporación respeta el orden de bloqueo establecido', async () => {
    await reincorporar();

    verificarOrden(
        'bloquearContexto',
        'bloquearEquipos'
    );

    verificarOrden(
        'bloquearEquipos',
        'bloquearInscripcion'
    );

    verificarOrden(
        'bloquearInscripcion',
        'cambiarEstado'
    );
});


test('La eliminación respeta el orden de bloqueo establecido', async () => {
    await eliminarInscripcion(
        1, 10, 100, 10
    );

    verificarOrden(
        'bloquearContexto',
        'bloquearEquipos'
    );

    verificarOrden(
        'bloquearEquipos',
        'bloquearInscripcion'
    );

    verificarOrden(
        'bloquearInscripcion',
        'buscarParticipacionPartidoParaActualizar'
    );

    verificarOrden(
        'buscarParticipacionPartidoParaActualizar',
        'buscarAsignacionZonaParaActualizar'
    );

    verificarOrden(
        'buscarAsignacionZonaParaActualizar',
        'eliminar'
    );

    verificarOrden('eliminar', 'commit')
});


test('Las inscripciones creadas se recuperan con bloqueo antes del commit', async () => {
    await crearSeleccion([4, 5]);

    const consultas = llamadas.filter(
        item =>
            item.metodo === 'obtenerPorId'
    );

    assert.equal(consultas.length, 2);

    assert.ok(
        consultas.every(
            item => item.argumentos[2] === true
        )
    );

    verificarOrden(
        'obtenerPorId',
        'commit'
    );
});


/* ==================================================
   14 - ATOMICIDAD Y ROLLBACK
   ================================================== */

test('Un error en la segunda inscripción revierte la primera', async () => {
    const anteriores =
        inscripciones.map(copiar);

    fallos.crear = numeroLlamada => {
        if (numeroLlamada === 2) {
            throw errorMySQL(
                'ER_DUP_ENTRY'
            );
        }
    };

    await esperarError(
        () => crearSeleccion([4, 5, 6]),
        409
    );

    assert.equal(
        cantidadLlamadas('crear'),
        2
    );

    assert.equal(
        cantidadLlamadas('rollback'),
        1
    );

    assert.equal(
        cantidadLlamadas('commit'),
        0
    );

    assert.deepEqual(
        inscripciones,
        anteriores
    );
});


test('Un error en la última inscripción revierte todas las anteriores', async () => {
    const anteriores =
        inscripciones.map(copiar);

    fallos.crear = numeroLlamada => {
        if (numeroLlamada === 3) {
            throw new Error(
                'Fallo en la última inscripción'
            );
        }
    };

    await assert.rejects(
        () => crearSeleccion([4, 5, 6])
    );

    assert.equal(
        cantidadLlamadas('crear'),
        3
    );

    assert.equal(
        cantidadLlamadas('rollback'),
        1
    );

    assert.equal(
        cantidadLlamadas('commit'),
        0
    );

    assert.deepEqual(
        inscripciones,
        anteriores
    );
});


test('Un fallo posterior a las altas revierte todas las inscripciones', async () => {
    const anteriores =
        inscripciones.map(copiar);

    fallos.obtenerPorId =
        new Error(
            'Error al recuperar inscripciones'
        );

    await assert.rejects(
        () => crearSeleccion([4, 5, 6])
    );

    assert.equal(
        cantidadLlamadas('crear'),
        3
    );

    assert.equal(
        cantidadLlamadas('rollback'),
        1
    );

    assert.deepEqual(
        inscripciones,
        anteriores
    );
});


test('Un error posterior al retiro conserva el estado original', async () => {
    fallos.obtenerPorId = numeroLlamada => {
        if (numeroLlamada === 2) {
            throw new Error(
                'Error al recuperar inscripción'
            );
        }
    };

    await assert.rejects(
        () => retirar()
    );

    assert.equal(
        cantidadLlamadas('cambiarEstado'),
        1
    );

    assert.equal(
        buscarInscripcion(100, 10).estado,
        'INSCRIPTO'
    );

    assert.equal(
        cantidadLlamadas('rollback'),
        1
    );
});


test('Un error posterior a la reincorporación conserva el estado RETIRADO', async () => {
    fallos.obtenerPorId = numeroLlamada => {
        if (numeroLlamada === 2) {
            throw new Error(
                'Error al recuperar inscripción'
            );
        }
    };

    await assert.rejects(
        () => reincorporar()
    );

    assert.equal(
        cantidadLlamadas('cambiarEstado'),
        1
    );

    assert.equal(
        buscarInscripcion(100, 11).estado,
        'RETIRADO'
    );

    assert.equal(
        cantidadLlamadas('rollback'),
        1
    );
});


test('Un error de negocio no permite confirmar la transacción', async () => {
    await esperarError(
        () => crearSeleccion([1]),
        409
    );

    assert.equal(
        cantidadLlamadas('rollback'),
        1
    );

    assert.equal(
        cantidadLlamadas('commit'),
        0
    );
});


/* ==================================================
   15 - CONSISTENCIA DE INDICADORES
   ================================================== */

test('Actualiza indicadores después de una inscripción individual', async () => {
    await crearSeleccion([4]);

    const resultado =
        await listarInscripciones(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 4,
            inscriptos: 3,
            retirados: 1
        }
    );
});


test('Actualiza indicadores después de una inscripción múltiple', async () => {
    await crearSeleccion([4, 5, 6]);

    const resultado =
        await listarInscripciones(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 6,
            inscriptos: 5,
            retirados: 1
        }
    );
});


test('Actualiza indicadores después de retirar', async () => {
    await retirar();

    const resultado =
        await listarInscripciones(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 3,
            inscriptos: 1,
            retirados: 2
        }
    );
});


test('Actualiza indicadores después de reincorporar', async () => {
    await reincorporar();

    const resultado =
        await listarInscripciones(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 3,
            inscriptos: 3,
            retirados: 0
        }
    );
});


test('Actualiza indicadores después de eliminar una inscripción vigente', async () => {
    await eliminarInscripcion(
        1, 10, 100, 10
    );

    const resultado =
        await listarInscripciones(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 2,
            inscriptos: 1,
            retirados: 1
        }
    );
});


test('Actualiza indicadores después de eliminar una inscripción retirada', async () => {
    await eliminarInscripcion(
        1, 10, 100, 11
    );

    const resultado =
        await listarInscripciones(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 2,
            inscriptos: 2,
            retirados: 0
        }
    );
});


test('Las operaciones no modifican indicadores de otras competiciones', async () => {
    const otrosContextos = [
        [1, 10, 101],
        [1, 11, 200],
        [2, 20, 300]
    ];

    const anteriores = [];

    for (const contexto of otrosContextos) {
        anteriores.push(
            await listarInscripciones(
                ...contexto
            )
        );
    }

    await crearSeleccion([4, 5, 6]);

    await retirar();

    await reincorporar();

    await eliminarInscripcion(
        1, 10, 100, 12
    );

    for (
        let indice = 0;
        indice < otrosContextos.length;
        indice++
    ) {
        const resultado =
            await listarInscripciones(
                ...otrosContextos[indice]
            );

        assert.deepEqual(
            resultado.indicadores,
            anteriores[indice].indicadores
        );

        assert.deepEqual(
            resultado.inscripciones,
            anteriores[indice].inscripciones
        );
    }
});


test('Una inscripción múltiple fallida no modifica los indicadores', async () => {
    const antes =
        await listarInscripciones(
            1, 10, 100
        );

    fallos.crear = numeroLlamada => {
        if (numeroLlamada === 2) {
            throw errorMySQL(
                'ER_DUP_ENTRY'
            );
        }
    };

    await esperarError(
        () => crearSeleccion([4, 5, 6]),
        409
    );

    const despues =
        await listarInscripciones(
            1, 10, 100
        );

    assert.deepEqual(
        despues.indicadores,
        antes.indicadores
    );

    assert.deepEqual(
        despues.inscripciones,
        antes.inscripciones
    );
});



/* ==================================================
   16 - DEPENDENCIAS DE ZONAS (HU-010)
   ================================================== */

for (const caso of [
    { id: 10, equipoId: 1, estado: 'INSCRIPTO' },
    { id: 11, equipoId: 2, estado: 'RETIRADO' }
]) {
    test(`Impide eliminar una inscripción ${caso.estado} asignada a una zona`, async () => {
        asignacionesZonas.push({
            equipo_id: caso.equipoId,
            categoria_id: 100,
            zona_id: 50
        });

        const anteriores = inscripciones.map(copiar);
        const asignacionesAnteriores = asignacionesZonas.map(copiar);

        await assert.rejects(
            () => eliminarInscripcion(1, 10, 100, caso.id),
            error => {
                assert.ok(error instanceof InscripcionError);
                assert.equal(error.status, 409);
                assert.match(error.message, /asignado a una zona/);
                assert.ok(error.message.includes(buscarEquipo(caso.equipoId).nombre));
                return true;
            }
        );

        assert.equal(cantidadLlamadas('eliminar'), 0);
        assert.equal(cantidadLlamadas('rollback'), 1);
        assert.equal(cantidadLlamadas('commit'), 0);
        assert.deepEqual(inscripciones, anteriores);
        assert.deepEqual(asignacionesZonas, asignacionesAnteriores);
    });
}


test('Una asignación en otra categoría no impide eliminar la inscripción local', async () => {
    asignacionesZonas.push({
        equipo_id: 1,
        categoria_id: 101,
        zona_id: 51
    });

    const anteriores = asignacionesZonas.map(copiar);

    await eliminarInscripcion(1, 10, 100, 10);

    assert.equal(buscarInscripcion(100, 10), undefined);
    assert.ok(buscarInscripcion(101, 13));
    assert.deepEqual(asignacionesZonas, anteriores);
});


test('Permite eliminar una inscripción después de su desasignación', async () => {
    asignacionesZonas.push({
        equipo_id: 1,
        categoria_id: 100,
        zona_id: 50
    });

    await esperarError(
        () => eliminarInscripcion(1, 10, 100, 10),
        409
    );

    // Simula una desasignación previa ya confirmada.
    asignacionesZonas = [];

    await eliminarInscripcion(1, 10, 100, 10);

    assert.equal(buscarInscripcion(100, 10), undefined);
    assert.ok(buscarEquipo(1));
    assert.equal(cantidadLlamadas('eliminar'), 1);
});


test('Retirar y reincorporar conserva la asignación original', async () => {
    asignacionesZonas.push({
        equipo_id: 1,
        categoria_id: 100,
        zona_id: 50
    });

    const anteriores = asignacionesZonas.map(copiar);

    const retirado = await retirar(10);

    assert.equal(retirado.estado, 'RETIRADO');
    assert.deepEqual(asignacionesZonas, anteriores);

    const reincorporado = await reincorporar(10);

    assert.equal(reincorporado.id, 10);
    assert.equal(reincorporado.estado, 'INSCRIPTO');
    assert.deepEqual(asignacionesZonas, anteriores);
});


for (const codigo of [
    'ER_LOCK_DEADLOCK',
    'ER_LOCK_WAIT_TIMEOUT'
]) {
    test(`Protege la eliminación ante conflictos de asignación: ${codigo}`, async () => {
        const anteriores = inscripciones.map(copiar);

        simularErrorMySQL(
            'buscarAsignacionZonaParaActualizar',
            codigo
        );

        await esperarError(
            () => eliminarInscripcion(1, 10, 100, 10),
            409
        );

        assert.equal(cantidadLlamadas('eliminar'), 0);
        assert.equal(cantidadLlamadas('rollback'), 1);
        assert.equal(cantidadLlamadas('commit'), 0);
        assert.deepEqual(inscripciones, anteriores);
    });
}


test('No elimina la inscripción si falla inesperadamente la consulta de zona', async () => {
    const errorOriginal = new Error('Fallo al consultar asignación');

    fallos.buscarAsignacionZonaParaActualizar = errorOriginal;

    await assert.rejects(
        () => eliminarInscripcion(1, 10, 100, 10),
        error => error === errorOriginal
    );

    assert.ok(buscarInscripcion(100, 10));
    assert.equal(cantidadLlamadas('eliminar'), 0);
    assert.equal(cantidadLlamadas('rollback'), 1);
    assert.equal(cantidadLlamadas('commit'), 0);
});

/* ==================================================
   17 - DEPENDENCIAS DEL FIXTURE (HU-011)
   ================================================== */

function agregarParticipacion(equipoId = 1, categoriaId = 100) {
    participacionesPartidos.push({
        partido_id: 500,
        categoria_id: categoriaId,
        jornada_id: 1000,
        equipo_id: equipoId,
        zona_id: 50,
        condicion: 'LOCAL'
    });
}

for (const caso of [
    { id: 10, equipoId: 1, estado: 'INSCRIPTO' },
    { id: 11, equipoId: 2, estado: 'RETIRADO' }
]) {
    test(`Impide eliminar una inscripción ${caso.estado} con partidos asociados`, async () => {
        agregarParticipacion(caso.equipoId);
        const anteriores = inscripciones.map(copiar);
        const participacionesAnteriores = participacionesPartidos.map(copiar);

        await assert.rejects(
            () => eliminarInscripcion(1, 10, 100, caso.id),
            error => {
                assert.ok(error instanceof InscripcionError);
                assert.equal(error.status, 409);
                assert.match(error.message, /partidos asociados al fixture/);
                assert.ok(error.message.includes(buscarEquipo(caso.equipoId).nombre));
                return true;
            }
        );

        assert.equal(cantidadLlamadas('eliminar'), 0);
        assert.equal(cantidadLlamadas('rollback'), 1);
        assert.equal(cantidadLlamadas('commit'), 0);
        assert.deepEqual(inscripciones, anteriores);
        assert.deepEqual(participacionesPartidos, participacionesAnteriores);
    });
}

for (const caso of [
    { nombre: 'otra categoría', equipoId: 1, categoriaId: 101, inscripcionId: 13 },
    { nombre: 'otro equipo', equipoId: 2, categoriaId: 100, inscripcionId: 11 }
]) {
    test(`Un partido de ${caso.nombre} no impide eliminar la inscripción local`, async () => {
        agregarParticipacion(caso.equipoId, caso.categoriaId);
        const anteriores = participacionesPartidos.map(copiar);

        await eliminarInscripcion(1, 10, 100, 10);

        assert.equal(buscarInscripcion(100, 10), undefined);
        assert.ok(buscarInscripcion(caso.categoriaId, caso.inscripcionId));
        assert.deepEqual(participacionesPartidos, anteriores);
        assert.equal(cantidadLlamadas('commit'), 1);
    });
}

test('Permite eliminar la inscripción después de liberar partidos y zona', async () => {
    agregarParticipacion();
    asignacionesZonas.push({ equipo_id: 1, categoria_id: 100, zona_id: 50 });

    await esperarError(() => eliminarInscripcion(1, 10, 100, 10), 409);

    // Simula operaciones previas confirmadas de eliminación
    // de partidos pendientes y desasignación.
    participacionesPartidos = [];
    asignacionesZonas = [];

    await eliminarInscripcion(1, 10, 100, 10);

    assert.equal(buscarInscripcion(100, 10), undefined);
    assert.ok(buscarEquipo(1));
    assert.equal(cantidadLlamadas('eliminar'), 1);
    assert.equal(cantidadLlamadas('rollback'), 1);
    assert.equal(cantidadLlamadas('commit'), 1);
});

test('Retiro y reincorporación conservan los partidos y la zona originales', async () => {
    agregarParticipacion();
    asignacionesZonas.push({ equipo_id: 1, categoria_id: 100, zona_id: 50 });
    const partidosAnteriores = participacionesPartidos.map(copiar);
    const zonasAnteriores = asignacionesZonas.map(copiar);

    assert.equal((await retirar(10)).estado, 'RETIRADO');
    assert.deepEqual(participacionesPartidos, partidosAnteriores);
    assert.deepEqual(asignacionesZonas, zonasAnteriores);

    const reincorporado = await reincorporar(10);
    assert.equal(reincorporado.id, 10);
    assert.equal(reincorporado.estado, 'INSCRIPTO');
    assert.deepEqual(participacionesPartidos, partidosAnteriores);
    assert.deepEqual(asignacionesZonas, zonasAnteriores);
    assert.equal(cantidadLlamadas('crear'), 0);
    assert.equal(cantidadLlamadas('eliminar'), 0);
});

test('Verifica la dependencia de partidos antes que la de zona', async () => {
    agregarParticipacion();
    asignacionesZonas.push({ equipo_id: 1, categoria_id: 100, zona_id: 50 });

    await assert.rejects(
        () => eliminarInscripcion(1, 10, 100, 10),
        error => {
            assert.ok(error instanceof InscripcionError);
            assert.equal(error.status, 409);
            assert.match(error.message, /partidos asociados al fixture/);
            return true;
        }
    );

    assert.equal(cantidadLlamadas('buscarParticipacionPartidoParaActualizar'), 1);
    assert.equal(cantidadLlamadas('buscarAsignacionZonaParaActualizar'), 0);
    assert.equal(cantidadLlamadas('eliminar'), 0);
    assert.equal(cantidadLlamadas('rollback'), 1);
    assert.equal(cantidadLlamadas('commit'), 0);
});

for (const codigo of ['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT']) {
    test(`Protege la eliminación ante conflictos de partidos: ${codigo}`, async () => {
        const anteriores = inscripciones.map(copiar);
        simularErrorMySQL('buscarParticipacionPartidoParaActualizar', codigo);

        await esperarError(() => eliminarInscripcion(1, 10, 100, 10), 409);

        assert.deepEqual(inscripciones, anteriores);
        assert.equal(cantidadLlamadas('eliminar'), 0);
        assert.equal(cantidadLlamadas('rollback'), 1);
        assert.equal(cantidadLlamadas('commit'), 0);
    });
}

test('No elimina la inscripción si falla inesperadamente la consulta de partidos', async () => {
    const errorOriginal = new Error('Fallo al consultar participaciones deportivas');
    fallos.buscarParticipacionPartidoParaActualizar = errorOriginal;
    const anteriores = inscripciones.map(copiar);

    await assert.rejects(
        () => eliminarInscripcion(1, 10, 100, 10),
        error => error === errorOriginal
    );

    assert.deepEqual(inscripciones, anteriores);
    assert.equal(cantidadLlamadas('buscarAsignacionZonaParaActualizar'), 0);
    assert.equal(cantidadLlamadas('eliminar'), 0);
    assert.equal(cantidadLlamadas('rollback'), 1);
    assert.equal(cantidadLlamadas('commit'), 0);
});