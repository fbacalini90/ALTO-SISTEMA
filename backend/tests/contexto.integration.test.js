
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');


/* ==================================================
   ALTO-SISTEMA
   HU-008 — CONTEXTO DEPORTIVO GLOBAL
   PRUEBAS DE INTEGRACION
   ================================================== */

const BASE_PRUEBAS = 'altosistemahu004test';
const API_URL = 'http://127.0.0.1:3001/api';
const ORIGEN = 'http://localhost:5173';

const HABILITADA =
    process.env.ALTO_CONTEXTO_INTEGRATION_TEST === '1';

const VACIO = Object.freeze({
    torneoId: null,
    edicionId: null,
    categoriaId: null,
    incluirHistoricos: false
});


/* SOLICITUDES HTTP */

async function solicitud(
    ruta,
    {
        metodo = 'GET',
        datos,
        cookie,
        origen = ORIGEN
    } = {}
) {

    const headers = {
        Origin: origen
    };

    let body;

    if (datos !== undefined) {

        headers['Content-Type'] = 'application/json';

        body = JSON.stringify(datos);

    }

    if (cookie) {

        headers.Cookie = cookie;

    }

    const respuesta = await fetch(
        `${API_URL}${ruta}`,
        {
            method: metodo,
            headers,
            body,
            signal: AbortSignal.timeout(10000)
        }
    );

    const tipo =
        respuesta.headers.get('content-type') || '';

    const cuerpo = tipo.includes('application/json')

        ? await respuesta.json()

        : await respuesta.text();

    return {
        status: respuesta.status,
        headers: respuesta.headers,
        cuerpo
    };

}


function verificarEstado(respuesta, esperado, detalle) {

    assert.equal(
        respuesta.status,
        esperado,
        `${detalle}: ${JSON.stringify(respuesta.cuerpo)}`
    );

    return respuesta.cuerpo;

}


/* PRUEBA INTEGRAL */

