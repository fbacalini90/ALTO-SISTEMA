'use strict';

const {
    test,
    beforeEach
} = require('node:test');

const assert = require('node:assert/strict');


/* ==================================================
   REPOSITORIO SIMULADO
   ================================================== */

const conexionSimulada = Object.freeze({
    prueba: true
});

let equipos;
let inscripciones;
let llamadas;
let fallos;
let siguienteId;


/* FUNCIONES AUXILIARES */

function registrar(metodo, argumentos = []) {
    llamadas.push({
        metodo,
        argumentos
    });

    if (fallos[metodo]) {
        throw fallos[metodo];
    }
}


function cantidadLlamadas(metodo) {
    return llamadas.filter(
        llamada => llamada.metodo === metodo
    ).length;
}


function verificarConexion(conexion) {
    assert.equal(
        conexion,
        conexionSimulada,
        'La operación debe utilizar la conexión de la transacción.'
    );
}


function copiar(registro) {
    return registro
        ? { ...registro }
        : null;
}


function buscarEquipo(id) {
    return equipos.find(
        equipo => equipo.id === id
    );
}


function normalizarComparacion(valor) {
    return String(valor ?? '')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase();
}


function errorMySQL(codigo) {
    return Object.assign(
        new Error('Error simulado de MySQL'),
        {
            code: codigo
        }
    );
}


function verificarNombreDuplicado(
    nombre,
    excluirId = null
) {
    const duplicado = equipos.some(equipo =>
        equipo.id !== excluirId &&

        normalizarComparacion(equipo.nombre) ===
        normalizarComparacion(nombre)
    );

    if (duplicado) {
        throw errorMySQL(
            'ER_DUP_ENTRY'
        );
    }
}


/* IMPLEMENTACION SIMULADA */

const repositorioSimulado = {

    async ejecutarEnTransaccion(operacion) {
        registrar('ejecutarEnTransaccion');

        const equiposAnteriores =
            equipos.map(copiar);

        const inscripcionesAnteriores =
            inscripciones.map(copiar);

        try {
            const resultado =
                await operacion(
                    conexionSimulada
                );

            registrar('commit');

            return resultado;

        } catch (error) {
            equipos = equiposAnteriores;

            inscripciones =
                inscripcionesAnteriores;

            registrar('rollback');

            throw error;
        }
    },


    async listar(filtros, conexion) {
        verificarConexion(conexion);

        registrar(
            'listar',
            [filtros]
        );

        const busqueda =
            normalizarComparacion(
                filtros?.busqueda
            );

        return equipos
            .filter(equipo => {
                const coincideEstado =
                    !filtros?.estado ||
                    equipo.estado === filtros.estado;

                const coincideBusqueda =
                    !busqueda ||
                    normalizarComparacion(
                        equipo.nombre
                    ).includes(busqueda);

                return coincideEstado &&
                    coincideBusqueda;
            })
            .sort(
                (a, b) =>
                    a.nombre.localeCompare(
                        b.nombre,
                        'es'
                    ) || a.id - b.id
            )
            .map(copiar);
    },


    async obtenerIndicadores(conexion) {
        verificarConexion(conexion);

        registrar('obtenerIndicadores');

        return {
            total: equipos.length,

            activos: equipos.filter(
                equipo =>
                    equipo.estado === 'ACTIVO'
            ).length,

            archivados: equipos.filter(
                equipo =>
                    equipo.estado === 'ARCHIVADO'
            ).length
        };
    },


    async buscarPorId(id, conexion) {
        verificarConexion(conexion);

        registrar(
            'buscarPorId',
            [id]
        );

        return copiar(
            buscarEquipo(id)
        );
    },


    async buscarPorNombre(nombre, conexion) {
        verificarConexion(conexion);

        registrar(
            'buscarPorNombre',
            [nombre]
        );

        return copiar(
            equipos.find(equipo =>
                normalizarComparacion(equipo.nombre) ===
                normalizarComparacion(nombre)
            )
        );
    },


    async buscarPorIdParaActualizar(
        id,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'buscarPorIdParaActualizar',
            [id]
        );

        return copiar(
            buscarEquipo(id)
        );
    },


    async crear(datos, conexion) {
        verificarConexion(conexion);

        registrar(
            'crear',
            [datos]
        );

        verificarNombreDuplicado(
            datos.nombre
        );

        const id = siguienteId++;

        equipos.push({
            id,

            nombre: datos.nombre,

            estado: 'ACTIVO',

            fecha_creacion:
                '2026-12-02 10:00:00',

            fecha_actualizacion:
                '2026-12-02 10:00:00'
        });

        return id;
    },


    async actualizar(
        id,
        datos,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'actualizar',
            [id, datos]
        );

        const equipo = buscarEquipo(id);

        if (!equipo) {
            return 0;
        }

        verificarNombreDuplicado(
            datos.nombre,
            id
        );

        equipo.nombre = datos.nombre;

        return 1;
    },


    async actualizarEstado(
        id,
        estado,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'actualizarEstado',
            [id, estado]
        );

        const equipo = buscarEquipo(id);

        if (!equipo) {
            return 0;
        }

        equipo.estado = estado;

        return 1;
    },


    async contarInscripciones(
        equipoId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'contarInscripciones',
            [equipoId]
        );

        return inscripciones.filter(
            inscripcion =>
                inscripcion.equipo_id === equipoId
        ).length;
    },


    async eliminar(id, conexion) {
        verificarConexion(conexion);

        registrar(
            'eliminar',
            [id]
        );

        if (
            inscripciones.some(
                inscripcion =>
                    inscripcion.equipo_id === id
            )
        ) {
            throw errorMySQL(
                'ER_ROW_IS_REFERENCED_2'
            );
        }

        const indice = equipos.findIndex(
            equipo => equipo.id === id
        );

        if (indice === -1) {
            return 0;
        }

        equipos.splice(indice, 1);

        return 1;
    }
};


