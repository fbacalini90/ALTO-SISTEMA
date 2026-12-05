'use strict';

const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

/* REPOSITORIO SIMULADO */
const conexionSimulada = Object.freeze({ prueba: true });
const principal = [1, 10, 100];
let contextos, jornadas, partidos, llamadas, fallos, siguienteId;

function copiar(registro) {
    return registro ? { ...registro } : null;
}

function registrar(metodo, conexion, ...argumentos) {
    assert.equal(conexion, conexionSimulada);
    llamadas.push({ metodo, argumentos });
    const fallo = fallos[metodo];
    if (typeof fallo === 'function') fallo();
    else if (fallo) throw fallo;
}

function buscarContexto(t, e, c) {
    return copiar(contextos.find(x =>
        x.torneo_id === t && x.edicion_id === e && x.categoria_id === c));
}

function buscarJornada(c, id) {
    return jornadas.find(j => j.categoria_id === c && j.id === id);
}

function indicadoresPartidos(registros) {
    return {
        no_iniciados: registros.filter(p => p.estado === 'NO_INICIADO').length,
        en_juego: registros.filter(p => p.estado === 'EN_JUEGO').length,
        finalizados: registros.filter(p => p.estado === 'FINALIZADO').length
    };
}

function completar(jornada) {
    if (!jornada) return null;
    const registros = partidos.filter(p =>
        p.categoria_id === jornada.categoria_id && p.jornada_id === jornada.id);
    return { ...jornada, total_partidos: registros.length, ...indicadoresPartidos(registros) };
}

function errorMySQL(code) {
    return Object.assign(new Error('Error simulado de MySQL'), { code });
}

const repositorioSimulado = {
    async conTransaccion(operacion) {
        registrar('conTransaccion', conexionSimulada);
        const anteriores = jornadas.map(copiar);
        try {
            const resultado = await operacion(conexionSimulada);
            registrar('commit', conexionSimulada);
            return resultado;
        } catch (error) {
            jornadas = anteriores;
            registrar('rollback', conexionSimulada);
            throw error;
        }
    },
    async obtenerContexto(t, e, c, conexion) {
        registrar('obtenerContexto', conexion, t, e, c);
        return buscarContexto(t, e, c);
    },
    async bloquearContexto(t, e, c, conexion) {
        registrar('bloquearContexto', conexion, t, e, c);
        return buscarContexto(t, e, c);
    },
    async listar(c, conexion) {
        registrar('listar', conexion, c);
        return jornadas.filter(j => j.categoria_id === c)
            .sort((a, b) => a.numero - b.numero || a.id - b.id).map(completar);
    },
    async obtenerIndicadores(c, conexion) {
        registrar('obtenerIndicadores', conexion, c);
        const registros = partidos.filter(p => p.categoria_id === c);
        return { jornadas: jornadas.filter(j => j.categoria_id === c).length,
            partidos: registros.length, ...indicadoresPartidos(registros) };
    },
    async obtenerPorId(c, id, conexion) {
        registrar('obtenerPorId', conexion, c, id);
        return completar(buscarJornada(c, id));
    },
    async buscarPorNumero(c, numero, conexion) {
        registrar('buscarPorNumero', conexion, c, numero);
        return copiar(jornadas.find(j => j.categoria_id === c && j.numero === numero));
    },
    async bloquearJornada(c, id, conexion) {
        registrar('bloquearJornada', conexion, c, id);
        return copiar(buscarJornada(c, id));
    },
    async crear(c, numero, conexion) {
        registrar('crear', conexion, c, numero);
        if (jornadas.some(j => j.categoria_id === c && j.numero === numero)) {
            throw errorMySQL('ER_DUP_ENTRY');
        }
        const id = siguienteId++;
        jornadas.push({ id, categoria_id: c, numero,
            fecha_creacion: '2026-12-05 10:00:00', fecha_actualizacion: '2026-12-05 10:00:00' });
        return id;
    },
    async actualizar(c, id, numero, conexion) {
        registrar('actualizar', conexion, c, id, numero);
        const jornada = buscarJornada(c, id);
        if (!jornada) return 0;
        if (jornadas.some(j => j.categoria_id === c && j.numero === numero && j.id !== id)) {
            throw errorMySQL('ER_DUP_ENTRY');
        }
        jornada.numero = numero;
        jornada.fecha_actualizacion = '2026-12-05 11:00:00';
        return 1;
    },
    async buscarPartidoParaActualizar(c, id, conexion) {
        registrar('buscarPartidoParaActualizar', conexion, c, id);
        return copiar(partidos.find(p => p.categoria_id === c && p.jornada_id === id));
    },
    async buscarPartidoIniciadoParaActualizar(c, id, conexion) {
        registrar('buscarPartidoIniciadoParaActualizar', conexion, c, id);
        return copiar(partidos.find(p => p.categoria_id === c && p.jornada_id === id &&
            ['EN_JUEGO', 'FINALIZADO'].includes(p.estado)));
    },
    async eliminar(c, id, conexion) {
        registrar('eliminar', conexion, c, id);
        if (partidos.some(p => p.categoria_id === c && p.jornada_id === id)) {
            throw errorMySQL('ER_ROW_IS_REFERENCED_2');
        }
        const indice = jornadas.findIndex(j => j.categoria_id === c && j.id === id);
        if (indice === -1) return 0;
        jornadas.splice(indice, 1);
        return 1;
    }
};

