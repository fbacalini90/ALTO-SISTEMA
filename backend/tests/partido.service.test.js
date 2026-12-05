'use strict';

const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

/* REPOSITORIO SIMULADO */
const conexion = Object.freeze({ prueba: true });
const contexto = [1, 10, 100];
const principal = [...contexto, 10];
let contextos, jornadas, equipos, inscripciones, zonas, asignaciones;
let partidos, participaciones, llamadas, fallos, siguienteId;

function copiar(x) { return x ? { ...x } : null; }

function registrar(metodo, cx, ...args) {
    assert.equal(cx, conexion);
    llamadas.push({ metodo, args });
    const fallo = fallos[metodo];
    if (typeof fallo === 'function') fallo(cantidad(metodo));
    else if (fallo) throw fallo;
}

function cantidad(m) {
    return llamadas.filter(x => x.metodo === m).length;
}

function mysql(code) {
    return Object.assign(new Error('Error simulado'), { code });
}

function buscarContexto(t, e, c) {
    return copiar(contextos.find(x =>
        x.torneo_id === t &&
        x.edicion_id === e &&
        x.categoria_id === c));
}

function jornada(c, j) {
    return jornadas.find(x =>
        x.categoria_id === c && x.id === j);
}

function partido(c, j, p) {
    return partidos.find(x =>
        x.categoria_id === c &&
        x.jornada_id === j &&
        x.id === p);
}

function inscripcion(c, e) {
    return inscripciones.find(x =>
        x.categoria_id === c &&
        x.equipo_id === e);
}

function asignacion(c, e) {
    return asignaciones.find(x =>
        x.categoria_id === c &&
        x.equipo_id === e);
}

function completar(p) {
    if (!p) return null;

    const r = {
        ...p,
        jornada_numero: jornada(p.categoria_id, p.jornada_id).numero
    };

    for (const condicion of ['LOCAL', 'VISITANTE']) {
        const a = participaciones.find(x =>
            x.partido_id === p.id &&
            x.condicion === condicion);

        if (!a) throw new Error('Participación faltante');

        const sufijo = condicion.toLowerCase();
        const equipo = equipos.find(x => x.id === a.equipo_id);

        r[`equipo_${sufijo}_id`] = equipo.id;
        r[`equipo_${sufijo}_nombre`] = equipo.nombre;
        r[`equipo_${sufijo}_estado`] = equipo.estado;
        r[`inscripcion_${sufijo}_estado`] =
            inscripcion(p.categoria_id, equipo.id).estado;
        r[`zona_${sufijo}_id`] = a.zona_id;
        r[`zona_${sufijo}_nombre`] =
            zonas.find(x => x.id === a.zona_id).nombre;
    }

    r.tipo = r.zona_local_id === r.zona_visitante_id
        ? 'ZONAL'
        : 'INTERZONAL';

    return r;
}

function distribucion(c) {
    return inscripciones
        .filter(x => x.categoria_id === c)
        .map(i => {
            const e = equipos.find(x => x.id === i.equipo_id);
            const a = asignacion(c, e.id);

            return {
                inscripcion_id: i.id,
                categoria_id: c,
                equipo_id: e.id,
                equipo_nombre: e.nombre,
                equipo_estado: e.estado,
                inscripcion_estado: i.estado,
                zona_id: a?.zona_id ?? null,
                zona_nombre:
                    zonas.find(z => z.id === a?.zona_id)?.nombre ?? null
            };
        });
}

function estadoDatos() {
    return structuredClone({ partidos, participaciones });
}

