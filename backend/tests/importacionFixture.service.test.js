'use strict';

const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

/* REPOSITORIOS Y SERVICIO DE PARTIDOS SIMULADOS */
const conexion = Object.freeze({ prueba: true });
const ids = [1, 10, 100];
let contextos, jornadas, distribucion, partidos, llamadas, fallos, siguienteId;

function registrar(metodo, cx, ...args) {
    assert.equal(cx, conexion);
    llamadas.push({ metodo, args });
    const fallo = fallos[metodo];
    if (typeof fallo === 'function') fallo(cantidad(metodo));
    else if (fallo) throw fallo;
}

function cantidad(metodo) {
    return llamadas.filter(x => x.metodo === metodo).length;
}

function estado() {
    return structuredClone({ jornadas, partidos, distribucion });
}

function contexto(t, e, c) {
    return contextos.find(x => x.torneo_id === t &&
        x.edicion_id === e && x.categoria_id === c) ?? null;
}

function mysql(code) {
    return Object.assign(new Error('Error simulado de MySQL'), { code });
}

const jornadaRepo = {
    async conTransaccion(fn) {
        registrar('conTransaccion', conexion);
        const anteriores = estado();
        try {
            const r = await fn(conexion);
            registrar('commit', conexion);
            return r;
        } catch (error) {
            ({ jornadas, partidos, distribucion } = anteriores);
            registrar('rollback', conexion);
            throw error;
        }
    },
    async obtenerContexto(t, e, c, cx) {
        registrar('obtenerContexto', cx, t, e, c);
        return contexto(t, e, c);
    },
    async bloquearContexto(t, e, c, cx) {
        registrar('bloquearContexto', cx, t, e, c);
        return contexto(t, e, c);
    },
    async listar(c, cx) {
        registrar('listarJornadas', cx, c);
        return jornadas.filter(j => j.categoria_id === c).map(j => ({ ...j }));
    },
    async crear(c, numero, cx) {
        registrar('crearJornada', cx, c, numero);
        if (jornadas.some(j => j.categoria_id === c && j.numero === numero)) {
            throw mysql('ER_DUP_ENTRY');
        }
        const id = siguienteId++;
        jornadas.push({ id, categoria_id: c, numero });
        return id;
    }
};

const partidoRepo = {
    async listarDistribucion(c, cx) {
        registrar('listarDistribucion', cx, c);
        return distribucion.filter(e => e.categoria_id === c).map(e => ({ ...e }));
    },
    async listarPorCategoria(c, cx) {
        registrar('listarPartidos', cx, c);
        return partidos.filter(p => p.categoria_id === c).map(p => ({ ...p }));
    }
};

// El servicio real de partidos tiene su propia suite unitaria.
// Aquí se verifica exclusivamente el contrato de importación y su transacción.
class PartidoError extends Error {
    constructor(mensaje, status = 400) {
        super(mensaje);
        this.status = status;
    }
}

const servicioPartidos = {
    PartidoError,
    async crearPartidosEnTransaccion(t, e, c, j, datos, cx) {
        registrar('crearPartidosEnTransaccion', cx, t, e, c, j, structuredClone(datos));
        assert.ok(contexto(t, e, c));
        const jornada = jornadas.find(x => x.id === j && x.categoria_id === c);
        assert.ok(jornada);
        const nuevos = datos.partidos.map(p => ({
            id: siguienteId++, categoria_id: c, jornada_id: j,
            jornada_numero: jornada.numero, estado: 'NO_INICIADO', ...p
        }));
        partidos.push(...nuevos);
        return { partidos: nuevos, total: nuevos.length };
    }
};

/* INYECCION DE DEPENDENCIAS */
const dependencias = [
    ['../src/repositories/jornada.repository', jornadaRepo],
    ['../src/repositories/partido.repository', partidoRepo],
    ['../src/services/partido.service', servicioPartidos]
].map(([nombre, exports]) => {
    const ruta = require.resolve(nombre);
    return { ruta, exports, anterior: require.cache[ruta] };
});
let servicio;
try {
    for (const { ruta, exports } of dependencias) {
        require.cache[ruta] = { id: ruta, filename: ruta, loaded: true, exports };
    }
    servicio = require('../src/services/importacionFixture.service');
} finally {
    for (const { ruta, anterior } of dependencias) {
        if (anterior) require.cache[ruta] = anterior;
        else delete require.cache[ruta];
    }
}

const { ImportacionFixtureError, LIMITES,
    previsualizarImportacion, confirmarImportacion } = servicio;

