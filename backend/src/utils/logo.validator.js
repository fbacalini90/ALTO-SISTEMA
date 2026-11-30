'use strict';

const sharp = require('sharp');


/* CONFIGURACION */

const LIMITES_LOGO = Object.freeze({
    BYTES: 2 * 1024 * 1024,
    ANCHO: 4096,
    ALTO: 4096,
    PIXELES: 4096 * 4096
});

const FORMATOS = Object.freeze({
    png: 'image/png',
    jpeg: 'image/jpeg',
    webp: 'image/webp'
});

const FIRMA_PNG = Buffer.from([
    0x89, 0x50, 0x4E, 0x47,
    0x0D, 0x0A, 0x1A, 0x0A
]);


/* ERRORES */

class LogoValidationError extends Error {

    constructor(mensaje, status = 400) {

        super(mensaje);

        this.name = 'LogoValidationError';
        this.status = status;
    }
}


/* VALIDACION BINARIA */

function detectarFormato(datos) {

    if (
        datos.length >= 8 &&
        datos.subarray(0, 8).equals(FIRMA_PNG)
    ) {
        return 'png';
    }

    if (
        datos.length >= 3 &&
        datos[0] === 0xFF &&
        datos[1] === 0xD8 &&
        datos[2] === 0xFF
    ) {
        return 'jpeg';
    }

    if (
        datos.length >= 12 &&
        datos.toString('ascii', 0, 4) === 'RIFF' &&
        datos.toString('ascii', 8, 12) === 'WEBP'
    ) {
        return 'webp';
    }

    return null;
}


/* DETECCION DE PNG ANIMADO */

function esPngAnimado(datos) {

    let posicion = 8;

    while (posicion + 12 <= datos.length) {

        const longitud = datos.readUInt32BE(posicion);

        const tipo = datos.toString(
            'ascii',
            posicion + 4,
            posicion + 8
        );

        const siguiente = posicion + longitud + 12;

        if (siguiente > datos.length) {
            break;
        }

        if (tipo === 'acTL') {
            return true;
        }

        if (tipo === 'IEND') {
            break;
        }

        posicion = siguiente;
    }

    return false;
}


/* VALIDACION INTEGRAL */

async function validarLogo(datos, mimeDeclarado) {

    /* TIPO DE DATO */

    if (!Buffer.isBuffer(datos)) {

        throw new LogoValidationError(
            'No se recibió un archivo válido.'
        );
    }


    /* TAMAÑO */

    if (datos.length === 0) {

        throw new LogoValidationError(
            'El archivo está vacío.'
        );
    }

    if (datos.length > LIMITES_LOGO.BYTES) {

        throw new LogoValidationError(
            'El logotipo no puede superar los 2 MiB.',
            413
        );
    }


    /* MIME DECLARADO */

    const mime = typeof mimeDeclarado === 'string'
        ? mimeDeclarado.trim().toLowerCase()
        : '';

    if (!Object.values(FORMATOS).includes(mime)) {

        throw new LogoValidationError(
            'Solo se admiten imágenes PNG, JPEG y WEBP.',
            415
        );
    }


    /* FIRMA BINARIA */

    const formatoDetectado = detectarFormato(datos);

    if (!formatoDetectado) {

        throw new LogoValidationError(
            'El archivo no posee un formato de imagen admitido.',
            415
        );
    }

    if (FORMATOS[formatoDetectado] !== mime) {

        throw new LogoValidationError(
            'El contenido del archivo no coincide con su tipo MIME.',
            415
        );
    }


    /* OPCIONES DE PROCESAMIENTO SEGURO */

    const opciones = {
        failOn: 'warning',
        limitInputPixels: LIMITES_LOGO.PIXELES,
        sequentialRead: true,
        animated: false
    };


    /* LECTURA DE METADATOS */

    let metadata;

    try {

        metadata = await sharp(
            datos,
            opciones
        ).metadata();

    } catch {

        throw new LogoValidationError(
            'La imagen está dañada, es inválida o supera los límites permitidos.'
        );
    }


    /* FORMATO REAL */

    if (metadata.format !== formatoDetectado) {

        throw new LogoValidationError(
            'El formato real de la imagen no coincide con el declarado.',
            415
        );
    }


    /* DIMENSIONES */

    const ancho = metadata.width;
    const alto = metadata.height;

    if (
        !Number.isSafeInteger(ancho) ||
        !Number.isSafeInteger(alto) ||
        ancho < 1 ||
        alto < 1
    ) {

        throw new LogoValidationError(
            'Las dimensiones de la imagen son inválidas.'
        );
    }

    if (
        ancho > LIMITES_LOGO.ANCHO ||
        alto > LIMITES_LOGO.ALTO ||
        ancho * alto > LIMITES_LOGO.PIXELES
    ) {

        throw new LogoValidationError(
            'El logotipo no puede superar los 4096 × 4096 píxeles.'
        );
    }


    /* IMAGENES ANIMADAS */

    if (
        (metadata.pages ?? 1) > 1 ||
        metadata.loop !== undefined ||
        (
            formatoDetectado === 'png' &&
            esPngAnimado(datos)
        )
    ) {

        throw new LogoValidationError(
            'El logotipo debe ser una imagen estática.'
        );
    }


    /* DECODIFICACION REAL */

    try {

        await sharp(datos, opciones)
            .toColourspace('srgb')
            .raw({ depth: 'uchar' })
            .toBuffer();

    } catch {

        throw new LogoValidationError(
            'No se pudo decodificar correctamente la imagen.'
        );
    }


    /* RESULTADO VALIDADO */

    return {
        datos,
        mime: FORMATOS[formatoDetectado],
        formato: formatoDetectado,
        bytes: datos.length,
        ancho,
        alto
    };
}


/* EXPORTACIONES */

module.exports = {
    LogoValidationError,
    LIMITES_LOGO,
    validarLogo
};