/* INYECCION DEL REPOSITORIO */
const ruta = require.resolve('../src/repositories/jornada.repository');
const anterior = require.cache[ruta];
require.cache[ruta] = { id: ruta, filename: ruta, loaded: true, exports: repositorioSimulado };
let servicio;
try {
    servicio = require('../src/services/jornada.service');
} finally {
    if (anterior) require.cache[ruta] = anterior;
    else delete require.cache[ruta];
}
const { JornadaError, listarJornadas, obtenerJornada, crearJornada,
    actualizarJornada, eliminarJornada } = servicio;

/* PREPARACION */
beforeEach(() => {
    const base = { torneo_id: 1, torneo_nombre: 'NOCTURNO', torneo_estado: 'ACTIVO',
        edicion_id: 10, edicion_nombre: '2027', edicion_estado: 'PLANIFICADA',
        categoria_id: 100, categoria_nombre: 'LIBRE', categoria_estado: 'ACTIVA' };
    contextos = [base, { ...base, categoria_id: 101, categoria_nombre: 'SENIOR' },
        { ...base, edicion_id: 11, categoria_id: 200, edicion_estado: 'EN_CURSO' },
        { ...base, torneo_id: 2, edicion_id: 20, categoria_id: 300 }];
    jornadas = [[12,100,10],[10,100,1],[11,100,3],[13,101,1],[14,200,1],[15,300,1]]
        .map(([id,categoria_id,numero]) => ({ id, categoria_id, numero,
            fecha_creacion: '2026-12-05 09:00:00', fecha_actualizacion: '2026-12-05 09:00:00' }));
    partidos = [];
    llamadas = [];
    fallos = Object.create(null);
    siguienteId = 1000;
});

function crear(numero) { return crearJornada(...principal, { numero }); }
function actualizar(id, numero) { return actualizarJornada(...principal, id, { numero }); }
function eliminar(id) { return eliminarJornada(...principal, id); }
function agregarPartido(estado, jornadaId = 10, categoriaId = 100) {
    partidos.push({ id: 500 + partidos.length, categoria_id: categoriaId,
        jornada_id: jornadaId, estado });
}
function cantidad(metodo) { return llamadas.filter(x => x.metodo === metodo).length; }
function verificarOrden(...metodos) {
    const nombres = llamadas.map(x => x.metodo);
    let anterior = -1;
    for (const metodo of metodos) {
        const indice = nombres.indexOf(metodo, anterior + 1);
        assert.ok(indice > anterior, `Orden incorrecto: ${metodo}`);
        anterior = indice;
    }
}
async function esperarError(operacion, status) {
    await assert.rejects(operacion, error => {
        assert.ok(error instanceof JornadaError);
        assert.equal(error.status, status);
        assert.ok(error.message);
        return true;
    });
}
function sinEscrituras() {
    for (const metodo of ['crear','actualizar','eliminar']) assert.equal(cantidad(metodo), 0);
}

