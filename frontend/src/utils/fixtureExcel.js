/* ==================================================
   ALTO-SISTEMA
   UTILIDADES DE IMPORTACION DE FIXTURE EXCEL
   HU-011
   ================================================== */


/* ==================================================
   CONSTANTES
   ================================================== */

export const LIMITES_FIXTURE_EXCEL = Object.freeze({
    FILAS: 2000,
    TAMANO_BYTES: 2 * 1024 * 1024,
    NUMERO_JORNADA: 2147483647,
    NOMBRE_EQUIPO: 100
});


export const CONFIGURACION_FIXTURE_EXCEL = Object.freeze({
    EXTENSION: '.xlsx',

    MIME:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',

    HOJA: 'FIXTURE',

    ARCHIVO_PLANTILLA:
        'PLANTILLA_FIXTURE.xlsx',

    ENCABEZADOS: Object.freeze([
        'JORNADA',
        'LOCAL',
        'VISITANTE'
    ])
});


/* ==================================================
   ERROR DE IMPORTACION EXCEL
   ================================================== */

export class FixtureExcelError extends Error {
    constructor(mensaje) {
        super(mensaje);

        this.name = 'FixtureExcelError';
    }
}


/* ==================================================
   VALIDAR ARCHIVO
   ================================================== */

export function validarArchivoFixture(archivo) {
    if (
        !archivo ||
        typeof archivo.name !== 'string' ||
        typeof archivo.size !== 'number' ||
        !Number.isFinite(archivo.size) ||
        typeof archivo.arrayBuffer !== 'function'
    ) {
        throw new FixtureExcelError(
            'Debés seleccionar un archivo Excel.'
        );
    }

    if (
        !archivo.name
            .toLowerCase()
            .endsWith(
                CONFIGURACION_FIXTURE_EXCEL.EXTENSION
            )
    ) {
        throw new FixtureExcelError(
            'Solo se admiten archivos Excel con extensión .xlsx.'
        );
    }

    if (archivo.size <= 0) {
        throw new FixtureExcelError(
            'El archivo seleccionado está vacío.'
        );
    }

    if (
        archivo.size >
        LIMITES_FIXTURE_EXCEL.TAMANO_BYTES
    ) {
        throw new FixtureExcelError(
            'El archivo Excel no puede superar los 2 MB.'
        );
    }

    return true;
}


/* ==================================================
   NORMALIZAR ENCABEZADO
   ================================================== */

function normalizarEncabezado(valor) {
    if (typeof valor !== 'string') {
        return '';
    }

    return valor
        .normalize('NFC')
        .trim()
        .toUpperCase();
}


/* ==================================================
   DETECTAR CELDA VACIA
   ================================================== */

function esCeldaVacia(valor) {
    return (
        valor === null ||
        valor === undefined ||

        (
            typeof valor === 'string' &&
            valor.trim() === ''
        )
    );
}


/* ==================================================
   DETECTAR FILA VACIA
   ================================================== */

function esFilaVacia(fila) {
    return fila.every(
        esCeldaVacia
    );
}


/* ==================================================
   VALIDAR ENCABEZADOS
   ================================================== */

export function validarEncabezadosFixture(fila) {
    if (
        !Array.isArray(fila) ||
        fila.length === 0
    ) {
        throw new FixtureExcelError(
            'El archivo no contiene los encabezados requeridos.'
        );
    }

    const encabezadosEsperados =
        CONFIGURACION_FIXTURE_EXCEL.ENCABEZADOS;

    for (
        let indice = 0;
        indice < encabezadosEsperados.length;
        indice++
    ) {
        const encabezado =
            normalizarEncabezado(
                fila[indice]
            );

        if (
            encabezado !==
            encabezadosEsperados[indice]
        ) {
            throw new FixtureExcelError(
                'La primera fila debe contener los encabezados JORNADA, LOCAL y VISITANTE, en ese orden.'
            );
        }
    }

    const columnasAdicionales =
        fila.slice(
            encabezadosEsperados.length
        );

    if (
        columnasAdicionales.some(
            valor => !esCeldaVacia(valor)
        )
    ) {
        throw new FixtureExcelError(
            'El archivo contiene columnas adicionales no permitidas.'
        );
    }

    return true;
}


/* ==================================================
   NORMALIZAR NUMERO DE JORNADA
   ================================================== */

function normalizarJornada(valor) {
    if (esCeldaVacia(valor)) {
        return null;
    }

    if (typeof valor === 'number') {
        return Number.isFinite(valor)

            ? valor

            : null;
    }

    if (typeof valor === 'string') {
        return valor.trim();
    }

    /*
        Las fechas, valores booleanos y otros
        tipos incompatibles se representan
        mediante null.

        El backend determinará el error
        deportivo correspondiente.
    */

    return null;
}


/* ==================================================
   NORMALIZAR NOMBRE DE EQUIPO
   ================================================== */

