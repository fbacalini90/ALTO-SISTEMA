'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

const BASE = 'altosistemahu004test';
const API = 'http://127.0.0.1:3001/api';
const ORIGEN = 'http://localhost:5173';

const HABILITADA =
    process.env.ALTO_FIXTURE_INTEGRATION_TEST === '1';

test('HU-011 - Integración de jornadas, partidos e importación', {
    skip: !HABILITADA,
    timeout: 180000
}, async t => {
    assert.equal(process.env.DB_NAME, BASE);
    assert.equal(process.env.ALTO_TEST_USER, 'admin_pruebas');
    assert.ok(process.env.ALTO_TEST_PASSWORD);

    const { pool } = require('../src/config/database');
    const prefijo = `HU011-${randomUUID().toUpperCase()}`;

    let cookie;
    let sessionId;
    let aislada = false;

    /* SOLICITUDES HTTP */

    async function pedir(
        metodo,
        ruta,
        datos,
        esperado = 200,
        autenticada = true
    ) {
        const headers = { Origin: ORIGEN };

        if (autenticada && cookie) {
            headers.Cookie = cookie;
        }

        if (datos !== undefined) {
            headers['Content-Type'] = 'application/json';
        }

        const respuesta = await fetch(`${API}${ruta}`, {
            method: metodo,
            headers,
            body: datos === undefined
                ? undefined
                : JSON.stringify(datos),
            signal: AbortSignal.timeout(15000)
        });

        const cuerpo = await respuesta.json();

        if (esperado !== null) {
            assert.equal(
                respuesta.status,
                esperado,
                `${metodo} ${ruta}: ${JSON.stringify(cuerpo)}`
            );
        }

        return { cuerpo, respuesta };
    }

    async function api(...args) {
        return (await pedir(...args)).cuerpo;
    }

    /* LIMPIEZA EXCLUSIVA DE ESTA EJECUCION */

    async function limpiar() {
        const conexion = await pool.getConnection();

        try {
            const [[base]] = await conexion.query(
                'SELECT DATABASE() AS nombre'
            );

            assert.equal(base.nombre, BASE);

            await conexion.beginTransaction();

            const [torneos] = await conexion.execute(
                'SELECT id FROM torneos WHERE nombre = ?',
                [prefijo]
            );

            for (const torneo of torneos) {
                const [ediciones] = await conexion.execute(
                    'SELECT id FROM ediciones WHERE torneo_id = ?',
                    [torneo.id]
                );

                for (const edicion of ediciones) {
                    const [categorias] = await conexion.execute(
                        'SELECT id FROM categorias WHERE edicion_id = ?',
                        [edicion.id]
                    );

                    for (const categoria of categorias) {
                        for (const tabla of [
                            'participaciones_partidos',
                            'partidos',
                            'jornadas',
                            'asignaciones_zonas',
                            'zonas',
                            'inscripciones_equipos',
                            'identidad_visual_categorias'
                        ]) {
                            await conexion.execute(
                                `DELETE FROM ${tabla} WHERE categoria_id = ?`,
                                [categoria.id]
                            );
                        }

                        await conexion.execute(
                            'DELETE FROM categorias WHERE id = ?',
                            [categoria.id]
                        );
                    }

                    await conexion.execute(
                        'DELETE FROM identidad_visual_ediciones WHERE edicion_id = ?',
                        [edicion.id]
                    );

                    await conexion.execute(
                        'DELETE FROM ediciones WHERE id = ?',
                        [edicion.id]
                    );
                }

                await conexion.execute(
                    'DELETE FROM identidad_visual_torneos WHERE torneo_id = ?',
                    [torneo.id]
                );

                await conexion.execute(
                    'DELETE FROM torneos WHERE id = ?',
                    [torneo.id]
                );
            }

            await conexion.execute(
                'DELETE FROM equipos WHERE nombre LIKE ?',
                [`${prefijo}%`]
            );

            if (sessionId) {
                await conexion.execute(
                    'DELETE FROM sessions WHERE session_id = ?',
                    [sessionId]
                );
            }

            const [[restantes]] = await conexion.execute(
                `SELECT
                    (SELECT COUNT(*) FROM torneos WHERE nombre = ?) +
                    (SELECT COUNT(*) FROM equipos WHERE nombre LIKE ?)
                    AS total`,
                [prefijo, `${prefijo}%`]
            );

            assert.equal(Number(restantes.total), 0);

            await conexion.commit();

            t.diagnostic('LIMPIEZA - Datos propios eliminados.');

        } catch (error) {
            await conexion.rollback();
            throw error;

        } finally {
            conexion.release();
        }
    }

    try {

        /* 01 - INFRAESTRUCTURA Y AISLAMIENTO */

        const [[base]] = await pool.query(
            'SELECT DATABASE() AS nombre'
        );

        assert.equal(base.nombre, BASE);

        assert.equal(
            (await api('GET', '/health')).database,
            'ONLINE'
        );

        const [tablas] = await pool.query(`
            SELECT
                TABLE_NAME AS nombre,
                ENGINE AS motor

            FROM information_schema.TABLES

            WHERE TABLE_SCHEMA = DATABASE()

            AND TABLE_NAME IN (
                'jornadas',
                'partidos',
                'participaciones_partidos'
            )
        `);

        assert.equal(tablas.length, 3);

        assert.ok(
            tablas.every(tabla => tabla.motor === 'InnoDB')
        );

        const login = await pedir('POST', '/auth/login', {
            usuario: process.env.ALTO_TEST_USER,
            password: process.env.ALTO_TEST_PASSWORD
        });

        cookie = login.respuesta.headers
            .get('set-cookie')?.split(';')[0];

        assert.ok(cookie?.startsWith('alto.sid='));

        sessionId = decodeURIComponent(
            cookie.slice('alto.sid='.length)
        ).match(/^s:([^.]+)\./)?.[1];

        assert.ok(sessionId);

        const [sesiones] = await pool.execute(
            'SELECT session_id FROM sessions WHERE session_id = ?',
            [sessionId]
        );

        assert.equal(
            sesiones.length,
            1,
            'El servidor debe utilizar la base aislada.'
        );

        aislada = true;

        t.diagnostic(
            '01 - Infraestructura y sesión aisladas verificadas.'
        );


        /* 02 - AUTENTICACION OBLIGATORIA */

        const ficticia =
            '/torneos/1/ediciones/1/categorias/1';

        const jp = `${ficticia}/jornadas/1/partidos`;

        for (const [metodo, ruta] of [
            ['GET', `${ficticia}/jornadas`],
            ['POST', `${ficticia}/jornadas`],
            ['GET', `${ficticia}/jornadas/1`],
            ['PUT', `${ficticia}/jornadas/1`],
            ['DELETE', `${ficticia}/jornadas/1`],
            ['GET', `${ficticia}/partidos`],
            ['GET', jp],
            ['GET', `${jp}/1`],
            ['POST', jp],
            ['POST', `${jp}/multiple`],
            ['PUT', `${jp}/1`],
            ['DELETE', `${jp}/1`],
            ['POST', `${ficticia}/partidos/importacion/previsualizar`],
            ['POST', `${ficticia}/partidos/importacion/confirmar`]
        ]) {
            await api(metodo, ruta, undefined, 401, false);
        }

        t.diagnostic(
            '02 - Autenticación obligatoria en los 14 endpoints.'
        );


        /* 03 - CREACION DE DATOS FICTICIOS */

        const { torneo } = await api(
            'POST',
            '/torneos',
            { nombre: prefijo },
            201
        );

        const rt = `/torneos/${torneo.id}`;

        const { edicion } = await api(
            'POST',
            `${rt}/ediciones`,
            { nombre: 'PRUEBA HU011' },
            201
        );

        const re = `${rt}/ediciones/${edicion.id}`;

        const { categoria } = await api(
            'POST',
            `${re}/categorias`,
            { nombre: 'LIBRE' },
            201
        );

        const rc = `${re}/categorias/${categoria.id}`;

        const { categoria: otra } = await api(
            'POST',
            `${re}/categorias`,
            { nombre: 'SENIOR' },
            201
        );

        const ro = `${re}/categorias/${otra.id}`;

        const equipos = [];

        for (const letra of ['A', 'B', 'C', 'D', 'E', 'F']) {
            const { equipo } = await api(
                'POST',
                '/equipos',
                { nombre: `${prefijo} ${letra}` },
                201
            );

            equipos.push(equipo);
        }

        const [a, b, c, d, e, f] = equipos;

        const { inscripciones } = await api(
            'POST',
            `${rc}/inscripciones`,
            { equipo_ids: equipos.map(x => x.id) },
            201
        );

        const { zona: za } = await api(
            'POST',
            `${rc}/zonas`,
            { nombre: 'ZONA A' },
            201
        );

        const { zona: zb } = await api(
            'POST',
            `${rc}/zonas`,
            { nombre: 'ZONA B' },
            201
        );

        await api(
            'POST',
            `${rc}/zonas/${za.id}/equipos`,
            { equipo_ids: [a.id, b.id, e.id] },
            201
        );

        await api(
            'POST',
            `${rc}/zonas/${zb.id}/equipos`,
            { equipo_ids: [c.id, d.id] },
            201
        );

        t.diagnostic(
            '03 - Datos ficticios creados por API.'
        );


        /* 04 - JORNADAS Y PARTIDOS */

        const jornada = async (numero, ruta = rc) =>
            (await api(
                'POST',
                `${ruta}/jornadas`,
                { numero },
                201
            )).jornada;

        const j1 = await jornada(1);
        const j2 = await jornada(2);
        const j3 = await jornada(8);

        await jornada(1, ro);

        await api(
            'POST',
            `${rc}/jornadas`,
            { numero: 1 },
            409
        );

        await api(
            'POST',
            `${rc}/jornadas`,
            { numero: 0 },
            400
        );

        const p1 = `${rc}/jornadas/${j1.id}/partidos`;
        const p2 = `${rc}/jornadas/${j2.id}/partidos`;
        const p3 = `${rc}/jornadas/${j3.id}/partidos`;

        const cruce = (local, visitante) => ({
            equipo_local_id: local.id,
            equipo_visitante_id: visitante.id
        });

        const multiple = await api(
            'POST',
            `${p3}/multiple`,
            { partidos: [cruce(a, b), cruce(c, d)] },
            201
        );

        assert.equal(multiple.total, 2);

        for (const partido of multiple.partidos) {
            await api('DELETE', `${p3}/${partido.id}`);
        }

        await api('DELETE', `${rc}/jornadas/${j3.id}`);

        const { partido: primero } = await api(
            'POST',
            p1,
            cruce(a, b),
            201
        );

        assert.equal(primero.tipo, 'ZONAL');

        await api('POST', p1, cruce(a, c), 409);
        await api('POST', p1, cruce(c, c), 400);

        await api(
            'POST',
            `${p1}/multiple`,
            { partidos: [cruce(c, d), cruce(e, f)] },
            409
        );

        assert.equal((await api('GET', p1)).total, 1);

        await api(
            'POST',
            `${p1}/multiple`,
            { partidos: [cruce(c, d)] },
            201
        );

        const { partido: segundo } = await api(
            'POST',
            p2,
            cruce(a, c),
            201
        );

        assert.equal(segundo.tipo, 'INTERZONAL');

        assert.equal(
            (await api('GET', `${ro}/partidos`)).total,
            0
        );

        assert.equal((await api('GET', p1)).total, 2);

        t.diagnostic(
            '04 - Jornadas, partidos, unicidad y atomicidad múltiple.'
        );


        /* 05 - EDICION Y DEPENDENCIAS */

        const rp = `${p1}/${primero.id}`;

        const { partido: editado } = await api(
            'PUT',
            rp,
            cruce(a, e)
        );

        assert.equal(editado.id, primero.id);
        assert.equal(editado.equipo_visitante_id, e.id);

        await api('PUT', rp, cruce(a, c), 409);

        await api(
            'PUT',
            `${rc}/jornadas/${j1.id}`,
            { numero: 3 }
        );

        await api(
            'DELETE',
            `${rc}/jornadas/${j1.id}`,
            undefined,
            409
        );

        await api(
            'PATCH',
            `${rc}/zonas/${za.id}/equipos/${a.id}/traslado`,
            { zona_destino_id: zb.id },
            409
        );

        await api(
            'DELETE',
            `${rc}/zonas/${za.id}/equipos/${a.id}`,
            undefined,
            409
        );

        const inscripcionA = inscripciones.find(
            x => x.equipo_id === a.id
        );

        await api(
            'DELETE',
            `${rc}/inscripciones/${inscripcionA.id}`,
            undefined,
            409
        );

        await api(
            'PATCH',
            `${rc}/inscripciones/${inscripcionA.id}/estado`,
            { estado: 'RETIRADO' }
        );

        assert.equal(
            (await api('GET', rp)).partido.id,
            primero.id
        );

        await api(
            'PATCH',
            `${rc}/inscripciones/${inscripcionA.id}/estado`,
            { estado: 'INSCRIPTO' }
        );

        t.diagnostic(
            '05 - Edición y protección de dependencias deportivas.'
        );


        /* 06 - ESTADOS PROTEGIDOS */

        // HU-013 todavía no expone cambios de estado.
        // Se preparan directamente en la base aislada.

        for (const estado of ['EN_JUEGO', 'FINALIZADO']) {
            await pool.execute(
                `UPDATE partidos
                 SET estado = ?
                 WHERE id = ? AND categoria_id = ?`,
                [estado, primero.id, categoria.id]
            );

            await api('PUT', rp, cruce(a, b), 409);

            await api('DELETE', rp, undefined, 409);

            await api(
                'PUT',
                `${rc}/jornadas/${j1.id}`,
                { numero: 4 },
                409
            );
        }

        await api('DELETE', `${p2}/${segundo.id}`);

        assert.equal((await api('GET', p2)).total, 0);

        t.diagnostic(
            '06 - Protección de partidos iniciados y finalizados.'
        );


        /* 07 - IMPORTACION EXCEL */

        const imp = `${rc}/partidos/importacion`;

        const fila = (n, numero, local, visitante) => ({
            fila: n,
            jornada: numero,
            local: local.nombre,
            visitante: visitante.nombre
        });

        const invalida = await api(
            'POST',
            `${imp}/previsualizar`,
            { filas: [fila(2, 9, a, f)] }
        );

        assert.equal(invalida.valida, false);
        assert.equal(invalida.huella, null);

        const datos = {
            filas: [
                fila(2, 2, a, c),
                fila(3, 10, b, d)
            ]
        };

        const previa = await api(
            'POST',
            `${imp}/previsualizar`,
            datos
        );

        assert.equal(previa.valida, true);
        assert.equal(previa.resumen.jornadas_nuevas, 1);
        assert.match(previa.huella, /^[a-f0-9]{64}$/);

        assert.equal(
            (await api('GET', `${rc}/jornadas`)).total,
            2
        );

        await api(
            'PUT',
            `${rc}/zonas/${za.id}`,
            { nombre: 'ZONA NORTE' }
        );

        await api(
            'POST',
            `${imp}/confirmar`,
            { ...datos, huella: previa.huella },
            409
        );

        assert.equal((await api('GET', p2)).total, 0);

        const vigente = await api(
            'POST',
            `${imp}/previsualizar`,
            datos
        );

        const importado = await api(
            'POST',
            `${imp}/confirmar`,
            { ...datos, huella: vigente.huella },
            201
        );

        assert.equal(
            importado.resumen.partidos_creados,
            2
        );

        assert.equal(
            importado.jornadas_creadas.length,
            1
        );

        await api(
            'POST',
            `${imp}/confirmar`,
            { ...datos, huella: vigente.huella },
            409
        );

        t.diagnostic(
            '07 - Importación, huella desactualizada y duplicados.'
        );


        /* 08 - CONCURRENCIA E INTEGRIDAD */

        const jc = await jornada(20);

        const pc = `${rc}/jornadas/${jc.id}/partidos`;

        const concurrentes = await Promise.allSettled([
            pedir('POST', pc, cruce(a, c), null),
            pedir('POST', pc, cruce(a, d), null)
        ]);

        for (const resultado of concurrentes) {
            if (resultado.status === 'rejected') {
                throw resultado.reason;
            }
        }

        assert.deepEqual(
            concurrentes
                .map(x => x.value.respuesta.status)
                .sort(),
            [201, 409]
        );

        assert.equal((await api('GET', pc)).total, 1);

        const [integridad] = await pool.execute(`
            SELECT
                p.id,
                COUNT(pp.partido_id) AS total

            FROM partidos p

            LEFT JOIN participaciones_partidos pp
                ON pp.partido_id = p.id

            WHERE p.categoria_id = ?

            GROUP BY p.id
        `, [categoria.id]);

        assert.equal(integridad.length, 5);

        assert.ok(
            integridad.every(p => Number(p.total) === 2)
        );

        t.diagnostic(
            '08 - Concurrencia e integridad persistida.'
        );


        /* 09 - CONTEXTO HISTORICO */

        await api(
            'PATCH',
            `${rc}/estado`,
            { estado: 'ARCHIVADA' }
        );

        const historico = await api(
            'GET',
            `${rc}/partidos`
        );

        assert.equal(historico.contexto_habilitado, false);
        assert.equal(historico.total, 5);

        await api(
            'POST',
            `${rc}/jornadas`,
            { numero: 30 },
            409
        );

        await api('POST', pc, cruce(b, e), 409);

        t.diagnostic(
            '09 - Contexto histórico de solo lectura.'
        );

    } finally {
        try {
            if (aislada) {
                try {
                    await api('POST', '/auth/logout');

                } finally {
                    await limpiar();
                }
            }

        } finally {
            await pool.end();
        }
    }
});