/* 01 - CONSULTAS Y CONTEXTO */
test('Lista jornadas numéricamente y devuelve indicadores y contexto', async () => {
    for (const estado of ['NO_INICIADO','EN_JUEGO','FINALIZADO']) agregarPartido(estado);
    agregarPartido('FINALIZADO', 13, 101);
    const r = await listarJornadas(...principal);
    assert.deepEqual(r.jornadas.map(j => j.numero), [1,3,10]);
    assert.equal(r.total, 3);
    assert.deepEqual(r.torneo, { id: 1, nombre: 'NOCTURNO', estado: 'ACTIVO' });
    assert.equal(r.edicion.torneo_id, 1);
    assert.equal(r.categoria.edicion_id, 10);
    assert.equal(r.contexto_habilitado, true);
    assert.deepEqual(r.indicadores, { jornadas: 3, partidos: 3, no_iniciados: 1, en_juego: 1, finalizados: 1 });
    assert.equal(r.jornadas[0].total_partidos, 3);
    assert.equal(r.jornadas[1].total_partidos, 0);
    verificarOrden('obtenerContexto','listar','obtenerIndicadores','commit');
    assert.equal(cantidad('bloquearContexto'), 0);
});
test('Devuelve indicadores en cero para una categoría vacía', async () => {
    jornadas = jornadas.filter(j => j.categoria_id !== 100);
    const r = await listarJornadas(...principal);
    assert.deepEqual(r.jornadas, []);
    assert.equal(r.total, 0);
    assert.deepEqual(r.indicadores, { jornadas: 0, partidos: 0, no_iniciados: 0, en_juego: 0, finalizados: 0 });
});
test('Consulta individual admite IDs como texto y devuelve indicadores', async () => {
    agregarPartido('FINALIZADO');
    const r = await obtenerJornada('1','10','100','10');
    assert.equal(r.id, 10);
    assert.equal(r.finalizados, 1);
    assert.equal(r.total_partidos, 1);
    assert.equal(cantidad('bloquearJornada'), 0);
});
for (const ids of [[2,10,100],[1,11,100],[1,10,200],[999,10,100],[1,10,999]]) {
    test(`Rechaza contexto incorrecto ${ids.join('/')}`, async () => {
        await esperarError(() => listarJornadas(...ids), 404);
        await esperarError(() => obtenerJornada(...ids,10), 404);
        await esperarError(() => crearJornada(...ids,{numero:2}), 404);
        await esperarError(() => actualizarJornada(...ids,10,{numero:2}), 404);
        await esperarError(() => eliminarJornada(...ids,10), 404);
        sinEscrituras();
    });
}
for (const id of [13,14,15,999]) {
    test(`Rechaza jornada ajena o inexistente ${id}`, async () => {
        await esperarError(() => obtenerJornada(...principal,id),404);
        await esperarError(() => actualizar(id,2),404);
        await esperarError(() => eliminar(id),404);
        sinEscrituras();
    });
}

/* 02 - VALIDACIONES */
const invalidos = [undefined,null,true,false,0,-1,1.5,NaN,Infinity,'',' 1 ','1e2','1.5','abc',[],{},2147483648];
for (const [i, valor] of invalidos.entries()) {
    test(`Rechaza identificadores inválidos (${i}: ${String(valor)})`, async () => {
        for (let posicion = 0; posicion < 3; posicion++) {
            const ids = [...principal]; ids[posicion] = valor;
            await esperarError(() => listarJornadas(...ids),400);
        }
        await esperarError(() => obtenerJornada(...principal,valor),400);
        await esperarError(() => actualizar(valor,2),400);
        await esperarError(() => eliminar(valor),400);
        assert.equal(cantidad('conTransaccion'),0);
    });
    test(`Rechaza número de jornada inválido (${i}: ${String(valor)})`, async () => {
        await esperarError(() => crear(valor),400);
        await esperarError(() => actualizar(10,valor),400);
        assert.equal(cantidad('conTransaccion'),0);
    });
}
for (const datos of [undefined,null,[],{},'2',2,{numero:2,id:1},{numero:2,fecha:'2027-01-01'},{numero:2,categoria_id:101}]) {
    test(`Rechaza cuerpo inválido ${JSON.stringify(datos)}`, async () => {
        await esperarError(() => crearJornada(...principal,datos),400);
        await esperarError(() => actualizarJornada(...principal,10,datos),400);
        assert.equal(cantidad('conTransaccion'),0);
    });
}

