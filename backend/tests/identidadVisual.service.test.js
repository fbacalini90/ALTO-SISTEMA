'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');


/* ENTORNO SIMULADO */

const conexion = {};

const IDS = Object.freeze({
    torneoId: 1,
    edicionId: 10,
    categoriaId: 100
});

const CONTEXTO_TORNEO = {
    torneoId: 1
};

const CONTEXTO_EDICION = {
    torneoId: 1,
    edicionId: 10
};

const CONTEXTO_CATEGORIA = {
    ...IDS
};

let identidades;
let llamadas;
let errorTransaccion;


/* REPOSITORIO SIMULADO */

function registrar(operacion, nivel, id) {
    llamadas.push({
        operacion,
        nivel,
        id
    });
}

function obtenerRegistro(nivel) {
    identidades[nivel] ??= {};
    return identidades[nivel];
}

const repository = {

    async conTransaccion(operacion) {
        registrar('transaccion');

        if (errorTransaccion) {
            throw errorTransaccion;
        }

        return operacion(conexion);
    },

    async bloquearContexto(ids, conn) {
        assert.equal(conn, conexion);

        registrar('bloqueo');

        if (
            ids.torneoId !== 1 ||
            (
                ids.edicionId !== null &&
                ids.edicionId !== 10
            ) ||
            (
                ids.categoriaId !== null &&
                ids.categoriaId !== 100
            )
        ) {
            return null;
        }

        return {
            torneo_id: 1,
            torneo_nombre: 'NOCTURNO',
            torneo_estado: 'ACTIVO',

            edicion_id: ids.edicionId,
            edicion_nombre: ids.edicionId === null
                ? null
                : 'VERANO 2027',
            edicion_estado: ids.edicionId === null
                ? null
                : 'PLANIFICADA',

            categoria_id: ids.categoriaId,
            categoria_nombre: ids.categoriaId === null
                ? null
                : 'LIBRE',
            categoria_estado: ids.categoriaId === null
                ? null
                : 'ACTIVA'
        };
    },

    async obtenerIdentidades(contexto, conn) {
        assert.equal(conn, conexion);

        registrar('consulta');

        return {
            torneo: identidades.torneo,

            edicion: contexto.edicion_id === null
                ? null
                : identidades.edicion,

            categoria: contexto.categoria_id === null
                ? null
                : identidades.categoria
        };
    },

    async actualizarColores(nivel, id, colores, conn) {
        assert.equal(conn, conexion);

        registrar('colores', nivel, id);

        Object.assign(
            obtenerRegistro(nivel),
            colores
        );

        return 1;
    },

    async obtenerLogo(nivel, id, conn) {
        assert.equal(conn, conexion);

        registrar('obtenerLogo', nivel, id);

        const identidad = identidades[nivel];

        if (!identidad?.tiene_logo) {
            return null;
        }

        return {
            datos: identidad.logo_datos,
            mime: identidad.logo_mime
        };
    },

    async guardarLogo(nivel, id, datos, mime, conn) {
        assert.equal(conn, conexion);

        registrar('guardarLogo', nivel, id);

        Object.assign(obtenerRegistro(nivel), {
            tiene_logo: true,
            logo_datos: datos,
            logo_mime: mime,
            logo_bytes: datos.length
        });

        return 1;
    },

    async eliminarLogo(nivel, id, conn) {
        assert.equal(conn, conexion);

        registrar('eliminarLogo', nivel, id);

        if (!identidades[nivel]) {
            return 0;
        }

        Object.assign(identidades[nivel], {
            tiene_logo: false,
            logo_datos: null,
            logo_mime: null,
            logo_bytes: null
        });

        return 1;
    },

    async restablecerIdentidad(nivel, id, conn) {
        assert.equal(conn, conexion);

        registrar('restablecer', nivel, id);

        identidades[nivel] = null;

        return 1;
    }
};


/* INYECCION DEL REPOSITORIO SIMULADO */