const repo = {
    async conTransaccion(fn) {
        registrar('conTransaccion', conexion);
        const antes = estadoDatos();

        try {
            const r = await fn(conexion);
            registrar('commit', conexion);
            return r;
        } catch (error) {
            ({ partidos, participaciones } = antes);
            registrar('rollback', conexion);
            throw error;
        }
    },

    async obtenerContexto(t, e, c, cx) {
        registrar('obtenerContexto', cx, t, e, c);
        return buscarContexto(t, e, c);
    },

    async bloquearContexto(t, e, c, cx) {
        registrar('bloquearContexto', cx, t, e, c);
        return buscarContexto(t, e, c);
    },

    async obtenerJornada(c, j, cx) {
        registrar('obtenerJornada', cx, c, j);
        return copiar(jornada(c, j));
    },

    async bloquearJornada(c, j, cx) {
        registrar('bloquearJornada', cx, c, j);
        return copiar(jornada(c, j));
    },

    async listarPorCategoria(c, cx) {
        registrar('listarPorCategoria', cx, c);

        return partidos
            .filter(p => p.categoria_id === c)
            .map(completar)
            .sort((a, b) =>
                a.jornada_numero - b.jornada_numero ||
                a.id - b.id);
    },

    async listarPorJornada(c, j, cx) {
        registrar('listarPorJornada', cx, c, j);

        return partidos
            .filter(p =>
                p.categoria_id === c &&
                p.jornada_id === j)
            .map(completar);
    },

    async obtenerPorId(c, j, p, cx) {
        registrar('obtenerPorId', cx, c, j, p);
        return completar(partido(c, j, p));
    },

    async bloquearPartido(c, j, p, cx) {
        registrar('bloquearPartido', cx, c, j, p);
        return copiar(partido(c, j, p));
    },

    async listarDistribucion(c, cx) {
        registrar('listarDistribucion', cx, c);
        return distribucion(c);
    },

    async bloquearEquipos(ids, cx) {
        registrar('bloquearEquipos', cx, [...ids]);

        return ids
            .map(id => equipos.find(e => e.id === id))
            .filter(Boolean)
            .map(copiar);
    },

    async bloquearInscripcion(c, e, cx) {
        registrar('bloquearInscripcion', cx, c, e);
        return copiar(inscripcion(c, e));
    },

    async bloquearZonas(c, ids, cx) {
        registrar('bloquearZonas', cx, c, [...ids]);

        return zonas
            .filter(z =>
                z.categoria_id === c &&
                ids.includes(z.id))
            .map(copiar);
    },

    async bloquearAsignacion(c, e, cx) {
        registrar('bloquearAsignacion', cx, c, e);
        return copiar(asignacion(c, e));
    },

    async listarParticipacionesJornadaParaActualizar(c, j, cx) {
        registrar(
            'listarParticipacionesJornadaParaActualizar',
            cx, c, j
        );

        return participaciones
            .filter(x =>
                x.categoria_id === c &&
                x.jornada_id === j)
            .map(copiar);
    },

    async listarParticipacionesPartidoParaActualizar(c, j, p, cx) {
        registrar(
            'listarParticipacionesPartidoParaActualizar',
            cx, c, j, p
        );

        return participaciones
            .filter(x =>
                x.categoria_id === c &&
                x.jornada_id === j &&
                x.partido_id === p)
            .map(copiar);
    },

    async crear(c, j, cx) {
        registrar('crear', cx, c, j);
        const id = siguienteId++;

        partidos.push({
            id,
            categoria_id: c,
            jornada_id: j,
            estado: 'NO_INICIADO',
            fecha_creacion: '2026-12-05 09:00:00',
            fecha_actualizacion: '2026-12-05 09:00:00'
        });

        return id;
    },

    async crearParticipaciones(c, j, p, l, v, cx) {
        registrar('crearParticipaciones', cx, c, j, p, l, v);

        const nuevas = [
            [l, 'LOCAL'],
            [v, 'VISITANTE']
        ].map(([e, condicion]) => ({
            partido_id: p,
            categoria_id: c,
            jornada_id: j,
            equipo_id: e.equipo_id,
            zona_id: e.zona_id,
            condicion
        }));

        if (
            l.equipo_id === v.equipo_id ||
            nuevas.some(n => participaciones.some(x =>
                x.categoria_id === c &&
                x.jornada_id === j &&
                x.equipo_id === n.equipo_id))
        ) {
            throw mysql('ER_DUP_ENTRY');
        }

        participaciones.push(...nuevas);
        return 2;
    },

    async eliminarParticipaciones(c, j, p, cx) {
        registrar('eliminarParticipaciones', cx, c, j, p);
        const antes = participaciones.length;

        participaciones = participaciones.filter(x =>
            !(x.categoria_id === c &&
              x.jornada_id === j &&
              x.partido_id === p));

        return antes - participaciones.length;
    },

    async actualizarFecha(c, j, p, cx) {
        registrar('actualizarFecha', cx, c, j, p);

        partido(c, j, p).fecha_actualizacion =
            '2026-12-05 10:00:00';

        return 1;
    },

    async eliminar(c, j, p, cx) {
        registrar('eliminar', cx, c, j, p);

        if (participaciones.some(x => x.partido_id === p)) {
            throw mysql('ER_ROW_IS_REFERENCED_2');
        }

        const i = partidos.findIndex(x =>
            x.id === p &&
            x.categoria_id === c &&
            x.jornada_id === j &&
            x.estado === 'NO_INICIADO');

        if (i === -1) return 0;

        partidos.splice(i, 1);
        return 1;
    }
};


/* INYECCION DEL REPOSITORIO */