/* 03 - CREACION, NUMERACION Y EDICION */
test('Crea jornada intermedia sin renumerar las existentes', async () => {
    const anteriores = jornadas.map(copiar);
    const r = await crear('2');
    assert.equal(r.id,1000); assert.equal(r.numero,2); assert.equal(r.categoria_id,100);
    assert.equal(r.total_partidos,0);
    assert.deepEqual(jornadas.slice(0,-1), anteriores);
    verificarOrden('bloquearContexto','buscarPorNumero','crear','obtenerPorId','commit');
});
test('Admite el máximo entero positivo de MySQL', async () => {
    assert.equal((await crear(2147483647)).numero,2147483647);
});
test('Impide duplicar número en la misma categoría', async () => {
    await esperarError(() => crear(1),409); sinEscrituras();
});
for (const ids of [[1,10,101],[1,11,200],[2,20,300]]) {
    test(`Numeración independiente en ${ids.join('/')}`, async () => {
        const r = await crearJornada(...ids,{numero:3});
        assert.equal(r.categoria_id,ids[2]); assert.equal(r.numero,3);
    });
}
test('Renumerar conserva ID, creación y partidos pendientes', async () => {
    agregarPartido('NO_INICIADO');
    const original = copiar(buscarJornada(100,10));
    const anteriores = partidos.map(copiar);
    const r = await actualizar(10,5);
    assert.equal(r.id,10); assert.equal(r.numero,5); assert.equal(r.fecha_creacion,original.fecha_creacion);
    assert.equal(r.no_iniciados,1); assert.deepEqual(partidos,anteriores);
    verificarOrden('bloquearContexto','bloquearJornada','buscarPartidoIniciadoParaActualizar','buscarPorNumero','actualizar','obtenerPorId','commit');
});
test('Renumerar no permite un número ocupado', async () => {
    await esperarError(() => actualizar(10,3),409); sinEscrituras();
});
test('No modifica una jornada si el número no cambia, incluso con actividad deportiva', async () => {
    agregarPartido('FINALIZADO');
    assert.equal((await actualizar(10,'1')).numero,1); sinEscrituras();
    assert.equal(cantidad('commit'),1);
});
for (const estado of ['EN_JUEGO','FINALIZADO']) {
    test(`Protege numeración con partido ${estado}`, async () => {
        agregarPartido('NO_INICIADO'); agregarPartido(estado);
        const antes = jornadas.map(copiar);
        await esperarError(() => actualizar(10,2),409);
        sinEscrituras(); assert.deepEqual(jornadas,antes);
        assert.equal(cantidad('rollback'),1);
    });
}
test('La actividad en otra jornada no impide renumerar una vacía', async () => {
    agregarPartido('FINALIZADO',11); agregarPartido('EN_JUEGO',13,101);
    assert.equal((await actualizar(10,2)).numero,2);
});

/* 04 - ELIMINACION */
test('Elimina jornada vacía y libera número sin alterar otras jornadas', async () => {
    const antes = jornadas.filter(j => j.id !== 10).map(copiar);
    await eliminar(10); assert.deepEqual(jornadas,antes);
    verificarOrden('bloquearContexto','bloquearJornada','buscarPartidoParaActualizar','eliminar','commit');
    assert.equal((await crear(1)).numero,1);
});
for (const estado of ['NO_INICIADO','EN_JUEGO','FINALIZADO']) {
    test(`Impide eliminar jornada con partido ${estado}`, async () => {
        agregarPartido(estado);
        const antes = jornadas.map(copiar);
        await esperarError(() => eliminar(10),409); sinEscrituras();
        assert.deepEqual(jornadas,antes); assert.equal(partidos.length,1);
        assert.equal(cantidad('rollback'),1); assert.equal(cantidad('commit'),0);
    });
}
test('Un partido en otra jornada o categoría no impide eliminar una vacía', async () => {
    agregarPartido('FINALIZADO',11); agregarPartido('NO_INICIADO',13,101);
    const antes = partidos.map(copiar);
    await eliminar(10); assert.deepEqual(partidos,antes);
});

