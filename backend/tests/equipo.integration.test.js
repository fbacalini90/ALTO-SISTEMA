'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');


/* ==================================================
   ALTO-SISTEMA
   HU-009 — EQUIPOS E INSCRIPCIONES
   PRUEBAS DE INTEGRACION
   ================================================== */

const BASE_PRUEBAS = 'altosistemahu004test';
const API_URL = 'http://127.0.0.1:3001/api';
const ORIGEN = 'http://localhost:5173';

const HABILITADA =
    process.env.ALTO_EQUIPOS_INTEGRATION_TEST === '1';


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
   PRUEBA INTEGRAL
   ================================================== */

test(
    'Integracion completa de equipos e inscripciones',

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

        const inscripcionRepository = require(
            '../src/repositories/inscripcion.repository'
        );


        /* IDENTIDAD EXCLUSIVA DE ESTA EJECUCION */

        const prefijo =
            `HU009-${randomUUID().toUpperCase()}`;

        const patron = `${prefijo}%`;

        const nombreTorneoA =
            `${prefijo} NOCTURNO`;

        const nombreTorneoB =
            `${prefijo} DIURNO`;

        const sesiones = [];

        let cookie = null;

        let baseVerificada = false;

        let servidorVerificado = false;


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


        /* AUTENTICACION Y AISLAMIENTO */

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


        /* FUNCIONES AUXILIARES */

        async function crearEquipo(nombre) {
            const resultado = await operar(
                '/equipos',
                'POST',
                { nombre },
                201
            );

            assert.equal(
                resultado.equipo.estado,
                'ACTIVO'
            );

            return resultado.equipo;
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

            const categoria = (
                await operar(
                    `${rutaEdicion}/categorias`,
                    'POST',
                    {
                        nombre: nombreCategoria
                    },
                    201
                )
            ).categoria;

            const rutaCategoria =
                `${rutaEdicion}/categorias/${categoria.id}`;

            return {
                torneo,
                edicion,
                categoria,

                rutaTorneo,
                rutaEdicion,
                rutaCategoria,

                rutaInscripciones:
                    `${rutaCategoria}/inscripciones`
            };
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


        async function contarInscripciones(
            categoriaId
        ) {
            const [filas] = await pool.execute(`
                SELECT COUNT(*) AS total
                FROM inscripciones_equipos
                WHERE categoria_id = ?
            `, [
                categoriaId
            ]);

            return Number(filas[0].total);
        }


        async function contarEquiposPropios() {
            const [filas] = await pool.execute(`
                SELECT COUNT(*) AS total
                FROM equipos
                WHERE nombre LIKE ?
            `, [
                patron
            ]);

            return Number(filas[0].total);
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
                SELECT TABLE_NAME AS nombre
                FROM information_schema.TABLES
                WHERE TABLE_SCHEMA = DATABASE()
                  AND TABLE_NAME IN (
                      'equipos',
                      'inscripciones_equipos'
                  )
            `);

            assert.equal(
                tablas.length,
                2,
                'Debe aplicarse la migracion 006 en la base de pruebas.'
            );

            t.diagnostic(
                '01 — Infraestructura aislada y migracion 006 verificadas.'
            );


            /* ======================================
               02 - RUTAS NO AUTENTICADAS
               ====================================== */

            const rutaFicticia =
                '/torneos/1/ediciones/1/categorias/1/inscripciones';

            const rutasPrivadas = [
                ['GET', '/equipos'],
                ['GET', '/equipos/1'],
                ['POST', '/equipos'],
                ['PUT', '/equipos/1'],
                ['PATCH', '/equipos/1/estado'],
                ['DELETE', '/equipos/1'],

                ['GET', rutaFicticia],
                ['GET', `${rutaFicticia}/disponibles`],
                ['GET', `${rutaFicticia}/1`],
                ['POST', rutaFicticia],
                ['PATCH', `${rutaFicticia}/1/estado`],
                ['DELETE', `${rutaFicticia}/1`]
            ];

            for (const [metodo, ruta] of rutasPrivadas) {
                const respuesta = await solicitud(
                    ruta,
                    {
                        metodo
                    }
                );

                verificarEstado(
                    respuesta,
                    401,
                    `${metodo} ${ruta} sin autenticacion`
                );
            }

            t.diagnostic(
                '02 — Los doce endpoints requieren autenticacion.'
            );


            /* ======================================
               03 - LOGIN Y CONTEXTO VACIO
               ====================================== */

            cookie = await iniciarSesion();

            servidorVerificado = true;

            const contexto = await operar(
                '/contexto'
            );

            assert.equal(
                contexto.contexto.completo,
                false
            );

            assert.equal(
                contexto.contexto.seleccion.torneoId,
                null
            );

            assert.equal(
                contexto.contexto.seleccion.edicionId,
                null
            );

            assert.equal(
                contexto.contexto.seleccion.categoriaId,
                null
            );

            const catalogoInicial =
                await operar('/equipos');

            assert.ok(
                Array.isArray(
                    catalogoInicial.equipos
                )
            );

            t.diagnostic(
                '03 — Catalogo global accesible sin contexto deportivo.'
            );


            /* ======================================
               04 - CREACION Y NORMALIZACION
               ====================================== */

            const equipoA = await crearEquipo(
                `  ${prefijo.toLowerCase()}    Los Pibes  `
            );

            assert.equal(
                equipoA.nombre,
                `${prefijo} LOS PIBES`
            );

            const equipoB = await crearEquipo(
                `${prefijo} Atle\u0301tico Unión`
            );

            assert.equal(
                equipoB.nombre,
                `${prefijo} ATLÉTICO UNIÓN`
            );

            const equipoC = await crearEquipo(
                `${prefijo} LA BANDA`
            );

            const equipoD = await crearEquipo(
                `${prefijo} LOS AMIGOS`
            );

            const equipoE = await crearEquipo(
                `${prefijo} EL REJUNTE`
            );

            const equipoF = await crearEquipo(
                `${prefijo} EL FORTÍN`
            );

            const equipoG = await crearEquipo(
                `${prefijo} DEPORTIVO 100%`
            );

            assert.equal(
                await contarEquiposPropios(),
                7
            );

            const [persistidos] = await pool.execute(`
                SELECT nombre, estado
                FROM equipos
                WHERE id = ?
            `, [
                equipoA.id
            ]);

            assert.equal(
                persistidos.length,
                1
            );

            assert.equal(
                persistidos[0].nombre,
                equipoA.nombre
            );

            assert.equal(
                persistidos[0].estado,
                'ACTIVO'
            );

            t.diagnostic(
                '04 — Normalizacion y persistencia real de equipos.'
            );


            /* ======================================
               05 - UNICIDAD GLOBAL
               ====================================== */

            await operar(
                '/equipos',
                'POST',
                {
                    nombre:
                        `${prefijo.toLowerCase()} los pibes`
                },
                409
            );

            await operar(
                '/equipos',
                'POST',
                {
                    nombre:
                        `${prefijo} ATLETICO UNION`
                },
                409
            );

            await operar(
                '/equipos',
                'POST',
                {
                    nombre:
                        `  ${prefijo}    LOS PIBES   `
                },
                409
            );

            await operar(
                `/equipos/${equipoC.id}`,
                'PUT',
                {
                    nombre: equipoA.nombre
                },
                409
            );

            assert.equal(
                await contarEquiposPropios(),
                7
            );

            t.diagnostic(
                '05 — Unicidad global real, incluyendo acentos y mayusculas.'
            );


            /* ======================================
               06 - VALIDACIONES DE ENTRADA
               ====================================== */

            for (const datos of [
                {},
                { nombre: '' },
                { nombre: '   ' },
                { nombre: 123 },
                { nombre: 'A'.repeat(101) },
                {
                    nombre: `${prefijo} INVALIDO`,
                    estado: 'ARCHIVADO'
                },
                {
                    nombre: `${prefijo} INVALIDO`,
                    logo: 'logo.png'
                }
            ]) {
                await operar(
                    '/equipos',
                    'POST',
                    datos,
                    400
                );
            }

            await operar(
                '/equipos/invalido',
                'GET',
                undefined,
                400
            );

            assert.equal(
                await contarEquiposPropios(),
                7
            );

            t.diagnostic(
                '06 — Datos invalidos rechazados sin persistencia.'
            );


            /* ======================================
               07 - BUSQUEDAS Y FILTROS
               ====================================== */

            const busqueda =
                encodeURIComponent(prefijo);

            const catalogo = await operar(
                `/equipos?busqueda=${busqueda}`
            );

            assert.equal(
                catalogo.total,
                7
            );

            const porNombre = await operar(
                '/equipos?busqueda=' +

                encodeURIComponent(
                    `${prefijo.toLowerCase()} atletico union`
                )
            );

            assert.equal(
                porNombre.total,
                1
            );

            assert.equal(
                porNombre.equipos[0].id,
                equipoB.id
            );

            const literal = await operar(
                '/equipos?busqueda=' +

                encodeURIComponent(
                    `${prefijo} DEPORTIVO 100%`
                )
            );

            assert.equal(
                literal.total,
                1
            );

            assert.equal(
                literal.equipos[0].id,
                equipoG.id
            );

            const sinComodin = await operar(
                '/equipos?busqueda=' +

                encodeURIComponent(
                    `${prefijo}%`
                )
            );

            assert.equal(
                sinComodin.total,
                0
            );

            const [ordenSQL] = await pool.execute(`
                SELECT id
                FROM equipos
                WHERE nombre LIKE ?
                ORDER BY nombre ASC, id ASC
            `, [
                patron
            ]);

            assert.deepEqual(
                catalogo.equipos.map(
                    equipo => equipo.id
                ),

                ordenSQL.map(
                    equipo => equipo.id
                )
            );

            t.diagnostic(
                '07 — Busquedas literales, acentos y orden alfabetico verificados.'
            );


            /* ======================================
               08 - ARCHIVADO GLOBAL
               ====================================== */

            const archivado = await operar(
                `/equipos/${equipoE.id}/estado`,
                'PATCH',
                {
                    estado: 'ARCHIVADO'
                }
            );

            assert.equal(
                archivado.equipo.estado,
                'ARCHIVADO'
            );

            const activos = await operar(
                `/equipos?busqueda=${busqueda}&estado=ACTIVO`
            );

            const archivados = await operar(
                `/equipos?busqueda=${busqueda}&estado=ARCHIVADO`
            );

            assert.equal(activos.total, 6);

            assert.equal(archivados.total, 1);

            assert.deepEqual(
                activos.indicadores,
                archivados.indicadores
            );

            assert.equal(
                archivados.equipos[0].id,
                equipoE.id
            );

            await operar(
                '/equipos',
                'POST',
                {
                    nombre: equipoE.nombre
                },
                409
            );

            t.diagnostic(
                '08 — Archivado, reserva de nombre e indicadores independientes.'
            );


            /* ======================================
               09 - JERARQUIAS DEPORTIVAS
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

            const senior = (
                await operar(
                    `${competenciaA.rutaEdicion}/categorias`,
                    'POST',
                    {
                        nombre: 'SENIOR +35'
                    },
                    201
                )
            ).categoria;

            const rutaSenior =
                `${competenciaA.rutaEdicion}` +

                `/categorias/${senior.id}/inscripciones`;

            const rutaA =
                competenciaA.rutaInscripciones;

            const rutaB =
                competenciaB.rutaInscripciones;

            const rutaIncorrecta =
                `${competenciaA.rutaEdicion}` +

                `/categorias/${competenciaB.categoria.id}` +

                '/inscripciones';

            await operar(
                rutaIncorrecta,
                'GET',
                undefined,
                404
            );

            await inscribir(
                rutaIncorrecta,
                [equipoA.id],
                404
            );

            const inicial =
                await operar(rutaA);

            assert.deepEqual(
                inicial.indicadores,
                {
                    total: 0,
                    inscriptos: 0,
                    retirados: 0
                }
            );

            assert.equal(
                inicial.contexto_habilitado,
                true
            );

            t.diagnostic(
                '09 — Jerarquias deportivas independientes y contexto valido.'
            );


            /* ======================================
               10 - EQUIPOS DISPONIBLES
               ====================================== */

            const disponibles = await operar(
                `${rutaA}/disponibles?busqueda=${busqueda}`
            );

            assert.equal(
                disponibles.total,
                6
            );

            assert.ok(
                !disponibles.equipos.some(
                    equipo => equipo.id === equipoE.id
                )
            );

            t.diagnostic(
                '10 — Los equipos archivados no estan disponibles.'
            );


            /* ======================================
               11 - INSCRIPCION INDIVIDUAL
               ====================================== */

            const respuestaIndividual =
                await solicitud(
                    rutaA,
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
                    'Inscripcion individual'
                );

            assert.equal(
                individual.total,
                1
            );

            const inscripcionA =
                individual.inscripciones[0];

            assert.equal(
                inscripcionA.equipo_id,
                equipoA.id
            );

            assert.equal(
                inscripcionA.estado,
                'INSCRIPTO'
            );

            assert.equal(
                respuestaIndividual.headers.get(
                    'location'
                ),

                `/api${rutaA}/${inscripcionA.id}`
            );

            assert.equal(
                await contarInscripciones(
                    competenciaA.categoria.id
                ),
                1
            );

            const consultaIndividual =
                await operar(
                    `${rutaA}/${inscripcionA.id}`
                );

            assert.equal(
                consultaIndividual.inscripcion.id,
                inscripcionA.id
            );

            t.diagnostic(
                '11 — Inscripcion individual y encabezado Location verificados.'
            );


            /* ======================================
               12 - INSCRIPCIONES MULTIPLES
               ====================================== */

            const multiples =
                await inscribir(
                    rutaA,
                    [
                        equipoC.id,
                        equipoB.id
                    ]
                );

            assert.equal(
                multiples.total,
                2
            );

            const inscripcionB =
                multiples.inscripciones.find(
                    item => item.equipo_id === equipoB.id
                );

            const inscripcionC =
                multiples.inscripciones.find(
                    item => item.equipo_id === equipoC.id
                );

            assert.ok(inscripcionB);

            assert.ok(inscripcionC);

            assert.equal(
                await contarInscripciones(
                    competenciaA.categoria.id
                ),
                3
            );

            const listadoMultiple =
                await operar(rutaA);

            assert.deepEqual(
                listadoMultiple.indicadores,
                {
                    total: 3,
                    inscriptos: 3,
                    retirados: 0
                }
            );

            t.diagnostic(
                '12 — Inscripciones multiples persistidas correctamente.'
            );


            /* ======================================
               13 - PREVENCION DE ALTAS PARCIALES
               ====================================== */

            await inscribir(
                rutaA,
                [
                    equipoD.id,
                    equipoA.id
                ],
                409
            );

            await inscribir(
                rutaA,
                [
                    equipoD.id,
                    equipoE.id
                ],
                409
            );

            await inscribir(
                rutaA,
                [
                    equipoD.id,
                    2147483647
                ],
                404
            );

            await inscribir(
                rutaA,
                [
                    equipoD.id,
                    equipoD.id
                ],
                400
            );

            assert.equal(
                await contarInscripciones(
                    competenciaA.categoria.id
                ),
                3
            );

            const [altasParciales] =
                await pool.execute(`
                    SELECT id
                    FROM inscripciones_equipos
                    WHERE categoria_id = ?
                      AND equipo_id = ?
                `, [
                    competenciaA.categoria.id,
                    equipoD.id
                ]);

            assert.equal(
                altasParciales.length,
                0
            );

            t.diagnostic(
                '13 — Las solicitudes invalidas no generan altas parciales.'
            );


            /* ======================================
               14 - ROLLBACK REAL DE MYSQL
               ====================================== */

            await assert.rejects(
                () => inscripcionRepository.conTransaccion(
                    async (conexion) => {

                        await inscripcionRepository.bloquearContexto(
                            competenciaA.torneo.id,
                            competenciaA.edicion.id,
                            competenciaA.categoria.id,
                            conexion
                        );

                        await inscripcionRepository.bloquearEquipos(
                            [
                                equipoA.id,
                                equipoD.id
                            ],
                            conexion
                        );

                        await inscripcionRepository.crear(
                            competenciaA.categoria.id,
                            equipoD.id,
                            conexion
                        );

                        // La segunda escritura debe fallar
                        // por la restriccion UNIQUE real.

                        await inscripcionRepository.crear(
                            competenciaA.categoria.id,
                            equipoA.id,
                            conexion
                        );
                    }
                ),

                error => {
                    assert.equal(
                        error.code,
                        'ER_DUP_ENTRY'
                    );

                    return true;
                }
            );

            assert.equal(
                await contarInscripciones(
                    competenciaA.categoria.id
                ),
                3
            );

            const [posterioresRollback] =
                await pool.execute(`
                    SELECT id
                    FROM inscripciones_equipos
                    WHERE categoria_id = ?
                      AND equipo_id = ?
                `, [
                    competenciaA.categoria.id,
                    equipoD.id
                ]);

            assert.equal(
                posterioresRollback.length,
                0
            );

            t.diagnostic(
                '14 — Rollback efectivo de MySQL comprobado.'
            );


            /* ======================================
               15 - INDEPENDENCIA ENTRE COMPETICIONES
               ====================================== */

            const otraCompetencia =
                await inscribir(
                    rutaB,
                    [equipoA.id]
                );

            const otraCategoria =
                await inscribir(
                    rutaSenior,
                    [equipoA.id]
                );

            const inscripcionOtra =
                otraCompetencia.inscripciones[0];

            const inscripcionSenior =
                otraCategoria.inscripciones[0];

            assert.notEqual(
                inscripcionOtra.id,
                inscripcionA.id
            );

            assert.notEqual(
                inscripcionSenior.id,
                inscripcionA.id
            );

            await operar(
                `${rutaA}/${inscripcionOtra.id}`,
                'GET',
                undefined,
                404
            );

            await operar(
                `${rutaA}/${inscripcionOtra.id}/estado`,
                'PATCH',
                {
                    estado: 'RETIRADO'
                },
                404
            );

            await operar(
                `${rutaA}/${inscripcionOtra.id}`,
                'DELETE',
                undefined,
                404
            );

            t.diagnostic(
                '15 — Participaciones independientes y proteccion jerarquica.'
            );


            /* ======================================
               16 - RETIRO DE EQUIPOS
               ====================================== */

            const retirado = await operar(
                `${rutaA}/${inscripcionA.id}/estado`,
                'PATCH',
                {
                    estado: 'RETIRADO'
                }
            );

            assert.equal(
                retirado.inscripcion.id,
                inscripcionA.id
            );

            assert.equal(
                retirado.inscripcion.estado,
                'RETIRADO'
            );

            const listadoRetirados =
                await operar(
                    `${rutaA}?estado=RETIRADO`
                );

            assert.equal(
                listadoRetirados.total,
                1
            );

            assert.deepEqual(
                listadoRetirados.indicadores,
                {
                    total: 3,
                    inscriptos: 2,
                    retirados: 1
                }
            );

            const otraInscripcion =
                await operar(
                    `${rutaB}/${inscripcionOtra.id}`
                );

            assert.equal(
                otraInscripcion.inscripcion.estado,
                'INSCRIPTO'
            );

            const seniorVigente =
                await operar(
                    `${rutaSenior}/${inscripcionSenior.id}`
                );

            assert.equal(
                seniorVigente.inscripcion.estado,
                'INSCRIPTO'
            );

            await inscribir(
                rutaA,
                [equipoA.id],
                409
            );

            const disponiblesRetiro =
                await operar(
                    `${rutaA}/disponibles?busqueda=${busqueda}`
                );

            assert.ok(
                !disponiblesRetiro.equipos.some(
                    equipo => equipo.id === equipoA.id
                )
            );

            t.diagnostic(
                '16 — Retiro sin duplicados ni efectos sobre otras competiciones.'
            );


            /* ======================================
               17 - ARCHIVADO GLOBAL CON INSCRIPCIONES
               ====================================== */

            await operar(
                `/equipos/${equipoA.id}/estado`,
                'PATCH',
                {
                    estado: 'ARCHIVADO'
                }
            );

            const historicoA =
                await operar(
                    `${rutaA}/${inscripcionA.id}`
                );

            const vigenteB =
                await operar(
                    `${rutaB}/${inscripcionOtra.id}`
                );

            assert.equal(
                historicoA.inscripcion.estado,
                'RETIRADO'
            );

            assert.equal(
                vigenteB.inscripcion.estado,
                'INSCRIPTO'
            );

            assert.equal(
                vigenteB.inscripcion.equipo_estado,
                'ARCHIVADO'
            );

            await operar(
                `${rutaA}/${inscripcionA.id}/estado`,
                'PATCH',
                {
                    estado: 'INSCRIPTO'
                },
                409
            );

            await operar(
                `/equipos/${equipoA.id}`,
                'DELETE',
                undefined,
                409
            );

            t.diagnostic(
                '17 — Archivar conserva inscripciones e impide nuevas incorporaciones.'
            );


            /* ======================================
               18 - REINCORPORACION
               ====================================== */

            await operar(
                `/equipos/${equipoA.id}/estado`,
                'PATCH',
                {
                    estado: 'ACTIVO'
                }
            );

            const reincorporado =
                await operar(
                    `${rutaA}/${inscripcionA.id}/estado`,
                    'PATCH',
                    {
                        estado: 'INSCRIPTO'
                    }
                );

            assert.equal(
                reincorporado.inscripcion.id,
                inscripcionA.id
            );

            assert.equal(
                reincorporado.inscripcion.estado,
                'INSCRIPTO'
            );

            assert.equal(
                await contarInscripciones(
                    competenciaA.categoria.id
                ),
                3
            );

            t.diagnostic(
                '18 — Reincorporacion con identidad deportiva original.'
            );


            /* ======================================
               19 - RENOMBRADO GLOBAL
               ====================================== */

            const nombreNuevo =
                `${prefijo} LOS PIBES FC`;

            const actualizado =
                await operar(
                    `/equipos/${equipoA.id}`,
                    'PUT',
                    {
                        nombre: nombreNuevo
                    }
                );

            assert.equal(
                actualizado.equipo.id,
                equipoA.id
            );

            for (const ruta of [
                `${rutaA}/${inscripcionA.id}`,
                `${rutaB}/${inscripcionOtra.id}`,
                `${rutaSenior}/${inscripcionSenior.id}`
            ]) {
                const resultado =
                    await operar(ruta);

                assert.equal(
                    resultado.inscripcion.equipo_nombre,
                    nombreNuevo
                );
            }

            t.diagnostic(
                '19 — Renombrado global reflejado en todas las inscripciones.'
            );


            /* ======================================
               20 - INTEGRIDAD REFERENCIAL
               ====================================== */

            await operar(
                `/equipos/${equipoA.id}`,
                'DELETE',
                undefined,
                409
            );

            await operar(
                competenciaA.rutaCategoria,
                'DELETE',
                undefined,
                409
            );

            await assert.rejects(
                () => pool.execute(`
                    DELETE FROM equipos
                    WHERE id = ?
                `, [
                    equipoA.id
                ]),

                error => {
                    assert.ok(
                        [
                            'ER_ROW_IS_REFERENCED',
                            'ER_ROW_IS_REFERENCED_2'
                        ].includes(error.code)
                    );

                    return true;
                }
            );

            t.diagnostic(
                '20 — Claves foraneas restrictivas verificadas en MySQL.'
            );


            /* ======================================
               21 - INSCRIPCIONES CONCURRENTES
               ====================================== */

            const segundaCookie =
                await iniciarSesion();

            const respuestasConcurrentes =
                await Promise.all([
                    solicitud(
                        rutaA,
                        {
                            metodo: 'POST',

                            cookie,

                            datos: {
                                equipo_ids: [equipoD.id]
                            }
                        }
                    ),

                    solicitud(
                        rutaA,
                        {
                            metodo: 'POST',

                            cookie: segundaCookie,

                            datos: {
                                equipo_ids: [equipoD.id]
                            }
                        }
                    )
                ]);

            const estados =
                respuestasConcurrentes
                    .map(item => item.status)
                    .sort((a, b) => a - b);

            assert.deepEqual(
                estados,
                [201, 409]
            );

            const [inscripcionesConcurrentes] =
                await pool.execute(`
                    SELECT id
                    FROM inscripciones_equipos
                    WHERE categoria_id = ?
                      AND equipo_id = ?
                `, [
                    competenciaA.categoria.id,
                    equipoD.id
                ]);

            assert.equal(
                inscripcionesConcurrentes.length,
                1
            );

            t.diagnostic(
                '21 — Altas concurrentes sin inscripciones duplicadas.'
            );


            /* ======================================
               22 - DUPLICADOS GLOBALES CONCURRENTES
               ====================================== */

            const nombreConcurrente =
                `${prefijo} CONCURRENTE`;

            const altasGlobales =
                await Promise.all([
                    solicitud(
                        '/equipos',
                        {
                            metodo: 'POST',

                            cookie,

                            datos: {
                                nombre: nombreConcurrente
                            }
                        }
                    ),

                    solicitud(
                        '/equipos',
                        {
                            metodo: 'POST',

                            cookie: segundaCookie,

                            datos: {
                                nombre: nombreConcurrente.toLowerCase()
                            }
                        }
                    )
                ]);

            assert.deepEqual(
                altasGlobales
                    .map(item => item.status)
                    .sort((a, b) => a - b),

                [201, 409]
            );

            const [equiposConcurrentes] =
                await pool.execute(`
                    SELECT id
                    FROM equipos
                    WHERE nombre = ?
                `, [
                    nombreConcurrente
                ]);

            assert.equal(
                equiposConcurrentes.length,
                1
            );

            t.diagnostic(
                '22 — Unicidad global protegida ante solicitudes concurrentes.'
            );


            /* ======================================
               23 - PROTECCION DE ORIGEN
               ====================================== */

            const cantidadAnterior =
                await contarEquiposPropios();

            await operar(
                '/equipos',
                'POST',
                {
                    nombre: `${prefijo} ORIGEN INVALIDO`
                },
                403,
                'https://example.invalid'
            );

            await operar(
                rutaA,
                'POST',
                {
                    equipo_ids: [equipoF.id]
                },
                403,
                'https://example.invalid'
            );

            await operar(
                `${rutaA}/${inscripcionA.id}/estado`,
                'PATCH',
                {
                    estado: 'RETIRADO'
                },
                403,
                'https://example.invalid'
            );

            assert.equal(
                await contarEquiposPropios(),
                cantidadAnterior
            );

            const protegido =
                await operar(
                    `${rutaA}/${inscripcionA.id}`
                );

            assert.equal(
                protegido.inscripcion.estado,
                'INSCRIPTO'
            );

            t.diagnostic(
                '23 — Solicitudes de origen no autorizado rechazadas.'
            );


            /* ======================================
               24 - ELIMINACION DE INSCRIPCIONES
               ====================================== */

            await operar(
                `${rutaA}/${inscripcionC.id}`,
                'DELETE'
            );

            await operar(
                `${rutaA}/${inscripcionC.id}`,
                'GET',
                undefined,
                404
            );

            const equipoConservado =
                await operar(
                    `/equipos/${equipoC.id}`
                );

            assert.equal(
                equipoConservado.equipo.id,
                equipoC.id
            );

            const nuevamenteDisponible =
                await operar(
                    `${rutaA}/disponibles?busqueda=${busqueda}`
                );

            assert.ok(
                nuevamenteDisponible.equipos.some(
                    equipo => equipo.id === equipoC.id
                )
            );

            await operar(
                `/equipos/${equipoC.id}`,
                'DELETE'
            );

            await operar(
                `/equipos/${equipoC.id}`,
                'GET',
                undefined,
                404
            );

            t.diagnostic(
                '24 — Eliminacion independiente sin afectar otras competiciones.'
            );


            /* ======================================
               25 - EDICION EN CURSO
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
                    rutaA,
                    [equipoF.id]
                );

            assert.equal(
                incorporacionTardia.total,
                1
            );

            assert.equal(
                incorporacionTardia.inscripciones[0].estado,
                'INSCRIPTO'
            );

            t.diagnostic(
                '25 — Nuevos equipos admitidos durante la competicion.'
            );


            /* ======================================
               26 - CATEGORIA ARCHIVADA
               ====================================== */

            await operar(
                `${competenciaA.rutaCategoria}/estado`,
                'PATCH',
                {
                    estado: 'ARCHIVADA'
                }
            );

            const categoriaArchivada =
                await operar(rutaA);

            assert.equal(
                categoriaArchivada.contexto_habilitado,
                false
            );

            assert.ok(
                categoriaArchivada.total > 0
            );

            await inscribir(
                rutaA,
                [equipoG.id],
                409
            );

            await operar(
                `${rutaA}/${inscripcionB.id}/estado`,
                'PATCH',
                {
                    estado: 'RETIRADO'
                },
                409
            );

            await operar(
                `${rutaA}/${inscripcionB.id}`,
                'DELETE',
                undefined,
                409
            );

            await operar(
                `${competenciaA.rutaCategoria}/estado`,
                'PATCH',
                {
                    estado: 'ACTIVA'
                }
            );

            assert.equal(
                (await operar(rutaA)).contexto_habilitado,
                true
            );

            t.diagnostic(
                '26 — Restricciones de categoria archivada verificadas.'
            );


            /* ======================================
               27 - EDICION FINALIZADA
               ====================================== */

            await operar(
                `${competenciaA.rutaEdicion}/estado`,
                'PATCH',
                {
                    estado: 'FINALIZADA'
                }
            );

            const historico =
                await operar(rutaA);

            assert.equal(
                historico.contexto_habilitado,
                false
            );

            assert.ok(
                historico.total > 0
            );

            const disponiblesHistorico =
                await operar(
                    `${rutaA}/disponibles`
                );

            assert.equal(
                disponiblesHistorico.total,
                0
            );

            await inscribir(
                rutaA,
                [equipoG.id],
                409
            );

            await operar(
                `${rutaA}/${inscripcionA.id}/estado`,
                'PATCH',
                {
                    estado: 'RETIRADO'
                },
                409
            );

            await operar(
                `${rutaA}/${inscripcionA.id}`,
                'DELETE',
                undefined,
                409
            );

            t.diagnostic(
                '27 — Ediciones finalizadas consultables y protegidas.'
            );


            /* ======================================
               28 - TORNEO ARCHIVADO
               ====================================== */

            await operar(
                `${competenciaA.rutaTorneo}/estado`,
                'PATCH',
                {
                    estado: 'ARCHIVADO'
                }
            );

            const torneoArchivado =
                await operar(rutaA);

            assert.equal(
                torneoArchivado.torneo.estado,
                'ARCHIVADO'
            );

            assert.equal(
                torneoArchivado.contexto_habilitado,
                false
            );

            await inscribir(
                rutaA,
                [equipoG.id],
                409
            );

            const otraCompetenciaActiva =
                await inscribir(
                    rutaB,
                    [equipoG.id]
                );

            assert.equal(
                otraCompetenciaActiva.total,
                1
            );

            t.diagnostic(
                '28 — Contextos historicos independientes de competiciones activas.'
            );


            /* ======================================
               29 - CACHE Y SESIONES
               ====================================== */

            for (const ruta of [
                '/equipos',
                rutaA,
                `${rutaB}/disponibles`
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
                '29 — Cache deshabilitada y contexto global no alterado.'
            );


            /* ======================================
               30 - CIERRE DE SESION
               ====================================== */

            const cookieAnterior = cookie;

            await operar(
                '/auth/logout',
                'POST'
            );

            cookie = null;

            verificarEstado(
                await solicitud(
                    '/equipos',
                    {
                        cookie: cookieAnterior
                    }
                ),
                401,
                'Catalogo despues del logout'
            );

            verificarEstado(
                await solicitud(
                    rutaA,
                    {
                        cookie: cookieAnterior
                    }
                ),
                401,
                'Inscripciones despues del logout'
            );

            t.diagnostic(
                '30 — Acceso posterior al cierre de sesion rechazado.'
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
                   LIMPIEZA EXCLUSIVA DE DATOS FICTICIOS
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


                        await conexion.commit();


                        /* VERIFICACION DE LIMPIEZA */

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

                        t.diagnostic(
                            'LIMPIEZA — Equipos, inscripciones, jerarquias y sesiones ficticias eliminados.'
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