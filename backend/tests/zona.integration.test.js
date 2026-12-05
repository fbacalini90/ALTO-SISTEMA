'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');


/* ==================================================
   ALTO-SISTEMA
   HU-010 — GESTION DE ZONAS
   PRUEBAS DE INTEGRACION
   ================================================== */

const BASE_PRUEBAS = 'altosistemahu004test';
const API_URL = 'http://127.0.0.1:3001/api';
const ORIGEN = 'http://localhost:5173';

const HABILITADA =
    process.env.ALTO_ZONAS_INTEGRATION_TEST === '1';


/* ==================================================
   SOLICITUDES HTTP
   ================================================== */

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
        headers['Content-Type'] =
            'application/json';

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
            signal: AbortSignal.timeout(15000)
        }
    );

    const tipo =
        respuesta.headers.get('content-type') || '';

    const cuerpo =
        tipo.includes('application/json')
            ? await respuesta.json()
            : await respuesta.text();

    return {
        status: respuesta.status,
        headers: respuesta.headers,
        cuerpo
    };
}


function verificarEstado(
    respuesta,
    esperado,
    detalle
) {
    assert.equal(
        respuesta.status,
        esperado,
        `${detalle}: ${JSON.stringify(respuesta.cuerpo)}`
    );

    return respuesta.cuerpo;
}


/* ==================================================
   SOLICITUDES CONCURRENTES
   ================================================== */

async function ejecutarConcurrentes(operaciones) {
    const resultados =
        await Promise.allSettled(operaciones);

    // Esperar todas las solicitudes antes de
    // propagar un posible error de transporte.

    for (const resultado of resultados) {
        if (resultado.status === 'rejected') {
            throw resultado.reason;
        }
    }

    return resultados.map(
        resultado => resultado.value
    );
}


/* ==================================================
   PRUEBA INTEGRAL
   ================================================== */