/* ==================================================
   INYECCION DEL REPOSITORIO
   ================================================== */

const rutaRepositorio = require.resolve(
    '../src/repositories/equipo.repository'
);

const moduloAnterior =
    require.cache[rutaRepositorio];

require.cache[rutaRepositorio] = {
    id: rutaRepositorio,
    filename: rutaRepositorio,
    loaded: true,
    exports: repositorioSimulado
};

let servicio;

try {
    servicio = require(
        '../src/services/equipo.service'
    );

} finally {
    if (moduloAnterior) {
        require.cache[rutaRepositorio] =
            moduloAnterior;

    } else {
        delete require.cache[rutaRepositorio];
    }
}


const {
    EquipoError,
    listarEquipos,
    obtenerEquipo,
    crearEquipo,
    actualizarEquipo,
    cambiarEstadoEquipo,
    eliminarEquipo
} = servicio;


/* ==================================================
   PREPARACION DE CADA PRUEBA
   ================================================== */

beforeEach(() => {
    llamadas = [];

    fallos = Object.create(null);

    siguienteId = 1000;

    equipos = [
        {
            id: 1,
            nombre: 'LOS PIBES',
            estado: 'ACTIVO'
        },
        {
            id: 2,
            nombre: 'ATLÉTICO UNIÓN',
            estado: 'ACTIVO'
        },
        {
            id: 3,
            nombre: 'EL REJUNTE',
            estado: 'ARCHIVADO'
        },
        {
            id: 4,
            nombre: 'LA BANDA',
            estado: 'ACTIVO'
        }
    ];

    inscripciones = [
        {
            id: 100,
            equipo_id: 1,
            categoria_id: 10,
            estado: 'INSCRIPTO'
        },
        {
            id: 101,
            equipo_id: 1,
            categoria_id: 20,
            estado: 'RETIRADO'
        },
        {
            id: 102,
            equipo_id: 3,
            categoria_id: 10,
            estado: 'RETIRADO'
        }
    ];
});


/* ==================================================
   FUNCIONES AUXILIARES DE PRUEBA
   ================================================== */

async function esperarError(
    operacion,
    estadoEsperado
) {
    await assert.rejects(
        async () => operacion(),

        error => {
            assert.ok(
                error instanceof EquipoError
            );

            assert.equal(
                error.status,
                estadoEsperado
            );

            assert.ok(error.message);

            return true;
        }
    );
}


function simularErrorMySQL(
    metodo,
    codigo
) {
    fallos[metodo] = errorMySQL(codigo);
}


function verificarOrden(
    metodoAnterior,
    metodoPosterior
) {
    const metodos = llamadas.map(
        llamada => llamada.metodo
    );

    assert.ok(
        metodos.includes(metodoAnterior)
    );

    assert.ok(
        metodos.includes(metodoPosterior)
    );

    assert.ok(
        metodos.indexOf(metodoAnterior) <
        metodos.indexOf(metodoPosterior),

        `${metodoAnterior} debe ejecutarse antes de ${metodoPosterior}.`
    );
}


/* ==================================================
   01 - LISTADO E INDICADORES
   ================================================== */

test('Lista todos los equipos del catálogo global', async () => {
    const resultado =
        await listarEquipos();

    assert.equal(resultado.total, 4);

    assert.equal(
        resultado.equipos.length,
        4
    );

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 4,
            activos: 3,
            archivados: 1
        }
    );
});