const ruta = require.resolve(
    '../src/repositories/partido.repository'
);

const anterior = require.cache[ruta];

require.cache[ruta] = {
    id: ruta,
    filename: ruta,
    loaded: true,
    exports: repo
};

let servicio;

try {
    servicio = require('../src/services/partido.service');
} finally {
    if (anterior) require.cache[ruta] = anterior;
    else delete require.cache[ruta];
}

const {
    PartidoError,
    listarPartidos,
    listarPartidosJornada,
    obtenerPartido,
    crearPartido,
    crearPartidos,
    crearPartidosEnTransaccion,
    actualizarPartido,
    eliminarPartido
} = servicio;


/* PREPARACION Y AUXILIARES */

beforeEach(() => {
    const base = {
        torneo_id: 1,
        torneo_nombre: 'NOCTURNO',
        torneo_estado: 'ACTIVO',
        edicion_id: 10,
        edicion_nombre: '2027',
        edicion_estado: 'PLANIFICADA',
        categoria_id: 100,
        categoria_nombre: 'LIBRE',
        categoria_estado: 'ACTIVA'
    };

    contextos = [
        base,
        {
            ...base,
            categoria_id: 101,
            categoria_nombre: 'SENIOR'
        }
    ];

    jornadas = [
        { id: 10, categoria_id: 100, numero: 1 },
        { id: 11, categoria_id: 100, numero: 2 },
        { id: 12, categoria_id: 101, numero: 1 }
    ];

    equipos = Array.from({ length: 9 }, (_, i) => ({
        id: i + 1,
        nombre: `EQUIPO ${i + 1}`,
        estado: i === 3 ? 'ARCHIVADO' : 'ACTIVO'
    }));

    inscripciones = Array.from({ length: 8 }, (_, i) => ({
        id: i + 1,
        equipo_id: i + 1,
        categoria_id: 100,
        estado: i === 4 ? 'RETIRADO' : 'INSCRIPTO'
    }));

    inscripciones.push(
        { id: 10, equipo_id: 1, categoria_id: 101, estado: 'INSCRIPTO' },
        { id: 11, equipo_id: 2, categoria_id: 101, estado: 'INSCRIPTO' }
    );

    zonas = [
        { id: 50, categoria_id: 100, nombre: 'A' },
        { id: 51, categoria_id: 100, nombre: 'B' },
        { id: 52, categoria_id: 101, nombre: 'UNICA' }
    ];

    asignaciones = [
        [1, 50],
        [2, 50],
        [3, 51],
        [4, 51],
        [5, 50],
        [7, 50],
        [8, 51]
    ].map(([equipo_id, zona_id]) => ({
        equipo_id,
        zona_id,
        categoria_id: 100
    }));

    asignaciones.push(
        { equipo_id: 1, zona_id: 52, categoria_id: 101 },
        { equipo_id: 2, zona_id: 52, categoria_id: 101 }
    );

    partidos = [];
    participaciones = [];
    llamadas = [];
    fallos = Object.create(null);
    siguienteId = 1000;
});

function datos(l, v) {
    return {
        equipo_local_id: l,
        equipo_visitante_id: v
    };
}

function crear(l, v, j = 10) {
    return crearPartido(...contexto, j, datos(l, v));
}

function multiple(...pares) {
    return crearPartidos(...principal, {
        partidos: pares.map(([l, v]) => datos(l, v))
    });
}

function editar(p, l, v) {
    return actualizarPartido(...principal, p, datos(l, v));
}

function borrar(p) {
    return eliminarPartido(...principal, p);
}

async function esperarError(fn, status) {
    await assert.rejects(fn, e => {
        assert.ok(e instanceof PartidoError);
        assert.equal(e.status, status);
        assert.ok(e.message);
        return true;
    });
}

function orden(...metodos) {
    let i = -1;
    const nombres = llamadas.map(x => x.metodo);

    for (const m of metodos) {
        const n = nombres.indexOf(m, i + 1);
        assert.ok(n > i, `Orden incorrecto: ${m}`);
        i = n;
    }
}

function sinEscrituras() {
    for (const m of [
        'crear',
        'crearParticipaciones',
        'eliminarParticipaciones',
        'actualizarFecha',
        'eliminar'
    ]) {
        assert.equal(cantidad(m), 0);
    }
}

async function sustituir(m, fn, operacion) {
    const original = repo[m];
    repo[m] = fn;

    try {
        await operacion();
    } finally {
        repo[m] = original;
    }
}


/* ==================================================
   01 - CONSULTAS Y DISPONIBILIDAD
   ================================================== */