const rutaRepositorio = require.resolve(
    '../src/repositories/identidadVisual.repository'
);

const cacheOriginal = require.cache[rutaRepositorio];

require.cache[rutaRepositorio] = {
    id: rutaRepositorio,
    filename: rutaRepositorio,
    loaded: true,
    exports: repository
};

const service = require(
    '../src/services/identidadVisual.service'
);

if (cacheOriginal) {
    require.cache[rutaRepositorio] = cacheOriginal;
} else {
    delete require.cache[rutaRepositorio];
}

const {
    IdentidadVisualError,
    PALETA_PREDETERMINADA
} = service;


/* REINICIO ANTES DE CADA PRUEBA */

test.beforeEach(() => {
    identidades = {
        torneo: null,
        edicion: null,
        categoria: null
    };

    llamadas = [];
    errorTransaccion = null;
});


/* FUNCIONES AUXILIARES */

async function comprobarError(operacion, status) {
    await assert.rejects(
        operacion,
        error => {
            assert.ok(
                error instanceof IdentidadVisualError
            );

            assert.equal(error.status, status);

            return true;
        }
    );
}

function configurarLogo(nivel, contenido = nivel) {
    const datos = Buffer.from(contenido);

    Object.assign(obtenerRegistro(nivel), {
        tiene_logo: true,
        logo_datos: datos,
        logo_mime: 'image/png',
        logo_bytes: datos.length
    });

    return datos;
}

async function crearImagen() {
    return sharp({
        create: {
            width: 32,
            height: 32,
            channels: 4,
            background: '#3333FF80'
        }
    })
        .png()
        .toBuffer();
}


/* PALETA PREDETERMINADA */

for (const [nivel, contexto] of [
    ['torneo', CONTEXTO_TORNEO],
    ['edicion', CONTEXTO_EDICION],
    ['categoria', CONTEXTO_CATEGORIA]
]) {
    test(`IDENTIDAD - valores predeterminados de ${nivel}`, async () => {
        const resultado = await service.obtenerIdentidad(
            contexto
        );

        assert.equal(resultado.nivel, nivel);

        for (const [campo, valor] of Object.entries(
            PALETA_PREDETERMINADA
        )) {
            assert.equal(resultado.propia.colores[campo], null);

            assert.deepEqual(
                resultado.efectiva.colores[campo],
                {
                    valor,
                    origen: 'predeterminado'
                }
            );
        }

        assert.equal(resultado.propia.logo, null);
        assert.equal(resultado.efectiva.logo, null);
        assert.equal(resultado.heredada.logo, null);
    });
}


/* HERENCIA CROMATICA */

test('IDENTIDAD - edición hereda colores del torneo', async () => {
    identidades.torneo = {
        color_principal: '#1644A3'
    };

    const resultado = await service.obtenerIdentidad(
        CONTEXTO_EDICION
    );

    assert.deepEqual(
        resultado.efectiva.colores.color_principal,
        {
            valor: '#1644A3',
            origen: 'torneo'
        }
    );
});

test('IDENTIDAD - categoría hereda colores de la edición', async () => {
    identidades.edicion = {
        color_acento: '#22C55E'
    };

    const resultado = await service.obtenerIdentidad(
        CONTEXTO_CATEGORIA
    );

    assert.deepEqual(
        resultado.efectiva.colores.color_acento,
        {
            valor: '#22C55E',
            origen: 'edicion'
        }
    );
});

test('IDENTIDAD - categoría hereda directamente del torneo', async () => {
    identidades.torneo = {
        color_fondo: '#111111'
    };

    const resultado = await service.obtenerIdentidad(
        CONTEXTO_CATEGORIA
    );

    assert.deepEqual(
        resultado.efectiva.colores.color_fondo,
        {
            valor: '#111111',
            origen: 'torneo'
        }
    );
});