test('Lista los equipos por orden alfabético', async () => {
    const resultado =
        await listarEquipos();

    assert.deepEqual(
        resultado.equipos.map(
            equipo => equipo.nombre
        ),
        [
            'ATLÉTICO UNIÓN',
            'EL REJUNTE',
            'LA BANDA',
            'LOS PIBES'
        ]
    );
});


test('Devuelve indicadores en cero para un catálogo vacío', async () => {
    equipos = [];

    const resultado =
        await listarEquipos();

    assert.deepEqual(
        resultado.equipos,
        []
    );

    assert.equal(resultado.total, 0);

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 0,
            activos: 0,
            archivados: 0
        }
    );
});


test('Filtra equipos activos', async () => {
    const resultado =
        await listarEquipos({
            estado: 'ACTIVO'
        });

    assert.equal(resultado.total, 3);

    assert.ok(
        resultado.equipos.every(
            equipo =>
                equipo.estado === 'ACTIVO'
        )
    );
});


test('Filtra equipos archivados', async () => {
    const resultado =
        await listarEquipos({
            estado: 'ARCHIVADO'
        });

    assert.equal(resultado.total, 1);

    assert.equal(
        resultado.equipos[0].id,
        3
    );
});


test('Normaliza los estados utilizados como filtro', async () => {
    const resultado =
        await listarEquipos({
            estado: '  activo  '
        });

    assert.equal(resultado.total, 3);
});


test('Busca equipos sin distinguir mayúsculas y acentos', async () => {
    const resultado =
        await listarEquipos({
            busqueda: 'atletico union'
        });

    assert.equal(resultado.total, 1);

    assert.equal(
        resultado.equipos[0].id,
        2
    );
});


test('Normaliza los espacios de la búsqueda', async () => {
    const resultado =
        await listarEquipos({
            busqueda: '  los    pibes  '
        });

    assert.equal(resultado.total, 1);

    assert.equal(
        resultado.equipos[0].id,
        1
    );
});


test('Normaliza Unicode NFC en la búsqueda', async () => {
    await listarEquipos({
        busqueda: 'ATLE\u0301TICO'
    });

    const llamada = llamadas.find(
        item => item.metodo === 'listar'
    );

    assert.equal(
        llamada.argumentos[0].busqueda,
        'ATLÉTICO'
    );
});


test('Ignora una búsqueda compuesta solamente por espacios', async () => {
    const resultado =
        await listarEquipos({
            busqueda: '   '
        });

    assert.equal(resultado.total, 4);

    const llamada = llamadas.find(
        item => item.metodo === 'listar'
    );

    assert.deepEqual(
        llamada.argumentos[0],
        {}
    );
});


test('Combina búsqueda y filtro de estado', async () => {
    const resultado =
        await listarEquipos({
            busqueda: 'rejunte',
            estado: 'ACTIVO'
        });

    assert.equal(resultado.total, 0);
});


test('Los indicadores generales no dependen de los filtros', async () => {
    const resultado =
        await listarEquipos({
            estado: 'ARCHIVADO'
        });

    assert.equal(resultado.total, 1);

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 4,
            activos: 3,
            archivados: 1
        }
    );
});


test('Devuelve indicadores generales aunque la búsqueda no tenga coincidencias', async () => {
    const resultado =
        await listarEquipos({
            busqueda: 'INEXISTENTE'
        });

    assert.deepEqual(
        resultado.equipos,
        []
    );

    assert.equal(resultado.total, 0);

    assert.equal(
        resultado.indicadores.total,
        4
    );
});


test('Acepta búsquedas de exactamente 500 caracteres', async () => {
    const resultado =
        await listarEquipos({
            busqueda: 'A'.repeat(500)
        });

    assert.equal(resultado.total, 0);
});


for (const filtrosInvalidos of [
    null,
    [],
    { estado: 'INSCRIPTO' },
    { estado: '' },
    { estado: null },
    { busqueda: 123 },
    { busqueda: null },
    { busqueda: 'A'.repeat(501) },
    { categoria_id: 10 },
    { torneo_id: 1 },
    { filtroDesconocido: true }
]) {
    test(
        `Rechaza filtros inválidos: ${JSON.stringify(filtrosInvalidos)}`,

        async () => {
            await esperarError(
                () => listarEquipos(
                    filtrosInvalidos
                ),
                400
            );

            assert.equal(
                cantidadLlamadas(
                    'ejecutarEnTransaccion'
                ),
                0
            );
        }
    );
}