/* PREPARACION */
beforeEach(() => {
    const base = { torneo_id: 1, edicion_id: 10, categoria_id: 100,
        torneo_estado: 'ACTIVO', edicion_estado: 'PLANIFICADA', categoria_estado: 'ACTIVA' };
    contextos = [base, { ...base, categoria_id: 101 }];
    jornadas = [{ id: 10, categoria_id: 100, numero: 1 },
        { id: 11, categoria_id: 101, numero: 1 }];
    distribucion = [
        [1, 'ATLÉTICO UNIÓN', 50], [2, 'LOS PIBES', 50],
        [3, 'EL FORTÍN', 51], [4, 'LA BANDA', 51],
        [5, 'RETIRADO', 50], [6, 'SIN ZONA', null],
        [7, '⚽'.repeat(100), 50]
    ].map(([equipo_id, equipo_nombre, zona_id]) => ({
        equipo_id, equipo_nombre, zona_id, categoria_id: 100,
        zona_nombre: zona_id === null ? null : `ZONA ${zona_id}`,
        equipo_estado: equipo_id === 4 ? 'ARCHIVADO' : 'ACTIVO',
        inscripcion_estado: equipo_id === 5 ? 'RETIRADO' : 'INSCRIPTO'
    }));
    distribucion.push(...distribucion.slice(0, 2).map(e => ({
        ...e, categoria_id: 101, zona_id: 52, zona_nombre: 'UNICA'
    })));
    partidos = [];
    llamadas = [];
    fallos = Object.create(null);
    siguienteId = 1000;
});

function fila(jornada = 1, local = 'ATLÉTICO UNIÓN', visitante = 'LOS PIBES') {
    return { jornada, local, visitante };
}
function pre(...filas) { return previsualizarImportacion(...ids, { filas }); }
function confirmar(filas, huella) { return confirmarImportacion(...ids, { filas, huella }); }
function sinEscrituras() {
    assert.equal(cantidad('crearJornada'), 0);
    assert.equal(cantidad('crearPartidosEnTransaccion'), 0);
}
function orden(...metodos) {
    let anterior = -1;
    for (const m of metodos) {
        const i = llamadas.findIndex((x, k) => k > anterior && x.metodo === m);
        assert.ok(i > anterior, `Orden incorrecto: ${m}`);
        anterior = i;
    }
}
async function esperarError(fn, status, mensaje) {
    let recibido;
    await assert.rejects(fn, e => {
        assert.ok(e instanceof ImportacionFixtureError);
        assert.equal(e.status, status);
        if (mensaje) assert.match(e.message, mensaje);
        recibido = e;
        return true;
    });
    return recibido;
}
async function invalida(datos, mensaje) {
    const r = await pre(datos);
    assert.equal(r.valida, false);
    assert.equal(r.huella, null);
    assert.equal(r.resumen.filas_invalidas, 1);
    assert.match(r.filas[0].errores.join(' '), mensaje);
    sinEscrituras();
}
function agregarExistente(c = 100, numero = 1, l = 1, v = 2) {
    partidos.push({ id: siguienteId++, categoria_id: c, jornada_numero: numero,
        equipo_local_id: l, equipo_visitante_id: v });
}

/* 01 - PREVISUALIZACION */
test('Previsualiza sin escribir y resuelve nombres, zonas y jornadas', async () => {
    const antes = estado();
    const r = await pre({ ...fila(' 1 ', '  atle\u0301tico   union ', 'los pibes'), fila: 8 },
        fila(3, 'EL FORTIN', 'LA BANDA'), fila(4, 'LOS PIBES', 'EL FORTIN'));
    assert.equal(r.valida, true);
    assert.match(r.huella, /^[a-f0-9]{64}$/);
    assert.deepEqual(r.filas[0], { fila: 8, jornada: 1, jornada_id: 10,
        local: 'ATLÉTICO UNIÓN', visitante: 'LOS PIBES', equipo_local_id: 1,
        equipo_visitante_id: 2, zona_local_id: 50, zona_visitante_id: 50,
        zona_local_nombre: 'ZONA 50', zona_visitante_nombre: 'ZONA 50', tipo: 'ZONAL', errores: [] });
    assert.equal(r.filas[1].fila, 3);
    assert.equal(r.filas[1].jornada_id, null);
    assert.equal(r.filas[2].tipo, 'INTERZONAL');
    assert.deepEqual(r.resumen, { filas: 3, filas_validas: 3, filas_invalidas: 0,
        jornadas: 3, jornadas_nuevas: 2, jornadas_existentes: 1,
        partidos_zonales: 2, partidos_interzonales: 1 });
    assert.deepEqual(estado(), antes);
    orden('obtenerContexto', 'listarJornadas', 'listarDistribucion', 'listarPartidos', 'commit');
    assert.equal(cantidad('bloquearContexto'), 0);
    sinEscrituras();
});