test('IDENTIDAD - resuelve cada color independientemente', async () => {
    identidades.torneo = {
        color_principal: '#1644A3',
        color_secundario: '#DDDDDD'
    };

    identidades.edicion = {
        color_principal: '#008800',
        color_acento: '#FFFF00'
    };

    identidades.categoria = {
        color_principal: '#FF0000',
        color_fondo: '#111111'
    };

    const resultado = await service.obtenerIdentidad(
        CONTEXTO_CATEGORIA
    );

    assert.deepEqual(resultado.efectiva.colores, {
        color_principal: {
            valor: '#FF0000',
            origen: 'categoria'
        },
        color_secundario: {
            valor: '#DDDDDD',
            origen: 'torneo'
        },
        color_acento: {
            valor: '#FFFF00',
            origen: 'edicion'
        },
        color_fondo: {
            valor: '#111111',
            origen: 'categoria'
        },
        color_texto: {
            valor: '#F5F5F5',
            origen: 'predeterminado'
        }
    });
});

test('IDENTIDAD - informa identidad heredada aunque exista valor propio', async () => {
    identidades.edicion = {
        color_principal: '#008800'
    };

    identidades.categoria = {
        color_principal: '#FF0000'
    };

    const resultado = await service.obtenerIdentidad(
        CONTEXTO_CATEGORIA
    );

    assert.equal(
        resultado.propia.colores.color_principal,
        '#FF0000'
    );

    assert.deepEqual(
        resultado.heredada.colores.color_principal,
        {
            valor: '#008800',
            origen: 'edicion'
        }
    );
});

test('IDENTIDAD - los cambios superiores se heredan dinámicamente', async () => {
    await service.actualizarColores(
        CONTEXTO_TORNEO,
        { color_principal: '#123456' }
    );

    const resultado = await service.obtenerIdentidad(
        CONTEXTO_CATEGORIA
    );

    assert.equal(
        resultado.efectiva.colores.color_principal.valor,
        '#123456'
    );

    assert.equal(identidades.categoria, null);
});


/* ACTUALIZACION CROMATICA */

test('IDENTIDAD - normaliza HEX a mayúsculas', async () => {
    const resultado = await service.actualizarColores(
        CONTEXTO_CATEGORIA,
        { color_principal: ' #aabbcc ' }
    );

    assert.equal(
        resultado.propia.colores.color_principal,
        '#AABBCC'
    );
});

test('IDENTIDAD - conserva los colores omitidos', async () => {
    identidades.categoria = {
        color_principal: '#FF0000',
        color_acento: '#FFFF00'
    };

    await service.actualizarColores(
        CONTEXTO_CATEGORIA,
        { color_principal: '#0000FF' }
    );

    assert.equal(
        identidades.categoria.color_acento,
        '#FFFF00'
    );
});

test('IDENTIDAD - acepta los cinco campos cromáticos', async () => {
    const colores = {
        color_principal: '#111111',
        color_secundario: '#222222',
        color_acento: '#333333',
        color_fondo: '#444444',
        color_texto: '#555555'
    };

    const resultado = await service.actualizarColores(
        CONTEXTO_TORNEO,
        colores
    );

    assert.deepEqual(
        resultado.propia.colores,
        colores
    );
});

test('IDENTIDAD - NULL restablece la herencia', async () => {
    identidades.torneo = {
        color_principal: '#112233'
    };

    identidades.categoria = {
        color_principal: '#FF0000',
        color_texto: '#EEEEEE'
    };

    const resultado = await service.actualizarColores(
        CONTEXTO_CATEGORIA,
        { color_principal: null }
    );

    assert.equal(
        resultado.propia.colores.color_principal,
        null
    );

    assert.deepEqual(
        resultado.efectiva.colores.color_principal,
        {
            valor: '#112233',
            origen: 'torneo'
        }
    );

    assert.equal(
        resultado.propia.colores.color_texto,
        '#EEEEEE'
    );
});

test('IDENTIDAD - modificar colores conserva el logotipo', async () => {
    const logo = configurarLogo('categoria');

    await service.actualizarColores(
        CONTEXTO_CATEGORIA,
        { color_principal: '#123456' }
    );

    assert.deepEqual(
        identidades.categoria.logo_datos,
        logo
    );
});