function normalizarNombreEquipo(valor) {
    if (typeof valor !== 'string') {
        return null;
    }

    const nombre = valor
        .normalize('NFC')
        .trim()
        .replace(/\s+/gu, ' ')
        .toUpperCase()
        .normalize('NFC');

    return nombre || null;
}


/* ==================================================
   TRANSFORMAR FILAS DE EXCEL
   ================================================== */

export function transformarFilasFixture(datos) {
    if (
        !Array.isArray(datos) ||
        datos.length === 0
    ) {
        throw new FixtureExcelError(
            'La hoja FIXTURE está vacía.'
        );
    }

    validarEncabezadosFixture(
        datos[0]
    );

    const filas = [];

    for (
        let indice = 1;
        indice < datos.length;
        indice++
    ) {
        const fila = datos[indice];

        const numeroFila = indice + 1;

        if (!Array.isArray(fila)) {
            throw new FixtureExcelError(
                `La estructura de la fila ${numeroFila} es inválida.`
            );
        }


        /* IGNORAR FILAS COMPLETAMENTE VACIAS */

        if (esFilaVacia(fila)) {
            continue;
        }


        /* VALIDAR COLUMNAS ADICIONALES */

        if (
            fila.slice(3).some(
                valor => !esCeldaVacia(valor)
            )
        ) {
            throw new FixtureExcelError(
                `La fila ${numeroFila} contiene datos fuera de las columnas permitidas.`
            );
        }


        /* INCORPORAR FILA */

        filas.push({
            fila: numeroFila,

            jornada:
                normalizarJornada(
                    fila[0]
                ),

            local:
                normalizarNombreEquipo(
                    fila[1]
                ),

            visitante:
                normalizarNombreEquipo(
                    fila[2]
                )
        });


        /* CONTROLAR LIMITE DE IMPORTACION */

        if (
            filas.length >
            LIMITES_FIXTURE_EXCEL.FILAS
        ) {
            throw new FixtureExcelError(
                `El archivo no puede contener más de ${LIMITES_FIXTURE_EXCEL.FILAS} partidos.`
            );
        }
    }


    /* VALIDAR EXISTENCIA DE PARTIDOS */

    if (filas.length === 0) {
        throw new FixtureExcelError(
            'El archivo no contiene partidos para importar.'
        );
    }

    return filas;
}


/* ==================================================
   LEER ARCHIVO EXCEL
   ================================================== */

export async function leerArchivoFixture(archivo) {
    validarArchivoFixture(archivo);

    let datos;

    try {
        /*
            Importación dinámica.

            La biblioteca se carga únicamente
            cuando se utiliza esta funcionalidad.
        */

        const {
            readSheet
        } = await import(
            'read-excel-file/browser'
        );

        datos = await readSheet(
            archivo,
            CONFIGURACION_FIXTURE_EXCEL.HOJA
        );

    } catch (error) {
        throw new FixtureExcelError(
            'No se pudo leer el archivo Excel. Verificá que sea un archivo XLSX válido y que contenga una hoja llamada FIXTURE.',
            {
                cause: error
            }
        );
    }

    const filas =
        transformarFilasFixture(datos);

    return {
        nombre_archivo:
            archivo.name,

        tamano_bytes:
            archivo.size,

        filas,

        total:
            filas.length
    };
}


/* ==================================================
   ESTILO DE ENCABEZADOS
   ================================================== */

function crearCeldaEncabezado(valor) {
    return {
        value: valor,

        fontWeight: 'bold',

        fontSize: 12,

        textColor: '#FFFFFF',

        backgroundColor: '#3333FF',

        align: 'center',

        alignVertical: 'center',

        height: 28
    };
}


/* ==================================================
   CONSTRUIR CONTENIDO DE PLANTILLA
   ================================================== */

export function construirPlantillaFixture() {
    const encabezados =
        CONFIGURACION_FIXTURE_EXCEL
            .ENCABEZADOS
            .map(
                crearCeldaEncabezado
            );

    return [
        encabezados
    ];
}


/* ==================================================
   DESCARGAR PLANTILLA EXCEL
   ================================================== */

export async function descargarPlantillaFixture() {
    try {
        /*
            La dependencia de escritura se carga
            únicamente al descargar la plantilla.
        */

        const {
            default: writeExcelFile
        } = await import(
            'write-excel-file/browser'
        );

        const datos =
            construirPlantillaFixture();

        await writeExcelFile(
            datos,

            {
                sheet:
                    CONFIGURACION_FIXTURE_EXCEL.HOJA,

                columns: [
                    {
                        width: 16
                    },
                    {
                        width: 45
                    },
                    {
                        width: 45
                    }
                ],

                stickyRowsCount: 1
            },

            {
                fontFamily: 'Calibri',
                fontSize: 11
            }

        ).toFile(
            CONFIGURACION_FIXTURE_EXCEL
                .ARCHIVO_PLANTILLA
        );

        return true;

    } catch (error) {
        throw new FixtureExcelError(
            'No se pudo generar la plantilla Excel del fixture.',
            {
                cause: error
            }
        );
    }
}