test('La huella es estable para datos equivalentes normalizados', async () => {
    const a = await pre(fila());
    const b = await pre(fila('1', 'atletico union', ' los pibes '));
    assert.equal(a.huella, b.huella);
});

test('La huella cambia al invertir la localía o el orden de filas', async () => {
    const a = fila(), b = fila(2);
    assert.notEqual((await pre(a)).huella, (await pre(fila(1, a.visitante, a.local))).huella);
    assert.notEqual((await pre(a, b)).huella, (await pre(b, a)).huella);
});

test('Acepta nombres de 100 caracteres Unicode y equipo archivado vigente', async () => {
    assert.equal((await pre(fila(1, '⚽'.repeat(100), 'LA BANDA'))).valida, true);
});

test('Acepta 2000 filas sin crear jornadas durante la previsualización', async () => {
    const filas = Array.from({ length: 2000 }, (_, i) => fila(i + 1));
    const r = await pre(...filas);
    assert.equal(r.valida, true);
    assert.equal(r.resumen.filas_validas, 2000);
    assert.equal(r.resumen.jornadas_nuevas, 1999);
    sinEscrituras();
});

/* 02 - VALIDACIONES */
for (const valor of [null, undefined, true, 0, -1, 1.5, '1e2', '', 2147483648]) {
    test(`Identificador de contexto inválido: ${String(valor)}`, async () => {
        for (let i = 0; i < 3; i++) {
            const contexto = [...ids]; contexto[i] = valor;
            await esperarError(() => previsualizarImportacion(...contexto, { filas: [fila()] }), 400);
        }
        assert.equal(cantidad('conTransaccion'), 0);
    });
}
for (const datos of [undefined, null, [], {}, { filas: [] }, { filas: null },
    { filas: 'texto' }, { filas: [fila()], extra: true },
    { filas: Array.from({ length: 2001 }, () => fila()) }]) {
    test(`Solicitud inválida: ${datos?.filas?.length === 2001 ? '2001 filas' : JSON.stringify(datos)}`, async () => {
        await esperarError(() => previsualizarImportacion(...ids, datos), 400);
        assert.equal(cantidad('conTransaccion'), 0);
    });
}
for (const huella of [undefined, null, 123, '', 'a'.repeat(63), 'G'.repeat(64), 'A'.repeat(64)]) {
    test(`Huella inválida: ${String(huella)}`, async () => {
        await esperarError(() => confirmar([fila()], huella), 400);
        assert.equal(cantidad('conTransaccion'), 0);
    });
}
for (const valor of [0, -1, 1.5, null, true, '1e2', '', 2147483648]) {
    test(`Jornada inválida: ${String(valor)}`, async () => {
        await invalida({ ...fila(), jornada: valor }, /entero positivo/);
    });
}
for (const valor of [1, 0, -1, 1048577, 2.5, 'abc', null]) {
    test(`Número de fila inválido: ${String(valor)}`, async () => {
        await invalida({ ...fila(), fila: valor }, /número de fila/);
    });
}
for (const datos of [null, [], 'texto', 1]) {
    test(`Estructura de fila inválida: ${JSON.stringify(datos)}`, async () => {
        await invalida(datos, /estructura de la fila/);
    });
}
for (const valor of [null, 12, '', '   ', 'A'.repeat(101)]) {
    test(`Nombre inválido: ${String(valor)}`, async () => {
        await invalida({ ...fila(), local: valor }, /nombre del equipo local es inválido/);
    });
}
test('Rechaza campos no permitidos dentro de una fila', async () => {
    await invalida({ ...fila(), estado: 'FINALIZADO' }, /campo estado no está permitido/);
});
test('Rechaza nombres desconocidos sin coincidencias aproximadas', async () => {
    await invalida(fila(1, 'ATLETICO', 'LOS PIBES'), /no está inscripto/);
});
test('Rechaza coincidencias ambiguas', async () => {
    distribucion.push({ ...distribucion[0], equipo_id: 99, equipo_nombre: 'ATLETICO UNION' });
    await invalida(fila(), /coincidencias ambiguas/);
});
test('Rechaza equipo retirado', async () => {
    await invalida(fila(1, 'RETIRADO'), /está retirado/);
});
test('Rechaza equipo sin zona', async () => {
    await invalida(fila(1, 'SIN ZONA'), /no tiene una zona asignada/);
});
test('Rechaza autoenfrentamiento tras normalizar nombres', async () => {
    await invalida(fila(1, 'atletico union', 'ATLÉTICO UNIÓN'), /consigo mismo/);
});

