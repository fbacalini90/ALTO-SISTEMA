import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    LIMITES_FIXTURE_EXCEL,
    CONFIGURACION_FIXTURE_EXCEL,
    FixtureExcelError,
    validarArchivoFixture,
    validarEncabezadosFixture,
    transformarFilasFixture,
    leerArchivoFixture,
    construirPlantillaFixture
} from '../src/utils/fixtureExcel.js';

const encabezados = ['JORNADA', 'LOCAL', 'VISITANTE'];

function archivo(datos = {}) {
    return {
        name: 'fixture.xlsx',
        size: 1024,
        arrayBuffer: async () => new ArrayBuffer(0),
        ...datos
    };
}

function transformar(...filas) {
    return transformarFilasFixture([encabezados, ...filas]);
}

function errorEsperado(mensaje) {
    return error => {
        assert.ok(error instanceof FixtureExcelError);
        assert.equal(error.name, 'FixtureExcelError');
        assert.match(error.message, mensaje);
        return true;
    };
}


/* ==================================================
   01 - CONFIGURACION
   ================================================== */

test('Configuración de importación y límites de HU-011', () => {
    assert.deepEqual(LIMITES_FIXTURE_EXCEL, {
        FILAS: 2000,
        TAMANO_BYTES: 2 * 1024 * 1024,
        NUMERO_JORNADA: 2147483647,
        NOMBRE_EQUIPO: 100
    });

    assert.equal(CONFIGURACION_FIXTURE_EXCEL.EXTENSION, '.xlsx');
    assert.equal(CONFIGURACION_FIXTURE_EXCEL.HOJA, 'FIXTURE');
    assert.equal(CONFIGURACION_FIXTURE_EXCEL.ARCHIVO_PLANTILLA, 'PLANTILLA_FIXTURE.xlsx');

    assert.equal(
        CONFIGURACION_FIXTURE_EXCEL.MIME,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );

    assert.deepEqual(CONFIGURACION_FIXTURE_EXCEL.ENCABEZADOS, encabezados);

    assert.ok(Object.isFrozen(LIMITES_FIXTURE_EXCEL));
    assert.ok(Object.isFrozen(CONFIGURACION_FIXTURE_EXCEL));
    assert.ok(Object.isFrozen(CONFIGURACION_FIXTURE_EXCEL.ENCABEZADOS));
});


/* ==================================================
   02 - VALIDACION DEL ARCHIVO
   ================================================== */

for (const nombre of [
    'fixture.xlsx',
    'FIXTURE.XLSX',
    'Fixture.Xlsx'
]) {
    test(`Admite extensión válida: ${nombre}`, () => {
        assert.equal(
            validarArchivoFixture(archivo({ name: nombre })),
            true
        );
    });
}


for (const [nombre, valor] of [
    ['ausente', undefined],
    ['nulo', null],
    ['objeto vacío', {}],
    ['nombre no textual', archivo({ name: 123 })],
    ['tamaño textual', archivo({ size: '1024' })],
    ['tamaño NaN', archivo({ size: NaN })],
    ['tamaño infinito', archivo({ size: Infinity })],
    ['sin método de lectura', archivo({ arrayBuffer: null })]
]) {
    test(`Rechaza archivo inválido: ${nombre}`, () => {
        assert.throws(
            () => validarArchivoFixture(valor),
            errorEsperado(/seleccionar un archivo Excel/)
        );
    });
}


for (const nombre of [
    'fixture.xls',
    'fixture.csv',
    'fixture.xlsx.exe',
    'fixture'
]) {
    test(`Rechaza extensión: ${nombre}`, () => {
        assert.throws(
            () => validarArchivoFixture(archivo({ name: nombre })),
            errorEsperado(/extensión \.xlsx/)
        );
    });
}


for (const size of [0, -1]) {
    test(`Rechaza tamaño no positivo: ${size}`, () => {
        assert.throws(
            () => validarArchivoFixture(archivo({ size })),
            errorEsperado(/archivo seleccionado está vacío/)
        );
    });
}


test('Acepta exactamente 2 MiB', () => {
    assert.equal(
        validarArchivoFixture(archivo({ size: 2097152 })),
        true
    );
});