/* ==================================================
   02 - IDENTIFICADORES
   ================================================== */

for (const idInvalido of [
    0,
    -1,
    1.5,
    '',
    'abc',
    '1e2',
    '1.5',
    null,
    true,
    undefined,
    NaN,
    Infinity,
    2147483648
]) {
    test(
        `Rechaza identificador inválido: ${String(idInvalido)}`,

        async () => {
            await esperarError(
                () => obtenerEquipo(idInvalido),
                400
            );

            await esperarError(
                () => actualizarEquipo(
                    idInvalido,
                    { nombre: 'NUEVO NOMBRE' }
                ),
                400
            );

            await esperarError(
                () => cambiarEstadoEquipo(
                    idInvalido,
                    { estado: 'ARCHIVADO' }
                ),
                400
            );

            await esperarError(
                () => eliminarEquipo(idInvalido),
                400
            );

            assert.equal(
                cantidadLlamadas(
                    'ejecutarEnTransaccion'
                ),
                0
            );
        }
    );
}


/* ==================================================
   03 - CONSULTA INDIVIDUAL
   ================================================== */

test('Obtiene un equipo existente', async () => {
    const equipo =
        await obtenerEquipo(1);

    assert.equal(equipo.id, 1);

    assert.equal(
        equipo.nombre,
        'LOS PIBES'
    );
});


test('Obtiene equipos mediante identificadores de texto', async () => {
    const equipo =
        await obtenerEquipo('2');

    assert.equal(equipo.id, 2);
});


test('Permite consultar equipos archivados', async () => {
    const equipo =
        await obtenerEquipo(3);

    assert.equal(
        equipo.estado,
        'ARCHIVADO'
    );
});


test('Rechaza la consulta de un equipo inexistente', async () => {
    await esperarError(
        () => obtenerEquipo(999),
        404
    );
});


test('Acepta el identificador máximo permitido', async () => {
    equipos.push({
        id: 2147483647,
        nombre: 'EQUIPO LIMITE',
        estado: 'ACTIVO'
    });

    const equipo =
        await obtenerEquipo(2147483647);

    assert.equal(
        equipo.id,
        2147483647
    );
});


/* ==================================================
   04 - CREACION DE EQUIPOS
   ================================================== */

test('Crea un equipo global en estado ACTIVO', async () => {
    const equipo =
        await crearEquipo({
            nombre: 'LOS AMIGOS'
        });

    assert.equal(equipo.id, 1000);

    assert.equal(
        equipo.nombre,
        'LOS AMIGOS'
    );

    assert.equal(
        equipo.estado,
        'ACTIVO'
    );

    assert.equal(
        cantidadLlamadas('crear'),
        1
    );
});


test('Convierte automáticamente el nombre a mayúsculas', async () => {
    const equipo =
        await crearEquipo({
            nombre: 'Los Amigos'
        });

    assert.equal(
        equipo.nombre,
        'LOS AMIGOS'
    );
});


test('Elimina los espacios sobrantes del nombre', async () => {
    const equipo =
        await crearEquipo({
            nombre: '  Los    Amigos  '
        });

    assert.equal(
        equipo.nombre,
        'LOS AMIGOS'
    );
});


test('Normaliza el nombre mediante Unicode NFC', async () => {
    const equipo =
        await crearEquipo({
            nombre: 'Atle\u0301tico Central'
        });

    assert.equal(
        equipo.nombre,
        'ATLÉTICO CENTRAL'
    );
});


test('Conserva los acentos y la letra Ñ', async () => {
    const equipo =
        await crearEquipo({
            nombre: 'Peña Unión'
        });

    assert.equal(
        equipo.nombre,
        'PEÑA UNIÓN'
    );
});


test('Acepta nombres de exactamente 100 caracteres', async () => {
    const equipo =
        await crearEquipo({
            nombre: 'a'.repeat(100)
        });

    assert.equal(
        equipo.nombre.length,
        100
    );
});


test('Acepta 100 puntos de código Unicode', async () => {
    const equipo =
        await crearEquipo({
            nombre: '⚽'.repeat(100)
        });

    assert.equal(
        Array.from(equipo.nombre).length,
        100
    );
});


test('Comprueba el límite después de convertir a mayúsculas', async () => {
    await esperarError(
        () => crearEquipo({
            nombre: 'ß'.repeat(51)
        }),
        400
    );

    assert.equal(
        cantidadLlamadas('crear'),
        0
    );
});