/* VALIDACION CROMATICA */

const COLORES_INVALIDOS = [
    '',
    '#FFF',
    '#12345678',
    '#GGGGGG',
    '123456',
    'red',
    'rgb(10,20,30)',
    'linear-gradient(red, blue)',
    123456,
    true,
    [],
    {}
];

for (const [indice, valor] of COLORES_INVALIDOS.entries()) {
    test(`IDENTIDAD - rechaza color inválido ${indice + 1}`, async () => {
        await comprobarError(
            () => service.actualizarColores(
                CONTEXTO_TORNEO,
                { color_principal: valor }
            ),
            400
        );

        assert.equal(llamadas.length, 0);
    });
}

for (const [indice, datos] of [
    null,
    [],
    {},
    'colores',
    { color_inexistente: '#FFFFFF' },
    { logo: '#FFFFFF' },
    { torneo_id: 2 }
].entries()) {
    test(`IDENTIDAD - rechaza configuración inválida ${indice + 1}`, async () => {
        await comprobarError(
            () => service.actualizarColores(
                CONTEXTO_TORNEO,
                datos
            ),
            400
        );

        assert.equal(llamadas.length, 0);
    });
}


/* VALIDACION JERARQUICA */

for (const [indice, contexto] of [
    null,
    [],
    {},
    { torneoId: 0 },
    { torneoId: -1 },
    { torneoId: 1.5 },
    { torneoId: 'abc' },
    { torneoId: true },
    { torneoId: 2147483648 },
    { torneoId: 1, edicionId: 0 },
    { torneoId: 1, categoriaId: 100 },
    { torneoId: 1, edicionId: 10, categoriaId: -1 }
].entries()) {
    test(`IDENTIDAD - rechaza contexto inválido ${indice + 1}`, async () => {
        await comprobarError(
            () => service.obtenerIdentidad(contexto),
            400
        );

        assert.equal(llamadas.length, 0);
    });
}

test('IDENTIDAD - acepta identificadores numéricos como texto', async () => {
    const resultado = await service.obtenerIdentidad({
        torneoId: '1',
        edicionId: '10',
        categoriaId: '100'
    });

    assert.equal(resultado.nivel, 'categoria');
    assert.equal(resultado.contexto.categoria_id, 100);
});

for (const [nivel, contexto] of [
    ['torneo', { torneoId: 999 }],
    ['edicion', { torneoId: 1, edicionId: 999 }],
    ['categoria', {
        torneoId: 1,
        edicionId: 10,
        categoriaId: 999
    }]
]) {
    test(`IDENTIDAD - rechaza ${nivel} fuera del contexto`, async () => {
        await comprobarError(
            () => service.obtenerIdentidad(contexto),
            404
        );
    });
}


/* HERENCIA DE LOGOTIPOS */

test('IDENTIDAD - edición hereda el logotipo del torneo', async () => {
    configurarLogo('torneo');

    const resultado = await service.obtenerIdentidad(
        CONTEXTO_EDICION
    );

    assert.equal(resultado.propia.logo, null);
    assert.equal(resultado.efectiva.logo.origen, 'torneo');
});

test('IDENTIDAD - categoría prioriza el logotipo de la edición', async () => {
    configurarLogo('torneo');
    configurarLogo('edicion');

    const resultado = await service.obtenerIdentidad(
        CONTEXTO_CATEGORIA
    );

    assert.equal(resultado.efectiva.logo.origen, 'edicion');
});

test('IDENTIDAD - logotipo propio prevalece sobre los heredados', async () => {
    configurarLogo('torneo');
    configurarLogo('edicion');
    configurarLogo('categoria');

    const resultado = await service.obtenerIdentidad(
        CONTEXTO_CATEGORIA
    );

    assert.equal(resultado.propia.logo.origen, 'categoria');
    assert.equal(resultado.efectiva.logo.origen, 'categoria');
    assert.equal(resultado.heredada.logo.origen, 'edicion');
});