test('Fixture vacío e indicadores en cero', async () => {
    const r = await listarPartidos(...contexto);

    assert.deepEqual(r.partidos, []);
    assert.equal(r.total, 0);

    assert.deepEqual(r.indicadores, {
        partidos: 0,
        zonales: 0,
        interzonales: 0,
        no_iniciados: 0,
        en_juego: 0,
        finalizados: 0
    });

    assert.equal(r.categoria.id, 100);
    assert.equal(r.contexto_habilitado, true);

    orden('obtenerContexto', 'listarPorCategoria', 'commit');

    assert.equal(cantidad('bloquearContexto'), 0);
});


test('Fixture ordenado, aislado por categoría y con estados correctos', async () => {
    const a = await crear(1, 3, 11);
    const b = await crear(1, 2);
    const c = await crear(7, 8);

    partido(100, 11, a.id).estado = 'FINALIZADO';
    partido(100, 10, b.id).estado = 'EN_JUEGO';

    await crearPartido(1, 10, 101, 12, datos(1, 2));

    const r = await listarPartidos(...contexto);

    assert.deepEqual(
        r.partidos.map(x => x.id),
        [b.id, c.id, a.id]
    );

    assert.deepEqual(r.indicadores, {
        partidos: 3,
        zonales: 1,
        interzonales: 2,
        no_iniciados: 1,
        en_juego: 1,
        finalizados: 1
    });
});


test('Disponibilidad distingue ocupados, retirados, sin zona y archivados vigentes', async () => {
    const p = await crear(1, 2);
    const r = await listarPartidosJornada(...principal);
    const porId = id => r.equipos.find(e => e.equipo_id === id);

    assert.deepEqual(
        r.disponibles.map(e => e.equipo_id),
        [3, 4, 7, 8]
    );

    assert.equal(r.indicadores.equipos_disponibles, 4);

    assert.equal(porId(1).partido_id, p.id);
    assert.equal(porId(1).motivo_no_disponible, 'PARTIDO_ASIGNADO');
    assert.equal(porId(5).motivo_no_disponible, 'EQUIPO_RETIRADO');
    assert.equal(porId(6).motivo_no_disponible, 'SIN_ZONA');
    assert.equal(porId(4).disponible, true);
    assert.equal(r.jornada.id, 10);

    const otra = await listarPartidosJornada(...contexto, 11);
    assert.equal(otra.disponibles.length, 6);
});


test('Consulta individual con IDs de texto', async () => {
    const p = await crear(1, 2);

    assert.deepEqual(
        await obtenerPartido('1', '10', '100', '10', String(p.id)),
        p
    );
});


for (const ids of [
    [2, 10, 100],
    [1, 99, 100],
    [1, 10, 999]
]) {
    test(`Contexto incorrecto ${ids.join('/')}`, async () => {
        await esperarError(() => listarPartidos(...ids), 404);
        await esperarError(() => listarPartidosJornada(...ids, 10), 404);
        await esperarError(() => obtenerPartido(...ids, 10, 1000), 404);
        await esperarError(() => crearPartido(...ids, 10, datos(1, 2)), 404);
        await esperarError(() => actualizarPartido(...ids, 10, 1000, datos(1, 2)), 404);
        await esperarError(() => eliminarPartido(...ids, 10, 1000), 404);

        sinEscrituras();
    });
}


for (const j of [12, 999]) {
    test(`Jornada ajena o inexistente ${j}`, async () => {
        await esperarError(
            () => listarPartidosJornada(...contexto, j),
            404
        );

        await esperarError(() => crear(1, 2, j), 404);
        sinEscrituras();
    });
}


test('Partido no puede consultarse, editarse ni borrarse desde otra jornada', async () => {
    const p = await crear(1, 2, 11);
    const antes = estadoDatos();

    await esperarError(
        () => obtenerPartido(...principal, p.id),
        404
    );

    await esperarError(() => editar(p.id, 1, 3), 404);
    await esperarError(() => borrar(p.id), 404);

    assert.deepEqual(estadoDatos(), antes);
});


/* ==================================================
   02 - VALIDACION DE ENTRADAS
   ================================================== */

for (const [i, id] of [
    undefined,
    null,
    true,
    false,
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    '',
    ' 1 ',
    '1e2',
    '1.5',
    'abc',
    [],
    {},
    2147483648
].entries()) {
    test(`Identificador inválido ${i}: ${String(id)}`, async () => {
        for (let pos = 0; pos < 3; pos++) {
            const ids = [...contexto];
            ids[pos] = id;

            await esperarError(
                () => listarPartidos(...ids),
                400
            );
        }

        await esperarError(() => listarPartidosJornada(...contexto, id), 400);
        await esperarError(() => obtenerPartido(...principal, id), 400);
        await esperarError(() => crear(id, 2), 400);
        await esperarError(() => crear(1, id), 400);
        await esperarError(() => editar(id, 1, 2), 400);
        await esperarError(() => borrar(id), 400);

        assert.equal(cantidad('conTransaccion'), 0);
    });
}


