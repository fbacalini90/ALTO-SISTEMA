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
let zonas;
let inscripciones;
let asignaciones;
let participacionesPartidos;
let llamadas;
let fallos;
let siguienteId;


/* ==================================================
   FUNCIONES AUXILIARES DEL REPOSITORIO
   ================================================== */

function copiar(registro) {
    return registro
        ? { ...registro }
        : null;
}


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


function buscarZona(categoriaId, zonaId) {
    return zonas.find(zona =>
        zona.categoria_id === categoriaId &&
        zona.id === zonaId
    );
}


function normalizarComparacion(valor) {
    return String(valor ?? '')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase();
}


function buscarZonaPorNombre(
    categoriaId,
    nombre
) {
    return zonas.find(zona =>
        zona.categoria_id === categoriaId &&

        normalizarComparacion(zona.nombre) ===
        normalizarComparacion(nombre)
    );
}


function buscarAsignacion(
    categoriaId,
    equipoId
) {
    return asignaciones.find(asignacion =>
        asignacion.categoria_id === categoriaId &&
        asignacion.equipo_id === equipoId
    );
}


function obtenerAsignacionesZona(
    categoriaId,
    zonaId
) {
    return asignaciones.filter(asignacion =>
        asignacion.categoria_id === categoriaId &&
        asignacion.zona_id === zonaId
    );
}


function completarZona(zona) {
    if (!zona) {
        return null;
    }

    const integrantes = obtenerAsignacionesZona(
        zona.categoria_id,
        zona.id
    );

    const estados = integrantes.map(asignacion =>
        inscripciones.find(inscripcion =>
            inscripcion.categoria_id ===
                asignacion.categoria_id &&

            inscripcion.equipo_id ===
                asignacion.equipo_id
        )?.estado
    );

    return {
        ...zona,

        total_asignaciones: integrantes.length,

        inscriptos: estados.filter(
            estado => estado === 'INSCRIPTO'
        ).length,

        retirados: estados.filter(
            estado => estado === 'RETIRADO'
        ).length
    };
}


function errorMySQL(codigo) {
    return Object.assign(
        new Error('Error simulado de MySQL'),
        {
            code: codigo
        }
    );
}


/* ==================================================
   IMPLEMENTACION SIMULADA
   ================================================== */

const repositorioSimulado = {

    async conTransaccion(operacion) {
        registrar('conTransaccion');

        const zonasAnteriores =
            zonas.map(copiar);

        const inscripcionesAnteriores =
            inscripciones.map(copiar);

        const asignacionesAnteriores =
            asignaciones.map(copiar);

        try {
            const resultado =
                await operacion(
                    conexionSimulada
                );

            registrar('commit');

            return resultado;

        } catch (error) {
            zonas = zonasAnteriores;

            inscripciones =
                inscripcionesAnteriores;

            asignaciones =
                asignacionesAnteriores;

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


    async listar(
        categoriaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'listar',
            [categoriaId]
        );

        return zonas
            .filter(
                zona =>
                    zona.categoria_id === categoriaId
            )
            .sort(
                (a, b) =>
                    a.nombre.localeCompare(
                        b.nombre,
                        'es'
                    ) || a.id - b.id
            )
            .map(completarZona);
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

        const inscripcionesCategoria =
            inscripciones.filter(
                inscripcion =>
                    inscripcion.categoria_id ===
                    categoriaId
            );

        const vigentes =
            inscripcionesCategoria.filter(
                inscripcion =>
                    inscripcion.estado === 'INSCRIPTO'
            );

        const asignados = vigentes.filter(
            inscripcion =>
                buscarAsignacion(
                    categoriaId,
                    inscripcion.equipo_id
                )
        ).length;

        const retiradosAsignados =
            inscripcionesCategoria.filter(
                inscripcion =>
                    inscripcion.estado === 'RETIRADO' &&

                    buscarAsignacion(
                        categoriaId,
                        inscripcion.equipo_id
                    )
            ).length;

        return {
            zonas: zonas.filter(
                zona =>
                    zona.categoria_id === categoriaId
            ).length,

            inscriptos: vigentes.length,

            asignados,

            sin_asignar:
                vigentes.length - asignados,

            retirados_asignados:
                retiradosAsignados
        };
    },


    async obtenerPorId(
        categoriaId,
        zonaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'obtenerPorId',
            [
                categoriaId,
                zonaId
            ]
        );

        return completarZona(
            buscarZona(
                categoriaId,
                zonaId
            )
        );
    },


    async buscarPorNombre(
        categoriaId,
        nombre,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'buscarPorNombre',
            [
                categoriaId,
                nombre
            ]
        );

        return copiar(
            buscarZonaPorNombre(
                categoriaId,
                nombre
            )
        );
    },


    async bloquearZona(
        categoriaId,
        zonaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'bloquearZona',
            [
                categoriaId,
                zonaId
            ]
        );

        return copiar(
            buscarZona(
                categoriaId,
                zonaId
            )
        );
    },


    async crear(
        categoriaId,
        nombre,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'crear',
            [
                categoriaId,
                nombre
            ]
        );

        if (
            buscarZonaPorNombre(
                categoriaId,
                nombre
            )
        ) {
            throw errorMySQL(
                'ER_DUP_ENTRY'
            );
        }

        const id = siguienteId++;

        zonas.push({
            id,

            categoria_id: categoriaId,

            nombre,

            fecha_creacion:
                '2026-12-04 20:00:00',

            fecha_actualizacion:
                '2026-12-04 20:00:00'
        });

        return id;
    },


    async actualizar(
        categoriaId,
        zonaId,
        nombre,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'actualizar',
            [
                categoriaId,
                zonaId,
                nombre
            ]
        );

        const zona = buscarZona(
            categoriaId,
            zonaId
        );

        if (!zona) {
            return 0;
        }

        const existente =
            buscarZonaPorNombre(
                categoriaId,
                nombre
            );

        if (
            existente &&
            existente.id !== zonaId
        ) {
            throw errorMySQL(
                'ER_DUP_ENTRY'
            );
        }

        zona.nombre = nombre;

        zona.fecha_actualizacion =
            '2026-12-04 21:00:00';

        return 1;
    },


    async contarAsignaciones(
        categoriaId,
        zonaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'contarAsignaciones',
            [
                categoriaId,
                zonaId
            ]
        );

        return obtenerAsignacionesZona(
            categoriaId,
            zonaId
        ).length;
    },

    async buscarParticipacionPartidoParaActualizar(
        categoriaId,
        zonaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'buscarParticipacionPartidoParaActualizar',
            [categoriaId, zonaId]
        );

        return copiar(
            participacionesPartidos.find(
                participacion =>
                    participacion.categoria_id === categoriaId &&
                    participacion.zona_id === zonaId
            )
        );
    },

    async eliminar(
        categoriaId,
        zonaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'eliminar',
            [
                categoriaId,
                zonaId
            ]
        );

        const indice = zonas.findIndex(
            zona =>
                zona.categoria_id === categoriaId &&
                zona.id === zonaId
        );

        if (indice === -1) {
            return 0;
        }

        if (
            obtenerAsignacionesZona(
                categoriaId,
                zonaId
            ).length > 0
        ) {
            throw errorMySQL(
                'ER_ROW_IS_REFERENCED_2'
            );
        }

        zonas.splice(indice, 1);

        return 1;
    }
};