test('IDENTIDAD - los metadatos no incluyen el binario', async () => {
    configurarLogo('categoria');

    const resultado = await service.obtenerIdentidad(
        CONTEXTO_CATEGORIA
    );

    assert.equal(
        Object.hasOwn(resultado.efectiva.logo, 'datos'),
        false
    );

    assert.equal(
        llamadas.some(l => l.operacion === 'obtenerLogo'),
        false
    );
});


/* RECUPERACION BINARIA */

for (const [modo, origen] of [
    ['propio', 'categoria'],
    ['efectivo', 'categoria'],
    ['heredado', 'edicion']
]) {
    test(`IDENTIDAD - recupera logotipo en modo ${modo}`, async () => {
        configurarLogo('torneo');
        configurarLogo('edicion');
        configurarLogo('categoria');

        const resultado = await service.obtenerLogo(
            CONTEXTO_CATEGORIA,
            modo
        );

        assert.equal(resultado.origen, origen);
        assert.equal(resultado.mime, 'image/png');

        assert.deepEqual(
            resultado.datos,
            Buffer.from(origen)
        );
    });
}

test('IDENTIDAD - recupera logo efectivo del torneo', async () => {
    const datos = configurarLogo('torneo');

    const resultado = await service.obtenerLogo(
        CONTEXTO_CATEGORIA
    );

    assert.equal(resultado.origen, 'torneo');
    assert.deepEqual(resultado.datos, datos);
});

test('IDENTIDAD - devuelve 404 cuando no existe logo', async () => {
    await comprobarError(
        () => service.obtenerLogo(CONTEXTO_CATEGORIA),
        404
    );
});

test('IDENTIDAD - modo propio no devuelve logos heredados', async () => {
    configurarLogo('torneo');

    await comprobarError(
        () => service.obtenerLogo(
            CONTEXTO_CATEGORIA,
            'propio'
        ),
        404
    );
});

test('IDENTIDAD - rechaza modo de logo inválido', async () => {
    await comprobarError(
        () => service.obtenerLogo(
            CONTEXTO_TORNEO,
            'invalido'
        ),
        400
    );
});


/* ALMACENAMIENTO DE LOGOTIPOS */

for (const [nivel, contexto, id] of [
    ['torneo', CONTEXTO_TORNEO, 1],
    ['edicion', CONTEXTO_EDICION, 10],
    ['categoria', CONTEXTO_CATEGORIA, 100]
]) {
    test(`IDENTIDAD - guarda logotipo de ${nivel}`, async () => {
        const datos = await crearImagen();

        const resultado = await service.guardarLogo(
            contexto,
            datos,
            'image/png'
        );

        assert.equal(resultado.propia.logo.origen, nivel);

        assert.deepEqual(
            identidades[nivel].logo_datos,
            datos
        );

        assert.ok(llamadas.some(l =>
            l.operacion === 'guardarLogo' &&
            l.nivel === nivel &&
            l.id === id
        ));
    });
}

test('IDENTIDAD - sustituir logo conserva los colores', async () => {
    configurarLogo('categoria');

    identidades.categoria.color_principal = '#123456';

    const datos = await crearImagen();

    await service.guardarLogo(
        CONTEXTO_CATEGORIA,
        datos,
        'image/png'
    );

    assert.equal(
        identidades.categoria.color_principal,
        '#123456'
    );

    assert.deepEqual(
        identidades.categoria.logo_datos,
        datos
    );
});

test('IDENTIDAD - rechaza logo inválido antes de escribir', async () => {
    await comprobarError(
        () => service.guardarLogo(
            CONTEXTO_TORNEO,
            Buffer.from('archivo falso'),
            'image/png'
        ),
        415
    );

    assert.equal(llamadas.length, 0);
});