for (const d of [
    undefined,
    null,
    [],
    {},
    '1',
    { equipo_local_id: 1 },
    { ...datos(1, 2), estado: 'FINALIZADO' },
    { ...datos(1, 2), jornada_id: 11 }
]) {
    test(`Cuerpo individual inválido ${JSON.stringify(d)}`, async () => {
        await esperarError(
            () => crearPartido(...principal, d),
            400
        );

        await esperarError(
            () => actualizarPartido(...principal, 1000, d),
            400
        );

        assert.equal(cantidad('conTransaccion'), 0);
    });
}


for (const d of [
    undefined,
    null,
    [],
    {},
    { partidos: [] },
    { partidos: null },
    { partidos: [null] },
    { partidos: [datos(1, 1)] },
    { partidos: [datos(1, 2)], extra: true }
]) {
    test(`Cuerpo múltiple inválido ${JSON.stringify(d)}`, async () => {
        await esperarError(
            () => crearPartidos(...principal, d),
            400
        );

        assert.equal(cantidad('conTransaccion'), 0);
    });
}


test('Rechaza autoenfrentamiento incluso con IDs mixtos', async () => {
    await esperarError(() => crear(1, '1'), 400);
    sinEscrituras();
});


for (const pares of [
    [[1, 2], [1, 3]],
    [[1, 2], [3, 2]],
    [[1, 2], [3, '1']]
]) {
    test(`Duplicación interna ${JSON.stringify(pares)}`, async () => {
        await esperarError(() => multiple(...pares), 409);

        assert.equal(cantidad('conTransaccion'), 0);
    });
}


/* ==================================================
   03 - CREACION Y REGLAS DEPORTIVAS
   ================================================== */

test('Crea partido zonal con dos participantes y conserva localía', async () => {
    const p = await crear('2', '1');

    assert.equal(p.id, 1000);
    assert.equal(p.estado, 'NO_INICIADO');
    assert.equal(p.tipo, 'ZONAL');
    assert.equal(p.equipo_local_id, 2);
    assert.equal(p.equipo_visitante_id, 1);

    assert.deepEqual(
        participaciones.map(x => [
            x.equipo_id,
            x.zona_id,
            x.condicion
        ]),
        [
            [2, 50, 'LOCAL'],
            [1, 50, 'VISITANTE']
        ]
    );

    orden(
        'bloquearContexto',
        'bloquearJornada',
        'bloquearEquipos',
        'bloquearInscripcion',
        'listarDistribucion',
        'bloquearZonas',
        'bloquearAsignacion',
        'listarParticipacionesJornadaParaActualizar',
        'crear',
        'crearParticipaciones',
        'obtenerPorId',
        'commit'
    );

    assert.deepEqual(
        llamadas.find(x => x.metodo === 'bloquearEquipos').args[0],
        [1, 2]
    );
});


test('Carga múltiple interzonal, equipos libres y bloqueos ordenados', async () => {
    const r = await multiple([8, 1], [4, 2]);

    assert.equal(r.total, 2);
    assert.ok(r.partidos.every(p => p.tipo === 'INTERZONAL'));

    assert.equal(cantidad('conTransaccion'), 1);
    assert.equal(cantidad('commit'), 1);
    assert.equal(participaciones.length, 4);

    assert.deepEqual(
        llamadas.find(x => x.metodo === 'bloquearEquipos').args[0],
        [1, 2, 4, 8]
    );

    assert.deepEqual(
        llamadas.find(x => x.metodo === 'bloquearZonas').args[1],
        [50, 51]
    );

    const nombres = llamadas.map(x => x.metodo);

    assert.ok(
        nombres.lastIndexOf('bloquearAsignacion') <
        nombres.indexOf('crear')
    );

    assert.deepEqual(
        (await listarPartidosJornada(...principal))
            .disponibles.map(e => e.equipo_id),
        [3, 7]
    );
});


for (const [id, status] of [
    [999, 404],
    [9, 409],
    [5, 409],
    [6, 409]
]) {
    test(`Rechaza participante no habilitado ${id}`, async () => {
        await esperarError(() => crear(1, id), status);

        sinEscrituras();

        assert.equal(cantidad('rollback'), 1);
    });
}


