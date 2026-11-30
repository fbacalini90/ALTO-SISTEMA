'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const sharp = require('sharp');


/* ENTORNO AISLADO */

const BASE_PRUEBAS = 'altosistemahu004test';
const API_URL = 'http://127.0.0.1:3001/api';
const ORIGEN = 'http://localhost:5173';

const HABILITADA =
    process.env.ALTO_IDENTIDAD_VISUAL_INTEGRATION_TEST === '1';

const PALETA = {
    color_principal: '#3333FF',
    color_secundario: '#FFFFFF',
    color_acento: '#F5C542',
    color_fondo: '#080808',
    color_texto: '#F5F5F5'
};


/* SOLICITUDES HTTP */

async function solicitud(
    ruta,
    {
        metodo = 'GET',
        datos,
        binario,
        mime,
        cookie,
        origen = ORIGEN,
        codificacion
    } = {}
) {
    const headers = { Origin: origen };

    let body;

    if (binario !== undefined) {
        headers['Content-Type'] = mime;
        body = binario;
    } else if (datos !== undefined) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(datos);
    }

    if (cookie) {
        headers.Cookie = cookie;
    }

    if (codificacion) {
        headers['Content-Encoding'] = codificacion;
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

    const tipo = respuesta.headers.get(
        'content-type'
    ) ?? '';

    let cuerpo;

    if (tipo.includes('application/json')) {
        cuerpo = await respuesta.json();
    } else if (tipo.startsWith('image/')) {
        cuerpo = Buffer.from(
            await respuesta.arrayBuffer()
        );
    } else {
        cuerpo = await respuesta.text();
    }

    return {
        status: respuesta.status,
        headers: respuesta.headers,
        cuerpo
    };
}


function verificarEstado(respuesta, esperado, contexto) {
    const detalle = Buffer.isBuffer(respuesta.cuerpo)
        ? 'Respuesta binaria'
        : JSON.stringify(respuesta.cuerpo);

    assert.equal(
        respuesta.status,
        esperado,
        `${contexto}: ${detalle}`
    );

    return respuesta.cuerpo;
}


async function crearImagen(formato, color) {
    return sharp({
        create: {
            width: 64,
            height: 32,
            channels: 4,
            background: color
        }
    })
        .toFormat(formato)
        .toBuffer();
}


/* PRUEBA INTEGRAL */