/* ==================================================
   INYECCION DEL REPOSITORIO
   ================================================== */

const rutaRepositorio = require.resolve(
    '../src/repositories/zona.repository'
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
        '../src/services/zona.service'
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
    ZonaError,

    listarZonas,
    obtenerZona,
    crearZona,
    actualizarZona,
    eliminarZona
} = servicio;


/* ==================================================
   PREPARACION DE CADA PRUEBA
   ================================================== */

beforeEach(() => {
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

    zonas = [
        {
            id: 51,
            categoria_id: 100,
            nombre: 'ZONA B'
        },
        {
            id: 50,
            categoria_id: 100,
            nombre: 'ZONA A'
        },
        {
            id: 52,
            categoria_id: 101,
            nombre: 'ZONA A'
        },
        {
            id: 53,
            categoria_id: 300,
            nombre: 'ZONA ÚNICA'
        }
    ].map(zona => ({
        ...zona,

        fecha_creacion:
            '2026-12-04 10:00:00',

        fecha_actualizacion:
            '2026-12-04 10:00:00'
    }));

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
            equipo_id: 4,
            categoria_id: 100,
            estado: 'RETIRADO'
        },
        {
            id: 14,
            equipo_id: 1,
            categoria_id: 101,
            estado: 'INSCRIPTO'
        }
    ];

    asignaciones = [
        {
            equipo_id: 1,
            categoria_id: 100,
            zona_id: 50
        },
        {
            equipo_id: 2,
            categoria_id: 100,
            zona_id: 50
        },
        {
            equipo_id: 1,
            categoria_id: 101,
            zona_id: 52
        }
    ];
});


/* ==================================================
   FUNCIONES AUXILIARES DE PRUEBA
   ================================================== */