/* 05 - RESTRICCIONES ADMINISTRATIVAS */
for (const [campo, estado] of [['torneo_estado','ARCHIVADO'],['edicion_estado','FINALIZADA'],['categoria_estado','ARCHIVADA']]) {
    test(`Contexto histórico ${campo}=${estado}: lectura sí, escritura no`, async () => {
        contextos[0][campo] = estado;
        assert.equal((await listarJornadas(...principal)).contexto_habilitado,false);
        assert.equal((await obtenerJornada(...principal,10)).id,10);
        await esperarError(() => crear(2),409);
        await esperarError(() => actualizar(10,2),409);
        await esperarError(() => actualizar(10,1),409);
        await esperarError(() => eliminar(10),409); sinEscrituras();
    });
}
test('Permite crear, renumerar y eliminar durante edición en curso', async () => {
    contextos[0].edicion_estado = 'EN_CURSO';
    const r = await crear(2); await actualizar(r.id,4); await eliminar(r.id);
    assert.equal(cantidad('commit'),3);
});

/* 06 - PERSISTENCIA Y ROLLBACK */
for (const [metodo,codigo,status,operacion] of [
    ['crear','ER_DUP_ENTRY',409,() => crear(2)],
    ['actualizar','ER_DUP_ENTRY',409,() => actualizar(10,2)],
    ...['ER_ROW_IS_REFERENCED','ER_ROW_IS_REFERENCED_2'].map(c => ['eliminar',c,409,() => eliminar(10)]),
    ...['ER_NO_REFERENCED_ROW','ER_NO_REFERENCED_ROW_2'].map(c => ['crear',c,409,() => crear(2)]),
    ['crear','ER_CHECK_CONSTRAINT_VIOLATED',400,() => crear(2)],
    ...['ER_LOCK_DEADLOCK','ER_LOCK_WAIT_TIMEOUT'].map(c => ['bloquearContexto',c,409,() => crear(2)])
]) {
    test(`Traduce ${codigo} en ${metodo} a HTTP ${status}`, async () => {
        const antes = jornadas.map(copiar); fallos[metodo] = errorMySQL(codigo);
        await esperarError(operacion,status); assert.deepEqual(jornadas,antes);
        assert.equal(cantidad('rollback'),1); assert.equal(cantidad('commit'),0);
    });
}
for (const [nombre,operacion] of [['creación',() => crear(2)],['actualización',() => actualizar(10,2)]]) {
    test(`Revierte ${nombre} si falla la consulta posterior`, async () => {
        const antes = jornadas.map(copiar); const error = new Error('Fallo de recuperación');
        fallos.obtenerPorId = error;
        await assert.rejects(operacion,e => e === error);
        assert.deepEqual(jornadas,antes); assert.equal(cantidad('rollback'),1);
        assert.equal(cantidad('commit'),0);
    });
}
for (const [metodo,operacion,status] of [['actualizar',() => actualizar(10,2),409],['eliminar',() => eliminar(10),404]]) {
    test(`Rechaza ${metodo} sin filas afectadas`, async () => {
        const original = repositorioSimulado[metodo];
        repositorioSimulado[metodo] = async (...args) => {
            registrar(metodo,args.at(-1),...args.slice(0,-1)); return 0;
        };
        try { await esperarError(operacion,status); }
        finally { repositorioSimulado[metodo] = original; }
        assert.equal(cantidad('rollback'),1); assert.equal(cantidad('commit'),0);
        assert.ok(buscarJornada(100,10));
    });
}
test('No elimina si falla la consulta de dependencias', async () => {
    const error = new Error('Fallo al consultar partidos');
    fallos.buscarPartidoParaActualizar = error;
    await assert.rejects(() => eliminar(10), e => e === error);
    sinEscrituras(); assert.equal(cantidad('rollback'),1);
});
test('No renumera si falla la consulta de actividad deportiva', async () => {
    const error = new Error('Fallo al consultar actividad');
    fallos.buscarPartidoIniciadoParaActualizar = error;
    await assert.rejects(() => actualizar(10,2), e => e === error);
    sinEscrituras(); assert.equal(cantidad('rollback'),1);
});