test('Rechaza un byte por encima del límite', () => {
    assert.throws(
        () => validarArchivoFixture(archivo({ size: 2097153 })),
        errorEsperado(/no puede superar los 2 MB/)
    );
});


test('La lectura rechaza archivos inválidos antes de cargar la biblioteca', async () => {
    await assert.rejects(
        () => leerArchivoFixture(archivo({ name: 'fixture.csv' })),
        errorEsperado(/extensión \.xlsx/)
    );
});


/* ==================================================
   03 - ENCABEZADOS
   ================================================== */

test('Acepta encabezados exactos, normalizados y columnas vacías', () => {
    assert.equal(
        validarEncabezadosFixture(encabezados),
        true
    );

    assert.equal(
        validarEncabezadosFixture([' jornada ', 'local', 'Visitante']),
        true
    );

    assert.equal(
        validarEncabezadosFixture([...encabezados, null, undefined, '  ']),
        true
    );
});


for (const valor of [
    undefined,
    null,
    [],
    'JORNADA,LOCAL,VISITANTE'
]) {
    test(`Rechaza encabezado ausente: ${JSON.stringify(valor)}`, () => {
        assert.throws(
            () => validarEncabezadosFixture(valor),
            errorEsperado(/no contiene los encabezados/)
        );
    });
}


for (const valor of [
    ['LOCAL', 'JORNADA', 'VISITANTE'],
    ['JORNADA', 'LOCAL'],
    ['JORNADA', 'LOCAL', 'RIVAL'],
    ['JORNADA', 1, 'VISITANTE'],
    ['', 'LOCAL', 'VISITANTE']
]) {
    test(`Rechaza encabezado incorrecto: ${JSON.stringify(valor)}`, () => {
        assert.throws(
            () => validarEncabezadosFixture(valor),
            errorEsperado(/en ese orden/)
        );
    });
}


for (const valor of ['FECHA', 0, false]) {
    test(`Rechaza encabezado adicional: ${String(valor)}`, () => {
        assert.throws(
            () => validarEncabezadosFixture([...encabezados, valor]),
            errorEsperado(/columnas adicionales/)
        );
    });
}


/* ==================================================
   04 - TRANSFORMACION DE FILAS
   ================================================== */

test('Normaliza nombres, espacios y Unicode sin alterar la localía', () => {
    assert.deepEqual(
        transformar([
            1,
            '  atle\u0301tico   unión ',
            ' los pibes '
        ]),
        [
            {
                fila: 2,
                jornada: 1,
                local: 'ATLÉTICO UNIÓN',
                visitante: 'LOS PIBES'
            }
        ]
    );
});


test('Conserva el orden y la numeración de filas al omitir filas vacías', () => {
    assert.deepEqual(
        transformar(
            [],
            [null, ' ', undefined],
            [' 2 ', 'A', 'B'],
            [],
            [3, 'B', 'A', null, ' ']
        ),
        [
            {
                fila: 4,
                jornada: '2',
                local: 'A',
                visitante: 'B'
            },
            {
                fila: 6,
                jornada: 3,
                local: 'B',
                visitante: 'A'
            }
        ]
    );
});


test('Conserva filas incompletas para validación del backend', () => {
    assert.deepEqual(
        transformar(
            [1],
            [null, 'A'],
            [null, null, 'B']
        ),
        [
            {
                fila: 2,
                jornada: 1,
                local: null,
                visitante: null
            },
            {
                fila: 3,
                jornada: null,
                local: 'A',
                visitante: null
            },
            {
                fila: 4,
                jornada: null,
                local: null,
                visitante: 'B'
            }
        ]
    );
});


for (const [nombre, valor] of [
    ['booleano', true],
    ['fecha', new Date('2027-01-01T00:00:00Z')],
    ['NaN', NaN],
    ['infinito', Infinity],
    ['objeto', {}],
    ['vacío', ' ']
]) {
    test(`Normaliza jornada incompatible a null: ${nombre}`, () => {
        assert.equal(
            transformar([valor, 'A', 'B'])[0].jornada,
            null
        );
    });
}