test('Un equipo archivado con inscripción vigente puede jugar', async () => {
    assert.equal(
        (await crear(4, 1)).equipo_local_estado,
        'ARCHIVADO'
    );
});


test('Permite repetir pareja en otra jornada y categoría', async () => {
    await crear(1, 2);
    await crear(1, 2, 11);
    await crearPartido(1, 10, 101, 12, datos(1, 2));

    assert.equal(partidos.length, 3);
});


for (const [l, v] of [
    [1, 3],
    [3, 1],
    [2, 3],
    [3, 2]
]) {
    test(`Impide doble participación ${l}/${v}`, async () => {
        await crear(1, 2);

        const antes = estadoDatos();

        await esperarError(() => crear(l, v), 409);

        assert.deepEqual(estadoDatos(), antes);
    });
}


test('Un participante inválido rechaza toda la carga múltiple', async () => {
    await esperarError(
        () => multiple([1, 2], [3, 5]),
        409
    );

    sinEscrituras();

    assert.deepEqual(estadoDatos(), {
        partidos: [],
        participaciones: []
    });
});


test('Un equipo ocupado rechaza toda la carga múltiple', async () => {
    await crear(1, 2);

    const antes = estadoDatos();

    await esperarError(
        () => multiple([3, 4], [7, 1]),
        409
    );

    assert.deepEqual(estadoDatos(), antes);
});


test('Detecta zona desaparecida antes de escribir', async () => {
    zonas = zonas.filter(z => z.id !== 51);

    await esperarError(() => crear(1, 3), 409);

    sinEscrituras();
});


test('Detecta asignación modificada entre lectura y bloqueo', async () => {
    await sustituir(
        'bloquearAsignacion',

        async (c, e, cx) => {
            registrar('bloquearAsignacion', cx, c, e);
            return { zona_id: 999 };
        },

        async () => esperarError(
            () => crear(1, 2),
            409
        )
    );

    sinEscrituras();
});


/* ==================================================
   04 - EDICION Y ELIMINACION
   ================================================== */

test('Edita un partido conservando identidad, fecha original y jornada', async () => {
    const p = await crear(1, 2);
    const r = await editar(p.id, 2, 3);

    assert.equal(r.id, p.id);
    assert.equal(r.fecha_creacion, p.fecha_creacion);
    assert.equal(r.jornada_id, 10);
    assert.equal(r.tipo, 'INTERZONAL');

    assert.deepEqual(
        participaciones.map(x => x.equipo_id),
        [2, 3]
    );

    orden(
        'bloquearPartido',
        'listarParticipacionesPartidoParaActualizar',
        'eliminarParticipaciones',
        'crearParticipaciones',
        'actualizarFecha',
        'obtenerPorId'
    );

    assert.ok(
        (await listarPartidosJornada(...principal))
            .disponibles.some(e => e.equipo_id === 1)
    );
});


test('Invierte local y visitante sin duplicar equipos', async () => {
    const p = await crear(1, 2);
    const r = await editar(p.id, 2, 1);

    assert.equal(r.equipo_local_id, 2);
    assert.equal(r.equipo_visitante_id, 1);
    assert.equal(participaciones.length, 2);
});


test('Edición idéntica no escribe incluso con participante retirado', async () => {
    const p = await crear(1, 2);

    inscripcion(100, 1).estado = 'RETIRADO';
    llamadas = [];

    const r = await editar(p.id, 1, 2);

    assert.equal(r.id, p.id);

    sinEscrituras();
});


test('Edición real rechaza participantes retirados', async () => {
    const p = await crear(1, 2);

    inscripcion(100, 1).estado = 'RETIRADO';

    const antes = estadoDatos();

    await esperarError(
        () => editar(p.id, 1, 3),
        409
    );

    assert.deepEqual(estadoDatos(), antes);
});


test('No ocupa un equipo de otro partido de la misma jornada', async () => {
    const p = await crear(1, 2);

    await crear(3, 4);

    const antes = estadoDatos();

    await esperarError(() => editar(p.id, 1, 3), 409);

    assert.deepEqual(estadoDatos(), antes);
});


test('Borra partido pendiente, libera ambos equipos y conserva entidades', async () => {
    const p = await crear(1, 2);

    const entidades = structuredClone({
        equipos,
        inscripciones,
        zonas,
        asignaciones,
        jornadas
    });

    llamadas = [];

    await borrar(p.id);

    assert.deepEqual(estadoDatos(), {
        partidos: [],
        participaciones: []
    });

    assert.deepEqual(
        { equipos, inscripciones, zonas, asignaciones, jornadas },
        entidades
    );

    orden(
        'bloquearContexto',
        'bloquearJornada',
        'bloquearPartido',
        'listarParticipacionesPartidoParaActualizar',
        'eliminarParticipaciones',
        'eliminar',
        'commit'
    );

    await crear(1, 2);
});