for (const datosInvalidos of [
    null,
    undefined,
    [],
    {},
    { nombre: '' },
    { nombre: '   ' },
    { nombre: 123 },
    { nombre: true },
    { nombre: null },
    { nombre: 'A'.repeat(101) },
    { nombre: 'LOS AMIGOS', estado: 'ACTIVO' },
    { nombre: 'LOS AMIGOS', descripcion: 'Equipo' },
    { nombre: 'LOS AMIGOS', logo: 'logo.png' },
    { nombre: 'LOS AMIGOS', categoria_id: 10 },
    { nombre: 'LOS AMIGOS', id: 999 }
]) {
    test(
        `Rechaza creación inválida: ${JSON.stringify(datosInvalidos)}`,

        async () => {
            await esperarError(
                () => crearEquipo(datosInvalidos),
                400
            );

            assert.equal(
                cantidadLlamadas('crear'),
                0
            );

            assert.equal(
                cantidadLlamadas(
                    'ejecutarEnTransaccion'
                ),
                0
            );
        }
    );
}


test('Rechaza nombres duplicados en el catálogo global', async () => {
    await esperarError(
        () => crearEquipo({
            nombre: 'LOS PIBES'
        }),
        409
    );

    assert.equal(equipos.length, 4);
});


test('Rechaza duplicados escritos en minúsculas', async () => {
    await esperarError(
        () => crearEquipo({
            nombre: 'los pibes'
        }),
        409
    );
});


test('Rechaza duplicados con espacios diferentes', async () => {
    await esperarError(
        () => crearEquipo({
            nombre: '  LOS    PIBES  '
        }),
        409
    );
});


test('Rechaza duplicados con diferencias de acentuación', async () => {
    await esperarError(
        () => crearEquipo({
            nombre: 'ATLETICO UNION'
        }),
        409
    );
});


test('Los equipos archivados conservan reservado su nombre', async () => {
    await esperarError(
        () => crearEquipo({
            nombre: 'EL REJUNTE'
        }),
        409
    );
});


test('La creación global no genera inscripciones deportivas', async () => {
    const anteriores =
        inscripciones.map(copiar);

    await crearEquipo({
        nombre: 'LOS AMIGOS'
    });

    assert.deepEqual(
        inscripciones,
        anteriores
    );
});


/* ==================================================
   05 - ACTUALIZACION DE EQUIPOS
   ================================================== */

test('Actualiza el nombre conservando el identificador', async () => {
    const equipo =
        await actualizarEquipo(
            1,
            {
                nombre: 'Los Pibes FC'
            }
        );

    assert.equal(equipo.id, 1);

    assert.equal(
        equipo.nombre,
        'LOS PIBES FC'
    );

    assert.equal(
        equipo.estado,
        'ACTIVO'
    );
});


test('Permite editar equipos archivados', async () => {
    const equipo =
        await actualizarEquipo(
            3,
            {
                nombre: 'El Rejunte FC'
            }
        );

    assert.equal(
        equipo.nombre,
        'EL REJUNTE FC'
    );

    assert.equal(
        equipo.estado,
        'ARCHIVADO'
    );
});


test('La edición conserva todas las inscripciones asociadas', async () => {
    const anteriores =
        inscripciones.map(copiar);

    await actualizarEquipo(
        1,
        {
            nombre: 'LOS PIBES FC'
        }
    );

    assert.deepEqual(
        inscripciones,
        anteriores
    );
});


test('Evita escrituras cuando el nombre normalizado no cambia', async () => {
    const equipo =
        await actualizarEquipo(
            1,
            {
                nombre: '  los   pibes  '
            }
        );

    assert.equal(
        equipo.nombre,
        'LOS PIBES'
    );

    assert.equal(
        cantidadLlamadas('actualizar'),
        0
    );
});


test('Una actualización vacía conserva los datos existentes', async () => {
    const equipo =
        await actualizarEquipo(1, {});

    assert.equal(
        equipo.nombre,
        'LOS PIBES'
    );

    assert.equal(
        cantidadLlamadas('actualizar'),
        0
    );
});


test('Rechaza actualizar un equipo inexistente', async () => {
    await esperarError(
        () => actualizarEquipo(
            999,
            {
                nombre: 'NUEVO NOMBRE'
            }
        ),
        404
    );
});


test('Rechaza editar un equipo con un nombre duplicado', async () => {
    await esperarError(
        () => actualizarEquipo(
            1,
            {
                nombre: 'LA BANDA'
            }
        ),
        409
    );

    assert.equal(
        buscarEquipo(1).nombre,
        'LOS PIBES'
    );
});


test('Rechaza utilizar el nombre de un equipo archivado', async () => {
    await esperarError(
        () => actualizarEquipo(
            1,
            {
                nombre: 'EL REJUNTE'
            }
        ),
        409
    );
});