async function esperarError(
    operacion,
    estadoEsperado,
    mensajeEsperado = null
) {
    await assert.rejects(
        async () => operacion(),

        error => {
            assert.ok(
                error instanceof ZonaError
            );

            assert.equal(
                error.status,
                estadoEsperado
            );

            assert.ok(error.message);

            if (mensajeEsperado) {
                assert.match(
                    error.message,
                    mensajeEsperado
                );
            }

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


function crear(nombre = 'ZONA C') {
    return crearZona(
        1,
        10,
        100,
        { nombre }
    );
}


function actualizar(
    zonaId = 51,
    nombre = 'ZONA C'
) {
    return actualizarZona(
        1,
        10,
        100,
        zonaId,
        { nombre }
    );
}


function eliminar(zonaId = 51) {
    return eliminarZona(
        1,
        10,
        100,
        zonaId
    );
}


/* ==================================================
   01 - LISTADO Y CONTEXTO
   ================================================== */

test('Lista las zonas de la categoría solicitada', async () => {
    const resultado =
        await listarZonas(1, 10, 100);

    assert.equal(resultado.torneo.id, 1);
    assert.equal(resultado.edicion.id, 10);
    assert.equal(resultado.categoria.id, 100);

    assert.equal(resultado.total, 2);
    assert.equal(resultado.contexto_habilitado, true);

    assert.deepEqual(
        resultado.zonas.map(zona => zona.id),
        [50, 51]
    );
});


test('Lista las zonas por orden alfabético', async () => {
    const resultado =
        await listarZonas(1, 10, 100);

    assert.deepEqual(
        resultado.zonas.map(zona => zona.nombre),
        ['ZONA A', 'ZONA B']
    );
});


test('Acepta identificadores del contexto como texto', async () => {
    const resultado =
        await listarZonas('1', '10', '100');

    assert.equal(resultado.total, 2);
});


test('No mezcla zonas de diferentes categorías', async () => {
    const resultado =
        await listarZonas(1, 10, 101);

    assert.equal(resultado.total, 1);
    assert.equal(resultado.zonas[0].id, 52);
});


test('No mezcla zonas de diferentes ediciones', async () => {
    const resultado =
        await listarZonas(1, 11, 200);

    assert.deepEqual(resultado.zonas, []);
    assert.equal(resultado.total, 0);
});


test('No mezcla zonas de diferentes torneos', async () => {
    const resultado =
        await listarZonas(2, 20, 300);

    assert.equal(resultado.total, 1);
    assert.equal(resultado.zonas[0].id, 53);
});


for (const ids of [
    [999, 10, 100],
    [1, 999, 100],
    [1, 10, 999],
    [2, 10, 100],
    [1, 10, 200],
    [1, 11, 100],
    [1, 20, 300]
]) {
    test(
        `Rechaza contexto inexistente o incorrecto: ${ids.join('/')}`,

        async () => {
            await esperarError(
                () => listarZonas(...ids),
                404
            );

            await esperarError(
                () => obtenerZona(...ids, 50),
                404
            );

            await esperarError(
                () => crearZona(
                    ...ids,
                    { nombre: 'ZONA C' }
                ),
                404
            );

            await esperarError(
                () => actualizarZona(
                    ...ids,
                    51,
                    { nombre: 'ZONA C' }
                ),
                404
            );

            await esperarError(
                () => eliminarZona(...ids, 51),
                404
            );

            assert.equal(cantidadLlamadas('crear'), 0);
            assert.equal(cantidadLlamadas('actualizar'), 0);
            assert.equal(cantidadLlamadas('eliminar'), 0);
        }
    );
}


/* ==================================================
   02 - IDENTIFICADORES
   ================================================== */

for (const idInvalido of [
    0,
    -1,
    1.5,
    '',
    'abc',
    '1e2',
    '1.5',
    ' 50 ',
    null,
    true,
    false,
    undefined,
    NaN,
    Infinity,
    [],
    {},
    2147483648
]) {
    test(
        `Rechaza identificador inválido: ${String(idInvalido)}`,

        async () => {
            await esperarError(
                () => listarZonas(idInvalido, 10, 100),
                400
            );

            await esperarError(
                () => listarZonas(1, idInvalido, 100),
                400
            );

            await esperarError(
                () => listarZonas(1, 10, idInvalido),
                400
            );

            await esperarError(
                () => obtenerZona(
                    1, 10, 100, idInvalido
                ),
                400
            );

            await esperarError(
                () => actualizarZona(
                    1, 10, 100,
                    idInvalido,
                    { nombre: 'ZONA C' }
                ),
                400
            );

            await esperarError(
                () => eliminarZona(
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
   03 - CONSULTA INDIVIDUAL
   ================================================== */

test('Obtiene una zona existente', async () => {
    const zona =
        await obtenerZona(1, 10, 100, 50);

    assert.equal(zona.id, 50);
    assert.equal(zona.nombre, 'ZONA A');
    assert.equal(zona.categoria_id, 100);
});


test('Acepta identificador de zona como texto', async () => {
    const zona =
        await obtenerZona('1', '10', '100', '50');

    assert.equal(zona.id, 50);
});


test('Rechaza una zona inexistente', async () => {
    await esperarError(
        () => obtenerZona(1, 10, 100, 999),
        404
    );
});


for (const zonaId of [52, 53]) {
    test(
        `Impide consultar una zona ajena: ${zonaId}`,

        async () => {
            await esperarError(
                () => obtenerZona(
                    1, 10, 100, zonaId
                ),
                404
            );
        }
    );
}


test('Devuelve indicadores individuales de una zona', async () => {
    const zona =
        await obtenerZona(1, 10, 100, 50);

    assert.equal(zona.total_asignaciones, 2);
    assert.equal(zona.inscriptos, 1);
    assert.equal(zona.retirados, 1);
});


test('Devuelve indicadores en cero para una zona vacía', async () => {
    const zona =
        await obtenerZona(1, 10, 100, 51);

    assert.equal(zona.total_asignaciones, 0);
    assert.equal(zona.inscriptos, 0);
    assert.equal(zona.retirados, 0);
});


/* ==================================================
   04 - CREACION DE ZONAS
   ================================================== */

test('Crea una zona dentro de la categoría solicitada', async () => {
    const zona = await crear();

    assert.equal(zona.id, 1000);
    assert.equal(zona.categoria_id, 100);
    assert.equal(zona.nombre, 'ZONA C');

    assert.equal(zona.total_asignaciones, 0);
    assert.equal(zona.inscriptos, 0);
    assert.equal(zona.retirados, 0);

    assert.ok(buscarZona(100, 1000));
    assert.equal(cantidadLlamadas('commit'), 1);
});


test('Normaliza el nombre a mayúsculas', async () => {
    const zona = await crear('zona c');

    assert.equal(zona.nombre, 'ZONA C');
});


test('Elimina espacios exteriores y normaliza espacios interiores', async () => {
    const zona =
        await crear('   zona    norte   ');

    assert.equal(zona.nombre, 'ZONA NORTE');
});


test('Normaliza caracteres Unicode a NFC', async () => {
    const zona =
        await crear('zona u\u0301nica');

    assert.equal(zona.nombre, 'ZONA ÚNICA');
});


test('Permite nombres libres sin prefijo ZONA', async () => {
    const zona = await crear('clasificación');

    assert.equal(zona.nombre, 'CLASIFICACIÓN');
});


test('Permite crear una zona única', async () => {
    const zona = await crear('ZONA ÚNICA');

    assert.equal(zona.nombre, 'ZONA ÚNICA');
});


test('Acepta exactamente 100 caracteres', async () => {
    const nombre = 'A'.repeat(100);

    const zona = await crear(nombre);

    assert.equal(zona.nombre, nombre);
});


test('Cuenta caracteres Unicode completos', async () => {
    const nombre = '⚽'.repeat(100);

    const zona = await crear(nombre);

    assert.equal(
        Array.from(zona.nombre).length,
        100
    );
});


test('Permite múltiples zonas sin cupo deportivo fijo', async () => {
    for (let numero = 1; numero <= 20; numero++) {
        await crear(
            `GRUPO ${numero}`
        );
    }

    const resultado =
        await listarZonas(1, 10, 100);

    assert.equal(resultado.total, 22);
});


test('Crear una zona no modifica inscripciones ni asignaciones', async () => {
    const inscripcionesAnteriores =
        inscripciones.map(copiar);

    const asignacionesAnteriores =
        asignaciones.map(copiar);

    await crear();

    assert.deepEqual(
        inscripciones,
        inscripcionesAnteriores
    );

    assert.deepEqual(
        asignaciones,
        asignacionesAnteriores
    );
});


test('Permite crear zonas durante una edición en curso', async () => {
    const zona = await crearZona(
        1,
        11,
        200,
        {
            nombre: 'ZONA A'
        }
    );

    assert.equal(zona.categoria_id, 200);
    assert.equal(zona.nombre, 'ZONA A');
});


/* ==================================================
   05 - VALIDACION DE DATOS
   ================================================== */

for (const datos of [
    undefined,
    null,
    [],
    'ZONA C',
    123,
    {},
    { nombre: null },
    { nombre: 123 },
    { nombre: true },
    { nombre: [] },
    { nombre: {} },
    { nombre: '' },
    { nombre: '   ' },
    { nombre: 'A'.repeat(101) },
    { nombre: '⚽'.repeat(101) },
    { nombre: 'ß'.repeat(51) },
    { nombre: 'ZONA C', id: 50 },
    { nombre: 'ZONA C', categoria_id: 101 },
    { nombre: 'ZONA C', estado: 'ACTIVA' },
    { nombre: 'ZONA C', equipos: [1, 2] }
]) {
    test(
        `Rechaza datos inválidos: ${JSON.stringify(datos)}`,

        async () => {
            await esperarError(
                () => crearZona(
                    1, 10, 100, datos
                ),
                400
            );

            await esperarError(
                () => actualizarZona(
                    1, 10, 100, 51, datos
                ),
                400
            );

            assert.equal(cantidadLlamadas('crear'), 0);
            assert.equal(cantidadLlamadas('actualizar'), 0);

            assert.equal(
                cantidadLlamadas('conTransaccion'),
                0
            );
        }
    );
}


/* ==================================================
   06 - UNICIDAD DE NOMBRES
   ================================================== */

test('Impide crear una zona con nombre duplicado', async () => {
    await esperarError(
        () => crear('ZONA A'),
        409
    );

    assert.equal(cantidadLlamadas('crear'), 0);
});


test('Impide duplicados con diferencias de mayúsculas y espacios', async () => {
    await esperarError(
        () => crear('  zona    a  '),
        409
    );

    assert.equal(cantidadLlamadas('crear'), 0);
});


test('Impide duplicados con diferencias de acentuación', async () => {
    await crear('ZONA CLASIFICACIÓN');

    await esperarError(
        () => crear('ZONA CLASIFICACION'),
        409
    );

    assert.equal(cantidadLlamadas('crear'), 1);
});


test('Permite el mismo nombre en diferentes categorías', async () => {
    const zona = await crearZona(
        1,
        10,
        101,
        { nombre: 'ZONA B' }
    );

    assert.equal(zona.categoria_id, 101);

    assert.equal(
        zona.nombre,
        buscarZona(100, 51).nombre
    );
});


test('Permite el mismo nombre en diferentes ediciones', async () => {
    const zona = await crearZona(
        1,
        11,
        200,
        { nombre: 'ZONA A' }
    );

    assert.equal(zona.nombre, 'ZONA A');
    assert.equal(zona.categoria_id, 200);
});


test('Permite el mismo nombre en diferentes torneos', async () => {
    const zona = await crearZona(
        2,
        20,
        300,
        { nombre: 'ZONA A' }
    );

    assert.equal(zona.nombre, 'ZONA A');
    assert.equal(zona.categoria_id, 300);
});


/* ==================================================
   07 - MODIFICACION DE ZONAS
   ================================================== */

test('Modifica el nombre de una zona existente', async () => {
    const zona = await actualizar();

    assert.equal(zona.id, 51);
    assert.equal(zona.nombre, 'ZONA C');
    assert.equal(zona.categoria_id, 100);
});


test('Renombrar conserva el identificador y la fecha de creación', async () => {
    const anterior =
        copiar(buscarZona(100, 51));

    const zona = await actualizar();

    assert.equal(zona.id, anterior.id);

    assert.equal(
        zona.fecha_creacion,
        anterior.fecha_creacion
    );
});


test('Normaliza el nuevo nombre de una zona', async () => {
    const zona =
        await actualizar(51, '  grupo    norte ');

    assert.equal(zona.nombre, 'GRUPO NORTE');
});


test('Evita escrituras cuando el nombre normalizado no cambia', async () => {
    const anterior =
        copiar(buscarZona(100, 51));

    const zona =
        await actualizar(51, '  zona b  ');

    assert.equal(zona.nombre, 'ZONA B');
    assert.equal(cantidadLlamadas('actualizar'), 0);

    assert.deepEqual(
        buscarZona(100, 51),
        anterior
    );
});


test('Permite corregir la acentuación del propio nombre', async () => {
    const creada =
        await crear('ZONA CLASIFICACION');

    const actualizada =
        await actualizar(
            creada.id,
            'ZONA CLASIFICACIÓN'
        );

    assert.equal(actualizada.id, creada.id);

    assert.equal(
        actualizada.nombre,
        'ZONA CLASIFICACIÓN'
    );
});


test('Impide renombrar una zona con el nombre de otra', async () => {
    await esperarError(
        () => actualizar(51, 'ZONA A'),
        409
    );

    assert.equal(cantidadLlamadas('actualizar'), 0);

    assert.equal(
        buscarZona(100, 51).nombre,
        'ZONA B'
    );
});


test('Permite renombrar una zona que contiene equipos', async () => {
    const anteriores =
        asignaciones.map(copiar);

    const zona =
        await actualizar(50, 'ZONA NORTE');

    assert.equal(zona.id, 50);
    assert.equal(zona.total_asignaciones, 2);

    assert.deepEqual(
        asignaciones,
        anteriores
    );
});


test('Modificar una zona no altera inscripciones', async () => {
    const anteriores =
        inscripciones.map(copiar);

    await actualizar(50, 'ZONA NORTE');

    assert.deepEqual(
        inscripciones,
        anteriores
    );
});


test('Modificar una zona no altera otras categorías', async () => {
    const anterior =
        copiar(buscarZona(101, 52));

    await actualizar(50, 'ZONA NORTE');

    assert.deepEqual(
        buscarZona(101, 52),
        anterior
    );
});


for (const zonaId of [52, 53, 999]) {
    test(
        `Impide modificar una zona ajena o inexistente: ${zonaId}`,

        async () => {
            await esperarError(
                () => actualizar(
                    zonaId,
                    'ZONA NORTE'
                ),
                404
            );

            assert.equal(
                cantidadLlamadas('actualizar'),
                0
            );
        }
    );
}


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
        `Permite consultar zonas de ${restriccion.nombre}`,

        async () => {
            obtenerContextoPrincipal()[
                restriccion.campo
            ] = restriccion.estado;

            const resultado =
                await listarZonas(1, 10, 100);

            assert.equal(resultado.total, 2);

            assert.equal(
                resultado.contexto_habilitado,
                false
            );

            const zona =
                await obtenerZona(
                    1, 10, 100, 50
                );

            assert.equal(zona.id, 50);
        }
    );


    test(
        `Impide crear zonas en ${restriccion.nombre}`,

        async () => {
            obtenerContextoPrincipal()[
                restriccion.campo
            ] = restriccion.estado;

            await esperarError(
                () => crear(),
                409
            );

            assert.equal(
                cantidadLlamadas('crear'),
                0
            );
        }
    );


    test(
        `Impide modificar zonas en ${restriccion.nombre}`,

        async () => {
            obtenerContextoPrincipal()[
                restriccion.campo
            ] = restriccion.estado;

            await esperarError(
                () => actualizar(),
                409
            );

            assert.equal(
                cantidadLlamadas('actualizar'),
                0
            );
        }
    );


    test(
        `Impide eliminar zonas en ${restriccion.nombre}`,

        async () => {
            obtenerContextoPrincipal()[
                restriccion.campo
            ] = restriccion.estado;

            await esperarError(
                () => eliminar(),
                409
            );

            assert.equal(
                cantidadLlamadas('eliminar'),
                0
            );
        }
    );
}


test('Permite modificar zonas durante una edición en curso', async () => {
    obtenerContextoPrincipal().edicion_estado =
        'EN_CURSO';

    const zona = await actualizar();

    assert.equal(zona.nombre, 'ZONA C');
});


test('Permite eliminar zonas vacías durante una edición en curso', async () => {
    obtenerContextoPrincipal().edicion_estado =
        'EN_CURSO';

    await eliminar();

    assert.equal(
        buscarZona(100, 51),
        undefined
    );
});


/* ==================================================
   09 - ELIMINACION Y DEPENDENCIAS
   ================================================== */

test('Elimina una zona vacía', async () => {
    await eliminar(51);

    assert.equal(
        buscarZona(100, 51),
        undefined
    );

    assert.equal(
        cantidadLlamadas('commit'),
        1
    );
});


test('Impide eliminar una zona con equipos asignados', async () => {
    await esperarError(
        () => eliminar(50),
        409,
        /2 equipos asignados/
    );

    assert.ok(buscarZona(100, 50));

    assert.equal(
        cantidadLlamadas('eliminar'),
        0
    );
});


test('Impide eliminar una zona con un único equipo vigente', async () => {
    asignaciones = asignaciones.filter(
        asignacion =>
            !(
                asignacion.categoria_id === 100 &&
                asignacion.equipo_id === 2
            )
    );

    await esperarError(
        () => eliminar(50),
        409,
        /1 equipo asignado/
    );

    assert.ok(buscarZona(100, 50));
});


test('Impide eliminar una zona ocupada solamente por un equipo retirado', async () => {
    asignaciones = asignaciones.filter(
        asignacion =>
            !(
                asignacion.categoria_id === 100 &&
                asignacion.equipo_id === 1
            )
    );

    await esperarError(
        () => eliminar(50),
        409,
        /1 equipo asignado/
    );

    assert.ok(buscarZona(100, 50));

    assert.equal(
        cantidadLlamadas('eliminar'),
        0
    );
});


test('Permite eliminar una zona una vez desasignados todos sus equipos', async () => {
    await esperarError(
        () => eliminar(50),
        409
    );

    // Simula una desasignación previamente
    // confirmada mediante el servicio correspondiente.

    inscripciones.find(
        inscripcion =>
            inscripcion.categoria_id === 100 &&
            inscripcion.equipo_id === 2
    ).estado = 'INSCRIPTO';

    asignaciones = asignaciones.filter(
        asignacion =>
            asignacion.zona_id !== 50
    );

    await eliminar(50);

    assert.equal(
        buscarZona(100, 50),
        undefined
    );

    assert.ok(buscarZona(101, 52));
});


test('Eliminar una zona vacía no modifica inscripciones ni asignaciones', async () => {
    const inscripcionesAnteriores =
        inscripciones.map(copiar);

    const asignacionesAnteriores =
        asignaciones.map(copiar);

    await eliminar(51);

    assert.deepEqual(
        inscripciones,
        inscripcionesAnteriores
    );

    assert.deepEqual(
        asignaciones,
        asignacionesAnteriores
    );
});


test('Eliminar una zona no modifica otras competiciones', async () => {
    const anteriores = zonas
        .filter(
            zona => zona.categoria_id !== 100
        )
        .map(copiar);

    await eliminar(51);

    assert.deepEqual(
        zonas.filter(
            zona => zona.categoria_id !== 100
        ),
        anteriores
    );
});


test('Una zona eliminada libera su nombre para una nueva creación', async () => {
    await eliminar(51);

    const nueva =
        await crear('ZONA B');

    assert.equal(nueva.nombre, 'ZONA B');
    assert.notEqual(nueva.id, 51);
});


for (const zonaId of [52, 53, 999]) {
    test(
        `Impide eliminar una zona ajena o inexistente: ${zonaId}`,

        async () => {
            await esperarError(
                () => eliminar(zonaId),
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
   10 - ERRORES DE PERSISTENCIA
   ================================================== */

for (const metodo of [
    'crear',
    'actualizar'
]) {
    test(
        `Convierte un nombre duplicado de MySQL en HTTP 409: ${metodo}`,

        async () => {
            simularErrorMySQL(
                metodo,
                'ER_DUP_ENTRY'
            );

            const operacion = metodo === 'crear'
                ? () => crear()
                : () => actualizar();

            await esperarError(
                operacion,
                409
            );

            assert.equal(
                cantidadLlamadas('rollback'),
                1
            );
        }
    );
}


for (const codigo of [
    'ER_ROW_IS_REFERENCED',
    'ER_ROW_IS_REFERENCED_2'
]) {
    test(
        `Protege dependencias referenciales: ${codigo}`,

        async () => {
            simularErrorMySQL(
                'eliminar',
                codigo
            );

            await esperarError(
                () => eliminar(),
                409
            );

            assert.ok(buscarZona(100, 51));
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
                () => crear(),
                409
            );

            assert.equal(
                cantidadLlamadas('rollback'),
                1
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
                'bloquearZona',
                codigo
            );

            await esperarError(
                () => actualizar(),
                409
            );

            assert.equal(
                cantidadLlamadas('actualizar'),
                0
            );

            assert.equal(
                cantidadLlamadas('rollback'),
                1
            );
        }
    );
}


test('Conserva errores inesperados de persistencia', async () => {
    const errorOriginal =
        new Error('Fallo inesperado');

    fallos.crear = errorOriginal;

    await assert.rejects(
        () => crear(),

        error => error === errorOriginal
    );
});


/* ==================================================
   11 - TRANSACCIONES Y BLOQUEOS
   ================================================== */

test('Las consultas utilizan transacciones sin bloqueo de escritura', async () => {
    await listarZonas(1, 10, 100);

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


test('La creación bloquea el contexto antes de comprobar el nombre', async () => {
    await crear();

    verificarOrden(
        'bloquearContexto',
        'buscarPorNombre'
    );

    verificarOrden(
        'buscarPorNombre',
        'crear'
    );

    verificarOrden(
        'crear',
        'obtenerPorId'
    );

    verificarOrden(
        'obtenerPorId',
        'commit'
    );
});


test('La actualización respeta el orden de bloqueo establecido', async () => {
    await actualizar();

    verificarOrden(
        'bloquearContexto',
        'bloquearZona'
    );

    verificarOrden(
        'bloquearZona',
        'buscarPorNombre'
    );

    verificarOrden(
        'buscarPorNombre',
        'actualizar'
    );

    verificarOrden(
        'actualizar',
        'obtenerPorId'
    );

    verificarOrden(
        'obtenerPorId',
        'commit'
    );
});


test('La eliminación verifica dependencias antes de escribir', async () => {
    await eliminar();

    verificarOrden(
        'bloquearContexto',
        'bloquearZona'
    );

    verificarOrden(
        'bloquearZona',
        'contarAsignaciones'
    );

    verificarOrden(
        'contarAsignaciones',
        'buscarParticipacionPartidoParaActualizar'
    );

    verificarOrden(
        'buscarParticipacionPartidoParaActualizar',
        'eliminar'
    )

    verificarOrden(
        'eliminar',
        'commit'
    );
});


test('Una zona con dependencias provoca rollback', async () => {
    const anteriores =
        zonas.map(copiar);

    await esperarError(
        () => eliminar(50),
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

    assert.deepEqual(
        zonas,
        anteriores
    );
});


test('Un error al consultar dependencias impide eliminar la zona', async () => {
    const errorOriginal =
        new Error('Error al consultar asignaciones');

    fallos.contarAsignaciones =
        errorOriginal;

    await assert.rejects(
        () => eliminar(),

        error => error === errorOriginal
    );

    assert.ok(buscarZona(100, 51));

    assert.equal(
        cantidadLlamadas('eliminar'),
        0
    );

    assert.equal(
        cantidadLlamadas('rollback'),
        1
    );
});


/* ==================================================
   12 - ATOMICIDAD Y ROLLBACK
   ================================================== */

test('Un fallo posterior a la creación revierte la nueva zona', async () => {
    const anteriores =
        zonas.map(copiar);

    fallos.obtenerPorId =
        new Error('Error al recuperar zona');

    await assert.rejects(
        () => crear()
    );

    assert.equal(
        cantidadLlamadas('crear'),
        1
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
        zonas,
        anteriores
    );
});


test('Un fallo posterior a la actualización conserva el nombre original', async () => {
    const anteriores =
        zonas.map(copiar);

    fallos.obtenerPorId =
        new Error('Error al recuperar zona actualizada');

    await assert.rejects(
        () => actualizar()
    );

    assert.equal(
        cantidadLlamadas('actualizar'),
        1
    );

    assert.equal(
        cantidadLlamadas('rollback'),
        1
    );

    assert.deepEqual(
        zonas,
        anteriores
    );
});


test('Un nombre duplicado no permite confirmar la transacción', async () => {
    await esperarError(
        () => crear('ZONA A'),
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


test('Una actualización sin filas afectadas se rechaza', async () => {
    const actualizarOriginal =
        repositorioSimulado.actualizar;

    repositorioSimulado.actualizar =
        async (
            categoriaId,
            zonaId,
            nombre,
            conexion
        ) => {
            verificarConexion(conexion);

            registrar(
                'actualizar',
                [
                    categoriaId,
                    zonaId,
                    nombre
                ]
            );

            return 0;
        };

    try {
        await esperarError(
            () => actualizar(),
            409
        );

        assert.equal(
            buscarZona(100, 51).nombre,
            'ZONA B'
        );

        assert.equal(
            cantidadLlamadas('rollback'),
            1
        );

    } finally {
        repositorioSimulado.actualizar =
            actualizarOriginal;
    }
});


test('Una eliminación sin filas afectadas se rechaza', async () => {
    const eliminarOriginal =
        repositorioSimulado.eliminar;

    repositorioSimulado.eliminar =
        async (
            categoriaId,
            zonaId,
            conexion
        ) => {
            verificarConexion(conexion);

            registrar(
                'eliminar',
                [
                    categoriaId,
                    zonaId
                ]
            );

            return 0;
        };

    try {
        await esperarError(
            () => eliminar(),
            404
        );

        assert.ok(buscarZona(100, 51));

        assert.equal(
            cantidadLlamadas('rollback'),
            1
        );

    } finally {
        repositorioSimulado.eliminar =
            eliminarOriginal;
    }
});


/* ==================================================
   13 - INDICADORES DEPORTIVOS
   ================================================== */

test('Devuelve indicadores generales de la categoría', async () => {
    const resultado =
        await listarZonas(1, 10, 100);

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 2,
            inscriptos: 2,
            asignados: 1,
            sin_asignar: 1,
            retirados_asignados: 1
        }
    );
});


test('Los equipos retirados no incrementan los participantes vigentes', async () => {
    const resultado =
        await listarZonas(1, 10, 100);

    const indicadores =
        resultado.indicadores;

    assert.equal(indicadores.inscriptos, 2);
    assert.equal(indicadores.asignados, 1);
    assert.equal(indicadores.sin_asignar, 1);
    assert.equal(indicadores.retirados_asignados, 1);

    assert.equal(
        indicadores.inscriptos,

        indicadores.asignados +
        indicadores.sin_asignar
    );
});


test('Devuelve indicadores en cero para una categoría vacía', async () => {
    const resultado =
        await listarZonas(1, 11, 200);

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 0,
            inscriptos: 0,
            asignados: 0,
            sin_asignar: 0,
            retirados_asignados: 0
        }
    );
});


test('Contabiliza zonas aunque no existan inscripciones', async () => {
    const resultado =
        await listarZonas(2, 20, 300);

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 1,
            inscriptos: 0,
            asignados: 0,
            sin_asignar: 0,
            retirados_asignados: 0
        }
    );
});


test('Actualiza indicadores después de crear una zona', async () => {
    await crear();

    const resultado =
        await listarZonas(1, 10, 100);

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 3,
            inscriptos: 2,
            asignados: 1,
            sin_asignar: 1,
            retirados_asignados: 1
        }
    );
});


test('Actualiza indicadores después de eliminar una zona', async () => {
    await eliminar();

    const resultado =
        await listarZonas(1, 10, 100);

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 1,
            inscriptos: 2,
            asignados: 1,
            sin_asignar: 1,
            retirados_asignados: 1
        }
    );
});


test('Renombrar una zona no modifica indicadores deportivos', async () => {
    const antes =
        await listarZonas(1, 10, 100);

    await actualizar(50, 'ZONA NORTE');

    const despues =
        await listarZonas(1, 10, 100);

    assert.deepEqual(
        despues.indicadores,
        antes.indicadores
    );
});


test('Las operaciones no modifican indicadores de otras categorías', async () => {
    const antes =
        await listarZonas(1, 10, 101);

    await crear('ZONA C');

    await actualizar(51, 'ZONA D');

    await eliminar(51);

    const despues =
        await listarZonas(1, 10, 101);

    assert.deepEqual(
        despues.indicadores,
        antes.indicadores
    );

    assert.deepEqual(
        despues.zonas,
        antes.zonas
    );
});


test('Una operación fallida no modifica los indicadores', async () => {
    const antes =
        await listarZonas(1, 10, 100);

    await esperarError(
        () => eliminar(50),
        409
    );

    const despues =
        await listarZonas(1, 10, 100);

    assert.deepEqual(
        despues,
        antes
    );
});


test('Los indicadores reflejan el retiro de un equipo asignado', async () => {
    inscripciones.find(
        inscripcion =>
            inscripcion.categoria_id === 100 &&
            inscripcion.equipo_id === 1
    ).estado = 'RETIRADO';

    const resultado =
        await listarZonas(1, 10, 100);

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 2,
            inscriptos: 1,
            asignados: 0,
            sin_asignar: 1,
            retirados_asignados: 2
        }
    );

    const zona =
        resultado.zonas.find(
            registro => registro.id === 50
        );

    assert.equal(zona.total_asignaciones, 2);
    assert.equal(zona.inscriptos, 0);
    assert.equal(zona.retirados, 2);
});


test('Los indicadores reflejan la reincorporación de un equipo asignado', async () => {
    inscripciones.find(
        inscripcion =>
            inscripcion.categoria_id === 100 &&
            inscripcion.equipo_id === 2
    ).estado = 'INSCRIPTO';

    const resultado =
        await listarZonas(1, 10, 100);

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 2,
            inscriptos: 3,
            asignados: 2,
            sin_asignar: 1,
            retirados_asignados: 0
        }
    );

    const zona =
        resultado.zonas.find(
            registro => registro.id === 50
        );

    assert.equal(zona.total_asignaciones, 2);
    assert.equal(zona.inscriptos, 2);
    assert.equal(zona.retirados, 0);
});

/* ==================================================
   14 - DEPENDENCIAS DEL FIXTURE (HU-011)
   ================================================== */

function agregarParticipacion(zonaId = 51, categoriaId = 100) {
    participacionesPartidos.push({
        partido_id: 500,
        categoria_id: categoriaId,
        jornada_id: 1000,
        equipo_id: 3,
        zona_id: zonaId,
        condicion: 'LOCAL'
    });
}


test('Impide eliminar una zona sin asignaciones pero con partidos asociados', async () => {
    agregarParticipacion();

    const anteriores = zonas.map(copiar);
    const partidosAnteriores = participacionesPartidos.map(copiar);
    const asignacionesAnteriores = asignaciones.map(copiar);

    await esperarError(
        () => eliminar(51),
        409,
        /ZONA B.*partidos asociados al fixture/
    );

    assert.deepEqual(zonas, anteriores);
    assert.deepEqual(participacionesPartidos, partidosAnteriores);
    assert.deepEqual(asignaciones, asignacionesAnteriores);

    assert.equal(cantidadLlamadas('eliminar'), 0);
    assert.equal(cantidadLlamadas('rollback'), 1);
    assert.equal(cantidadLlamadas('commit'), 0);
});


for (const caso of [
    { nombre: 'otra zona', zonaId: 50, categoriaId: 100 },
    { nombre: 'otra categoría', zonaId: 52, categoriaId: 101 }
]) {
    test(`Una participación de ${caso.nombre} no impide eliminar la zona vacía`, async () => {
        agregarParticipacion(
            caso.zonaId,
            caso.categoriaId
        );

        const anteriores = participacionesPartidos.map(copiar);

        await eliminar(51);

        assert.equal(buscarZona(100, 51), undefined);

        assert.ok(
            buscarZona(caso.categoriaId, caso.zonaId)
        );

        assert.deepEqual(participacionesPartidos, anteriores);
        assert.equal(cantidadLlamadas('commit'), 1);
    });
}


test('Permite renombrar una zona con partidos sin modificar su identidad', async () => {
    agregarParticipacion();

    const anteriores = participacionesPartidos.map(copiar);
    const original = copiar(buscarZona(100, 51));

    const resultado = await actualizar(51, 'ZONA C');

    assert.equal(resultado.id, original.id);
    assert.equal(resultado.nombre, 'ZONA C');
    assert.equal(resultado.categoria_id, original.categoria_id);

    assert.deepEqual(participacionesPartidos, anteriores);
});


test('Verifica asignaciones antes de consultar participaciones en partidos', async () => {
    agregarParticipacion(50);

    await esperarError(
        () => eliminar(50),
        409,
        /2 equipos asignados/
    );

    assert.equal(cantidadLlamadas('contarAsignaciones'), 1);

    assert.equal(
        cantidadLlamadas('buscarParticipacionPartidoParaActualizar'),
        0
    );

    assert.equal(cantidadLlamadas('eliminar'), 0);
    assert.equal(cantidadLlamadas('rollback'), 1);
    assert.equal(cantidadLlamadas('commit'), 0);
});


test('Permite eliminar una zona cuando se libera su última dependencia del fixture', async () => {
    agregarParticipacion();

    await esperarError(
        () => eliminar(51),
        409
    );

    // Simula la eliminación previa y confirmada
    // del partido pendiente.

    participacionesPartidos = [];

    await eliminar(51);

    assert.equal(buscarZona(100, 51), undefined);
    assert.equal(cantidadLlamadas('eliminar'), 1);
    assert.equal(cantidadLlamadas('rollback'), 1);
    assert.equal(cantidadLlamadas('commit'), 1);
});


for (const codigo of [
    'ER_LOCK_DEADLOCK',
    'ER_LOCK_WAIT_TIMEOUT'
]) {
    test(`Protege la eliminación ante conflictos de partidos: ${codigo}`, async () => {
        const anteriores = zonas.map(copiar);

        simularErrorMySQL(
            'buscarParticipacionPartidoParaActualizar',
            codigo
        );

        await esperarError(
            () => eliminar(51),
            409
        );

        assert.deepEqual(zonas, anteriores);

        assert.equal(cantidadLlamadas('eliminar'), 0);
        assert.equal(cantidadLlamadas('rollback'), 1);
        assert.equal(cantidadLlamadas('commit'), 0);
    });
}


test('No elimina una zona si falla inesperadamente la consulta de partidos', async () => {
    const errorOriginal = new Error(
        'Fallo al consultar participaciones deportivas'
    );

    fallos.buscarParticipacionPartidoParaActualizar =
        errorOriginal;

    const anteriores = zonas.map(copiar);

    await assert.rejects(
        () => eliminar(51),
        error => error === errorOriginal
    );

    assert.deepEqual(zonas, anteriores);

    assert.equal(cantidadLlamadas('eliminar'), 0);
    assert.equal(cantidadLlamadas('rollback'), 1);
    assert.equal(cantidadLlamadas('commit'), 0);
});