for (const estado of ['EN_JUEGO', 'FINALIZADO']) {
    test(`Protege partido ${estado}`, async () => {
        const p = await crear(1, 2);

        partido(100, 10, p.id).estado = estado;
        llamadas = [];

        const antes = estadoDatos();

        await esperarError(() => editar(p.id, 1, 3), 409);
        await esperarError(() => editar(p.id, 1, 2), 409);
        await esperarError(() => borrar(p.id), 409);

        sinEscrituras();

        assert.deepEqual(estadoDatos(), antes);
    });
}


for (const id of [999]) {
    test('Partido inexistente', async () => {
        await esperarError(
            () => obtenerPartido(...principal, id),
            404
        );

        await esperarError(() => editar(id, 1, 2), 404);
        await esperarError(() => borrar(id), 404);

        sinEscrituras();
    });
}


for (const tipo of [
    'faltante',
    'condicion duplicada',
    'equipo duplicado'
]) {
    test(`Protege integridad: ${tipo}`, async () => {
        const p = await crear(1, 2);

        if (tipo === 'faltante') {
            participaciones.pop();
        } else if (tipo === 'condicion duplicada') {
            participaciones[1].condicion = 'LOCAL';
        } else {
            participaciones[1].equipo_id = 1;
        }

        const antes = estadoDatos();

        llamadas = [];

        await assert.rejects(() => editar(p.id, 1, 3));
        await assert.rejects(() => borrar(p.id));

        sinEscrituras();

        assert.deepEqual(estadoDatos(), antes);
    });
}


/* ==================================================
   05 - CONTEXTO HISTORICO
   ================================================== */

for (const [campo, estado] of [
    ['torneo_estado', 'ARCHIVADO'],
    ['edicion_estado', 'FINALIZADA'],
    ['categoria_estado', 'ARCHIVADA']
]) {
    test(`Solo lectura: ${campo}=${estado}`, async () => {
        const p = await crear(1, 2);

        contextos[0][campo] = estado;
        llamadas = [];

        const r = await listarPartidosJornada(...principal);

        assert.equal(r.contexto_habilitado, false);
        assert.equal(r.disponibles.length, 0);

        assert.ok(r.equipos.every(e =>
            e.motivo_no_disponible === 'CONTEXTO_HISTORICO'
        ));

        assert.equal(
            (await obtenerPartido(...principal, p.id)).id,
            p.id
        );

        await esperarError(() => crear(3, 4), 409);
        await esperarError(() => multiple([3, 4]), 409);
        await esperarError(() => editar(p.id, 1, 3), 409);
        await esperarError(() => borrar(p.id), 409);

        sinEscrituras();
    });
}


test('Permite operaciones en edición en curso', async () => {
    contextos[0].edicion_estado = 'EN_CURSO';

    const p = await crear(1, 2);

    await editar(p.id, 1, 3);
    await borrar(p.id);

    assert.equal(cantidad('commit'), 3);
});


/* ==================================================
   06 - ATOMICIDAD Y ERRORES
   ================================================== */

for (const code of [
    'ER_DUP_ENTRY',
    'ER_ROW_IS_REFERENCED',
    'ER_ROW_IS_REFERENCED_2',
    'ER_NO_REFERENCED_ROW',
    'ER_NO_REFERENCED_ROW_2',
    'ER_LOCK_DEADLOCK',
    'ER_LOCK_WAIT_TIMEOUT'
]) {
    test(`Traduce ${code} a conflicto y revierte`, async () => {
        fallos.crearParticipaciones = mysql(code);

        await esperarError(() => crear(1, 2), 409);

        assert.deepEqual(estadoDatos(), {
            partidos: [],
            participaciones: []
        });

        assert.equal(cantidad('rollback'), 1);
        assert.equal(cantidad('commit'), 0);
    });
}


test('Fallo en segundo partido revierte lote completo', async () => {
    fallos.crearParticipaciones = n => {
        if (n === 2) throw mysql('ER_DUP_ENTRY');
    };

    await esperarError(
        () => multiple([1, 2], [3, 4]),
        409
    );

    assert.deepEqual(estadoDatos(), {
        partidos: [],
        participaciones: []
    });

    assert.equal(cantidad('rollback'), 1);
});