test(
    'Integracion completa de zonas y asignaciones deportivas',

    {
        skip: !HABILITADA,
        timeout: 180000
    },

    async (t) => {

        /* PROTECCION DE LA BASE PRINCIPAL */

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

        const asignacionRepository = require(
            '../src/repositories/asignacionZona.repository'
        );


        /* IDENTIDAD EXCLUSIVA DE ESTA EJECUCION */

        const prefijo =
            `HU010-${randomUUID().toUpperCase()}`;

        const patron = `${prefijo}%`;

        const nombreTorneoA =
            `${prefijo} NOCTURNO`;

        const nombreTorneoB =
            `${prefijo} DIURNO`;

        const sesiones = [];

        let cookie = null;
        let baseVerificada = false;
        let servidorVerificado = false;


        /* ======================================
           OPERACIONES AUTENTICADAS
           ====================================== */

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


        /* ======================================
           AUTENTICACION Y AISLAMIENTO
           ====================================== */

        async function iniciarSesion() {
            const respuesta = await solicitud(
                '/auth/login',
                {
                    metodo: 'POST',

                    datos: {
                        usuario:
                            process.env.ALTO_TEST_USER,

                        password:
                            process.env.ALTO_TEST_PASSWORD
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

            assert.match(
                setCookie,
                /HttpOnly/i
            );

            assert.match(
                setCookie,
                /SameSite=Lax/i
            );

            const nuevaCookie =
                setCookie.split(';')[0];

            assert.ok(
                nuevaCookie.startsWith('alto.sid=')
            );

            const coincidencia =
                decodeURIComponent(
                    nuevaCookie.slice(
                        'alto.sid='.length
                    )
                ).match(/^s:([^.]+)\./);

            assert.ok(coincidencia);

            const sessionId = coincidencia[1];

            const [filas] = await pool.execute(`
                SELECT session_id
                FROM sessions
                WHERE session_id = ?
            `, [
                sessionId
            ]);

            assert.equal(
                filas.length,
                1,
                'La sesion debe pertenecer a la base aislada.'
            );

            sesiones.push({
                cookie: nuevaCookie,
                sessionId
            });

            return nuevaCookie;
        }


        /* ======================================
           CREACION DE DATOS FICTICIOS
           ====================================== */

        async function crearEquipo(nombre) {
            const resultado = await operar(
                '/equipos',
                'POST',
                {
                    nombre: `${prefijo} ${nombre}`
                },
                201
            );

            assert.equal(
                resultado.equipo.estado,
                'ACTIVO'
            );

            return resultado.equipo;
        }


        async function crearCategoria(
            rutaEdicion,
            nombre
        ) {
            const categoria = (
                await operar(
                    `${rutaEdicion}/categorias`,
                    'POST',
                    { nombre },
                    201
                )
            ).categoria;

            const rutaCategoria =
                `${rutaEdicion}/categorias/${categoria.id}`;

            return {
                categoria,

                rutaCategoria,

                rutaInscripciones:
                    `${rutaCategoria}/inscripciones`,

                rutaZonas:
                    `${rutaCategoria}/zonas`
            };
        }


        async function crearEdicion(
            rutaTorneo,
            nombreEdicion,
            nombreCategoria
        ) {
            const edicion = (
                await operar(
                    `${rutaTorneo}/ediciones`,
                    'POST',
                    {
                        nombre: nombreEdicion
                    },
                    201
                )
            ).edicion;

            const rutaEdicion =
                `${rutaTorneo}/ediciones/${edicion.id}`;

            const datosCategoria =
                await crearCategoria(
                    rutaEdicion,
                    nombreCategoria
                );

            return {
                edicion,
                rutaEdicion,

                ...datosCategoria
            };
        }


        async function crearJerarquia(
            nombreTorneo,
            nombreEdicion,
            nombreCategoria
        ) {
            const torneo = (
                await operar(
                    '/torneos',
                    'POST',
                    {
                        nombre: nombreTorneo
                    },
                    201
                )
            ).torneo;

            const rutaTorneo =
                `/torneos/${torneo.id}`;

            const datosEdicion =
                await crearEdicion(
                    rutaTorneo,
                    nombreEdicion,
                    nombreCategoria
                );

            return {
                torneo,
                rutaTorneo,

                ...datosEdicion
            };
        }


        async function crearZona(
            ruta,
            nombre
        ) {
            const respuesta = await solicitud(
                ruta,
                {
                    metodo: 'POST',
                    cookie,
                    datos: { nombre }
                }
            );

            const resultado =
                verificarEstado(
                    respuesta,
                    201,
                    'Creacion de zona'
                );

            assert.ok(
                resultado.zona.id
            );

            assert.equal(
                respuesta.headers.get('location'),
                `/api${ruta}/${resultado.zona.id}`
            );

            return resultado.zona;
        }


        async function inscribir(
            ruta,
            equipoIds,
            esperado = 201
        ) {
            return operar(
                ruta,
                'POST',
                {
                    equipo_ids: equipoIds
                },
                esperado
            );
        }


        /* ======================================
           OPERACIONES DE ASIGNACION
           ====================================== */

        async function asignar(
            ruta,
            zonaId,
            equipoIds,
            esperado = 201
        ) {
            return operar(
                `${ruta}/${zonaId}/equipos`,
                'POST',
                {
                    equipo_ids: equipoIds
                },
                esperado
            );
        }


        async function trasladar(
            ruta,
            origenId,
            equipoId,
            destinoId,
            esperado = 200
        ) {
            return operar(
                `${ruta}/${origenId}/equipos/${equipoId}/traslado`,
                'PATCH',
                {
                    zona_destino_id: destinoId
                },
                esperado
            );
        }


        async function desasignar(
            ruta,
            zonaId,
            equipoId,
            esperado = 200
        ) {
            return operar(
                `${ruta}/${zonaId}/equipos/${equipoId}`,
                'DELETE',
                undefined,
                esperado
            );
        }


        async function distribucion(ruta) {
            return operar(
                `${ruta}/distribucion`
            );
        }


        /* ======================================
           CONSULTAS REALES A MYSQL
           ====================================== */

        async function obtenerAsignaciones(
            categoriaId
        ) {
            const [filas] = await pool.execute(`
                SELECT
                    equipo_id,
                    categoria_id,
                    zona_id

                FROM asignaciones_zonas

                WHERE categoria_id = ?

                ORDER BY equipo_id ASC
            `, [
                categoriaId
            ]);

            return filas;
        }


        async function obtenerAsignacion(
            categoriaId,
            equipoId
        ) {
            const [filas] = await pool.execute(`
                SELECT
                    equipo_id,
                    categoria_id,
                    zona_id,
                    fecha_creacion,
                    fecha_actualizacion

                FROM asignaciones_zonas

                WHERE categoria_id = ?
                  AND equipo_id = ?
            `, [
                categoriaId,
                equipoId
            ]);

            assert.ok(
                filas.length <= 1,
                'Un equipo no puede tener dos zonas en la categoria.'
            );

            return filas[0] ?? null;
        }


        async function obtenerInscripcion(
            categoriaId,
            equipoId
        ) {
            const [filas] = await pool.execute(`
                SELECT
                    id,
                    equipo_id,
                    categoria_id,
                    estado

                FROM inscripciones_equipos

                WHERE categoria_id = ?
                  AND equipo_id = ?
            `, [
                categoriaId,
                equipoId
            ]);

            return filas[0] ?? null;
        }


        async function contarZonas(
            categoriaId
        ) {
            const [filas] = await pool.execute(`
                SELECT COUNT(*) AS total
                FROM zonas
                WHERE categoria_id = ?
            `, [
                categoriaId
            ]);

            return Number(filas[0].total);
        }


        async function verificarErrorMySQL(
            operacion,
            codigos
        ) {
            await assert.rejects(
                operacion,

                error => {
                    assert.ok(
                        codigos.includes(error.code),

                        `Codigo MySQL inesperado: ${error.code}`
                    );

                    return true;
                }
            );
        }


        /* ======================================
           VERIFICAR CONTEXTO DE SOLO LECTURA
           ====================================== */

        async function verificarSoloLectura(
            ruta,
            zonaOrigen,
            zonaDestino,
            equipoAsignado,
            equipoDisponible
        ) {
            const antes =
                await distribucion(ruta);

            assert.equal(
                antes.contexto_habilitado,
                false
            );

            assert.ok(
                antes.zonas.length > 0
            );

            await operar(
                ruta,
                'POST',
                {
                    nombre: 'ZONA BLOQUEADA'
                },
                409
            );

            await operar(
                `${ruta}/${zonaOrigen}`,
                'PUT',
                {
                    nombre: 'ZONA MODIFICADA'
                },
                409
            );

            await operar(
                `${ruta}/${zonaDestino}`,
                'DELETE',
                undefined,
                409
            );

            await asignar(
                ruta,
                zonaDestino,
                [equipoDisponible],
                409
            );

            await trasladar(
                ruta,
                zonaOrigen,
                equipoAsignado,
                zonaDestino,
                409
            );

            await desasignar(
                ruta,
                zonaOrigen,
                equipoAsignado,
                409
            );

            const despues =
                await distribucion(ruta);

            assert.deepEqual(
                despues,
                antes
            );

            const integrantes =
                await operar(
                    `${ruta}/${zonaOrigen}/equipos`
                );

            assert.equal(
                integrantes.contexto_habilitado,
                false
            );
        }


        try {

            /* ======================================
               01 - INFRAESTRUCTURA AISLADA
               ====================================== */

            const [bases] = await pool.query(
                'SELECT DATABASE() AS nombre'
            );

            assert.equal(
                bases[0].nombre,
                BASE_PRUEBAS
            );

            baseVerificada = true;

            const health =
                await solicitud('/health');

            verificarEstado(
                health,
                200,
                'Estado del servidor'
            );

            assert.equal(
                health.cuerpo.database,
                'ONLINE'
            );

            const [tablas] = await pool.execute(`
                SELECT
                    TABLE_NAME AS nombre,
                    ENGINE AS motor

                FROM information_schema.TABLES

                WHERE TABLE_SCHEMA = DATABASE()

                  AND TABLE_NAME IN (
                      'zonas',
                      'asignaciones_zonas'
                  )
            `);

            assert.equal(
                tablas.length,
                2,
                'Debe aplicarse la migracion 007.'
            );

            assert.ok(
                tablas.every(
                    tabla => tabla.motor === 'InnoDB'
                )
            );

            t.diagnostic(
                '01 — Base aislada y tablas de migracion 007 verificadas.'
            );


            /* ======================================
               02 - AUTENTICACION OBLIGATORIA
               ====================================== */

            const rutaFicticia =
                '/torneos/1/ediciones/1/categorias/1/zonas';

            const rutasPrivadas = [
                ['GET', rutaFicticia],

                ['GET', `${rutaFicticia}/1`],

                ['POST', rutaFicticia],

                ['PUT', `${rutaFicticia}/1`],

                ['DELETE', `${rutaFicticia}/1`],

                ['GET', `${rutaFicticia}/distribucion`],

                ['GET', `${rutaFicticia}/1/equipos`],

                ['POST', `${rutaFicticia}/1/equipos`],

                ['PATCH', `${rutaFicticia}/1/equipos/1/traslado`],

                ['DELETE', `${rutaFicticia}/1/equipos/1`]
            ];

            for (const [metodo, ruta] of rutasPrivadas) {
                verificarEstado(
                    await solicitud(
                        ruta,
                        { metodo }
                    ),
                    401,
                    `${metodo} ${ruta} sin autenticacion`
                );
            }

            t.diagnostic(
                '02 — Los diez endpoints requieren autenticacion.'
            );


            /* ======================================
               03 - SESION Y CONTEXTO GLOBAL
               ====================================== */

            cookie = await iniciarSesion();

            servidorVerificado = true;

            const contextoInicial =
                await operar('/contexto');

            assert.equal(
                contextoInicial.contexto.completo,
                false
            );

            assert.equal(
                contextoInicial.contexto.seleccion.categoriaId,
                null
            );

            t.diagnostic(
                '03 — Sesion autenticada en la base aislada.'
            );


            /* ======================================
               04 - JERARQUIAS DEPORTIVAS
               ====================================== */

            const competenciaA =
                await crearJerarquia(
                    nombreTorneoA,
                    'NOCTURNO 2027',
                    'LIBRE'
                );

            const competenciaB =
                await crearJerarquia(
                    nombreTorneoB,
                    'DIURNO 2027',
                    'LIBRE'
                );

            const senior =
                await crearCategoria(
                    competenciaA.rutaEdicion,
                    'SENIOR +35'
                );

            const otraEdicion =
                await crearEdicion(
                    competenciaA.rutaTorneo,
                    'NOCTURNO 2028',
                    'LIBRE'
                );

            const rutaA =
                competenciaA.rutaZonas;

            const rutaB =
                competenciaB.rutaZonas;

            const rutaSenior =
                senior.rutaZonas;

            const categoriaA =
                competenciaA.categoria.id;

            const categoriaB =
                competenciaB.categoria.id;

            const rutaInscripcionesA =
                competenciaA.rutaInscripciones;

            const rutaIncorrecta =
                `${competenciaA.rutaEdicion}` +

                `/categorias/${categoriaB}/zonas`;

            await operar(
                rutaIncorrecta,
                'GET',
                undefined,
                404
            );

            await operar(
                `${rutaIncorrecta}/distribucion`,
                'GET',
                undefined,
                404
            );

            await operar(
                rutaIncorrecta,
                'POST',
                {
                    nombre: 'ZONA INVALIDA'
                },
                404
            );

            t.diagnostic(
                '04 — Torneos, ediciones y categorias independientes.'
            );


            /* ======================================
               05 - DISTRIBUCION VACIA
               ====================================== */

            const inicial =
                await distribucion(rutaA);

            assert.equal(
                inicial.contexto_habilitado,
                true
            );

            assert.deepEqual(
                inicial.zonas,
                []
            );

            assert.deepEqual(
                inicial.distribucion,
                []
            );

            assert.deepEqual(
                inicial.sin_asignar,
                []
            );

            assert.equal(
                inicial.total,
                0
            );

            assert.deepEqual(
                inicial.indicadores,
                {
                    zonas: 0,
                    inscriptos: 0,
                    asignados: 0,
                    sin_asignar: 0,
                    retirados_asignados: 0
                }
            );

            t.diagnostic(
                '05 — Distribucion vacia e indicadores iniciales correctos.'
            );


            /* ======================================
               06 - CREACION Y NORMALIZACION
               ====================================== */

            const zonaA =
                await crearZona(
                    rutaA,
                    '  zona    a   '
                );

            const zonaB =
                await crearZona(
                    rutaA,
                    'zona clasificacio\u0301n'
                );

            const zonaVacia =
                await crearZona(
                    rutaA,
                    'ZONA TEMPORAL'
                );

            assert.equal(
                zonaA.nombre,
                'ZONA A'
            );

            assert.equal(
                zonaB.nombre,
                'ZONA CLASIFICACIÓN'
            );

            assert.equal(
                zonaA.categoria_id,
                categoriaA
            );

            assert.equal(
                zonaA.total_asignaciones,
                0
            );

            assert.equal(
                await contarZonas(categoriaA),
                3
            );

            const [zonaPersistida] =
                await pool.execute(`
                    SELECT nombre, categoria_id

                    FROM zonas

                    WHERE id = ?
                `, [
                    zonaA.id
                ]);

            assert.equal(
                zonaPersistida.length,
                1
            );

            assert.equal(
                zonaPersistida[0].nombre,
                zonaA.nombre
            );

            assert.equal(
                zonaPersistida[0].categoria_id,
                categoriaA
            );

            t.diagnostic(
                '06 — Creacion, normalizacion y persistencia real.'
            );


            /* ======================================
               07 - UNICIDAD DE NOMBRES
               ====================================== */

            await operar(
                rutaA,
                'POST',
                {
                    nombre: 'zona a'
                },
                409
            );

            await operar(
                rutaA,
                'POST',
                {
                    nombre: 'ZONA CLASIFICACION'
                },
                409
            );

            await operar(
                `${rutaA}/${zonaVacia.id}`,
                'PUT',
                {
                    nombre: 'zona    a'
                },
                409
            );

            const zonaOtraCompetencia =
                await crearZona(
                    rutaB,
                    'ZONA A'
                );

            const zonaSenior =
                await crearZona(
                    rutaSenior,
                    'ZONA A'
                );

            const zonaOtraEdicion =
                await crearZona(
                    otraEdicion.rutaZonas,
                    'ZONA A'
                );

            assert.equal(
                await contarZonas(categoriaA),
                3
            );

            t.diagnostic(
                '07 — Unicidad insensible a acentos y mayusculas por categoria.'
            );


            /* ======================================
               08 - VALIDACIONES DE ENTRADA
               ====================================== */

            for (const datos of [
                {},
                { nombre: '' },
                { nombre: '   ' },
                { nombre: null },
                { nombre: 123 },
                { nombre: 'A'.repeat(101) },

                {
                    nombre: 'ZONA INVALIDA',
                    categoria_id: categoriaB
                },

                {
                    nombre: 'ZONA INVALIDA',
                    estado: 'ACTIVA'
                }
            ]) {
                await operar(
                    rutaA,
                    'POST',
                    datos,
                    400
                );

                await operar(
                    `${rutaA}/${zonaVacia.id}`,
                    'PUT',
                    datos,
                    400
                );
            }

            await operar(
                `${rutaA}/invalida`,
                'GET',
                undefined,
                400
            );

            for (const zonaAjena of [
                zonaOtraCompetencia,
                zonaSenior,
                zonaOtraEdicion
            ]) {
                await operar(
                    `${rutaA}/${zonaAjena.id}`,
                    'GET',
                    undefined,
                    404
                );

                await operar(
                    `${rutaA}/${zonaAjena.id}`,
                    'PUT',
                    {
                        nombre: 'ZONA INVALIDA'
                    },
                    404
                );

                await operar(
                    `${rutaA}/${zonaAjena.id}`,
                    'DELETE',
                    undefined,
                    404
                );
            }

            assert.equal(
                await contarZonas(categoriaA),
                3
            );

            t.diagnostic(
                '08 — Datos invalidos y accesos a zonas ajenas rechazados.'
            );


            /* ======================================
               09 - RENOMBRADO Y ELIMINACION
               ====================================== */

            const renombrada =
                await operar(
                    `${rutaA}/${zonaB.id}`,
                    'PUT',
                    {
                        nombre: '  zona b  '
                    }
                );

            assert.equal(
                renombrada.zona.id,
                zonaB.id
            );

            assert.equal(
                renombrada.zona.nombre,
                'ZONA B'
            );

            assert.equal(
                renombrada.zona.fecha_creacion,
                zonaB.fecha_creacion
            );

            await operar(
                `${rutaA}/${zonaVacia.id}`,
                'DELETE'
            );

            await operar(
                `${rutaA}/${zonaVacia.id}`,
                'GET',
                undefined,
                404
            );

            const recreada =
                await crearZona(
                    rutaA,
                    'ZONA TEMPORAL'
                );

            assert.notEqual(
                recreada.id,
                zonaVacia.id
            );

            await operar(
                `${rutaA}/${recreada.id}`,
                'DELETE'
            );

            assert.equal(
                await contarZonas(categoriaA),
                2
            );

            t.diagnostic(
                '09 — Renombrado, eliminacion y reutilizacion de nombres.'
            );


            /* ======================================
               10 - EQUIPOS E INSCRIPCIONES
               ====================================== */

            const equipoA =
                await crearEquipo('LOS PIBES');

            const equipoB =
                await crearEquipo('ATLÉTICO UNIÓN');

            const equipoC =
                await crearEquipo('LA BANDA');

            const equipoD =
                await crearEquipo('LOS AMIGOS');

            const equipoE =
                await crearEquipo('EL REJUNTE');

            const equipoF =
                await crearEquipo('EL FORTÍN');

            const inscriptos =
                await inscribir(
                    rutaInscripcionesA,
                    [
                        equipoA.id,
                        equipoB.id,
                        equipoC.id,
                        equipoD.id,
                        equipoE.id
                    ]
                );

            assert.equal(
                inscriptos.total,
                5
            );

            const inscripcionA =
                inscriptos.inscripciones.find(
                    item =>
                        item.equipo_id === equipoA.id
                );

            const inscripcionB =
                inscriptos.inscripciones.find(
                    item =>
                        item.equipo_id === equipoB.id
                );

            const inscripcionC =
                inscriptos.inscripciones.find(
                    item =>
                        item.equipo_id === equipoC.id
                );

            assert.ok(inscripcionA);
            assert.ok(inscripcionB);
            assert.ok(inscripcionC);

            const pendientes =
                await distribucion(rutaA);

            assert.equal(
                pendientes.total,
                5
            );

            assert.equal(
                pendientes.sin_asignar.length,
                5
            );

            assert.ok(
                pendientes.distribucion.every(
                    registro => registro.zona_id === null
                )
            );

            assert.deepEqual(
                pendientes.indicadores,
                {
                    zonas: 2,
                    inscriptos: 5,
                    asignados: 0,
                    sin_asignar: 5,
                    retirados_asignados: 0
                }
            );

            t.diagnostic(
                '10 — Inscripciones vigentes disponibles para distribuir.'
            );


            /* ======================================
               11 - ASIGNACION INDIVIDUAL
               ====================================== */

            const respuestaIndividual =
                await solicitud(
                    `${rutaA}/${zonaA.id}/equipos`,
                    {
                        metodo: 'POST',
                        cookie,

                        datos: {
                            equipo_ids: [equipoA.id]
                        }
                    }
                );

            const individual =
                verificarEstado(
                    respuestaIndividual,
                    201,
                    'Asignacion individual'
                );

            assert.equal(
                individual.total,
                1
            );

            assert.equal(
                individual.asignaciones[0].zona_id,
                zonaA.id
            );

            assert.equal(
                individual.asignaciones[0].inscripcion_id,
                inscripcionA.id
            );

            assert.equal(
                respuestaIndividual.headers.get('location'),

                `/api${rutaA}/${zonaA.id}/equipos`
            );

            const asignacionA =
                await obtenerAsignacion(
                    categoriaA,
                    equipoA.id
                );

            assert.equal(
                asignacionA.zona_id,
                zonaA.id
            );

            t.diagnostic(
                '11 — Asignacion individual y encabezado Location.'
            );


            /* ======================================
               12 - ASIGNACION MULTIPLE
               ====================================== */

            const multiple =
                await asignar(
                    rutaA,
                    zonaB.id,
                    [
                        equipoC.id,
                        equipoB.id
                    ]
                );

            assert.equal(
                multiple.total,
                2
            );

            assert.ok(
                multiple.asignaciones.every(
                    item => item.zona_id === zonaB.id
                )
            );

            assert.equal(
                (
                    await obtenerAsignaciones(
                        categoriaA
                    )
                ).length,
                3
            );

            const agrupada =
                await distribucion(rutaA);

            assert.deepEqual(
                agrupada.indicadores,
                {
                    zonas: 2,
                    inscriptos: 5,
                    asignados: 3,
                    sin_asignar: 2,
                    retirados_asignados: 0
                }
            );

            const integrantesB =
                await operar(
                    `${rutaA}/${zonaB.id}/equipos`
                );

            assert.equal(
                integrantesB.total,
                2
            );

            assert.deepEqual(
                integrantesB.equipos.map(
                    item => item.equipo_id
                ),

                [
                    equipoB.id,
                    equipoC.id
                ]
            );

            t.diagnostic(
                '12 — Asignacion multiple, zonas desiguales e indicadores.'
            );


            /* ======================================
               13 - RESTRICCIONES DE ASIGNACION
               ====================================== */

            const asignacionesAnteriores =
                await obtenerAsignaciones(
                    categoriaA
                );

            await asignar(
                rutaA,
                zonaA.id,
                [equipoA.id],
                409
            );

            await asignar(
                rutaA,
                zonaB.id,
                [equipoA.id],
                409
            );

            await asignar(
                rutaA,
                zonaA.id,
                [equipoF.id],
                409
            );

            await asignar(
                rutaA,
                zonaSenior.id,
                [equipoD.id],
                404
            );

            for (const datos of [
                {},
                { equipo_ids: [] },
                { equipo_ids: null },
                { equipo_ids: equipoD.id },

                {
                    equipo_ids: [
                        equipoD.id,
                        equipoD.id
                    ]
                },

                {
                    equipo_ids: [equipoD.id],
                    zona_id: zonaB.id
                }
            ]) {
                await operar(
                    `${rutaA}/${zonaA.id}/equipos`,
                    'POST',
                    datos,
                    400
                );
            }

            assert.deepEqual(
                await obtenerAsignaciones(
                    categoriaA
                ),

                asignacionesAnteriores
            );

            t.diagnostic(
                '13 — Duplicados, equipos no inscriptos y zonas ajenas rechazados.'
            );


            /* ======================================
               14 - ATOMICIDAD DE SOLICITUDES
               ====================================== */

            const antesMultiple =
                await obtenerAsignaciones(
                    categoriaA
                );

            await asignar(
                rutaA,
                zonaA.id,
                [
                    equipoD.id,
                    equipoA.id
                ],
                409
            );

            await asignar(
                rutaA,
                zonaA.id,
                [
                    equipoD.id,
                    equipoF.id
                ],
                409
            );

            assert.deepEqual(
                await obtenerAsignaciones(
                    categoriaA
                ),

                antesMultiple
            );

            assert.equal(
                await obtenerAsignacion(
                    categoriaA,
                    equipoD.id
                ),
                null
            );

            t.diagnostic(
                '14 — Solicitudes multiples invalidas sin asignaciones parciales.'
            );


            /* ======================================
               15 - ROLLBACK REAL EN MYSQL
               ====================================== */

            await verificarErrorMySQL(
                () => asignacionRepository.conTransaccion(
                    async (conexion) => {

                        await asignacionRepository.bloquearContexto(
                            competenciaA.torneo.id,
                            competenciaA.edicion.id,
                            categoriaA,
                            conexion
                        );

                        await asignacionRepository.bloquearEquipos(
                            [
                                equipoA.id,
                                equipoD.id
                            ],
                            conexion
                        );

                        for (const equipoId of [
                            equipoA.id,
                            equipoD.id
                        ].sort((a, b) => a - b)) {
                            await asignacionRepository.bloquearInscripcion(
                                categoriaA,
                                equipoId,
                                conexion
                            );
                        }

                        await asignacionRepository.bloquearZonas(
                            categoriaA,
                            [
                                zonaA.id,
                                zonaB.id
                            ],
                            conexion
                        );

                        for (const equipoId of [
                            equipoA.id,
                            equipoD.id
                        ].sort((a, b) => a - b)) {
                            await asignacionRepository.bloquearAsignacion(
                                categoriaA,
                                equipoId,
                                conexion
                            );
                        }

                        const primera =
                            await asignacionRepository.crear(
                                categoriaA,
                                equipoD.id,
                                zonaA.id,
                                conexion
                            );

                        assert.equal(
                            primera,
                            1
                        );

                        // La segunda escritura viola
                        // deliberadamente la clave primaria.

                        await asignacionRepository.crear(
                            categoriaA,
                            equipoA.id,
                            zonaB.id,
                            conexion
                        );
                    }
                ),

                ['ER_DUP_ENTRY']
            );

            assert.equal(
                await obtenerAsignacion(
                    categoriaA,
                    equipoD.id
                ),
                null
            );

            assert.deepEqual(
                await obtenerAsignaciones(
                    categoriaA
                ),

                antesMultiple
            );

            t.diagnostic(
                '15 — Escritura parcial revertida mediante rollback real.'
            );


            /* ======================================
               16 - INDEPENDENCIA ENTRE CONTEXTOS
               ====================================== */

            await inscribir(
                competenciaB.rutaInscripciones,
                [equipoA.id]
            );

            await inscribir(
                senior.rutaInscripciones,
                [equipoA.id]
            );

            await inscribir(
                otraEdicion.rutaInscripciones,
                [equipoA.id]
            );

            await asignar(
                rutaB,
                zonaOtraCompetencia.id,
                [equipoA.id]
            );

            await asignar(
                rutaSenior,
                zonaSenior.id,
                [equipoA.id]
            );

            await asignar(
                otraEdicion.rutaZonas,
                zonaOtraEdicion.id,
                [equipoA.id]
            );

            const [participaciones] =
                await pool.execute(`
                    SELECT categoria_id, zona_id

                    FROM asignaciones_zonas

                    WHERE equipo_id = ?
                `, [
                    equipoA.id
                ]);

            assert.equal(
                participaciones.length,
                4
            );

            const distribucionBAnterior =
                await distribucion(rutaB);

            const distribucionSeniorAnterior =
                await distribucion(rutaSenior);

            const distribucionOtraEdicionAnterior =
                await distribucion(
                    otraEdicion.rutaZonas
                );

            t.diagnostic(
                '16 — Un mismo equipo distribuido independientemente en cuatro contextos.'
            );


            /* ======================================
               17 - INTEGRIDAD REFERENCIAL REAL
               ====================================== */

            await verificarErrorMySQL(
                () => pool.execute(`
                    INSERT INTO asignaciones_zonas (
                        equipo_id,
                        categoria_id,
                        zona_id
                    )

                    VALUES (?, ?, ?)
                `, [
                    equipoD.id,
                    categoriaA,
                    zonaSenior.id
                ]),

                [
                    'ER_NO_REFERENCED_ROW',
                    'ER_NO_REFERENCED_ROW_2'
                ]
            );

            await verificarErrorMySQL(
                () => pool.execute(`
                    INSERT INTO asignaciones_zonas (
                        equipo_id,
                        categoria_id,
                        zona_id
                    )

                    VALUES (?, ?, ?)
                `, [
                    equipoF.id,
                    categoriaA,
                    zonaA.id
                ]),

                [
                    'ER_NO_REFERENCED_ROW',
                    'ER_NO_REFERENCED_ROW_2'
                ]
            );

            await verificarErrorMySQL(
                () => pool.execute(`
                    INSERT INTO asignaciones_zonas (
                        equipo_id,
                        categoria_id,
                        zona_id
                    )

                    VALUES (?, ?, ?)
                `, [
                    equipoA.id,
                    categoriaA,
                    zonaB.id
                ]),

                ['ER_DUP_ENTRY']
            );

            await verificarErrorMySQL(
                () => pool.execute(`
                    DELETE FROM zonas
                    WHERE id = ?
                `, [
                    zonaA.id
                ]),

                [
                    'ER_ROW_IS_REFERENCED',
                    'ER_ROW_IS_REFERENCED_2'
                ]
            );

            await verificarErrorMySQL(
                () => pool.execute(`
                    DELETE FROM inscripciones_equipos
                    WHERE id = ?
                `, [
                    inscripcionA.id
                ]),

                [
                    'ER_ROW_IS_REFERENCED',
                    'ER_ROW_IS_REFERENCED_2'
                ]
            );

            t.diagnostic(
                '17 — Claves primarias y foraneas restrictivas verificadas.'
            );


            /* ======================================
               18 - PROTECCION DE ELIMINACION
               ====================================== */

            await operar(
                `${rutaA}/${zonaA.id}`,
                'DELETE',
                undefined,
                409
            );

            const errorEliminacion =
                await operar(
                    `${rutaInscripcionesA}/${inscripcionA.id}`,
                    'DELETE',
                    undefined,
                    409
                );

            assert.match(
                errorEliminacion.mensaje,
                /asignado a una zona/i
            );

            assert.ok(
                await obtenerInscripcion(
                    categoriaA,
                    equipoA.id
                )
            );

            assert.ok(
                await obtenerAsignacion(
                    categoriaA,
                    equipoA.id
                )
            );

            t.diagnostic(
                '18 — Proteccion HTTP de zonas e inscripciones dependientes.'
            );


            /* ======================================
               19 - TRASLADO ENTRE ZONAS
               ====================================== */

            const indicadoresAntesTraslado =
                (
                    await distribucion(rutaA)
                ).indicadores;

            const traslado =
                await trasladar(
                    rutaA,
                    zonaA.id,
                    equipoA.id,
                    zonaB.id
                );

            assert.equal(
                traslado.asignacion.zona_id,
                zonaB.id
            );

            assert.equal(
                traslado.asignacion.inscripcion_id,
                inscripcionA.id
            );

            const trasladoSQL =
                await obtenerAsignacion(
                    categoriaA,
                    equipoA.id
                );

            assert.equal(
                trasladoSQL.zona_id,
                zonaB.id
            );

            assert.deepEqual(
                trasladoSQL.fecha_creacion,
                asignacionA.fecha_creacion
            );

            const despuesTraslado =
                await distribucion(rutaA);

            assert.deepEqual(
                despuesTraslado.indicadores,
                indicadoresAntesTraslado
            );

            assert.equal(
                despuesTraslado.zonas.find(
                    zona => zona.id === zonaA.id
                ).total_asignaciones,
                0
            );

            assert.equal(
                despuesTraslado.zonas.find(
                    zona => zona.id === zonaB.id
                ).total_asignaciones,
                3
            );

            await trasladar(
                rutaA,
                zonaA.id,
                equipoA.id,
                zonaB.id,
                409
            );

            await trasladar(
                rutaA,
                zonaB.id,
                equipoA.id,
                zonaB.id,
                400
            );

            await trasladar(
                rutaA,
                zonaB.id,
                equipoA.id,
                zonaSenior.id,
                404
            );

            await trasladar(
                rutaA,
                zonaB.id,
                equipoD.id,
                zonaA.id,
                409
            );

            t.diagnostic(
                '19 — Traslado sin duplicados y rechazo de origen desactualizado.'
            );


            /* ======================================
               20 - DESASIGNACION
               ====================================== */

            await desasignar(
                rutaA,
                zonaA.id,
                equipoA.id,
                409
            );

            const desasignado =
                await desasignar(
                    rutaA,
                    zonaB.id,
                    equipoA.id
                );

            assert.equal(
                desasignado.distribucion.zona_id,
                null
            );

            assert.equal(
                desasignado.distribucion.inscripcion_id,
                inscripcionA.id
            );

            assert.equal(
                desasignado.distribucion.inscripcion_estado,
                'INSCRIPTO'
            );

            assert.equal(
                await obtenerAsignacion(
                    categoriaA,
                    equipoA.id
                ),
                null
            );

            const inscripcionConservada =
                await obtenerInscripcion(
                    categoriaA,
                    equipoA.id
                );

            assert.equal(
                inscripcionConservada.id,
                inscripcionA.id
            );

            const despuesDesasignar =
                await distribucion(rutaA);

            assert.ok(
                despuesDesasignar.sin_asignar.some(
                    registro =>
                        registro.equipo_id === equipoA.id
                )
            );

            await desasignar(
                rutaA,
                zonaB.id,
                equipoA.id,
                409
            );

            t.diagnostic(
                '20 — Desasignacion con conservacion de la inscripcion.'
            );


            /* ======================================
               21 - ELIMINACION POSTERIOR
               ====================================== */

            await operar(
                `${rutaInscripcionesA}/${inscripcionA.id}`,
                'DELETE'
            );

            assert.equal(
                await obtenerInscripcion(
                    categoriaA,
                    equipoA.id
                ),
                null
            );

            assert.equal(
                (
                    await operar(
                        `/equipos/${equipoA.id}`
                    )
                ).equipo.id,

                equipoA.id
            );

            await operar(
                `${rutaA}/${zonaA.id}`,
                'DELETE'
            );

            const nuevaZonaA =
                await crearZona(
                    rutaA,
                    'ZONA A'
                );

            await inscribir(
                rutaInscripcionesA,
                [equipoA.id]
            );

            await asignar(
                rutaA,
                nuevaZonaA.id,
                [equipoA.id]
            );

            assert.deepEqual(
                await distribucion(rutaB),

                distribucionBAnterior
            );

            assert.deepEqual(
                await distribucion(rutaSenior),

                distribucionSeniorAnterior
            );

            assert.deepEqual(
                await distribucion(
                    otraEdicion.rutaZonas
                ),

                distribucionOtraEdicionAnterior
            );

            t.diagnostic(
                '21 — Eliminacion y nueva inscripcion sin afectar otros contextos.'
            );


            /* ======================================
               22 - RETIRO CON ZONA ASIGNADA
               ====================================== */

            const antesRetiro =
                await obtenerAsignacion(
                    categoriaA,
                    equipoB.id
                );

            await operar(
                `${rutaInscripcionesA}/${inscripcionB.id}/estado`,
                'PATCH',
                {
                    estado: 'RETIRADO'
                }
            );

            const retirado =
                await distribucion(rutaA);

            const registroRetirado =
                retirado.distribucion.find(
                    registro =>
                        registro.equipo_id === equipoB.id
                );

            assert.equal(
                registroRetirado.inscripcion_estado,
                'RETIRADO'
            );

            assert.equal(
                registroRetirado.zona_id,
                zonaB.id
            );

            assert.equal(
                retirado.indicadores.inscriptos,
                4
            );

            assert.equal(
                retirado.indicadores.retirados_asignados,
                1
            );

            assert.deepEqual(
                await obtenerAsignacion(
                    categoriaA,
                    equipoB.id
                ),

                antesRetiro
            );

            await trasladar(
                rutaA,
                zonaB.id,
                equipoB.id,
                nuevaZonaA.id,
                409
            );

            await desasignar(
                rutaA,
                zonaB.id,
                equipoB.id,
                409
            );

            await asignar(
                rutaA,
                nuevaZonaA.id,
                [equipoB.id],
                409
            );

            await operar(
                `${rutaInscripcionesA}/${inscripcionB.id}`,
                'DELETE',
                undefined,
                409
            );

            t.diagnostic(
                '22 — Retiro con conservacion de zona y proteccion del historial.'
            );


            /* ======================================
               23 - ZONA CON SOLO RETIRADOS
               ====================================== */

            const zonaRetirados =
                await crearZona(
                    rutaA,
                    'ZONA HISTORIAL'
                );

            await trasladar(
                rutaA,
                zonaB.id,
                equipoC.id,
                zonaRetirados.id
            );

            await operar(
                `${rutaInscripcionesA}/${inscripcionC.id}/estado`,
                'PATCH',
                {
                    estado: 'RETIRADO'
                }
            );

            const soloRetirados =
                (
                    await operar(
                        `${rutaA}/${zonaRetirados.id}`
                    )
                ).zona;

            assert.equal(
                soloRetirados.inscriptos,
                0
            );

            assert.equal(
                soloRetirados.retirados,
                1
            );

            assert.equal(
                soloRetirados.total_asignaciones,
                1
            );

            await operar(
                `${rutaA}/${zonaRetirados.id}`,
                'DELETE',
                undefined,
                409
            );

            t.diagnostic(
                '23 — Una zona con solo retirados no puede eliminarse.'
            );


            /* ======================================
               24 - REINCORPORACION
               ====================================== */

            const reincorporado =
                await operar(
                    `${rutaInscripcionesA}/${inscripcionB.id}/estado`,
                    'PATCH',
                    {
                        estado: 'INSCRIPTO'
                    }
                );

            assert.equal(
                reincorporado.inscripcion.id,
                inscripcionB.id
            );

            assert.deepEqual(
                await obtenerAsignacion(
                    categoriaA,
                    equipoB.id
                ),

                antesRetiro
            );

            await operar(
                `${rutaInscripcionesA}/${inscripcionC.id}/estado`,
                'PATCH',
                {
                    estado: 'INSCRIPTO'
                }
            );

            await trasladar(
                rutaA,
                zonaRetirados.id,
                equipoC.id,
                zonaB.id
            );

            await operar(
                `${rutaA}/${zonaRetirados.id}`,
                'DELETE'
            );

            const reincorporados =
                await distribucion(rutaA);

            assert.equal(
                reincorporados.indicadores.inscriptos,
                5
            );

            assert.equal(
                reincorporados.indicadores.retirados_asignados,
                0
            );

            t.diagnostic(
                '24 — Reincorporacion en la zona original sin perder identidad.'
            );


            /* ======================================
               25 - ARCHIVADO GLOBAL
               ====================================== */

            await operar(
                `/equipos/${equipoD.id}/estado`,
                'PATCH',
                {
                    estado: 'ARCHIVADO'
                }
            );

            const disponibleArchivado =
                (
                    await distribucion(rutaA)
                ).sin_asignar.find(
                    item =>
                        item.equipo_id === equipoD.id
                );

            assert.ok(
                disponibleArchivado
            );

            assert.equal(
                disponibleArchivado.equipo_estado,
                'ARCHIVADO'
            );

            const asignadoArchivado =
                await asignar(
                    rutaA,
                    nuevaZonaA.id,
                    [equipoD.id]
                );

            assert.equal(
                asignadoArchivado.asignaciones[0].equipo_estado,
                'ARCHIVADO'
            );

            await trasladar(
                rutaA,
                nuevaZonaA.id,
                equipoD.id,
                zonaB.id
            );

            await desasignar(
                rutaA,
                zonaB.id,
                equipoD.id
            );

            assert.equal(
                (
                    await obtenerInscripcion(
                        categoriaA,
                        equipoD.id
                    )
                ).estado,

                'INSCRIPTO'
            );

            await operar(
                `/equipos/${equipoD.id}/estado`,
                'PATCH',
                {
                    estado: 'ACTIVO'
                }
            );

            t.diagnostic(
                '25 — Archivado global compatible con inscripcion deportiva vigente.'
            );


            /* ======================================
               26 - ASIGNACIONES CONCURRENTES
               ====================================== */

            const segundaCookie =
                await iniciarSesion();

            assert.notEqual(
                segundaCookie,
                cookie
            );

            const concurrentes =
                await ejecutarConcurrentes([
                    solicitud(
                        `${rutaA}/${nuevaZonaA.id}/equipos`,
                        {
                            metodo: 'POST',
                            cookie,

                            datos: {
                                equipo_ids: [equipoE.id]
                            }
                        }
                    ),

                    solicitud(
                        `${rutaA}/${zonaB.id}/equipos`,
                        {
                            metodo: 'POST',
                            cookie: segundaCookie,

                            datos: {
                                equipo_ids: [equipoE.id]
                            }
                        }
                    )
                ]);

            assert.deepEqual(
                concurrentes
                    .map(item => item.status)
                    .sort((a, b) => a - b),

                [201, 409]
            );

            const asignacionConcurrente =
                await obtenerAsignacion(
                    categoriaA,
                    equipoE.id
                );

            assert.ok(
                asignacionConcurrente
            );

            const ganador =
                concurrentes.find(
                    respuesta =>
                        respuesta.status === 201
                );

            assert.equal(
                ganador.cuerpo.asignaciones[0].zona_id,

                asignacionConcurrente.zona_id
            );

            t.diagnostic(
                '26 — Dos sesiones concurrentes no pueden asignar dos zonas al mismo equipo.'
            );


            /* ======================================
               27 - NOMBRES CONCURRENTES
               ====================================== */

            const altasConcurrentes =
                await ejecutarConcurrentes([
                    solicitud(
                        rutaA,
                        {
                            metodo: 'POST',
                            cookie,

                            datos: {
                                nombre: 'ZONA CONCURRENTE'
                            }
                        }
                    ),

                    solicitud(
                        rutaA,
                        {
                            metodo: 'POST',
                            cookie: segundaCookie,

                            datos: {
                                nombre: 'zona concurrente'
                            }
                        }
                    )
                ]);

            assert.deepEqual(
                altasConcurrentes
                    .map(item => item.status)
                    .sort((a, b) => a - b),

                [201, 409]
            );

            const [zonasConcurrentes] =
                await pool.execute(`
                    SELECT id

                    FROM zonas

                    WHERE categoria_id = ?
                      AND nombre = ?
                `, [
                    categoriaA,
                    'ZONA CONCURRENTE'
                ]);

            assert.equal(
                zonasConcurrentes.length,
                1
            );

            await operar(
                `${rutaA}/${zonasConcurrentes[0].id}`,
                'DELETE'
            );

            t.diagnostic(
                '27 — Unicidad de zonas ante creaciones concurrentes.'
            );


            /* ======================================
               28 - TRASLADOS CONCURRENTES
               ====================================== */

            const zonaAlternativa =
                await crearZona(
                    rutaA,
                    'ZONA ALTERNATIVA'
                );

            const trasladosConcurrentes =
                await ejecutarConcurrentes([
                    solicitud(
                        `${rutaA}/${zonaB.id}/equipos/${equipoB.id}/traslado`,
                        {
                            metodo: 'PATCH',
                            cookie,

                            datos: {
                                zona_destino_id:
                                    nuevaZonaA.id
                            }
                        }
                    ),

                    solicitud(
                        `${rutaA}/${zonaB.id}/equipos/${equipoB.id}/traslado`,
                        {
                            metodo: 'PATCH',
                            cookie: segundaCookie,

                            datos: {
                                zona_destino_id:
                                    zonaAlternativa.id
                            }
                        }
                    )
                ]);

            assert.deepEqual(
                trasladosConcurrentes
                    .map(item => item.status)
                    .sort((a, b) => a - b),

                [200, 409]
            );

            const trasladoGanador =
                trasladosConcurrentes.find(
                    item => item.status === 200
                );

            const asignacionFinal =
                await obtenerAsignacion(
                    categoriaA,
                    equipoB.id
                );

            assert.equal(
                asignacionFinal.zona_id,

                trasladoGanador.cuerpo.asignacion.zona_id
            );

            await trasladar(
                rutaA,
                asignacionFinal.zona_id,
                equipoB.id,
                zonaB.id
            );

            await operar(
                `${rutaA}/${zonaAlternativa.id}`,
                'DELETE'
            );

            t.diagnostic(
                '28 — Traslados simultaneos protegidos contra origen desactualizado.'
            );


            /* ======================================
               29 - PROTECCION DE ORIGEN
               ====================================== */

            const antesOrigen =
                await distribucion(rutaA);

            const origenInvalido =
                'https://example.invalid';

            await operar(
                rutaA,
                'POST',
                {
                    nombre: 'ZONA NO AUTORIZADA'
                },
                403,
                origenInvalido
            );

            await operar(
                `${rutaA}/${zonaB.id}`,
                'PUT',
                {
                    nombre: 'ZONA NO AUTORIZADA'
                },
                403,
                origenInvalido
            );

            await operar(
                `${rutaA}/${nuevaZonaA.id}/equipos`,
                'POST',
                {
                    equipo_ids: [equipoD.id]
                },
                403,
                origenInvalido
            );

            await operar(
                `${rutaA}/${zonaB.id}/equipos/${equipoB.id}/traslado`,
                'PATCH',
                {
                    zona_destino_id: nuevaZonaA.id
                },
                403,
                origenInvalido
            );

            await operar(
                `${rutaA}/${zonaB.id}/equipos/${equipoB.id}`,
                'DELETE',
                undefined,
                403,
                origenInvalido
            );

            await operar(
                `${rutaA}/${zonaB.id}`,
                'DELETE',
                undefined,
                403,
                origenInvalido
            );

            assert.deepEqual(
                await distribucion(rutaA),
                antesOrigen
            );

            t.diagnostic(
                '29 — Solicitudes de origen no autorizado rechazadas.'
            );


            /* ======================================
               30 - EDICION EN CURSO
               ====================================== */

            await operar(
                `${competenciaA.rutaEdicion}/estado`,
                'PATCH',
                {
                    estado: 'EN_CURSO'
                }
            );

            const incorporacionTardia =
                await inscribir(
                    rutaInscripcionesA,
                    [equipoF.id]
                );

            assert.equal(
                incorporacionTardia.total,
                1
            );

            const zonaTardia =
                await crearZona(
                    rutaA,
                    'ZONA NUEVA'
                );

            await asignar(
                rutaA,
                zonaTardia.id,
                [equipoF.id]
            );

            await trasladar(
                rutaA,
                zonaTardia.id,
                equipoF.id,
                zonaB.id
            );

            await operar(
                `${rutaA}/${zonaTardia.id}`,
                'DELETE'
            );

            assert.equal(
                (
                    await distribucion(rutaA)
                ).contexto_habilitado,

                true
            );

            t.diagnostic(
                '30 — Nuevos equipos y zonas durante una edicion en curso.'
            );


            /* ======================================
               31 - CATEGORIA ARCHIVADA
               ====================================== */

            const zonaHistoricaVacia =
                await crearZona(
                    rutaA,
                    'ZONA VACIA'
                );

            await operar(
                `${competenciaA.rutaCategoria}/estado`,
                'PATCH',
                {
                    estado: 'ARCHIVADA'
                }
            );

            await verificarSoloLectura(
                rutaA,
                zonaB.id,
                zonaHistoricaVacia.id,
                equipoB.id,
                equipoD.id
            );

            await operar(
                `${competenciaA.rutaCategoria}/estado`,
                'PATCH',
                {
                    estado: 'ACTIVA'
                }
            );

            assert.equal(
                (
                    await distribucion(rutaA)
                ).contexto_habilitado,

                true
            );

            t.diagnostic(
                '31 — Categoria archivada en modo de solo lectura.'
            );


            /* ======================================
               32 - EDICION FINALIZADA
               ====================================== */

            await operar(
                `${competenciaA.rutaEdicion}/estado`,
                'PATCH',
                {
                    estado: 'FINALIZADA'
                }
            );

            await verificarSoloLectura(
                rutaA,
                zonaB.id,
                zonaHistoricaVacia.id,
                equipoB.id,
                equipoD.id
            );

            t.diagnostic(
                '32 — Edicion finalizada consultable y protegida.'
            );


            /* ======================================
               33 - TORNEO ARCHIVADO
               ====================================== */

            await operar(
                `${competenciaA.rutaTorneo}/estado`,
                'PATCH',
                {
                    estado: 'ARCHIVADO'
                }
            );

            const torneoArchivado =
                await distribucion(rutaA);

            assert.equal(
                torneoArchivado.torneo.estado,
                'ARCHIVADO'
            );

            await verificarSoloLectura(
                rutaA,
                zonaB.id,
                zonaHistoricaVacia.id,
                equipoB.id,
                equipoD.id
            );

            // Comprobar otra edicion del mismo torneo
            // cuyo estado no es FINALIZADA.

            const otraEdicionArchivada =
                await distribucion(
                    otraEdicion.rutaZonas
                );

            assert.equal(
                otraEdicionArchivada.contexto_habilitado,
                false
            );

            await operar(
                otraEdicion.rutaZonas,
                'POST',
                {
                    nombre: 'ZONA BLOQUEADA'
                },
                409
            );

            assert.equal(
                (
                    await distribucion(rutaB)
                ).contexto_habilitado,

                true
            );

            const nuevaZonaB =
                await crearZona(
                    rutaB,
                    'ZONA B'
                );

            await trasladar(
                rutaB,
                zonaOtraCompetencia.id,
                equipoA.id,
                nuevaZonaB.id
            );

            t.diagnostic(
                '33 — Torneo archivado sin bloquear otras competiciones.'
            );


            /* ======================================
               34 - CONSISTENCIA DE INDICADORES
               ====================================== */

            const final =
                await distribucion(rutaA);

            const indicadores =
                final.indicadores;

            assert.equal(
                indicadores.zonas,
                final.zonas.length
            );

            assert.equal(
                indicadores.inscriptos,

                indicadores.asignados +
                indicadores.sin_asignar
            );

            assert.equal(
                indicadores.sin_asignar,
                final.sin_asignar.length
            );

            assert.equal(
                indicadores.inscriptos,

                final.distribucion.filter(
                    registro =>
                        registro.inscripcion_estado === 'INSCRIPTO'
                ).length
            );

            assert.equal(
                indicadores.asignados,

                final.zonas.reduce(
                    (total, zona) =>
                        total + zona.inscriptos,
                    0
                )
            );

            assert.equal(
                indicadores.retirados_asignados,

                final.zonas.reduce(
                    (total, zona) =>
                        total + zona.retirados,
                    0
                )
            );

            const asignacionesFinales =
                await obtenerAsignaciones(
                    categoriaA
                );

            assert.equal(
                asignacionesFinales.length,

                final.zonas.reduce(
                    (total, zona) =>
                        total + zona.total_asignaciones,
                    0
                )
            );

            for (const zona of final.zonas) {
                assert.equal(
                    zona.total_asignaciones,

                    zona.inscriptos + zona.retirados
                );
            }

            t.diagnostic(
                '34 — Indicadores HTTP consistentes con la persistencia MySQL.'
            );


            /* ======================================
               35 - CACHE Y CONTEXTO GLOBAL
               ====================================== */

            for (const ruta of [
                rutaA,

                `${rutaA}/distribucion`,

                `${rutaA}/${zonaB.id}`,

                `${rutaA}/${zonaB.id}/equipos`,

                `${rutaB}/distribucion`
            ]) {
                const respuesta =
                    await solicitud(
                        ruta,
                        { cookie }
                    );

                verificarEstado(
                    respuesta,
                    200,
                    'Consulta protegida'
                );

                assert.equal(
                    respuesta.headers.get(
                        'cache-control'
                    ),
                    'no-store'
                );
            }

            const contextoFinal =
                await operar('/contexto');

            assert.equal(
                contextoFinal.contexto.completo,
                false
            );

            assert.equal(
                contextoFinal.contexto.seleccion.categoriaId,
                null
            );

            t.diagnostic(
                '35 — Cache deshabilitada y contexto global no alterado.'
            );


            /* ======================================
               36 - CIERRE DE SESION
               ====================================== */

            const cookieAnterior = cookie;

            await operar(
                '/auth/logout',
                'POST'
            );

            cookie = null;

            for (const ruta of [
                rutaA,
                `${rutaA}/distribucion`,
                `${rutaA}/${zonaB.id}/equipos`
            ]) {
                verificarEstado(
                    await solicitud(
                        ruta,
                        {
                            cookie: cookieAnterior
                        }
                    ),
                    401,
                    'Consulta despues del logout'
                );
            }

            t.diagnostic(
                '36 — Acceso posterior al cierre de sesion rechazado.'
            );


        } finally {

            try {

                /* ==================================
                   LIMPIEZA DE SESIONES PROPIAS
                   ================================== */

                if (servidorVerificado) {
                    for (const sesion of sesiones) {
                        try {
                            await solicitud(
                                '/auth/logout',
                                {
                                    metodo: 'POST',

                                    cookie: sesion.cookie
                                }
                            );

                        } catch {
                            t.diagnostic(
                                'Advertencia: cierre HTTP de sesion no confirmado.'
                            );
                        }
                    }
                }


                /* ==================================
                   LIMPIEZA EXCLUSIVA DE DATOS
                   ================================== */

                if (
                    baseVerificada &&
                    servidorVerificado
                ) {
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


                        /* IDENTIFICAR CATEGORIAS PROPIAS */

                        const [categoriasPropias] =
                            await conexion.execute(`
                                SELECT c.id

                                FROM categorias AS c

                                INNER JOIN ediciones AS ed
                                    ON ed.id = c.edicion_id

                                INNER JOIN torneos AS t
                                    ON t.id = ed.torneo_id

                                WHERE t.nombre IN (?, ?)
                            `, [
                                nombreTorneoA,
                                nombreTorneoB
                            ]);


                        /* ASIGNACIONES A ZONAS */

                        await conexion.execute(`
                            DELETE a

                            FROM asignaciones_zonas AS a

                            INNER JOIN categorias AS c
                                ON c.id = a.categoria_id

                            INNER JOIN ediciones AS ed
                                ON ed.id = c.edicion_id

                            INNER JOIN torneos AS t
                                ON t.id = ed.torneo_id

                            WHERE t.nombre IN (?, ?)
                        `, [
                            nombreTorneoA,
                            nombreTorneoB
                        ]);


                        /* ZONAS */

                        await conexion.execute(`
                            DELETE z

                            FROM zonas AS z

                            INNER JOIN categorias AS c
                                ON c.id = z.categoria_id

                            INNER JOIN ediciones AS ed
                                ON ed.id = c.edicion_id

                            INNER JOIN torneos AS t
                                ON t.id = ed.torneo_id

                            WHERE t.nombre IN (?, ?)
                        `, [
                            nombreTorneoA,
                            nombreTorneoB
                        ]);


                        /* INSCRIPCIONES */

                        await conexion.execute(`
                            DELETE i

                            FROM inscripciones_equipos AS i

                            INNER JOIN categorias AS c
                                ON c.id = i.categoria_id

                            INNER JOIN ediciones AS ed
                                ON ed.id = c.edicion_id

                            INNER JOIN torneos AS t
                                ON t.id = ed.torneo_id

                            WHERE t.nombre IN (?, ?)
                        `, [
                            nombreTorneoA,
                            nombreTorneoB
                        ]);


                        /* CATEGORIAS */

                        await conexion.execute(`
                            DELETE c

                            FROM categorias AS c

                            INNER JOIN ediciones AS ed
                                ON ed.id = c.edicion_id

                            INNER JOIN torneos AS t
                                ON t.id = ed.torneo_id

                            WHERE t.nombre IN (?, ?)
                        `, [
                            nombreTorneoA,
                            nombreTorneoB
                        ]);


                        /* EDICIONES */

                        await conexion.execute(`
                            DELETE ed

                            FROM ediciones AS ed

                            INNER JOIN torneos AS t
                                ON t.id = ed.torneo_id

                            WHERE t.nombre IN (?, ?)
                        `, [
                            nombreTorneoA,
                            nombreTorneoB
                        ]);


                        /* TORNEOS */

                        await conexion.execute(`
                            DELETE FROM torneos

                            WHERE nombre IN (?, ?)
                        `, [
                            nombreTorneoA,
                            nombreTorneoB
                        ]);


                        /* EQUIPOS */

                        await conexion.execute(`
                            DELETE FROM equipos

                            WHERE nombre LIKE ?
                        `, [
                            patron
                        ]);


                        /* SESIONES */

                        for (const sesion of sesiones) {
                            await conexion.execute(`
                                DELETE FROM sessions

                                WHERE session_id = ?
                            `, [
                                sesion.sessionId
                            ]);
                        }


                        /* VERIFICAR LIMPIEZA DE ZONAS */

                        for (const categoria of categoriasPropias) {
                            const [restantes] =
                                await conexion.execute(`
                                    SELECT

                                        (
                                            SELECT COUNT(*)
                                            FROM zonas
                                            WHERE categoria_id = ?
                                        ) AS zonas,

                                        (
                                            SELECT COUNT(*)
                                            FROM asignaciones_zonas
                                            WHERE categoria_id = ?
                                        ) AS asignaciones,

                                        (
                                            SELECT COUNT(*)
                                            FROM inscripciones_equipos
                                            WHERE categoria_id = ?
                                        ) AS inscripciones,

                                        (
                                            SELECT COUNT(*)
                                            FROM categorias
                                            WHERE id = ?
                                        ) AS categorias
                                `, [
                                    categoria.id,
                                    categoria.id,
                                    categoria.id,
                                    categoria.id
                                ]);

                            for (const total of Object.values(
                                restantes[0]
                            )) {
                                assert.equal(
                                    Number(total),
                                    0
                                );
                            }
                        }


                        /* VERIFICAR EQUIPOS */

                        const [equiposRestantes] =
                            await conexion.execute(`
                                SELECT COUNT(*) AS total

                                FROM equipos

                                WHERE nombre LIKE ?
                            `, [
                                patron
                            ]);

                        assert.equal(
                            Number(
                                equiposRestantes[0].total
                            ),
                            0
                        );


                        /* VERIFICAR TORNEOS */

                        const [torneosRestantes] =
                            await conexion.execute(`
                                SELECT COUNT(*) AS total

                                FROM torneos

                                WHERE nombre IN (?, ?)
                            `, [
                                nombreTorneoA,
                                nombreTorneoB
                            ]);

                        assert.equal(
                            Number(
                                torneosRestantes[0].total
                            ),
                            0
                        );


                        /* VERIFICAR SESIONES */

                        for (const sesion of sesiones) {
                            const [restantes] =
                                await conexion.execute(`
                                    SELECT COUNT(*) AS total

                                    FROM sessions

                                    WHERE session_id = ?
                                `, [
                                    sesion.sessionId
                                ]);

                            assert.equal(
                                Number(
                                    restantes[0].total
                                ),
                                0
                            );
                        }


                        /* CONFIRMAR LIMPIEZA */

                        await conexion.commit();

                        t.diagnostic(
                            'LIMPIEZA — Asignaciones, zonas, inscripciones, jerarquias, equipos y sesiones ficticias eliminados.'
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