test(
    'Integración completa de identidad visual',
    {
        skip: !HABILITADA,
        timeout: 120000
    },
    async (t) => {

        assert.equal(process.env.DB_NAME, BASE_PRUEBAS);
        assert.equal(process.env.ALTO_TEST_USER, 'admin_pruebas');
        assert.ok(process.env.ALTO_TEST_PASSWORD);

        const { pool } = require(
            '../src/config/database'
        );

        const prefijo = `HU007-${randomUUID()}`;

        const nombreTorneoA = `${prefijo} TORNEO A`;
        const nombreTorneoB = `${prefijo} TORNEO B`;

        let cookie = null;
        let baseVerificada = false;
        let sesionVerificada = false;

        let torneoA;
        let torneoB;
        let edicionA;
        let edicionB;
        let categoriaA;
        let categoriaB;


        /* FUNCIONES AUXILIARES */

        async function operar(
            ruta,
            metodo = 'GET',
            datos,
            esperado = 200,
            origen = ORIGEN
        ) {
            const respuesta = await solicitud(
                ruta,
                { metodo, datos, cookie, origen }
            );

            return verificarEstado(
                respuesta,
                esperado,
                `${metodo} ${ruta}`
            );
        }


        async function subirLogo(
            ruta,
            datos,
            mime,
            esperado = 200,
            opciones = {}
        ) {
            const respuesta = await solicitud(
                `${ruta}/logo`,
                {
                    metodo: 'PUT',
                    binario: datos,
                    mime,
                    cookie,
                    ...opciones
                }
            );

            return verificarEstado(
                respuesta,
                esperado,
                `PUT ${ruta}/logo`
            );
        }


        async function comprobarLogo(
            ruta,
            datos,
            mime,
            modo = 'efectivo'
        ) {
            const respuesta = await solicitud(
                `${ruta}/logo?modo=${modo}`,
                { cookie }
            );

            verificarEstado(
                respuesta,
                200,
                `GET ${ruta}/logo`
            );

            assert.equal(
                respuesta.headers.get('content-type'),
                mime
            );

            assert.equal(
                respuesta.headers.get('cache-control'),
                'no-store'
            );

            assert.equal(
                respuesta.headers.get('x-content-type-options'),
                'nosniff'
            );

            assert.equal(
                Number(respuesta.headers.get('content-length')),
                datos.length
            );

            assert.deepEqual(respuesta.cuerpo, datos);
        }


        async function consultarIdentidad(ruta) {
            return (await operar(ruta)).identidad;
        }


        async function cambiarColores(ruta, colores) {
            return (
                await operar(
                    `${ruta}/colores`,
                    'PATCH',
                    colores
                )
            ).identidad;
        }


        function comprobarColor(
            identidad,
            campo,
            valor,
            origen
        ) {
            assert.deepEqual(
                identidad.efectiva.colores[campo],
                { valor, origen }
            );
        }


        function comprobarPredeterminados(identidad) {
            for (const [campo, valor] of Object.entries(PALETA)) {
                assert.equal(
                    identidad.propia.colores[campo],
                    null
                );

                comprobarColor(
                    identidad,
                    campo,
                    valor,
                    'predeterminado'
                );
            }

            assert.equal(identidad.propia.logo, null);
            assert.equal(identidad.efectiva.logo, null);
        }


        async function comprobarAusenciaRegistro(
            tabla,
            columna,
            id
        ) {
            const [filas] = await pool.execute(`
                SELECT COUNT(*) AS total
                FROM ${tabla}
                WHERE ${columna} = ?
            `, [id]);

            assert.equal(Number(filas[0].total), 0);
        }


        try {

            /* 01 - AISLAMIENTO DE BASE DE DATOS */

            const [bases] = await pool.query(
                'SELECT DATABASE() AS nombre'
            );

            assert.equal(bases[0].nombre, BASE_PRUEBAS);

            baseVerificada = true;

            t.diagnostic('01 — Base aislada verificada.');


            /* 02 - DISPONIBILIDAD DEL SERVIDOR */

            const health = await solicitud('/health');

            assert.equal(health.status, 200);
            assert.equal(health.cuerpo.backend, 'ONLINE');
            assert.equal(health.cuerpo.database, 'ONLINE');

            t.diagnostic('02 — Servidor de pruebas operativo.');


            /* 03 - AUTENTICACION OBLIGATORIA */

            for (const ruta of [
                '/torneos/1/identidad-visual',
                '/torneos/1/ediciones/1/identidad-visual',
                '/torneos/1/ediciones/1/categorias/1/identidad-visual'
            ]) {
                for (const operacion of [
                    { ruta, metodo: 'GET' },
                    {
                        ruta: `${ruta}/colores`,
                        metodo: 'PATCH',
                        datos: { color_principal: '#FFFFFF' }
                    },
                    { ruta: `${ruta}/logo`, metodo: 'GET' },
                    {
                        ruta: `${ruta}/logo`,
                        metodo: 'PUT',
                        binario: Buffer.from('prueba'),
                        mime: 'image/png'
                    },
                    { ruta: `${ruta}/logo`, metodo: 'DELETE' },
                    { ruta, metodo: 'DELETE' }
                ]) {
                    const respuesta = await solicitud(
                        operacion.ruta,
                        operacion
                    );

                    verificarEstado(
                        respuesta,
                        401,
                        'Acceso sin autenticación'
                    );
                }
            }

            t.diagnostic('03 — Los 18 endpoints requieren autenticación.');


            /* 04 - LOGIN Y VERIFICACION DE SESION */

            const login = await solicitud('/auth/login', {
                metodo: 'POST',
                datos: {
                    usuario: process.env.ALTO_TEST_USER,
                    password: process.env.ALTO_TEST_PASSWORD
                }
            });

            assert.equal(login.status, 200);

            const setCookie = login.headers.get('set-cookie');

            assert.ok(setCookie);
            assert.match(setCookie, /HttpOnly/i);
            assert.match(setCookie, /SameSite=Lax/i);

            cookie = setCookie.split(';')[0];

            assert.ok(cookie.startsWith('alto.sid='));

            const coincidencia = decodeURIComponent(
                cookie.slice('alto.sid='.length)
            ).match(/^s:([^.]+)\./);

            assert.ok(coincidencia);

            const [sesiones] = await pool.execute(`
                SELECT session_id
                FROM sessions
                WHERE session_id = ?
            `, [coincidencia[1]]);

            assert.equal(
                sesiones.length,
                1,
                'La sesión no pertenece a la base aislada.'
            );

            sesionVerificada = true;

            t.diagnostic('04 — Autenticación y sesión aislada verificadas.');


            /* 05 - CREACION DE CONTEXTOS FICTICIOS */

            torneoA = (
                await operar('/torneos', 'POST', {
                    nombre: nombreTorneoA
                }, 201)
            ).torneo.id;

            torneoB = (
                await operar('/torneos', 'POST', {
                    nombre: nombreTorneoB
                }, 201)
            ).torneo.id;

            const tA = `/torneos/${torneoA}`;
            const tB = `/torneos/${torneoB}`;

            edicionA = (
                await operar(`${tA}/ediciones`, 'POST', {
                    nombre: `${prefijo} EDICION A`
                }, 201)
            ).edicion.id;

            edicionB = (
                await operar(`${tB}/ediciones`, 'POST', {
                    nombre: `${prefijo} EDICION B`
                }, 201)
            ).edicion.id;

            const eA = `${tA}/ediciones/${edicionA}`;
            const eB = `${tB}/ediciones/${edicionB}`;

            categoriaA = (
                await operar(`${eA}/categorias`, 'POST', {
                    nombre: 'LIBRE'
                }, 201)
            ).categoria.id;

            categoriaB = (
                await operar(`${eB}/categorias`, 'POST', {
                    nombre: 'LIBRE'
                }, 201)
            ).categoria.id;

            const cA = `${eA}/categorias/${categoriaA}`;
            const cB = `${eB}/categorias/${categoriaB}`;

            const rtA = `${tA}/identidad-visual`;
            const rtB = `${tB}/identidad-visual`;
            const reA = `${eA}/identidad-visual`;
            const reB = `${eB}/identidad-visual`;
            const rcA = `${cA}/identidad-visual`;
            const rcB = `${cB}/identidad-visual`;

            for (const id of [
                torneoA, torneoB,
                edicionA, edicionB,
                categoriaA, categoriaB
            ]) {
                assert.ok(Number.isSafeInteger(id) && id > 0);
            }

            t.diagnostic('05 — Dos jerarquías ficticias creadas.');


            /* 06 - IDENTIDADES PREDETERMINADAS */

            for (const ruta of [
                rtA, rtB, reA, reB, rcA, rcB
            ]) {
                comprobarPredeterminados(
                    await consultarIdentidad(ruta)
                );

                await operar(
                    `${ruta}/logo`,
                    'GET',
                    undefined,
                    404
                );
            }

            await comprobarAusenciaRegistro(
                'identidad_visual_torneos',
                'torneo_id',
                torneoA
            );

            await comprobarAusenciaRegistro(
                'identidad_visual_ediciones',
                'edicion_id',
                edicionA
            );

            await comprobarAusenciaRegistro(
                'identidad_visual_categorias',
                'categoria_id',
                categoriaA
            );

            t.diagnostic('06 — Valores predeterminados sin crear registros.');


            /* 07 - PROTECCION DE ORIGEN */

            const origenInvalido = 'https://example.invalid';

            await operar(
                `${rtA}/colores`,
                'PATCH',
                { color_principal: '#FFFFFF' },
                403,
                origenInvalido
            );

            await subirLogo(
                rtA,
                Buffer.from('prueba'),
                'image/png',
                403,
                { origen: origenInvalido }
            );

            for (const ruta of [rtA, `${rtA}/logo`]) {
                await operar(
                    ruta,
                    'DELETE',
                    undefined,
                    403,
                    origenInvalido
                );
            }

            comprobarPredeterminados(
                await consultarIdentidad(rtA)
            );

            t.diagnostic('07 — Origen no autorizado rechazado.');


            /* 08 - VALIDACION DE COLORES */

            for (const datos of [
                {},
                [],
                { color_principal: '#FFF' },
                { color_principal: '#ZZZZZZ' },
                { color_principal: 123 },
                { color_principal: true },
                { color_principal: '#12345678' },
                { color_principal: 'red' },
                { color_inexistente: '#FFFFFF' },
                { logo_mime: 'image/png' },
                { torneo_id: torneoB }
            ]) {
                await operar(
                    `${rtA}/colores`,
                    'PATCH',
                    datos,
                    400
                );
            }

            comprobarPredeterminados(
                await consultarIdentidad(rtA)
            );

            t.diagnostic('08 — Configuraciones cromáticas inválidas rechazadas.');


            /* 09 - HERENCIA CROMATICA */

            const coloresTorneo = {
                color_principal: '#1644A3',
                color_secundario: '#DDDDDD',
                color_acento: '#F5C542',
                color_fondo: '#111111',
                color_texto: '#EEEEEE'
            };

            const identidadTorneo = await cambiarColores(
                rtA,
                {
                    ...coloresTorneo,
                    color_principal: ' #1644a3 '
                }
            );

            assert.deepEqual(
                identidadTorneo.propia.colores,
                coloresTorneo
            );

            await cambiarColores(reA, {
                color_principal: '#008800',
                color_acento: '#22C55E'
            });

            await cambiarColores(rcA, {
                color_principal: '#B91C1C',
                color_fondo: '#222222'
            });

            let identidad = await consultarIdentidad(rcA);

            comprobarColor(
                identidad, 'color_principal', '#B91C1C', 'categoria'
            );

            comprobarColor(
                identidad, 'color_secundario', '#DDDDDD', 'torneo'
            );

            comprobarColor(
                identidad, 'color_acento', '#22C55E', 'edicion'
            );

            comprobarColor(
                identidad, 'color_fondo', '#222222', 'categoria'
            );

            comprobarColor(
                identidad, 'color_texto', '#EEEEEE', 'torneo'
            );

            assert.deepEqual(
                identidad.heredada.colores.color_principal,
                {
                    valor: '#008800',
                    origen: 'edicion'
                }
            );

            comprobarPredeterminados(
                await consultarIdentidad(rcB)
            );

            t.diagnostic('09 — Herencia independiente de los cinco colores.');


            /* 10 - RESTABLECIMIENTO INDIVIDUAL */

            identidad = await cambiarColores(rcA, {
                color_principal: null
            });

            comprobarColor(
                identidad, 'color_principal', '#008800', 'edicion'
            );

            assert.equal(
                identidad.propia.colores.color_principal,
                null
            );

            assert.equal(
                identidad.propia.colores.color_fondo,
                '#222222'
            );

            await cambiarColores(reA, {
                color_principal: null
            });

            await cambiarColores(rtA, {
                color_principal: '#445566'
            });

            comprobarColor(
                await consultarIdentidad(rcA),
                'color_principal',
                '#445566',
                'torneo'
            );

            t.diagnostic('10 — Restablecimiento individual y herencia dinámica.');


            /* 11 - VALIDACION DE CONTEXTOS */

            for (const ruta of [
                '/torneos/0/identidad-visual',
                `${tA}/ediciones/abc/identidad-visual`,
                `${eA}/categorias/2147483648/identidad-visual`
            ]) {
                await operar(ruta, 'GET', undefined, 400);
            }

            const contextosAjenos = [
                `${tA}/ediciones/${edicionB}/identidad-visual`,
                `${eA}/categorias/${categoriaB}/identidad-visual`
            ];

            const logoPrueba = await crearImagen(
                'png',
                '#3333FF80'
            );

            for (const ruta of contextosAjenos) {
                await operar(ruta, 'GET', undefined, 404);

                await operar(
                    `${ruta}/colores`,
                    'PATCH',
                    { color_principal: '#FFFFFF' },
                    404
                );

                await operar(
                    `${ruta}/logo`,
                    'GET',
                    undefined,
                    404
                );

                await subirLogo(
                    ruta,
                    logoPrueba,
                    'image/png',
                    404
                );

                await operar(
                    `${ruta}/logo`,
                    'DELETE',
                    undefined,
                    404
                );

                await operar(ruta, 'DELETE', undefined, 404);
            }

            comprobarPredeterminados(
                await consultarIdentidad(rcB)
            );

            t.diagnostic('11 — Operaciones aisladas por contexto jerárquico.');


            /* 12 - CARGA DE LOGOTIPOS */

            const logoTorneo = await crearImagen(
                'png',
                '#1644A380'
            );

            const logoEdicion = await crearImagen(
                'jpeg',
                '#22C55E'
            );

            const logoCategoria = await crearImagen(
                'webp',
                '#B91C1C80'
            );

            await subirLogo(rtA, logoTorneo, 'image/png');

            await comprobarLogo(
                rcA, logoTorneo, 'image/png'
            );

            await subirLogo(reA, logoEdicion, 'image/jpeg');

            await comprobarLogo(
                rcA, logoEdicion, 'image/jpeg'
            );

            const carga = await subirLogo(
                rcA, logoCategoria, 'image/webp'
            );

            assert.equal(
                carga.identidad.propia.logo.origen,
                'categoria'
            );

            assert.equal(
                carga.identidad.propia.logo.bytes,
                logoCategoria.length
            );

            assert.equal(
                Object.hasOwn(
                    carga.identidad.propia.logo,
                    'datos'
                ),
                false
            );

            assert.equal(
                carga.identidad.propia.colores.color_fondo,
                '#222222'
            );

            await comprobarLogo(
                rcA, logoCategoria, 'image/webp', 'propio'
            );

            await comprobarLogo(
                rcA, logoCategoria, 'image/webp', 'efectivo'
            );

            await comprobarLogo(
                rcA, logoEdicion, 'image/jpeg', 'heredado'
            );

            await operar(
                `${rcB}/logo`,
                'GET',
                undefined,
                404
            );

            await operar(
                `${rcA}/logo?modo=invalido`,
                'GET',
                undefined,
                400
            );

            t.diagnostic('12 — PNG, JPEG y WEBP almacenados y heredados.');


            /* 13 - SEGURIDAD DE ARCHIVOS */

            await subirLogo(
                rcA,
                Buffer.from('archivo falso'),
                'image/png',
                415
            );

            await subirLogo(
                rcA,
                logoTorneo,
                'image/jpeg',
                415
            );

            await subirLogo(
                rcA,
                Buffer.from('<svg></svg>'),
                'image/svg+xml',
                415
            );

            await subirLogo(
                rcA,
                Buffer.alloc(2097153),
                'image/png',
                413
            );

            await subirLogo(
                rcA,
                Buffer.alloc(0),
                'image/png',
                400
            );

            await subirLogo(
                rcA,
                logoTorneo,
                'image/png',
                415,
                { codificacion: 'gzip' }
            );

            await subirLogo(
                rcA,
                Buffer.from([
                    0x89, 0x50, 0x4E, 0x47,
                    0x0D, 0x0A, 0x1A, 0x0A
                ]),
                'image/png',
                400
            );

            const imagenExcesiva = await sharp({
                create: {
                    width: 4097,
                    height: 8,
                    channels: 3,
                    background: '#3333FF'
                }
            }).png().toBuffer();

            await subirLogo(
                rcA,
                imagenExcesiva,
                'image/png',
                400
            );

            await comprobarLogo(
                rcA, logoCategoria, 'image/webp'
            );

            t.diagnostic('13 — Archivos inválidos rechazados sin alterar el logo existente.');


            /* 14 - SUSTITUCION Y PERSISTENCIA REAL */

            const nuevoLogo = await crearImagen(
                'png',
                '#AA33CC80'
            );

            await subirLogo(rcA, nuevoLogo, 'image/png');

            await cambiarColores(rcA, {
                color_texto: '#F0F0F0'
            });

            await comprobarLogo(
                rcA, nuevoLogo, 'image/png'
            );

            const [registros] = await pool.execute(`
                SELECT
                    color_principal,
                    color_fondo,
                    color_texto,
                    logo_datos,
                    logo_mime,
                    fecha_creacion,
                    fecha_actualizacion
                FROM identidad_visual_categorias
                WHERE categoria_id = ?
            `, [categoriaA]);

            assert.equal(registros.length, 1);

            const registro = registros[0];

            assert.equal(registro.color_principal, null);
            assert.equal(registro.color_fondo, '#222222');
            assert.equal(registro.color_texto, '#F0F0F0');
            assert.equal(registro.logo_mime, 'image/png');

            assert.deepEqual(registro.logo_datos, nuevoLogo);

            assert.ok(registro.fecha_creacion);
            assert.ok(registro.fecha_actualizacion);

            assert.ok(
                new Date(registro.fecha_actualizacion) >=
                new Date(registro.fecha_creacion)
            );

            await assert.rejects(
                () => pool.execute(`
                    UPDATE identidad_visual_categorias
                    SET logo_mime = NULL
                    WHERE categoria_id = ?
                `, [categoriaA]),
                error =>
                    error.code === 'ER_CHECK_CONSTRAINT_VIOLATED'
            );

            await assert.rejects(
                () => pool.execute(`
                    UPDATE identidad_visual_categorias
                    SET logo_datos = ?
                    WHERE categoria_id = ?
                `, [Buffer.alloc(2097153), categoriaA]),
                error =>
                    error.code === 'ER_CHECK_CONSTRAINT_VIOLATED'
            );

            await comprobarLogo(
                rcA, nuevoLogo, 'image/png'
            );

            t.diagnostic('14 — Sustitución, persistencia binaria y restricciones MySQL.');


            /* 15 - ELIMINACION DE LOGO Y HERENCIA */

            await operar(`${rcA}/logo`, 'DELETE');

            identidad = await consultarIdentidad(rcA);

            assert.equal(identidad.propia.logo, null);
            assert.equal(identidad.efectiva.logo.origen, 'edicion');

            assert.equal(
                identidad.propia.colores.color_texto,
                '#F0F0F0'
            );

            await comprobarLogo(
                rcA, logoEdicion, 'image/jpeg'
            );

            await operar(
                `${rcA}/logo?modo=propio`,
                'GET',
                undefined,
                404
            );

            await operar(`${rcA}/logo`, 'DELETE');
            await operar(`${reA}/logo`, 'DELETE');

            await comprobarLogo(
                rcA, logoTorneo, 'image/png'
            );

            t.diagnostic('15 — Eliminación idempotente y recuperación de logos heredados.');


            /* 16 - RESTABLECIMIENTO COMPLETO */

            await operar(rcA, 'DELETE');

            await comprobarAusenciaRegistro(
                'identidad_visual_categorias',
                'categoria_id',
                categoriaA
            );

            identidad = await consultarIdentidad(rcA);

            comprobarColor(
                identidad, 'color_acento', '#22C55E', 'edicion'
            );

            comprobarColor(
                identidad, 'color_fondo', '#111111', 'torneo'
            );

            assert.equal(
                identidad.efectiva.logo.origen,
                'torneo'
            );

            await operar(rcA, 'DELETE');

            await operar(cA);

            await cambiarColores(rcA, {
                color_principal: '#AA0000'
            });

            await operar(rtA, 'DELETE');

            comprobarColor(
                await consultarIdentidad(rcA),
                'color_principal',
                '#AA0000',
                'categoria'
            );

            comprobarColor(
                await consultarIdentidad(rcA),
                'color_acento',
                '#22C55E',
                'edicion'
            );

            comprobarPredeterminados(
                await consultarIdentidad(rtA)
            );

            t.diagnostic('16 — Restablecimiento sin afectar entidades ni personalizaciones inferiores.');


            /* 17 - ESTADOS DEPORTIVOS */

            await operar(`${eA}/estado`, 'PATCH', {
                estado: 'EN_CURSO'
            });

            await operar(`${eA}/estado`, 'PATCH', {
                estado: 'FINALIZADA'
            });

            await operar(`${cA}/estado`, 'PATCH', {
                estado: 'ARCHIVADA'
            });

            await operar(`${tA}/estado`, 'PATCH', {
                estado: 'ARCHIVADO'
            });

            await cambiarColores(rtA, {
                color_principal: '#112233'
            });

            await cambiarColores(reA, {
                color_acento: '#334455'
            });

            await cambiarColores(rcA, {
                color_texto: '#EEEEEE'
            });

            await subirLogo(rcA, nuevoLogo, 'image/png');

            identidad = await consultarIdentidad(rcA);

            assert.equal(
                identidad.contexto.torneo_estado,
                'ARCHIVADO'
            );

            assert.equal(
                identidad.contexto.edicion_estado,
                'FINALIZADA'
            );

            assert.equal(
                identidad.contexto.categoria_estado,
                'ARCHIVADA'
            );

            await comprobarLogo(
                rcA, nuevoLogo, 'image/png'
            );

            t.diagnostic('17 — Personalización permitida sin modificar estados deportivos.');


            /* 18 - INTEGRIDAD Y CASCADAS */

            await operar(tA, 'DELETE', undefined, 409);
            await operar(eA, 'DELETE', undefined, 409);

            await subirLogo(rtA, logoTorneo, 'image/png');
            await subirLogo(reA, logoEdicion, 'image/jpeg');

            await operar(cA, 'DELETE');

            await comprobarAusenciaRegistro(
                'identidad_visual_categorias',
                'categoria_id',
                categoriaA
            );

            await operar(rcA, 'GET', undefined, 404);

            await comprobarLogo(
                reA, logoEdicion, 'image/jpeg'
            );

            await operar(eA, 'DELETE');

            await comprobarAusenciaRegistro(
                'identidad_visual_ediciones',
                'edicion_id',
                edicionA
            );

            await comprobarLogo(
                rtA, logoTorneo, 'image/png'
            );

            await operar(tA, 'DELETE');

            await comprobarAusenciaRegistro(
                'identidad_visual_torneos',
                'torneo_id',
                torneoA
            );

            await operar(rtA, 'GET', undefined, 404);

            comprobarPredeterminados(
                await consultarIdentidad(rcB)
            );

            t.diagnostic('18 — CASCADE visual y RESTRICT deportivo verificados.');


            /* 19 - CIERRE DE SESION */

            await operar('/auth/logout', 'POST');

            const accesoPosterior = await solicitud(
                rcB,
                { cookie }
            );

            assert.equal(accesoPosterior.status, 401);

            cookie = null;

            t.diagnostic('19 — Sesión invalidada correctamente.');


        } finally {

            try {

                /* CIERRE DE SESION ANTE ERRORES */

                if (cookie && sesionVerificada) {
                    try {
                        const logout = await solicitud(
                            '/auth/logout',
                            { metodo: 'POST', cookie }
                        );

                        if (logout.status !== 200) {
                            t.diagnostic(
                                'Advertencia: cierre de sesión no confirmado.'
                            );
                        }
                    } catch {
                        t.diagnostic(
                            'Advertencia: no se pudo cerrar la sesión.'
                        );
                    }
                }


                /* LIMPIEZA EXCLUSIVA DE DATOS FICTICIOS */

                if (baseVerificada && sesionVerificada) {

                    const conexion = await pool.getConnection();

                    try {
                        const [bases] = await conexion.query(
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
                        `, [nombreTorneoA, nombreTorneoB]);

                        await conexion.execute(`
                            DELETE e
                            FROM ediciones AS e
                            INNER JOIN torneos AS t
                                ON t.id = e.torneo_id
                            WHERE t.nombre IN (?, ?)
                        `, [nombreTorneoA, nombreTorneoB]);

                        await conexion.execute(`
                            DELETE FROM torneos
                            WHERE nombre IN (?, ?)
                        `, [nombreTorneoA, nombreTorneoB]);

                        await conexion.commit();

                        const [restantes] =
                            await conexion.execute(`
                                SELECT COUNT(*) AS total
                                FROM torneos
                                WHERE nombre IN (?, ?)
                            `, [
                                nombreTorneoA,
                                nombreTorneoB
                            ]);

                        assert.equal(
                            Number(restantes[0].total),
                            0
                        );

                        t.diagnostic(
                            'LIMPIEZA — Registros ficticios eliminados correctamente.'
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