test('Fallo al recuperar partido creado revierte ambas tablas', async () => {
    const error = new Error('Fallo de lectura');

    fallos.obtenerPorId = error;

    await assert.rejects(
        () => crear(1, 2),
        e => e === error
    );

    assert.deepEqual(estadoDatos(), {
        partidos: [],
        participaciones: []
    });
});


test('Fallo al editar restaura participaciones originales', async () => {
    const p = await crear(1, 2);
    const antes = estadoDatos();

    fallos.crearParticipaciones = mysql('ER_DUP_ENTRY');

    await esperarError(
        () => editar(p.id, 1, 3),
        409
    );

    assert.deepEqual(estadoDatos(), antes);
});


test('Fallo al eliminar partido restaura las participaciones', async () => {
    const p = await crear(1, 2);
    const antes = estadoDatos();

    fallos.eliminar = mysql('ER_ROW_IS_REFERENCED_2');

    await esperarError(
        () => borrar(p.id),
        409
    );

    assert.deepEqual(estadoDatos(), antes);
});


test('Rechaza identificador generado inválido', async () => {
    await sustituir(
        'crear',
        async () => 0,
        async () => assert.rejects(
            () => crear(1, 2),
            /identificador válido/
        )
    );

    assert.equal(cantidad('crearParticipaciones'), 0);
    assert.equal(cantidad('rollback'), 1);
});


test('Rechaza cantidad incompleta de participaciones nuevas', async () => {
    await sustituir(
        'crearParticipaciones',
        async () => 1,
        async () => assert.rejects(
            () => crear(1, 2),
            /ambas participaciones/
        )
    );

    assert.deepEqual(estadoDatos(), {
        partidos: [],
        participaciones: []
    });
});


test('Rechaza eliminación sin filas afectadas y restaura participantes', async () => {
    const p = await crear(1, 2);
    const antes = estadoDatos();

    await sustituir(
        'eliminar',
        async () => 0,
        async () => esperarError(
            () => borrar(p.id),
            409
        )
    );

    assert.deepEqual(estadoDatos(), antes);
});


for (const modo of ['editar', 'borrar']) {
    test(`Rechaza cantidad incompleta de participaciones eliminadas al ${modo}`, async () => {
        const p = await crear(1, 2);
        const antes = estadoDatos();

        await sustituir(
            'eliminarParticipaciones',
            async () => 1,

            async () => assert.rejects(
                () => modo === 'editar'
                    ? editar(p.id, 1, 3)
                    : borrar(p.id)
            )
        );

        assert.deepEqual(estadoDatos(), antes);
    });
}


/* ==================================================
   07 - TRANSACCION EXTERNA PARA IMPORTACION
   ================================================== */

test('Importación usa conexión externa sin iniciar ni confirmar transacción propia', async () => {
    const r = await repo.conTransaccion(cx =>
        crearPartidosEnTransaccion(
            ...principal,
            {
                partidos: [
                    datos(1, 2),
                    datos(3, 4)
                ]
            },
            cx
        )
    );

    assert.equal(r.total, 2);
    assert.equal(cantidad('conTransaccion'), 1);
    assert.equal(cantidad('commit'), 1);

    orden(
        'conTransaccion',
        'bloquearContexto',
        'bloquearJornada',
        'crear',
        'commit'
    );
});


test('Rollback externo revierte partidos de varias jornadas', async () => {
    const error = new Error('Fallo posterior');

    await assert.rejects(
        () => repo.conTransaccion(async cx => {
            await crearPartidosEnTransaccion(
                ...principal,
                { partidos: [datos(1, 2)] },
                cx
            );

            await crearPartidosEnTransaccion(
                ...contexto,
                11,
                { partidos: [datos(1, 3)] },
                cx
            );

            throw error;
        }),

        e => e === error
    );

    assert.deepEqual(estadoDatos(), {
        partidos: [],
        participaciones: []
    });

    assert.equal(cantidad('conTransaccion'), 1);
    assert.equal(cantidad('commit'), 0);
    assert.equal(cantidad('rollback'), 1);
});


test('Importación exige conexión externa', async () => {
    await assert.rejects(
        () => crearPartidosEnTransaccion(
            ...principal,
            { partidos: [datos(1, 2)] }
        ),
        /conexión transaccional/
    );

    assert.equal(llamadas.length, 0);
});


test('Importación rechaza contexto histórico', async () => {
    contextos[0].categoria_estado = 'ARCHIVADA';

    await esperarError(
        () => repo.conTransaccion(cx =>
            crearPartidosEnTransaccion(
                ...principal,
                { partidos: [datos(1, 2)] },
                cx
            )
        ),
        409
    );

    sinEscrituras();
});