test('IDENTIDAD - rechaza logotipo superior a 2 MiB', async () => {
    await comprobarError(
        () => service.guardarLogo(
            CONTEXTO_TORNEO,
            Buffer.alloc(2097153),
            'image/png'
        ),
        413
    );

    assert.equal(llamadas.length, 0);
});


/* ELIMINACION DE LOGOTIPOS */

test('IDENTIDAD - eliminar logo propio recupera la herencia', async () => {
    configurarLogo('torneo');
    configurarLogo('categoria');

    identidades.categoria.color_principal = '#123456';

    const resultado = await service.eliminarLogo(
        CONTEXTO_CATEGORIA
    );

    assert.equal(resultado.propia.logo, null);
    assert.equal(resultado.efectiva.logo.origen, 'torneo');

    assert.equal(
        resultado.propia.colores.color_principal,
        '#123456'
    );

    assert.equal(identidades.torneo.tiene_logo, true);
});

test('IDENTIDAD - eliminar logo inexistente es idempotente', async () => {
    const resultado = await service.eliminarLogo(
        CONTEXTO_TORNEO
    );

    assert.equal(resultado.propia.logo, null);
    assert.equal(resultado.efectiva.logo, null);
});


/* RESTABLECIMIENTO COMPLETO */

test('IDENTIDAD - restablece únicamente la configuración propia', async () => {
    identidades.torneo = {
        color_principal: '#123456'
    };

    identidades.categoria = {
        color_principal: '#FF0000'
    };

    configurarLogo('torneo');
    configurarLogo('categoria');

    const resultado = await service.restablecerIdentidad(
        CONTEXTO_CATEGORIA
    );

    assert.equal(identidades.categoria, null);

    assert.equal(
        resultado.efectiva.colores.color_principal.valor,
        '#123456'
    );

    assert.equal(resultado.efectiva.logo.origen, 'torneo');

    assert.equal(identidades.torneo.tiene_logo, true);
});

test('IDENTIDAD - restablecimiento repetido es idempotente', async () => {
    const primero = await service.restablecerIdentidad(
        CONTEXTO_TORNEO
    );

    const segundo = await service.restablecerIdentidad(
        CONTEXTO_TORNEO
    );

    assert.deepEqual(primero, segundo);
});

test('IDENTIDAD - restablecer torneo no elimina identidades inferiores', async () => {
    identidades.torneo = {
        color_principal: '#112233'
    };

    identidades.edicion = {
        color_acento: '#FF0000'
    };

    identidades.categoria = {
        color_texto: '#EEEEEE'
    };

    await service.restablecerIdentidad(
        CONTEXTO_TORNEO
    );

    assert.equal(identidades.torneo, null);
    assert.equal(identidades.edicion.color_acento, '#FF0000');
    assert.equal(identidades.categoria.color_texto, '#EEEEEE');
});


/* ORDEN TRANSACCIONAL */

test('IDENTIDAD - bloquea contexto antes de actualizar colores', async () => {
    await service.actualizarColores(
        CONTEXTO_CATEGORIA,
        { color_principal: '#123456' }
    );

    assert.deepEqual(
        llamadas.map(l => l.operacion),
        [
            'transaccion',
            'bloqueo',
            'colores',
            'consulta'
        ]
    );
});


/* ERRORES DE BASE DE DATOS */

for (const codigo of [
    'ER_LOCK_DEADLOCK',
    'ER_LOCK_WAIT_TIMEOUT',
    'ER_NO_REFERENCED_ROW_2'
]) {
    test(`IDENTIDAD - transforma ${codigo} en conflicto 409`, async () => {
        errorTransaccion = Object.assign(
            new Error('Error simulado'),
            { code: codigo }
        );

        await comprobarError(
            () => service.obtenerIdentidad(
                CONTEXTO_CATEGORIA
            ),
            409
        );
    });
}

test('IDENTIDAD - conserva errores inesperados', async () => {
    errorTransaccion = new Error('Error inesperado');

    await assert.rejects(
        () => service.obtenerIdentidad(CONTEXTO_TORNEO),
        error => error === errorTransaccion
    );
});