/* 03 - OCUPACION Y AISLAMIENTO */
test('Marca todas las filas implicadas en una duplicación interna', async () => {
    const r = await pre(fila(), fila(1, 'EL FORTIN', 'atletico union'), fila(2));
    assert.equal(r.valida, false);
    assert.equal(r.resumen.filas_invalidas, 2);
    for (const f of r.filas.slice(0, 2)) assert.match(f.errores.join(' '), /más de una vez/);
    assert.deepEqual(r.filas[2].errores, []);
    assert.equal(r.huella, null);
    sinEscrituras();
});
test('Rechaza reutilización de local o visitante ya ocupado en la jornada', async () => {
    agregarExistente();
    await invalida(fila(1, 'EL FORTIN', 'LOS PIBES'), /ya tiene un partido asignado/);
    await invalida(fila(1, 'ATLÉTICO UNIÓN', 'LA BANDA'), /ya tiene un partido asignado/);
    assert.equal((await pre(fila(2))).valida, true);
});
test('No mezcla ocupación ni distribución de categorías diferentes', async () => {
    agregarExistente(101);
    assert.equal((await pre(fila())).valida, true);
    const r = await previsualizarImportacion(1, 10, 101, { filas: [fila(2, 'EL FORTIN')] });
    assert.equal(r.valida, false);
    assert.match(r.filas[0].errores.join(' '), /no está inscripto/);
});

/* 04 - CONFIRMACION */
test('Confirma en una sola transacción, agrupa y crea solamente jornadas faltantes', async () => {
    const filas = [fila(3), fila(1), fila(3, 'EL FORTIN', 'LA BANDA'), fila(2, 'LOS PIBES', 'EL FORTIN')];
    const p = await pre(...filas);
    llamadas = [];
    const r = await confirmar(filas, p.huella);
    assert.deepEqual(r.jornadas_creadas.map(j => j.numero), [2, 3]);
    assert.deepEqual(r.partidos.map(p => p.jornada_numero), [1, 2, 3, 3]);
    assert.deepEqual(r.resumen, { jornadas_procesadas: 3, jornadas_creadas: 2,
        jornadas_existentes: 1, partidos_creados: 4, partidos_zonales: 3, partidos_interzonales: 1 });
    assert.equal(cantidad('conTransaccion'), 1);
    assert.equal(cantidad('bloquearContexto'), 1);
    assert.equal(cantidad('obtenerContexto'), 0);
    assert.equal(cantidad('crearJornada'), 2);
    assert.equal(cantidad('crearPartidosEnTransaccion'), 3);
    assert.equal(cantidad('commit'), 1);
    orden('bloquearContexto', 'listarJornadas', 'listarDistribucion', 'listarPartidos', 'crearPartidosEnTransaccion', 'commit');
    assert.deepEqual(llamadas.filter(x => x.metodo === 'crearPartidosEnTransaccion').at(-1).args[4], {
        partidos: [{ equipo_local_id: 1, equipo_visitante_id: 2 }, { equipo_local_id: 3, equipo_visitante_id: 4 }]
    });
    assert.equal(jornadas.filter(j => j.categoria_id === 101).length, 1);
});

test('No sobrescribe un partido existente y rechaza repetir confirmación', async () => {
    agregarExistente(100, 1, 3, 4);
    const original = { ...partidos[0] };
    const filas = [fila()];
    const p = await pre(...filas);
    await confirmar(filas, p.huella);
    const antes = estado();
    assert.deepEqual(partidos[0], original);
    const e = await esperarError(() => confirmar(filas, p.huella), 409, /contiene errores/);
    assert.equal(e.detalle.valida, false);
    assert.deepEqual(estado(), antes);
});