for (const datosInvalidos of [
    null,
    [],
    { nombre: '' },
    { nombre: '   ' },
    { nombre: 123 },
    { nombre: 'A'.repeat(101) },
    { estado: 'ARCHIVADO' },
    { id: 500 },
    { categoria_id: 10 },
    { logo: 'imagen.png' }
]) {
    test(
        `Rechaza actualización inválida: ${JSON.stringify(datosInvalidos)}`,

        async () => {
            await esperarError(
                () => actualizarEquipo(
                    1,
                    datosInvalidos
                ),
                400
            );

            assert.equal(
                cantidadLlamadas('actualizar'),
                0
            );
        }
    );
}


/* ==================================================
   06 - ARCHIVADO Y REACTIVACION
   ================================================== */

test('Archiva un equipo activo', async () => {
    const equipo =
        await cambiarEstadoEquipo(
            1,
            {
                estado: 'ARCHIVADO'
            }
        );

    assert.equal(equipo.id, 1);

    assert.equal(
        equipo.estado,
        'ARCHIVADO'
    );
});


test('Archivar conserva las inscripciones vigentes y retiradas', async () => {
    const anteriores =
        inscripciones.map(copiar);

    await cambiarEstadoEquipo(
        1,
        {
            estado: 'ARCHIVADO'
        }
    );

    assert.deepEqual(
        inscripciones,
        anteriores
    );

    assert.equal(
        inscripciones[0].estado,
        'INSCRIPTO'
    );

    assert.equal(
        inscripciones[1].estado,
        'RETIRADO'
    );
});


test('Reactiva un equipo archivado', async () => {
    const equipo =
        await cambiarEstadoEquipo(
            3,
            {
                estado: 'ACTIVO'
            }
        );

    assert.equal(equipo.id, 3);

    assert.equal(
        equipo.estado,
        'ACTIVO'
    );
});


test('Reactivar no reincorpora automáticamente inscripciones retiradas', async () => {
    const anteriores =
        inscripciones.map(copiar);

    await cambiarEstadoEquipo(
        3,
        {
            estado: 'ACTIVO'
        }
    );

    assert.deepEqual(
        inscripciones,
        anteriores
    );
});


test('Normaliza los estados escritos en minúsculas', async () => {
    const equipo =
        await cambiarEstadoEquipo(
            3,
            {
                estado: '  activo  '
            }
        );

    assert.equal(
        equipo.estado,
        'ACTIVO'
    );
});


test('Evita escrituras cuando el estado no cambia', async () => {
    const equipo =
        await cambiarEstadoEquipo(
            1,
            {
                estado: 'ACTIVO'
            }
        );

    assert.equal(
        equipo.estado,
        'ACTIVO'
    );

    assert.equal(
        cantidadLlamadas(
            'actualizarEstado'
        ),
        0
    );
});


test('Rechaza cambiar el estado de un equipo inexistente', async () => {
    await esperarError(
        () => cambiarEstadoEquipo(
            999,
            {
                estado: 'ARCHIVADO'
            }
        ),
        404
    );
});


for (const datosInvalidos of [
    null,
    [],
    {},
    { estado: '' },
    { estado: 123 },
    { estado: 'RETIRADO' },
    { estado: 'INSCRIPTO' },
    { estado: 'ACTIVA' },
    { estado: 'ARCHIVADO', nombre: 'OTRO' }
]) {
    test(
        `Rechaza cambio de estado inválido: ${JSON.stringify(datosInvalidos)}`,

        async () => {
            await esperarError(
                () => cambiarEstadoEquipo(
                    1,
                    datosInvalidos
                ),
                400
            );

            assert.equal(
                cantidadLlamadas(
                    'actualizarEstado'
                ),
                0
            );
        }
    );
}


/* ==================================================
   07 - ELIMINACION DEFINITIVA
   ================================================== */

test('Elimina un equipo activo sin inscripciones', async () => {
    await eliminarEquipo(2);

    assert.equal(
        buscarEquipo(2),
        undefined
    );

    assert.equal(
        cantidadLlamadas('eliminar'),
        1
    );
});


test('Elimina un equipo archivado sin inscripciones', async () => {
    equipos.push({
        id: 5,
        nombre: 'EQUIPO ARCHIVADO',
        estado: 'ARCHIVADO'
    });

    await eliminarEquipo(5);

    assert.equal(
        buscarEquipo(5),
        undefined
    );
});