test(
    'Integracion completa del contexto deportivo',
    {
        skip: !HABILITADA,
        timeout: 120000
    },
    async (t) => {

        assert.equal(
            process.env.DB_NAME,
            BASE_PRUEBAS
        );

        assert.equal(
            process.env.ALTO_TEST_USER,
            'admin_pruebas'
        );

        assert.ok(
            process.env.ALTO_TEST_PASSWORD
        );

        const { pool } = require(
            '../src/config/database'
        );

        const prefijo = `HU008-${randomUUID()}`;

        const nombreA = `${prefijo} TORNEO A`;
        const nombreB = `${prefijo} TORNEO B`;

        let cookie = null;
        let sessionId = null;

        let baseVerificada = false;
        let sesionVerificada = false;


        /* OPERACIONES AUTENTICADAS */

        async function operar(
            ruta,
            metodo = 'GET',
            datos,
            esperado = 200,
            origen = ORIGEN
        ) {

            const respuesta = await solicitud(
                ruta,
                {
                    metodo,
                    datos,
                    cookie,
                    origen
                }
            );

            return verificarEstado(
                respuesta,
                esperado,
                `${metodo} ${ruta}`
            );

        }


        async function consultar() {

            return (
                await operar('/contexto')
            ).contexto;

        }


        async function seleccionar(
            datos,
            esperado = 200
        ) {

            const resultado = await operar(
                '/contexto',
                'PUT',
                datos,
                esperado
            );

            return resultado.contexto;

        }


        /* AUTENTICACION Y AISLAMIENTO */

        async function iniciarSesion() {

            const respuesta = await solicitud(
                '/auth/login',
                {
                    metodo: 'POST',
                    datos: {
                        usuario: process.env.ALTO_TEST_USER,
                        password: process.env.ALTO_TEST_PASSWORD
                    }
                }
            );

            verificarEstado(
                respuesta,
                200,
                'Inicio de sesion'
            );

            const setCookie =
                respuesta.headers.get('set-cookie');

            assert.ok(setCookie);

            assert.match(setCookie, /HttpOnly/i);

            assert.match(setCookie, /SameSite=Lax/i);

            cookie = setCookie.split(';')[0];

            assert.ok(
                cookie.startsWith('alto.sid=')
            );

            const coincidencia = decodeURIComponent(
                cookie.slice('alto.sid='.length)
            ).match(/^s:([^.]+)\./);

            assert.ok(coincidencia);

            sessionId = coincidencia[1];

            const [sesiones] = await pool.execute(`
                SELECT session_id
                FROM sessions
                WHERE session_id = ?
            `, [
                sessionId
            ]);

            assert.equal(
                sesiones.length,
                1,
                'La sesion no pertenece a la base aislada.'
            );

            sesionVerificada = true;

        }


        /* COMPROBAR PERSISTENCIA REAL */

        async function comprobarPersistencia(seleccion) {

            const [sesiones] = await pool.execute(`
                SELECT data
                FROM sessions
                WHERE session_id = ?
            `, [
                sessionId
            ]);

            assert.equal(
                sesiones.length,
                1
            );

            const datos = typeof sesiones[0].data === 'string'

                ? JSON.parse(sesiones[0].data)

                : sesiones[0].data;

            assert.deepEqual(
                datos.contextoDeportivo,
                seleccion
            );

        }


        try {

            /* 01 - BASE DE DATOS AISLADA */

            const [bases] = await pool.query(
                'SELECT DATABASE() AS nombre'
            );

            assert.equal(
                bases[0].nombre,
                BASE_PRUEBAS
            );

            baseVerificada = true;

            const health = await solicitud('/health');

            verificarEstado(
                health,
                200,
                'Estado del servidor'
            );

            assert.equal(
                health.cuerpo.database,
                'ONLINE'
            );

            t.diagnostic(
                '01 — Infraestructura aislada operativa.'
            );


            /* 02 - ACCESO NO AUTENTICADO */

            for (const metodo of [
                'GET',
                'PUT',
                'DELETE'
            ]) {

                const respuesta = await solicitud(
                    '/contexto',
                    {
                        metodo,
                        datos: metodo === 'PUT'
                            ? VACIO
                            : undefined
                    }
                );

                verificarEstado(
                    respuesta,
                    401,
                    'Acceso sin autenticacion'
                );

            }

            t.diagnostic(
                '02 — Rutas protegidas correctamente.'
            );


            /* 03 - CONTEXTO INICIAL */

            await iniciarSesion();

            let contexto = await consultar();

            assert.deepEqual(
                contexto.seleccion,
                VACIO
            );

            assert.equal(
                contexto.completo,
                false
            );

            assert.equal(
                contexto.historico,
                false
            );

            t.diagnostic(
                '03 — Login sin contexto seleccionado.'
            );


            /* 04 - CREACION DE JERARQUIAS FICTICIAS */

            const torneoA = (
                await operar(
                    '/torneos',
                    'POST',
                    { nombre: nombreA },
                    201
                )
            ).torneo.id;

            const torneoB = (
                await operar(
                    '/torneos',
                    'POST',
                    { nombre: nombreB },
                    201
                )
            ).torneo.id;

            const tA = `/torneos/${torneoA}`;
            const tB = `/torneos/${torneoB}`;

            const edicionA = (
                await operar(
                    `${tA}/ediciones`,
                    'POST',
                    { nombre: 'NOCTURNO 2027' },
                    201
                )
            ).edicion.id;

            const edicionB = (
                await operar(
                    `${tB}/ediciones`,
                    'POST',
                    { nombre: 'DIURNO 2027' },
                    201
                )
            ).edicion.id;

            const eA = `${tA}/ediciones/${edicionA}`;
            const eB = `${tB}/ediciones/${edicionB}`;

            const categoriaA = (
                await operar(
                    `${eA}/categorias`,
                    'POST',
                    { nombre: 'LIBRE' },
                    201
                )
            ).categoria.id;

            const categoriaB = (
                await operar(
                    `${eB}/categorias`,
                    'POST',
                    { nombre: 'SENIOR +35' },
                    201
                )
            ).categoria.id;

            const cA = `${eA}/categorias/${categoriaA}`;

            const seleccionA = {
                torneoId: torneoA,
                edicionId: edicionA,
                categoriaId: categoriaA,
                incluirHistoricos: false
            };

            const seleccionB = {
                torneoId: torneoB,
                edicionId: edicionB,
                categoriaId: categoriaB,
                incluirHistoricos: false
            };

            t.diagnostic(
                '04 — Dos jerarquias ficticias creadas.'
            );


            /* 05 - SELECCION EN CASCADA */

            contexto = await seleccionar({
                ...VACIO,
                torneoId: torneoA
            });

            assert.equal(
                contexto.torneo.id,
                torneoA
            );

            assert.equal(
                contexto.edicion,
                null
            );

            assert.deepEqual(
                contexto.opciones.ediciones.map(e => e.id),
                [edicionA]
            );

            contexto = await seleccionar({
                ...VACIO,
                torneoId: torneoA,
                edicionId: edicionA
            });

            assert.equal(
                contexto.edicion.id,
                edicionA
            );

            assert.deepEqual(
                contexto.opciones.categorias.map(c => c.id),
                [categoriaA]
            );

            contexto = await seleccionar(
                seleccionA
            );

            assert.equal(
                contexto.completo,
                true
            );

            assert.deepEqual(
                contexto.seleccion,
                seleccionA
            );

            t.diagnostic(
                '05 — Seleccion jerarquica correcta.'
            );


            /* 06 - PERSISTENCIA EN MYSQL */

            await comprobarPersistencia(
                seleccionA
            );

            contexto = await consultar();

            assert.deepEqual(
                contexto.seleccion,
                seleccionA
            );

            await comprobarPersistencia(
                seleccionA
            );

            t.diagnostic(
                '06 — Persistencia real en sesion MySQL.'
            );


            /* 07 - JERARQUIAS INCOMPATIBLES */

            await seleccionar({
                ...seleccionA,
                edicionId: edicionB
            }, 409);

            await seleccionar({
                ...seleccionA,
                categoriaId: categoriaB
            }, 409);

            await seleccionar({
                ...seleccionA,
                torneoId: null
            }, 400);

            await seleccionar({
                ...seleccionA,
                torneoId: 'invalido'
            }, 400);

            assert.deepEqual(
                (await consultar()).seleccion,
                seleccionA
            );

            await comprobarPersistencia(
                seleccionA
            );

            t.diagnostic(
                '07 — Selecciones invalidas rechazadas sin alterar la sesion.'
            );


            /* 08 - PROTECCION DE ORIGEN */

            await operar(
                '/contexto',
                'PUT',
                seleccionB,
                403,
                'https://example.invalid'
            );

            await operar(
                '/contexto',
                'DELETE',
                undefined,
                403,
                'https://example.invalid'
            );

            assert.deepEqual(
                (await consultar()).seleccion,
                seleccionA
            );

            t.diagnostic(
                '08 — Origen no autorizado rechazado.'
            );


            /* 09 - CAMBIO DE COMPETICION */

            contexto = await seleccionar({
                ...VACIO,
                torneoId: torneoB
            });

            assert.equal(contexto.edicion, null);
            assert.equal(contexto.categoria, null);

            assert.deepEqual(
                contexto.opciones.ediciones.map(e => e.id),
                [edicionB]
            );

            contexto = await seleccionar(
                seleccionB
            );

            assert.equal(
                contexto.completo,
                true
            );

            await comprobarPersistencia(
                seleccionB
            );

            await seleccionar(seleccionA);

            t.diagnostic(
                '09 — Cambio de competicion sin mezclar jerarquias.'
            );


            /* 10 - RENOMBRADO INSTITUCIONAL */

            await operar(
                cA,
                'PUT',
                {
                    nombre: 'LIBRE RENOMBRADA'
                }
            );

            contexto = await consultar();

            assert.equal(
                contexto.categoria.nombre,
                'LIBRE RENOMBRADA'
            );

            assert.deepEqual(
                contexto.seleccion,
                seleccionA
            );

            t.diagnostic(
                '10 — Nombres actualizados sin perder la seleccion.'
            );


            /* 11 - COMPETICIONES HISTORICAS */

            await operar(
                `${eA}/estado`,
                'PATCH',
                { estado: 'EN_CURSO' }
            );

            await operar(
                `${eA}/estado`,
                'PATCH',
                { estado: 'FINALIZADA' }
            );

            await operar(
                `${cA}/estado`,
                'PATCH',
                { estado: 'ARCHIVADA' }
            );

            await operar(
                `${tA}/estado`,
                'PATCH',
                { estado: 'ARCHIVADO' }
            );

            contexto = await consultar();

            assert.equal(
                contexto.historico,
                true
            );

            assert.equal(
                contexto.completo,
                true
            );

            const seleccionHistorica = {
                ...seleccionA,
                incluirHistoricos: true
            };

            assert.deepEqual(
                contexto.seleccion,
                seleccionHistorica
            );

            await comprobarPersistencia(
                seleccionHistorica
            );

            await seleccionar(
                seleccionA,
                409
            );

            contexto = await seleccionar(
                seleccionB
            );

            assert.ok(
                !contexto.opciones.torneos.some(
                    torneo => torneo.id === torneoA
                )
            );

            contexto = await seleccionar({
                ...seleccionB,
                incluirHistoricos: true
            });

            assert.ok(
                contexto.opciones.torneos.some(
                    torneo => torneo.id === torneoA
                )
            );

            await seleccionar(
                seleccionHistorica
            );

            t.diagnostic(
                '11 — Filtro y conservacion de historicos verificados.'
            );


            /* 12 - INVALIDACION POR ELIMINACION */

            await operar(
                cA,
                'DELETE'
            );

            contexto = await consultar();

            assert.deepEqual(
                contexto.seleccion,
                {
                    ...seleccionHistorica,
                    categoriaId: null
                }
            );

            assert.equal(
                contexto.completo,
                false
            );

            await operar(
                eA,
                'DELETE'
            );

            contexto = await consultar();

            assert.deepEqual(
                contexto.seleccion,
                {
                    ...seleccionHistorica,
                    edicionId: null,
                    categoriaId: null
                }
            );

            await operar(
                tA,
                'DELETE'
            );

            contexto = await consultar();

            assert.deepEqual(
                contexto.seleccion,
                {
                    ...VACIO,
                    incluirHistoricos: true
                }
            );

            assert.equal(
                contexto.completo,
                false
            );

            assert.deepEqual(
                contexto.opciones.ediciones,
                []
            );

            assert.deepEqual(
                contexto.opciones.categorias,
                []
            );

            t.diagnostic(
                '12 — Invalidacion progresiva sin sustituciones automaticas.'
            );


            /* 13 - LIMPIEZA MANUAL */

            await seleccionar(
                seleccionB
            );

            contexto = (
                await operar(
                    '/contexto',
                    'DELETE'
                )
            ).contexto;

            assert.deepEqual(
                contexto.seleccion,
                VACIO
            );

            await comprobarPersistencia(
                VACIO
            );

            t.diagnostic(
                '13 — Limpieza manual persistida.'
            );


            /* 14 - CABECERAS DE SEGURIDAD */

            const consulta = await solicitud(
                '/contexto',
                { cookie }
            );

            verificarEstado(
                consulta,
                200,
                'Consulta de contexto'
            );

            assert.equal(
                consulta.headers.get('cache-control'),
                'no-store'
            );

            t.diagnostic(
                '14 — Cache deshabilitada.'
            );


            /* 15 - CIERRE DE SESION */

            await seleccionar(
                seleccionB
            );

            const cookieAnterior = cookie;
            const sesionAnterior = sessionId;

            await operar(
                '/auth/logout',
                'POST'
            );

            cookie = null;
            sessionId = null;
            sesionVerificada = false;

            verificarEstado(
                await solicitud(
                    '/contexto',
                    { cookie: cookieAnterior }
                ),
                401,
                'Acceso posterior al logout'
            );

            const [sesionesAnteriores] =
                await pool.execute(`
                    SELECT session_id
                    FROM sessions
                    WHERE session_id = ?
                `, [
                    sesionAnterior
                ]);

            assert.equal(
                sesionesAnteriores.length,
                0
            );

            t.diagnostic(
                '15 — Sesion y contexto anterior eliminados.'
            );


            /* 16 - NUEVO INICIO DE SESION */

            await iniciarSesion();

            assert.notEqual(
                sessionId,
                sesionAnterior
            );

            contexto = await consultar();

            assert.deepEqual(
                contexto.seleccion,
                VACIO
            );

            assert.equal(
                contexto.completo,
                false
            );

            t.diagnostic(
                '16 — Nuevo login sin recuperar el contexto anterior.'
            );


            /* 17 - CONSULTAS Y ESCRITURAS CONCURRENTES */

            const respuestasConcurrentes = await Promise.all([

                ...Array.from(
                    { length: 8 },
                    () => solicitud(
                        '/contexto',
                        { cookie }
                    )
                ),

                ...Array.from(
                    { length: 4 },
                    () => solicitud(
                        '/contexto',
                        {
                            metodo: 'PUT',
                            datos: seleccionB,
                            cookie
                        }
                    )
                )

            ]);

            for (const respuesta of respuestasConcurrentes) {

                verificarEstado(
                    respuesta,
                    200,
                    'Solicitud concurrente'
                );

            }

            contexto = await consultar();

            assert.deepEqual(
                contexto.seleccion,
                seleccionB
            );

            await comprobarPersistencia(
                seleccionB
            );

            t.diagnostic(
                '17 — Consultas y escrituras concurrentes verificadas.'
            );


            /* 18 - LIMPIEZA CONCURRENTE */

            const respuestasLimpieza = await Promise.all([

                ...Array.from(
                    { length: 8 },
                    () => solicitud(
                        '/contexto',
                        { cookie }
                    )
                ),

                solicitud(
                    '/contexto',
                    {
                        metodo: 'DELETE',
                        cookie
                    }
                )

            ]);

            for (const respuesta of respuestasLimpieza) {

                verificarEstado(
                    respuesta,
                    200,
                    'Limpieza concurrente'
                );

            }

            contexto = await consultar();

            assert.deepEqual(
                contexto.seleccion,
                VACIO
            );

            await comprobarPersistencia(
                VACIO
            );

            t.diagnostic(
                '18 — Limpieza concurrente sin recuperar selecciones obsoletas.'
            );


            /* 19 - CIERRE DE SESION CONCURRENTE */

            await seleccionar(seleccionB);

            const cookieConcurrente = cookie;
            const sesionConcurrente = sessionId;

            const [
                respuestaLogout,
                ...respuestasContexto
            ] = await Promise.all([

                solicitud(
                    '/auth/logout',
                    {
                        metodo: 'POST',
                        cookie: cookieConcurrente
                    }
                ),

                ...Array.from(
                    { length: 5 },
                    () => solicitud(
                        '/contexto',
                        {
                            cookie: cookieConcurrente
                        }
                    )
                ),

                ...Array.from(
                    { length: 5 },
                    () => solicitud(
                        '/contexto',
                        {
                            metodo: 'PUT',
                            datos: seleccionB,
                            cookie: cookieConcurrente
                        }
                    )
                )

            ]);

            verificarEstado(
                respuestaLogout,
                200,
                'Cierre de sesion concurrente'
            );

            cookie = null;
            sessionId = null;
            sesionVerificada = false;

            for (const respuesta of respuestasContexto) {

                assert.ok(
                    [200, 401].includes(respuesta.status),
                    `Respuesta concurrente inesperada: ${respuesta.status}`
                );

            }

            verificarEstado(

                await solicitud(
                    '/contexto',
                    {
                        cookie: cookieConcurrente
                    }
                ),

                401,

                'Acceso posterior al cierre concurrente'

            );

            const [sesionesConcurrentes] =
                await pool.execute(`
                    SELECT session_id
                    FROM sessions
                    WHERE session_id = ?
                `, [
                    sesionConcurrente
                ]);

            assert.equal(
                sesionesConcurrentes.length,
                0,
                'Una solicitud concurrente recupero una sesion destruida.'
            );

            t.diagnostic(
                '19 — Cierre concurrente sin regeneracion indebida de la sesion.'
            );


        } finally {

            try {

                /* CIERRE DE SESION */

                if (cookie && sesionVerificada) {

                    try {

                        await solicitud(
                            '/auth/logout',
                            {
                                metodo: 'POST',
                                cookie
                            }
                        );

                    } catch {

                        t.diagnostic(
                            'Advertencia: cierre de sesion no confirmado.'
                        );

                    }

                }


                /* LIMPIEZA EXCLUSIVA DE REGISTROS FICTICIOS */

                if (baseVerificada) {

                    const conexion =
                        await pool.getConnection();

                    try {

                        const [bases] =
                            await conexion.query(
                                'SELECT DATABASE() AS nombre'
                            );

                        assert.equal(
                            bases[0].nombre,
                            BASE_PRUEBAS
                        );

                        await conexion.beginTransaction();

                        await conexion.execute(`
                            DELETE c
                            FROM categorias AS c
                            INNER JOIN ediciones AS e
                                ON e.id = c.edicion_id
                            INNER JOIN torneos AS t
                                ON t.id = e.torneo_id
                            WHERE t.nombre IN (?, ?)
                        `, [
                            nombreA,
                            nombreB
                        ]);

                        await conexion.execute(`
                            DELETE e
                            FROM ediciones AS e
                            INNER JOIN torneos AS t
                                ON t.id = e.torneo_id
                            WHERE t.nombre IN (?, ?)
                        `, [
                            nombreA,
                            nombreB
                        ]);

                        await conexion.execute(`
                            DELETE FROM torneos
                            WHERE nombre IN (?, ?)
                        `, [
                            nombreA,
                            nombreB
                        ]);

                        await conexion.commit();

                        const [restantes] =
                            await conexion.execute(`
                                SELECT COUNT(*) AS total
                                FROM torneos
                                WHERE nombre IN (?, ?)
                            `, [
                                nombreA,
                                nombreB
                            ]);

                        assert.equal(
                            Number(restantes[0].total),
                            0
                        );

                        t.diagnostic(
                            'LIMPIEZA — Registros ficticios eliminados.'
                        );

                    } catch (error) {

                        await conexion.rollback();

                        throw error;

                    } finally {

                        conexion.release();

                    }

                }

            } finally {

                await pool.end();

            }

        }

    }
);