for (const [nombre, modificar] of [
    ['localía', filas => { [filas[0].local, filas[0].visitante] = [filas[0].visitante, filas[0].local]; }],
    ['zona', () => { distribucion[0].zona_id = 51; distribucion[0].zona_nombre = 'ZONA 51'; }],
    ['jornada creada', () => { jornadas.push({ id: 99, categoria_id: 100, numero: 2 }); }]
]) {
    test(`Rechaza huella desactualizada por cambio de ${nombre}`, async () => {
        const filas = [fila(2)];
        const p = await pre(...filas);
        modificar(filas);
        const antes = estado();
        llamadas = [];
        const e = await esperarError(() => confirmar(filas, p.huella), 409, /cambiaron/);
        assert.equal(e.detalle.valida, true);
        assert.notEqual(e.detalle.huella, p.huella);
        assert.deepEqual(estado(), antes);
        sinEscrituras();
        assert.equal(cantidad('rollback'), 1);
    });
}
test('Revalida ocupación y retiro al confirmar y no importa parcialmente', async () => {
    const filas = [fila(1), fila(2, 'EL FORTIN', 'LA BANDA')];
    const p = await pre(...filas);
    agregarExistente();
    distribucion[2].inscripcion_estado = 'RETIRADO';
    const antes = estado();
    llamadas = [];
    const e = await esperarError(() => confirmar(filas, p.huella), 409);
    assert.equal(e.detalle.resumen.filas_invalidas, 2);
    assert.equal(e.detalle.huella, null);
    assert.deepEqual(estado(), antes);
    sinEscrituras();
});
test('La huella de una categoría no autoriza confirmar en otra', async () => {
    const filas = [fila()];
    const p = await pre(...filas);
    await esperarError(() => confirmarImportacion(1, 10, 101, { filas, huella: p.huella }), 409, /cambiaron/);
    sinEscrituras();
});

/* 05 - CONTEXTO Y ROLLBACK */
for (const [campo, valor] of [['torneo_estado','ARCHIVADO'], ['edicion_estado','FINALIZADA'], ['categoria_estado','ARCHIVADA']]) {
    test(`Contexto histórico impide previsualizar y confirmar: ${campo}`, async () => {
        const p = await pre(fila());
        contextos[0][campo] = valor;
        await esperarError(() => pre(fila()), 409);
        await esperarError(() => confirmar([fila()], p.huella), 409);
        sinEscrituras();
    });
}
test('Rechaza contexto inexistente', async () => {
    await esperarError(() => previsualizarImportacion(2, 10, 100, { filas: [fila()] }), 404);
    sinEscrituras();
});
test('Permite importar en edición en curso', async () => {
    contextos[0].edicion_estado = 'EN_CURSO';
    const filas = [fila()];
    assert.equal((await confirmar(filas, (await pre(...filas)).huella)).resumen.partidos_creados, 1);
});
for (const code of ['ER_DUP_ENTRY','ER_ROW_IS_REFERENCED','ER_ROW_IS_REFERENCED_2',
    'ER_NO_REFERENCED_ROW','ER_NO_REFERENCED_ROW_2','ER_LOCK_DEADLOCK','ER_LOCK_WAIT_TIMEOUT']) {
    test(`Revierte jornadas y partidos al fallar segundo grupo: ${code}`, async () => {
        const filas = [fila(2), fila(3)];
        const p = await pre(...filas);
        const antes = estado(); llamadas = [];
        fallos.crearPartidosEnTransaccion = n => { if (n === 2) throw mysql(code); };
        await esperarError(() => confirmar(filas, p.huella), 409);
        assert.equal(cantidad('crearJornada'), 2);
        assert.equal(cantidad('crearPartidosEnTransaccion'), 2);
        assert.equal(cantidad('rollback'), 1);
        assert.equal(cantidad('commit'), 0);
        assert.deepEqual(estado(), antes);
    });
}
test('Traduce PartidoError conservando mensaje y estado', async () => {
    const filas = [fila(2)];
    const p = await pre(...filas);
    const antes = estado();
    fallos.crearPartidosEnTransaccion = new PartidoError('Conflicto deportivo', 409);
    await esperarError(() => confirmar(filas, p.huella), 409, /Conflicto deportivo/);
    assert.deepEqual(estado(), antes);
});
test('Propaga un error inesperado y revierte todo', async () => {
    const filas = [fila(2), fila(3)];
    const p = await pre(...filas);
    const antes = estado();
    const error = new Error('Fallo inesperado');
    fallos.crearPartidosEnTransaccion = n => { if (n === 2) throw error; };
    await assert.rejects(() => confirmar(filas, p.huella), e => e === error);
    assert.deepEqual(estado(), antes);
});
for (const [objeto, metodo, respuesta, mensaje] of [
    [jornadaRepo, 'crear', 0, /identificador de la jornada/],
    [servicioPartidos, 'crearPartidosEnTransaccion', { total: 0, partidos: [] }, /cantidad de partidos/],
    [servicioPartidos, 'crearPartidosEnTransaccion', { total: 1, partidos: [] }, /totalidad del fixture/]
]) {
    test(`Rechaza respuesta inconsistente: ${mensaje}`, async () => {
        const filas = [fila(2)];
        const p = await pre(...filas);
        const antes = estado();
        const original = objeto[metodo];
        objeto[metodo] = async () => respuesta;
        try { await assert.rejects(() => confirmar(filas, p.huella), mensaje); }
        finally { objeto[metodo] = original; }
        assert.deepEqual(estado(), antes);
    });
}