test('Impide eliminar un equipo con inscripciones vigentes', async () => {
    await esperarError(
        () => eliminarEquipo(1),
        409
    );

    assert.ok(buscarEquipo(1));

    assert.equal(
        cantidadLlamadas('eliminar'),
        0
    );
});


test('Impide eliminar un equipo con inscripciones retiradas', async () => {
    await esperarError(
        () => eliminarEquipo(3),
        409
    );

    assert.ok(buscarEquipo(3));

    assert.equal(
        cantidadLlamadas('eliminar'),
        0
    );
});


test('Archivar un equipo no permite eliminar sus dependencias', async () => {
    await cambiarEstadoEquipo(
        1,
        {
            estado: 'ARCHIVADO'
        }
    );

    await esperarError(
        () => eliminarEquipo(1),
        409
    );

    assert.equal(
        buscarEquipo(1).estado,
        'ARCHIVADO'
    );
});


test('Rechaza eliminar un equipo inexistente', async () => {
    await esperarError(
        () => eliminarEquipo(999),
        404
    );
});


test('Eliminar un equipo no modifica otros equipos ni inscripciones', async () => {
    const anteriores =
        inscripciones.map(copiar);

    await eliminarEquipo(4);

    assert.equal(equipos.length, 3);

    assert.ok(buscarEquipo(1));
    assert.ok(buscarEquipo(2));
    assert.ok(buscarEquipo(3));

    assert.deepEqual(
        inscripciones,
        anteriores
    );
});


test('Permite reutilizar el nombre de un equipo eliminado definitivamente', async () => {
    await eliminarEquipo(2);

    const nuevoEquipo =
        await crearEquipo({
            nombre: 'ATLÉTICO UNIÓN'
        });

    assert.notEqual(
        nuevoEquipo.id,
        2
    );

    assert.equal(
        nuevoEquipo.nombre,
        'ATLÉTICO UNIÓN'
    );
});


/* ==================================================
   08 - ERRORES DE PERSISTENCIA
   ================================================== */

test('Convierte un error SQL de duplicado al crear en HTTP 409', async () => {
    simularErrorMySQL(
        'crear',
        'ER_DUP_ENTRY'
    );

    await esperarError(
        () => crearEquipo({
            nombre: 'LOS AMIGOS'
        }),
        409
    );
});


test('Convierte un error SQL de duplicado al editar en HTTP 409', async () => {
    simularErrorMySQL(
        'actualizar',
        'ER_DUP_ENTRY'
    );

    await esperarError(
        () => actualizarEquipo(
            1,
            {
                nombre: 'LOS AMIGOS'
            }
        ),
        409
    );
});


for (const codigo of [
    'ER_ROW_IS_REFERENCED',
    'ER_ROW_IS_REFERENCED_2'
]) {
    test(
        `Protege dependencias mediante ${codigo}`,

        async () => {
            simularErrorMySQL(
                'eliminar',
                codigo
            );

            await esperarError(
                () => eliminarEquipo(2),
                409
            );

            assert.ok(buscarEquipo(2));
        }
    );
}


for (const codigo of [
    'ER_LOCK_DEADLOCK',
    'ER_LOCK_WAIT_TIMEOUT'
]) {
    test(
        `Gestiona conflictos concurrentes: ${codigo}`,

        async () => {
            simularErrorMySQL(
                'buscarPorIdParaActualizar',
                codigo
            );

            await esperarError(
                () => actualizarEquipo(
                    1,
                    {
                        nombre: 'NUEVO NOMBRE'
                    }
                ),
                409
            );

            assert.equal(
                cantidadLlamadas('actualizar'),
                0
            );
        }
    );
}


test('Conserva los errores inesperados de persistencia', async () => {
    const errorOriginal =
        new Error('Fallo inesperado');

    fallos.crear = errorOriginal;

    await assert.rejects(
        () => crearEquipo({
            nombre: 'LOS AMIGOS'
        }),

        error => {
            assert.equal(
                error,
                errorOriginal
            );

            return true;
        }
    );
});


/* ==================================================
   09 - TRANSACCIONES Y BLOQUEOS
   ================================================== */

test('El listado utiliza una única transacción', async () => {
    await listarEquipos();

    assert.equal(
        cantidadLlamadas(
            'ejecutarEnTransaccion'
        ),
        1
    );

    assert.equal(
        cantidadLlamadas('commit'),
        1
    );

    assert.equal(
        cantidadLlamadas('rollback'),
        0
    );
});


test('La consulta individual no bloquea el equipo para escritura', async () => {
    await obtenerEquipo(1);

    assert.equal(
        cantidadLlamadas('buscarPorId'),
        1
    );

    assert.equal(
        cantidadLlamadas(
            'buscarPorIdParaActualizar'
        ),
        0
    );
});


