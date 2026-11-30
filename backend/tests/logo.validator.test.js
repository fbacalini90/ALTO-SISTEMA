'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');

const {
    LogoValidationError,
    LIMITES_LOGO,
    validarLogo
} = require('../src/utils/logo.validator');


/* GENERADOR DE IMAGENES DE PRUEBA */

async function crearImagen(
    formato = 'png',
    ancho = 64,
    alto = 32
) {
    return sharp({
        create: {
            width: ancho,
            height: alto,
            channels: 4,
            background: {
                r: 51,
                g: 51,
                b: 255,
                alpha: 0.5
            }
        }
    })
        .toFormat(formato)
        .toBuffer();
}


/* COMPROBACION DE ERRORES */

async function comprobarRechazo(datos, mime, status) {
    await assert.rejects(
        () => validarLogo(datos, mime),
        error => {
            assert.ok(error instanceof LogoValidationError);
            assert.equal(error.status, status);
            return true;
        }
    );
}


/* FORMATOS VALIDOS */

for (const [formato, mime] of [
    ['png', 'image/png'],
    ['jpeg', 'image/jpeg'],
    ['webp', 'image/webp']
]) {
    test(`LOGO - acepta imagen ${formato.toUpperCase()}`, async () => {
        const datos = await crearImagen(formato);

        const resultado = await validarLogo(datos, mime);

        assert.equal(resultado.formato, formato);
        assert.equal(resultado.mime, mime);
        assert.equal(resultado.ancho, 64);
        assert.equal(resultado.alto, 32);
        assert.equal(resultado.bytes, datos.length);
        assert.deepEqual(resultado.datos, datos);
    });
}


/* NORMALIZACION MIME */

test('LOGO - normaliza el tipo MIME', async () => {
    const datos = await crearImagen();

    const resultado = await validarLogo(
        datos,
        ' IMAGE/PNG '
    );

    assert.equal(resultado.mime, 'image/png');
});


/* TRANSPARENCIA */

test('LOGO - conserva la transparencia original', async () => {
    const datos = await crearImagen();

    const resultado = await validarLogo(
        datos,
        'image/png'
    );

    const metadata = await sharp(
        resultado.datos
    ).metadata();

    assert.equal(metadata.hasAlpha, true);
    assert.deepEqual(resultado.datos, datos);
});


/* TIPOS DE DATOS INVALIDOS */

test('LOGO - rechaza datos que no son Buffer', async () => {
    await comprobarRechazo(
        'archivo falso',
        'image/png',
        400
    );
});

test('LOGO - rechaza archivo nulo', async () => {
    await comprobarRechazo(
        null,
        'image/png',
        400
    );
});

test('LOGO - rechaza archivo vacío', async () => {
    await comprobarRechazo(
        Buffer.alloc(0),
        'image/png',
        400
    );
});


/* LIMITE BINARIO */

test('LOGO - rechaza archivos superiores a 2 MiB', async () => {
    await comprobarRechazo(
        Buffer.alloc(LIMITES_LOGO.BYTES + 1),
        'image/png',
        413
    );
});


/* TIPOS MIME INVALIDOS */

test('LOGO - rechaza MIME ausente', async () => {
    await comprobarRechazo(
        await crearImagen(),
        undefined,
        415
    );
});

test('LOGO - rechaza MIME genérico', async () => {
    await comprobarRechazo(
        await crearImagen(),
        'application/octet-stream',
        415
    );
});

test('LOGO - rechaza MIME incompatible con el contenido', async () => {
    await comprobarRechazo(
        await crearImagen('png'),
        'image/jpeg',
        415
    );
});


/* FORMATOS NO ADMITIDOS */

test('LOGO - rechaza SVG', async () => {
    const datos = Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"></svg>'
    );

    await comprobarRechazo(
        datos,
        'image/svg+xml',
        415
    );
});

test('LOGO - rechaza GIF', async () => {
    const datos = await crearImagen('gif');

    await comprobarRechazo(
        datos,
        'image/gif',
        415
    );
});


/* CONTENIDO FALSO */

test('LOGO - rechaza texto presentado como PNG', async () => {
    await comprobarRechazo(
        Buffer.from('Esto no es una imagen'),
        'image/png',
        415
    );
});

test('LOGO - rechaza SVG presentado como PNG', async () => {
    await comprobarRechazo(
        Buffer.from('<svg></svg>'),
        'image/png',
        415
    );
});

test('LOGO - rechaza PNG con firma válida y contenido inválido', async () => {
    const datos = Buffer.from([
        0x89, 0x50, 0x4E, 0x47,
        0x0D, 0x0A, 0x1A, 0x0A
    ]);

    await comprobarRechazo(
        datos,
        'image/png',
        400
    );
});

test('LOGO - rechaza JPEG con firma válida y contenido inválido', async () => {
    const datos = Buffer.from([
        0xFF, 0xD8, 0xFF
    ]);

    await comprobarRechazo(
        datos,
        'image/jpeg',
        400
    );
});


/* LIMITES DE DIMENSIONES */

test('LOGO - rechaza ancho superior al permitido', async () => {
    const datos = await crearImagen(
        'png',
        LIMITES_LOGO.ANCHO + 1,
        16
    );

    await comprobarRechazo(
        datos,
        'image/png',
        400
    );
});

test('LOGO - rechaza alto superior al permitido', async () => {
    const datos = await crearImagen(
        'png',
        16,
        LIMITES_LOGO.ALTO + 1
    );

    await comprobarRechazo(
        datos,
        'image/png',
        400
    );
});

test('LOGO - acepta ancho máximo permitido', async () => {
    const datos = await crearImagen(
        'png',
        LIMITES_LOGO.ANCHO,
        16
    );

    const resultado = await validarLogo(
        datos,
        'image/png'
    );

    assert.equal(
        resultado.ancho,
        LIMITES_LOGO.ANCHO
    );
});

test('LOGO - acepta alto máximo permitido', async () => {
    const datos = await crearImagen(
        'png',
        16,
        LIMITES_LOGO.ALTO
    );

    const resultado = await validarLogo(
        datos,
        'image/png'
    );

    assert.equal(
        resultado.alto,
        LIMITES_LOGO.ALTO
    );
});