for (const valor of [
    0,
    -1,
    1.5,
    '1e2',
    2147483648
]) {
    test(`Delega validación deportiva de jornada: ${valor}`, () => {
        assert.equal(
            transformar([valor, 'A', 'B'])[0].jornada,
            valor
        );
    });
}


test('No inventa nombres para celdas numéricas o booleanas', () => {
    assert.deepEqual(
        transformar([1, 123, false])[0],
        {
            fila: 2,
            jornada: 1,
            local: null,
            visitante: null
        }
    );
});


test('Delega longitud de nombres, duplicados y autoenfrentamientos al backend', () => {
    const largo = 'A'.repeat(101);

    const filas = transformar(
        [1, largo, 'B'],
        [1, 'B', 'B'],
        [1, largo, 'B']
    );

    assert.equal(filas.length, 3);
    assert.equal(filas[0].local, largo);
    assert.equal(filas[1].local, filas[1].visitante);
    assert.equal(filas[2].local, largo);
});


for (const valor of [null, {}, 'texto']) {
    test(`Rechaza estructura de fila: ${JSON.stringify(valor)}`, () => {
        assert.throws(
            () => transformar([], valor),
            errorEsperado(/fila 3 es inválida/)
        );
    });
}


for (const valor of ['FECHA', 0, false]) {
    test(`Rechaza datos fuera de las tres columnas: ${String(valor)}`, () => {
        assert.throws(
            () => transformar([1, 'A', 'B', valor]),
            errorEsperado(/fila 2 contiene datos fuera/)
        );
    });
}


for (const valor of [null, undefined, [], {}]) {
    test(`Rechaza hoja vacía o inválida: ${JSON.stringify(valor)}`, () => {
        assert.throws(
            () => transformarFilasFixture(valor),
            errorEsperado(/hoja FIXTURE está vacía/)
        );
    });
}


test('Rechaza plantilla sin partidos, incluso con filas vacías', () => {
    assert.throws(
        () => transformar(),
        errorEsperado(/no contiene partidos/)
    );

    assert.throws(
        () => transformar([], [null, ' ', null]),
        errorEsperado(/no contiene partidos/)
    );
});


test('Acepta 2000 partidos sin contar filas vacías', () => {
    const datos = Array.from(
        { length: 2000 },
        (_, i) => [i + 1, 'A', 'B']
    );

    datos.splice(1, 0, []);

    const filas = transformar(...datos);

    assert.equal(filas.length, 2000);
    assert.equal(filas.at(-1).fila, 2002);
});


test('Rechaza 2001 partidos', () => {
    const datos = Array.from(
        { length: 2001 },
        (_, i) => [i + 1, 'A', 'B']
    );

    assert.throws(
        () => transformar(...datos),
        errorEsperado(/más de 2000 partidos/)
    );
});


test('No modifica la matriz original de Excel', () => {
    const datos = [
        encabezados,
        [' 1 ', ' a ', ' b '],
        []
    ];

    const antes = structuredClone(datos);

    transformarFilasFixture(datos);

    assert.deepEqual(datos, antes);
});


/* ==================================================
   05 - PLANTILLA
   ================================================== */

test('Construye únicamente los tres encabezados con identidad visual', () => {
    assert.deepEqual(
        construirPlantillaFixture(),
        [
            encabezados.map(value => ({
                value,
                fontWeight: 'bold',
                fontSize: 12,
                textColor: '#FFFFFF',
                backgroundColor: '#3333FF',
                align: 'center',
                alignVertical: 'center',
                height: 28
            }))
        ]
    );
});


test('Cada plantilla es independiente y no modifica los encabezados constantes', () => {
    const plantilla = construirPlantillaFixture();

    plantilla[0][0].value = 'OTRO';

    plantilla.push([]);

    assert.equal(
        construirPlantillaFixture().length,
        1
    );

    assert.equal(
        construirPlantillaFixture()[0][0].value,
        'JORNADA'
    );

    assert.deepEqual(
        CONFIGURACION_FIXTURE_EXCEL.ENCABEZADOS,
        encabezados
    );
});