test('La creación utiliza una única transacción', async () => {
    await crearEquipo({
        nombre: 'LOS AMIGOS'
    });

    assert.equal(
        cantidadLlamadas(
            'ejecutarEnTransaccion'
        ),
        1
    );

    verificarOrden(
        'crear',
        'buscarPorId'
    );

    verificarOrden(
        'buscarPorId',
        'commit'
    );
});


test('La edición bloquea el equipo antes de actualizarlo', async () => {
    await actualizarEquipo(
        1,
        {
            nombre: 'LOS PIBES FC'
        }
    );

    verificarOrden(
        'buscarPorIdParaActualizar',
        'actualizar'
    );
});


test('El cambio de estado bloquea el equipo antes de escribir', async () => {
    await cambiarEstadoEquipo(
        1,
        {
            estado: 'ARCHIVADO'
        }
    );

    verificarOrden(
        'buscarPorIdParaActualizar',
        'actualizarEstado'
    );
});


test('La eliminación bloquea el equipo antes de comprobar dependencias', async () => {
    await eliminarEquipo(2);

    verificarOrden(
        'buscarPorIdParaActualizar',
        'contarInscripciones'
    );

    verificarOrden(
        'contarInscripciones',
        'eliminar'
    );
});


test('Un error posterior a la creación provoca rollback simulado', async () => {
    fallos.buscarPorId =
        new Error('Error al recuperar el equipo');

    await assert.rejects(
        () => crearEquipo({
            nombre: 'LOS AMIGOS'
        })
    );

    assert.equal(
        cantidadLlamadas('crear'),
        1
    );

    assert.equal(
        cantidadLlamadas('rollback'),
        1
    );

    assert.equal(
        cantidadLlamadas('commit'),
        0
    );

    assert.equal(equipos.length, 4);
});


test('Un error posterior a la edición conserva el nombre original', async () => {
    fallos.buscarPorId =
        new Error('Error al recuperar el equipo');

    await assert.rejects(
        () => actualizarEquipo(
            1,
            {
                nombre: 'LOS PIBES FC'
            }
        )
    );

    assert.equal(
        buscarEquipo(1).nombre,
        'LOS PIBES'
    );

    assert.equal(
        cantidadLlamadas('rollback'),
        1
    );
});


test('Un error posterior al archivado conserva el estado original', async () => {
    fallos.buscarPorId =
        new Error('Error al recuperar el equipo');

    await assert.rejects(
        () => cambiarEstadoEquipo(
            1,
            {
                estado: 'ARCHIVADO'
            }
        )
    );

    assert.equal(
        buscarEquipo(1).estado,
        'ACTIVO'
    );

    assert.equal(
        cantidadLlamadas('rollback'),
        1
    );
});


test('Un error de negocio revierte la transacción', async () => {
    await esperarError(
        () => eliminarEquipo(1),
        409
    );

    assert.equal(
        cantidadLlamadas('rollback'),
        1
    );

    assert.equal(
        cantidadLlamadas('commit'),
        0
    );
});


/* ==================================================
   10 - CONSISTENCIA DE INDICADORES
   ================================================== */

test('Actualiza los indicadores después de crear un equipo', async () => {
    await crearEquipo({
        nombre: 'LOS AMIGOS'
    });

    const resultado =
        await listarEquipos();

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 5,
            activos: 4,
            archivados: 1
        }
    );
});


test('Actualiza los indicadores después de archivar', async () => {
    await cambiarEstadoEquipo(
        1,
        {
            estado: 'ARCHIVADO'
        }
    );

    const resultado =
        await listarEquipos();

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 4,
            activos: 2,
            archivados: 2
        }
    );
});


test('Actualiza los indicadores después de reactivar', async () => {
    await cambiarEstadoEquipo(
        3,
        {
            estado: 'ACTIVO'
        }
    );

    const resultado =
        await listarEquipos();

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 4,
            activos: 4,
            archivados: 0
        }
    );
});


test('Actualiza los indicadores después de eliminar', async () => {
    await eliminarEquipo(2);

    const resultado =
        await listarEquipos();

    assert.deepEqual(
        resultado.indicadores,
        {
            total: 3,
            activos: 2,
            archivados: 1
        }
    );
});


test('Editar el nombre no modifica los indicadores generales', async () => {
    const antes =
        await listarEquipos();

    await actualizarEquipo(
        1,
        {
            nombre: 'LOS PIBES FC'
        }
    );

    const despues =
        await listarEquipos();

    assert.deepEqual(
        despues.indicadores,
        antes.indicadores
    );
});