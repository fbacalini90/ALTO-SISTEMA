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

let contextos;
let equipos;
let zonas;
let inscripciones;
let asignaciones;
let participacionesPartidos;
let llamadas;
let fallos;
let respuestas;


/* ==================================================
   FUNCIONES AUXILIARES
   ================================================== */

function copiar(registro) {
    return registro
        ? { ...registro }
        : null;
}


function registrar(metodo, argumentos = []) {
    llamadas.push({
        metodo,
        argumentos
    });

    const fallo = fallos[metodo];

    if (typeof fallo === 'function') {
        fallo(cantidadLlamadas(metodo));

    } else if (fallo) {
        throw fallo;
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
        'La operación debe utilizar la conexión transaccional.'
    );
}


function buscarContexto(
    torneoId,
    edicionId,
    categoriaId
) {
    return contextos.find(contexto =>
        contexto.torneo_id === torneoId &&
        contexto.edicion_id === edicionId &&
        contexto.categoria_id === categoriaId
    );
}


function buscarEquipo(equipoId) {
    return equipos.find(
        equipo => equipo.id === equipoId
    );
}


function buscarZona(categoriaId, zonaId) {
    return zonas.find(zona =>
        zona.categoria_id === categoriaId &&
        zona.id === zonaId
    );
}


function buscarInscripcion(
    categoriaId,
    equipoId
) {
    return inscripciones.find(inscripcion =>
        inscripcion.categoria_id === categoriaId &&
        inscripcion.equipo_id === equipoId
    );
}


function buscarAsignacion(
    categoriaId,
    equipoId
) {
    return asignaciones.find(asignacion =>
        asignacion.categoria_id === categoriaId &&
        asignacion.equipo_id === equipoId
    );
}


function completarDistribucion(inscripcion) {
    if (!inscripcion) {
        return null;
    }

    const equipo = buscarEquipo(
        inscripcion.equipo_id
    );

    const asignacion = buscarAsignacion(
        inscripcion.categoria_id,
        inscripcion.equipo_id
    );

    const zona = asignacion

        ? buscarZona(
            inscripcion.categoria_id,
            asignacion.zona_id
        )

        : null;

    return {
        inscripcion_id: inscripcion.id,

        equipo_id: inscripcion.equipo_id,

        categoria_id: inscripcion.categoria_id,

        inscripcion_estado: inscripcion.estado,

        equipo_nombre: equipo.nombre,

        equipo_estado: equipo.estado,

        zona_id: asignacion?.zona_id ?? null,

        zona_nombre: zona?.nombre ?? null,

        fecha_asignacion:
            asignacion?.fecha_creacion ?? null,

        fecha_actualizacion_asignacion:
            asignacion?.fecha_actualizacion ?? null
    };
}


function completarZona(zona) {
    if (!zona) {
        return null;
    }

    const integrantes = asignaciones.filter(
        asignacion =>
            asignacion.categoria_id === zona.categoria_id &&
            asignacion.zona_id === zona.id
    );

    const estados = integrantes.map(
        asignacion =>
            buscarInscripcion(
                asignacion.categoria_id,
                asignacion.equipo_id
            )?.estado
    );

    return {
        ...zona,

        total_asignaciones: integrantes.length,

        inscriptos: estados.filter(
            estado => estado === 'INSCRIPTO'
        ).length,

        retirados: estados.filter(
            estado => estado === 'RETIRADO'
        ).length
    };
}


function obtenerDistribucion(categoriaId) {
    return inscripciones
        .filter(
            inscripcion =>
                inscripcion.categoria_id === categoriaId
        )
        .map(completarDistribucion)
        .sort(
            (a, b) =>
                a.equipo_nombre.localeCompare(
                    b.equipo_nombre,
                    'es'
                ) || a.inscripcion_id - b.inscripcion_id
        );
}


function errorMySQL(codigo) {
    return Object.assign(
        new Error('Error simulado de MySQL'),
        {
            code: codigo
        }
    );
}


/* ==================================================
   IMPLEMENTACION SIMULADA
   ================================================== */

const repositorioSimulado = {

    async conTransaccion(operacion) {
        registrar('conTransaccion');

        const anteriores =
            asignaciones.map(copiar);

        try {
            const resultado =
                await operacion(
                    conexionSimulada
                );

            registrar('commit');

            return resultado;

        } catch (error) {
            asignaciones = anteriores;

            registrar('rollback');

            throw error;
        }
    },


    async obtenerContexto(
        torneoId,
        edicionId,
        categoriaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'obtenerContexto',
            [torneoId, edicionId, categoriaId]
        );

        return copiar(
            buscarContexto(
                torneoId,
                edicionId,
                categoriaId
            )
        );
    },


    async bloquearContexto(
        torneoId,
        edicionId,
        categoriaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'bloquearContexto',
            [torneoId, edicionId, categoriaId]
        );

        return copiar(
            buscarContexto(
                torneoId,
                edicionId,
                categoriaId
            )
        );
    },


    async listarZonas(
        categoriaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'listarZonas',
            [categoriaId]
        );

        return zonas
            .filter(
                zona =>
                    zona.categoria_id === categoriaId
            )
            .sort(
                (a, b) =>
                    a.nombre.localeCompare(
                        b.nombre,
                        'es'
                    ) || a.id - b.id
            )
            .map(completarZona);
    },


    async obtenerZona(
        categoriaId,
        zonaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'obtenerZona',
            [categoriaId, zonaId]
        );

        return completarZona(
            buscarZona(
                categoriaId,
                zonaId
            )
        );
    },


    async listarPorCategoria(
        categoriaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'listarPorCategoria',
            [categoriaId]
        );

        return obtenerDistribucion(
            categoriaId
        );
    },


    async listarPorZona(
        categoriaId,
        zonaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'listarPorZona',
            [categoriaId, zonaId]
        );

        return obtenerDistribucion(
            categoriaId
        ).filter(
            registro =>
                registro.zona_id === zonaId
        );
    },


    async listarSinAsignar(
        categoriaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'listarSinAsignar',
            [categoriaId]
        );

        return obtenerDistribucion(
            categoriaId
        ).filter(
            registro =>
                registro.inscripcion_estado === 'INSCRIPTO' &&
                registro.zona_id === null
        );
    },


    async obtenerPorEquipo(
        categoriaId,
        equipoId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'obtenerPorEquipo',
            [categoriaId, equipoId]
        );

        if (
            Object.hasOwn(
                respuestas,
                'obtenerPorEquipo'
            )
        ) {
            return respuestas.obtenerPorEquipo;
        }

        return completarDistribucion(
            buscarInscripcion(
                categoriaId,
                equipoId
            )
        );
    },


    async obtenerIndicadores(
        categoriaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'obtenerIndicadores',
            [categoriaId]
        );

        const registros =
            obtenerDistribucion(categoriaId);

        const vigentes = registros.filter(
            registro =>
                registro.inscripcion_estado === 'INSCRIPTO'
        );

        return {
            zonas: zonas.filter(
                zona =>
                    zona.categoria_id === categoriaId
            ).length,

            inscriptos: vigentes.length,

            asignados: vigentes.filter(
                registro =>
                    registro.zona_id !== null
            ).length,

            sin_asignar: vigentes.filter(
                registro =>
                    registro.zona_id === null
            ).length,

            retirados_asignados: registros.filter(
                registro =>
                    registro.inscripcion_estado === 'RETIRADO' &&
                    registro.zona_id !== null
            ).length
        };
    },


    async bloquearEquipos(
        equipoIds,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'bloquearEquipos',
            [[...equipoIds]]
        );

        return [...new Set(equipoIds)]
            .sort((a, b) => a - b)
            .map(buscarEquipo)
            .filter(Boolean)
            .map(copiar);
    },


    async bloquearInscripcion(
        categoriaId,
        equipoId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'bloquearInscripcion',
            [categoriaId, equipoId]
        );

        return copiar(
            buscarInscripcion(
                categoriaId,
                equipoId
            )
        );
    },


    async bloquearZonas(
        categoriaId,
        zonaIds,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'bloquearZonas',
            [categoriaId, [...zonaIds]]
        );

        return [...new Set(zonaIds)]
            .sort((a, b) => a - b)
            .map(
                zonaId =>
                    buscarZona(
                        categoriaId,
                        zonaId
                    )
            )
            .filter(Boolean)
            .map(copiar);
    },


    async bloquearAsignacion(
        categoriaId,
        equipoId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'bloquearAsignacion',
            [categoriaId, equipoId]
        );

        return copiar(
            buscarAsignacion(
                categoriaId,
                equipoId
            )
        );
    },

    async buscarParticipacionPartidoParaActualizar(
        categoriaId,
        equipoId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'buscarParticipacionPartidoParaActualizar',
            [categoriaId, equipoId]
        );

        return copiar(
            participacionesPartidos.find(
                participacion =>
                    participacion.categoria_id === categoriaId &&
                    participacion.equipo_id === equipoId
            )
        );
    },

    async crear(
        categoriaId,
        equipoId,
        zonaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'crear',
            [categoriaId, equipoId, zonaId]
        );

        if (
            Object.hasOwn(
                respuestas,
                'crear'
            )
        ) {
            return respuestas.crear;
        }

        if (
            buscarAsignacion(
                categoriaId,
                equipoId
            )
        ) {
            throw errorMySQL(
                'ER_DUP_ENTRY'
            );
        }

        if (
            !buscarInscripcion(categoriaId, equipoId) ||
            !buscarZona(categoriaId, zonaId)
        ) {
            throw errorMySQL(
                'ER_NO_REFERENCED_ROW_2'
            );
        }

        asignaciones.push({
            equipo_id: equipoId,

            categoria_id: categoriaId,

            zona_id: zonaId,

            fecha_creacion:
                '2026-12-04 20:00:00',

            fecha_actualizacion:
                '2026-12-04 20:00:00'
        });

        return 1;
    },


    async trasladar(
        categoriaId,
        equipoId,
        zonaOrigenId,
        zonaDestinoId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'trasladar',
            [
                categoriaId,
                equipoId,
                zonaOrigenId,
                zonaDestinoId
            ]
        );

        if (
            Object.hasOwn(
                respuestas,
                'trasladar'
            )
        ) {
            return respuestas.trasladar;
        }

        const asignacion =
            buscarAsignacion(
                categoriaId,
                equipoId
            );

        if (
            !asignacion ||
            asignacion.zona_id !== zonaOrigenId
        ) {
            return 0;
        }

        if (
            !buscarZona(
                categoriaId,
                zonaDestinoId
            )
        ) {
            throw errorMySQL(
                'ER_NO_REFERENCED_ROW_2'
            );
        }

        asignacion.zona_id =
            zonaDestinoId;

        asignacion.fecha_actualizacion =
            '2026-12-04 21:00:00';

        return 1;
    },


    async eliminar(
        categoriaId,
        equipoId,
        zonaId,
        conexion
    ) {
        verificarConexion(conexion);

        registrar(
            'eliminar',
            [categoriaId, equipoId, zonaId]
        );

        if (
            Object.hasOwn(
                respuestas,
                'eliminar'
            )
        ) {
            return respuestas.eliminar;
        }

        const indice = asignaciones.findIndex(
            asignacion =>
                asignacion.categoria_id === categoriaId &&
                asignacion.equipo_id === equipoId &&
                asignacion.zona_id === zonaId
        );

        if (indice === -1) {
            return 0;
        }

        asignaciones.splice(indice, 1);

        return 1;
    }
};


/* ==================================================
   INYECCION DEL REPOSITORIO
   ================================================== */

const rutaRepositorio = require.resolve(
    '../src/repositories/asignacionZona.repository'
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
        '../src/services/asignacionZona.service'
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
    AsignacionZonaError,

    listarDistribucion,
    listarIntegrantesZona,

    asignarEquipos,
    trasladarEquipo,
    desasignarEquipo
} = servicio;


/* ==================================================
   PREPARACION DE CADA PRUEBA
   ================================================== */

beforeEach(() => {
    participacionesPartidos = [];
    llamadas = [];

    fallos = Object.create(null);

    respuestas = Object.create(null);

    const contextoBase = {
        torneo_id: 1,
        torneo_nombre: 'NOCTURNO',
        torneo_estado: 'ACTIVO',

        edicion_id: 10,
        edicion_nombre: 'NOCTURNO 2027',
        edicion_estado: 'PLANIFICADA',

        categoria_id: 100,
        categoria_nombre: 'LIBRE',
        categoria_estado: 'ACTIVA'
    };

    contextos = [
        {
            ...contextoBase
        },
        {
            ...contextoBase,

            categoria_id: 101,
            categoria_nombre: 'SENIOR'
        },
        {
            ...contextoBase,

            edicion_id: 11,
            edicion_nombre: 'NOCTURNO 2028',
            edicion_estado: 'EN_CURSO',

            categoria_id: 200
        },
        {
            ...contextoBase,

            torneo_id: 2,
            torneo_nombre: 'DIURNO',

            edicion_id: 20,
            edicion_nombre: 'DIURNO 2027',

            categoria_id: 300
        }
    ];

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
        },
        {
            id: 5,
            nombre: 'LOS AMIGOS',
            estado: 'ACTIVO'
        },
        {
            id: 6,
            nombre: 'EL FORTÍN',
            estado: 'ACTIVO'
        },
        {
            id: 7,
            nombre: 'TAVATA FC',
            estado: 'ACTIVO'
        }
    ];

    zonas = [
        {
            id: 51,
            categoria_id: 100,
            nombre: 'ZONA B'
        },
        {
            id: 50,
            categoria_id: 100,
            nombre: 'ZONA A'
        },
        {
            id: 52,
            categoria_id: 101,
            nombre: 'ZONA A'
        },
        {
            id: 53,
            categoria_id: 200,
            nombre: 'ZONA ÚNICA'
        }
    ];

    inscripciones = [
        {
            id: 10,
            equipo_id: 1,
            categoria_id: 100,
            estado: 'INSCRIPTO'
        },
        {
            id: 11,
            equipo_id: 2,
            categoria_id: 100,
            estado: 'RETIRADO'
        },
        {
            id: 12,
            equipo_id: 3,
            categoria_id: 100,
            estado: 'INSCRIPTO'
        },
        {
            id: 13,
            equipo_id: 4,
            categoria_id: 100,
            estado: 'INSCRIPTO'
        },
        {
            id: 14,
            equipo_id: 5,
            categoria_id: 100,
            estado: 'INSCRIPTO'
        },
        {
            id: 15,
            equipo_id: 7,
            categoria_id: 100,
            estado: 'RETIRADO'
        },
        {
            id: 16,
            equipo_id: 1,
            categoria_id: 101,
            estado: 'INSCRIPTO'
        },
        {
            id: 17,
            equipo_id: 4,
            categoria_id: 200,
            estado: 'INSCRIPTO'
        }
    ];

    asignaciones = [
        {
            equipo_id: 1,
            categoria_id: 100,
            zona_id: 50
        },
        {
            equipo_id: 2,
            categoria_id: 100,
            zona_id: 50
        },
        {
            equipo_id: 1,
            categoria_id: 101,
            zona_id: 52
        }
    ].map(asignacion => ({
        ...asignacion,

        fecha_creacion:
            '2026-12-04 10:00:00',

        fecha_actualizacion:
            '2026-12-04 10:00:00'
    }));
});


/* ==================================================
   FUNCIONES AUXILIARES DE PRUEBA
   ================================================== */

async function esperarError(
    operacion,
    estadoEsperado,
    mensajeEsperado = null
) {
    await assert.rejects(
        async () => operacion(),

        error => {
            assert.ok(
                error instanceof AsignacionZonaError
            );

            assert.equal(
                error.status,
                estadoEsperado
            );

            assert.ok(error.message);

            if (mensajeEsperado) {
                assert.match(
                    error.message,
                    mensajeEsperado
                );
            }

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
        metodos.lastIndexOf(metodoAnterior) <
        metodos.indexOf(metodoPosterior),

        `${metodoAnterior} debe ejecutarse antes de ${metodoPosterior}.`
    );
}


function verificarSinEscrituras() {
    assert.equal(
        cantidadLlamadas('crear'),
        0
    );

    assert.equal(
        cantidadLlamadas('trasladar'),
        0
    );

    assert.equal(
        cantidadLlamadas('eliminar'),
        0
    );
}


function obtenerContextoPrincipal() {
    return buscarContexto(
        1,
        10,
        100
    );
}


function asignar(
    equipoIds = [4],
    zonaId = 51
) {
    return asignarEquipos(
        1,
        10,
        100,
        zonaId,
        {
            equipo_ids: equipoIds
        }
    );
}


function trasladar(
    equipoId = 1,
    origen = 50,
    destino = 51
) {
    return trasladarEquipo(
        1,
        10,
        100,
        origen,
        equipoId,
        {
            zona_destino_id: destino
        }
    );
}


function desasignar(
    equipoId = 1,
    zonaId = 50
) {
    return desasignarEquipo(
        1,
        10,
        100,
        zonaId,
        equipoId
    );
}


/* ==================================================
   01 - DISTRIBUCION Y CONTEXTO
   ================================================== */

test('Devuelve la distribución completa de la categoría', async () => {
    const resultado =
        await listarDistribucion(1, 10, 100);

    assert.equal(resultado.torneo.id, 1);
    assert.equal(resultado.edicion.id, 10);
    assert.equal(resultado.categoria.id, 100);

    assert.equal(resultado.contexto_habilitado, true);
    assert.equal(resultado.total, 6);
    assert.equal(resultado.zonas.length, 2);
    assert.equal(resultado.distribucion.length, 6);
});


test('Lista las zonas por orden alfabético', async () => {
    const resultado =
        await listarDistribucion(1, 10, 100);

    assert.deepEqual(
        resultado.zonas.map(zona => zona.id),
        [50, 51]
    );
});


test('Lista los equipos por orden alfabético', async () => {
    const resultado =
        await listarDistribucion(1, 10, 100);

    assert.deepEqual(
        resultado.distribucion.map(
            registro => registro.equipo_nombre
        ),
        [
            'ATLÉTICO UNIÓN',
            'EL REJUNTE',
            'LA BANDA',
            'LOS AMIGOS',
            'LOS PIBES',
            'TAVATA FC'
        ]
    );
});


test('Devuelve solamente inscripciones vigentes en equipos sin asignar', async () => {
    const resultado =
        await listarDistribucion(1, 10, 100);

    assert.deepEqual(
        resultado.sin_asignar.map(
            registro => registro.equipo_id
        ),
        [3, 4, 5]
    );

    assert.ok(
        resultado.sin_asignar.every(
            registro =>
                registro.inscripcion_estado === 'INSCRIPTO' &&
                registro.zona_id === null
        )
    );
});


test('Conserva visibles los equipos retirados asignados', async () => {
    const resultado =
        await listarDistribucion(1, 10, 100);

    const retirado =
        resultado.distribucion.find(
            registro => registro.equipo_id === 2
        );

    assert.equal(
        retirado.inscripcion_estado,
        'RETIRADO'
    );

    assert.equal(retirado.zona_id, 50);
    assert.equal(retirado.zona_nombre, 'ZONA A');
});


test('Excluye retirados sin zona de los disponibles', async () => {
    const resultado =
        await listarDistribucion(1, 10, 100);

    assert.ok(
        resultado.distribucion.some(
            registro => registro.equipo_id === 7
        )
    );

    assert.ok(
        !resultado.sin_asignar.some(
            registro => registro.equipo_id === 7
        )
    );
});


test('Mantiene equipos globales archivados con inscripción vigente', async () => {
    const resultado =
        await listarDistribucion(1, 10, 100);

    const equipo =
        resultado.sin_asignar.find(
            registro => registro.equipo_id === 3
        );

    assert.equal(equipo.equipo_estado, 'ARCHIVADO');
    assert.equal(equipo.inscripcion_estado, 'INSCRIPTO');
});


test('No mezcla distribuciones de diferentes categorías', async () => {
    const resultado =
        await listarDistribucion(1, 10, 101);

    assert.equal(resultado.total, 1);
    assert.equal(resultado.distribucion[0].zona_id, 52);
});


test('No mezcla distribuciones de diferentes ediciones', async () => {
    const resultado =
        await listarDistribucion(1, 11, 200);

    assert.equal(resultado.total, 1);
    assert.equal(resultado.distribucion[0].equipo_id, 4);
});


test('Devuelve correctamente una competición vacía', async () => {
    const resultado =
        await listarDistribucion(2, 20, 300);

    assert.equal(resultado.total, 0);
    assert.deepEqual(resultado.zonas, []);
    assert.deepEqual(resultado.distribucion, []);
    assert.deepEqual(resultado.sin_asignar, []);
});


for (const ids of [
    [999, 10, 100],
    [1, 999, 100],
    [1, 10, 999],
    [2, 10, 100],
    [1, 11, 100],
    [1, 10, 200],
    [1, 20, 300]
]) {
    test(`Rechaza contexto incorrecto: ${ids.join('/')}`, async () => {
        await esperarError(
            () => listarDistribucion(...ids),
            404
        );

        await esperarError(
            () => listarIntegrantesZona(...ids, 50),
            404
        );

        await esperarError(
            () => asignarEquipos(
                ...ids,
                51,
                { equipo_ids: [4] }
            ),
            404
        );

        await esperarError(
            () => trasladarEquipo(
                ...ids,
                50,
                1,
                { zona_destino_id: 51 }
            ),
            404
        );

        await esperarError(
            () => desasignarEquipo(...ids, 50, 1),
            404
        );

        verificarSinEscrituras();
    });
}


/* ==================================================
   02 - INTEGRANTES POR ZONA
   ================================================== */

test('Consulta los integrantes de una zona', async () => {
    const resultado =
        await listarIntegrantesZona(
            1, 10, 100, 50
        );

    assert.equal(resultado.zona.id, 50);
    assert.equal(resultado.total, 2);

    assert.deepEqual(
        resultado.equipos.map(
            registro => registro.equipo_id
        ),
        [2, 1]
    );
});


test('Incluye integrantes retirados en la consulta de una zona', async () => {
    const resultado =
        await listarIntegrantesZona(
            1, 10, 100, 50
        );

    assert.ok(
        resultado.equipos.some(
            registro =>
                registro.inscripcion_estado === 'RETIRADO'
        )
    );
});


test('Consulta correctamente una zona vacía', async () => {
    const resultado =
        await listarIntegrantesZona(
            1, 10, 100, 51
        );

    assert.equal(resultado.total, 0);
    assert.deepEqual(resultado.equipos, []);
});


for (const zonaId of [52, 53, 999]) {
    test(`Rechaza consulta de zona ajena o inexistente: ${zonaId}`, async () => {
        await esperarError(
            () => listarIntegrantesZona(
                1, 10, 100, zonaId
            ),
            404
        );
    });
}


/* ==================================================
   03 - VALIDACION DE IDENTIFICADORES
   ================================================== */

for (const idInvalido of [
    0,
    -1,
    1.5,
    '',
    'abc',
    '1e2',
    '1.5',
    ' 50 ',
    null,
    undefined,
    true,
    false,
    NaN,
    Infinity,
    [],
    {},
    2147483648
]) {
    test(`Rechaza identificador inválido: ${String(idInvalido)}`, async () => {
        await esperarError(
            () => listarDistribucion(
                idInvalido, 10, 100
            ),
            400
        );

        await esperarError(
            () => listarDistribucion(
                1, idInvalido, 100
            ),
            400
        );

        await esperarError(
            () => listarDistribucion(
                1, 10, idInvalido
            ),
            400
        );

        await esperarError(
            () => listarIntegrantesZona(
                1, 10, 100, idInvalido
            ),
            400
        );

        await esperarError(
            () => asignarEquipos(
                1, 10, 100, idInvalido,
                { equipo_ids: [4] }
            ),
            400
        );

        await esperarError(
            () => asignar([idInvalido]),
            400
        );

        await esperarError(
            () => trasladarEquipo(
                1, 10, 100,
                idInvalido,
                1,
                { zona_destino_id: 51 }
            ),
            400
        );

        await esperarError(
            () => trasladarEquipo(
                1, 10, 100,
                50,
                idInvalido,
                { zona_destino_id: 51 }
            ),
            400
        );

        await esperarError(
            () => trasladarEquipo(
                1, 10, 100,
                50,
                1,
                { zona_destino_id: idInvalido }
            ),
            400
        );

        await esperarError(
            () => desasignarEquipo(
                1, 10, 100,
                50,
                idInvalido
            ),
            400
        );

        await esperarError(
            () => desasignarEquipo(
                1, 10, 100,
                idInvalido,
                1
            ),
            400
        );

        assert.equal(
            cantidadLlamadas('conTransaccion'),
            0
        );

        verificarSinEscrituras();
    });
}


test('Acepta identificadores numéricos como texto', async () => {
    const resultado =
        await asignarEquipos(
            '1',
            '10',
            '100',
            '51',
            {
                equipo_ids: ['4']
            }
        );

    assert.equal(resultado.total, 1);
    assert.equal(resultado.asignaciones[0].equipo_id, 4);
    assert.equal(resultado.asignaciones[0].zona_id, 51);
});


/* ==================================================
   04 - VALIDACION DE DATOS
   ================================================== */

for (const datos of [
    undefined,
    null,
    [],
    {},
    { equipo_ids: [] },
    { equipo_ids: null },
    { equipo_ids: 4 },
    { equipo_ids: '4' },
    { equipo_ids: [4, 4] },
    { equipo_ids: [4, '4'] },
    { equipo_ids: [4, null] },
    { equipo_ids: [4], categoria_id: 101 },
    { equipo_ids: [4], zona_id: 50 },
    { equipo_ids: [4], estado: 'INSCRIPTO' }
]) {
    test(`Rechaza datos de asignación inválidos: ${JSON.stringify(datos)}`, async () => {
        await esperarError(
            () => asignarEquipos(
                1, 10, 100, 51, datos
            ),
            400
        );

        assert.equal(
            cantidadLlamadas('conTransaccion'),
            0
        );

        verificarSinEscrituras();
    });
}


for (const datos of [
    undefined,
    null,
    [],
    {},
    { zona_destino_id: null },
    { zona_destino_id: 0 },
    { zona_destino_id: true },
    { zona_destino_id: 50 },
    { zona_destino_id: 51, equipo_id: 4 },
    { zona_destino_id: 51, categoria_id: 101 },
    { zona_destino_id: 51, zona_origen_id: 50 }
]) {
    test(`Rechaza datos de traslado inválidos: ${JSON.stringify(datos)}`, async () => {
        await esperarError(
            () => trasladarEquipo(
                1, 10, 100,
                50,
                1,
                datos
            ),
            400
        );

        assert.equal(
            cantidadLlamadas('conTransaccion'),
            0
        );

        verificarSinEscrituras();
    });
}


/* ==================================================
   05 - ASIGNACIONES INDIVIDUALES Y MULTIPLES
   ================================================== */

test('Asigna individualmente un equipo inscripto', async () => {
    const resultado =
        await asignar([4]);

    assert.equal(resultado.total, 1);

    const registro =
        resultado.asignaciones[0];

    assert.equal(registro.inscripcion_id, 13);
    assert.equal(registro.equipo_id, 4);
    assert.equal(registro.zona_id, 51);
    assert.equal(registro.zona_nombre, 'ZONA B');
    assert.equal(registro.inscripcion_estado, 'INSCRIPTO');

    assert.equal(
        buscarAsignacion(100, 4).zona_id,
        51
    );
});


test('Asigna múltiples equipos en una única transacción', async () => {
    const resultado =
        await asignar([5, 4, 3]);

    assert.equal(resultado.total, 3);

    assert.deepEqual(
        resultado.asignaciones.map(
            registro => registro.equipo_id
        ),
        [3, 4, 5]
    );

    assert.ok(
        resultado.asignaciones.every(
            registro => registro.zona_id === 51
        )
    );

    assert.equal(cantidadLlamadas('crear'), 3);
    assert.equal(cantidadLlamadas('conTransaccion'), 1);
    assert.equal(cantidadLlamadas('commit'), 1);
});


test('Permite asignar un equipo archivado con inscripción vigente', async () => {
    const resultado =
        await asignar([3]);

    assert.equal(resultado.total, 1);

    assert.equal(
        resultado.asignaciones[0].equipo_estado,
        'ARCHIVADO'
    );

    assert.equal(
        resultado.asignaciones[0].inscripcion_estado,
        'INSCRIPTO'
    );
});


test('Permite distribuciones con diferente cantidad de integrantes', async () => {
    await asignar([3, 4, 5], 50);

    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    assert.equal(
        resultado.zonas.find(
            zona => zona.id === 50
        ).total_asignaciones,
        5
    );

    assert.equal(
        resultado.zonas.find(
            zona => zona.id === 51
        ).total_asignaciones,
        0
    );
});


test('Permite asignar equipos durante una edición en curso', async () => {
    const resultado =
        await asignarEquipos(
            1,
            11,
            200,
            53,
            {
                equipo_ids: [4]
            }
        );

    assert.equal(resultado.total, 1);

    assert.equal(
        buscarAsignacion(200, 4).zona_id,
        53
    );
});


test('Asignar no modifica el catálogo global ni las inscripciones', async () => {
    const equiposAnteriores =
        equipos.map(copiar);

    const inscripcionesAnteriores =
        inscripciones.map(copiar);

    const zonasAnteriores =
        zonas.map(copiar);

    await asignar([3, 4, 5]);

    assert.deepEqual(
        equipos,
        equiposAnteriores
    );

    assert.deepEqual(
        inscripciones,
        inscripcionesAnteriores
    );

    assert.deepEqual(
        zonas,
        zonasAnteriores
    );
});


test('Un equipo asignado deja de aparecer entre los disponibles', async () => {
    await asignar([4]);

    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    assert.ok(
        !resultado.sin_asignar.some(
            registro => registro.equipo_id === 4
        )
    );
});


/* ==================================================
   06 - RESTRICCIONES DE ASIGNACION
   ================================================== */

for (const caso of [
    {
        nombre: 'equipo inexistente',
        ids: [999],
        zona: 51,
        estado: 404
    },
    {
        nombre: 'equipo sin inscripción',
        ids: [6],
        zona: 51,
        estado: 409
    },
    {
        nombre: 'equipo retirado asignado',
        ids: [2],
        zona: 51,
        estado: 409
    },
    {
        nombre: 'equipo retirado sin zona',
        ids: [7],
        zona: 51,
        estado: 409
    },
    {
        nombre: 'asignación duplicada',
        ids: [1],
        zona: 50,
        estado: 409
    },
    {
        nombre: 'equipo asignado a otra zona',
        ids: [1],
        zona: 51,
        estado: 409
    },
    {
        nombre: 'zona inexistente',
        ids: [4],
        zona: 999,
        estado: 404
    },
    {
        nombre: 'zona de otra categoría',
        ids: [4],
        zona: 52,
        estado: 404
    },
    {
        nombre: 'zona de otra edición',
        ids: [4],
        zona: 53,
        estado: 404
    }
]) {
    test(`Rechaza asignación ante ${caso.nombre}`, async () => {
        const anteriores =
            asignaciones.map(copiar);

        await esperarError(
            () => asignar(
                caso.ids,
                caso.zona
            ),
            caso.estado
        );

        assert.deepEqual(
            asignaciones,
            anteriores
        );

        verificarSinEscrituras();
    });
}


test('Informa específicamente que un equipo ya está asignado a la zona', async () => {
    await esperarError(
        () => asignar([1], 50),
        409,
        /ya está asignado a esta zona/
    );
});


test('Indica utilizar el traslado cuando el equipo pertenece a otra zona', async () => {
    await esperarError(
        () => asignar([1], 51),
        409,
        /operación de traslado/
    );
});


test('Una inscripción en otra categoría no permite asignar al equipo localmente', async () => {
    await esperarError(
        () => asignarEquipos(
            1,
            10,
            101,
            52,
            {
                equipo_ids: [4]
            }
        ),
        409
    );

    verificarSinEscrituras();
});


/* ==================================================
   07 - ATOMICIDAD DE ASIGNACIONES MULTIPLES
   ================================================== */

for (const caso of [
    {
        nombre: 'equipo inexistente',
        ids: [4, 999],
        estado: 404
    },
    {
        nombre: 'equipo retirado',
        ids: [4, 7],
        estado: 409
    },
    {
        nombre: 'equipo no inscripto',
        ids: [4, 6],
        estado: 409
    },
    {
        nombre: 'equipo previamente asignado',
        ids: [4, 1],
        estado: 409
    }
]) {
    test(`Rechaza toda la asignación múltiple ante ${caso.nombre}`, async () => {
        const anteriores =
            asignaciones.map(copiar);

        await esperarError(
            () => asignar(caso.ids),
            caso.estado
        );

        assert.deepEqual(
            asignaciones,
            anteriores
        );

        assert.equal(
            cantidadLlamadas('crear'),
            0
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
}


for (const numero of [2, 3]) {
    test(`Revierte todas las asignaciones si falla la escritura número ${numero}`, async () => {
        const anteriores =
            asignaciones.map(copiar);

        fallos.crear = numeroLlamada => {
            if (numeroLlamada === numero) {
                throw errorMySQL(
                    'ER_DUP_ENTRY'
                );
            }
        };

        await esperarError(
            () => asignar([3, 4, 5]),
            409
        );

        assert.equal(
            cantidadLlamadas('crear'),
            numero
        );

        assert.equal(cantidadLlamadas('rollback'), 1);
        assert.equal(cantidadLlamadas('commit'), 0);

        assert.deepEqual(
            asignaciones,
            anteriores
        );
    });
}


test('Revierte las asignaciones si falla la recuperación posterior', async () => {
    const anteriores =
        asignaciones.map(copiar);

    fallos.obtenerPorEquipo =
        new Error('Error al recuperar distribución');

    await assert.rejects(
        () => asignar([3, 4, 5])
    );

    assert.equal(cantidadLlamadas('crear'), 3);
    assert.equal(cantidadLlamadas('rollback'), 1);
    assert.equal(cantidadLlamadas('commit'), 0);

    assert.deepEqual(
        asignaciones,
        anteriores
    );
});


test('Revierte las asignaciones si la recuperación devuelve una zona incorrecta', async () => {
    const anteriores =
        asignaciones.map(copiar);

    respuestas.obtenerPorEquipo = {
        equipo_id: 4,
        zona_id: 50
    };

    await esperarError(
        () => asignar([4], 51),
        409
    );

    assert.deepEqual(
        asignaciones,
        anteriores
    );

    assert.equal(cantidadLlamadas('rollback'), 1);
});


test('Rechaza una asignación que no afecta ninguna fila', async () => {
    respuestas.crear = 0;

    await esperarError(
        () => asignar([4]),
        409
    );

    assert.equal(
        buscarAsignacion(100, 4),
        undefined
    );

    assert.equal(cantidadLlamadas('rollback'), 1);
});


/* ==================================================
   08 - TRASLADOS ENTRE ZONAS
   ================================================== */

test('Traslada un equipo entre zonas de la misma categoría', async () => {
    const resultado =
        await trasladar();

    assert.equal(resultado.equipo_id, 1);
    assert.equal(resultado.inscripcion_id, 10);
    assert.equal(resultado.zona_id, 51);
    assert.equal(resultado.zona_nombre, 'ZONA B');

    assert.equal(
        buscarAsignacion(100, 1).zona_id,
        51
    );
});


test('Trasladar conserva la fecha de creación de la asignación', async () => {
    const anterior =
        copiar(
            buscarAsignacion(100, 1)
        );

    await trasladar();

    const actual =
        buscarAsignacion(100, 1);

    assert.equal(
        actual.fecha_creacion,
        anterior.fecha_creacion
    );

    assert.notEqual(
        actual.fecha_actualizacion,
        anterior.fecha_actualizacion
    );
});


test('Trasladar no duplica la asignación deportiva', async () => {
    const total =
        asignaciones.length;

    await trasladar();

    assert.equal(
        asignaciones.length,
        total
    );

    assert.equal(
        asignaciones.filter(
            asignacion =>
                asignacion.categoria_id === 100 &&
                asignacion.equipo_id === 1
        ).length,
        1
    );
});


test('Trasladar conserva la inscripción deportiva', async () => {
    const anteriores =
        inscripciones.map(copiar);

    await trasladar();

    assert.deepEqual(
        inscripciones,
        anteriores
    );
});


test('Permite trasladar un equipo global archivado con inscripción vigente', async () => {
    await asignar([3], 50);

    const resultado =
        await trasladar(3, 50, 51);

    assert.equal(
        resultado.equipo_estado,
        'ARCHIVADO'
    );

    assert.equal(
        resultado.zona_id,
        51
    );
});


test('Rechaza un traslado hacia la misma zona', async () => {
    await esperarError(
        () => trasladar(1, 50, 50),
        400
    );

    assert.equal(
        cantidadLlamadas('conTransaccion'),
        0
    );
});


test('Rechaza el traslado de un equipo sin asignación', async () => {
    await esperarError(
        () => trasladar(4),
        409,
        /no tiene una zona asignada/
    );

    verificarSinEscrituras();
});


test('Rechaza el traslado de un equipo retirado', async () => {
    await esperarError(
        () => trasladar(2),
        409,
        /está retirado/
    );

    verificarSinEscrituras();

    assert.equal(
        buscarAsignacion(100, 2).zona_id,
        50
    );
});


test('Rechaza un traslado con origen desactualizado', async () => {
    await trasladar();

    await esperarError(
        () => trasladar(1, 50, 51),
        409,
        /no coincide/
    );

    assert.equal(
        buscarAsignacion(100, 1).zona_id,
        51
    );

    assert.equal(
        cantidadLlamadas('trasladar'),
        1
    );
});


for (const zonaDestino of [52, 53, 999]) {
    test(`Rechaza un destino ajeno o inexistente: ${zonaDestino}`, async () => {
        await esperarError(
            () => trasladar(
                1,
                50,
                zonaDestino
            ),
            404
        );

        verificarSinEscrituras();
    });
}


test('Rechaza un traslado desde una zona inexistente', async () => {
    await esperarError(
        () => trasladar(1, 999, 51),
        404
    );

    verificarSinEscrituras();
});


test('Rechaza el traslado de un equipo inexistente', async () => {
    await esperarError(
        () => trasladar(999),
        404
    );

    verificarSinEscrituras();
});


test('Rechaza el traslado de un equipo no inscripto', async () => {
    await esperarError(
        () => trasladar(6),
        409
    );

    verificarSinEscrituras();
});


test('Rechaza un traslado sin filas afectadas', async () => {
    respuestas.trasladar = 0;

    await esperarError(
        () => trasladar(),
        409
    );

    assert.equal(
        buscarAsignacion(100, 1).zona_id,
        50
    );
});


test('Revierte el traslado si falla la recuperación posterior', async () => {
    const anteriores =
        asignaciones.map(copiar);

    fallos.obtenerPorEquipo =
        new Error('Error al recuperar traslado');

    await assert.rejects(
        () => trasladar()
    );

    assert.deepEqual(
        asignaciones,
        anteriores
    );

    assert.equal(cantidadLlamadas('rollback'), 1);
    assert.equal(cantidadLlamadas('commit'), 0);
});


/* ==================================================
   09 - DESASIGNACION
   ================================================== */

test('Desasigna un equipo conservando su inscripción', async () => {
    const resultado =
        await desasignar();

    assert.equal(resultado.equipo_id, 1);
    assert.equal(resultado.inscripcion_id, 10);
    assert.equal(resultado.inscripcion_estado, 'INSCRIPTO');

    assert.equal(resultado.zona_id, null);
    assert.equal(resultado.zona_nombre, null);

    assert.equal(
        buscarAsignacion(100, 1),
        undefined
    );

    assert.ok(
        buscarInscripcion(100, 1)
    );
});


test('Desasignar conserva el catálogo global y las inscripciones', async () => {
    const equiposAnteriores =
        equipos.map(copiar);

    const inscripcionesAnteriores =
        inscripciones.map(copiar);

    await desasignar();

    assert.deepEqual(
        equipos,
        equiposAnteriores
    );

    assert.deepEqual(
        inscripciones,
        inscripcionesAnteriores
    );
});


test('El equipo desasignado vuelve a estar disponible', async () => {
    await desasignar();

    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    assert.ok(
        resultado.sin_asignar.some(
            registro => registro.equipo_id === 1
        )
    );
});


test('Permite volver a asignar un equipo desasignado', async () => {
    await desasignar();

    const resultado =
        await asignar([1], 51);

    assert.equal(resultado.total, 1);

    assert.equal(
        resultado.asignaciones[0].zona_id,
        51
    );

    assert.equal(
        resultado.asignaciones[0].inscripcion_id,
        10
    );
});


test('Permite desasignar un equipo archivado con inscripción vigente', async () => {
    await asignar([3], 50);

    const resultado =
        await desasignar(3, 50);

    assert.equal(resultado.zona_id, null);
    assert.equal(resultado.equipo_estado, 'ARCHIVADO');
    assert.equal(resultado.inscripcion_estado, 'INSCRIPTO');
});


test('Impide desasignar un equipo retirado', async () => {
    await esperarError(
        () => desasignar(2, 50),
        409,
        /está retirado/
    );

    assert.equal(
        buscarAsignacion(100, 2).zona_id,
        50
    );

    verificarSinEscrituras();
});


test('Impide desasignar un equipo sin zona', async () => {
    await esperarError(
        () => desasignar(4, 50),
        409
    );

    verificarSinEscrituras();
});


test('Impide desasignar desde una zona incorrecta', async () => {
    await esperarError(
        () => desasignar(1, 51),
        409,
        /no coincide/
    );

    assert.equal(
        buscarAsignacion(100, 1).zona_id,
        50
    );

    verificarSinEscrituras();
});


for (const zonaId of [52, 53, 999]) {
    test(`Rechaza desasignación de zona ajena o inexistente: ${zonaId}`, async () => {
        await esperarError(
            () => desasignar(1, zonaId),
            404
        );

        verificarSinEscrituras();
    });
}


test('Rechaza la desasignación de un equipo inexistente', async () => {
    await esperarError(
        () => desasignar(999, 50),
        404
    );

    verificarSinEscrituras();
});


test('Rechaza la desasignación de un equipo no inscripto', async () => {
    await esperarError(
        () => desasignar(6, 50),
        409
    );

    verificarSinEscrituras();
});


test('Rechaza una desasignación sin filas afectadas', async () => {
    respuestas.eliminar = 0;

    await esperarError(
        () => desasignar(),
        409
    );

    assert.ok(
        buscarAsignacion(100, 1)
    );
});


test('Revierte la desasignación si no puede verificar la inscripción', async () => {
    const anteriores =
        asignaciones.map(copiar);

    respuestas.obtenerPorEquipo = null;

    await esperarError(
        () => desasignar(),
        409
    );

    assert.deepEqual(
        asignaciones,
        anteriores
    );

    assert.equal(cantidadLlamadas('rollback'), 1);
});


/* ==================================================
   10 - RESTRICCIONES ADMINISTRATIVAS
   ================================================== */

for (const restriccion of [
    {
        nombre: 'torneo archivado',
        campo: 'torneo_estado',
        estado: 'ARCHIVADO'
    },
    {
        nombre: 'edición finalizada',
        campo: 'edicion_estado',
        estado: 'FINALIZADA'
    },
    {
        nombre: 'categoría archivada',
        campo: 'categoria_estado',
        estado: 'ARCHIVADA'
    }
]) {
    test(`Permite consultar distribución de ${restriccion.nombre}`, async () => {
        obtenerContextoPrincipal()[
            restriccion.campo
        ] = restriccion.estado;

        const resultado =
            await listarDistribucion(
                1, 10, 100
            );

        assert.equal(
            resultado.contexto_habilitado,
            false
        );

        assert.equal(resultado.total, 6);
    });


    test(`Permite consultar integrantes de ${restriccion.nombre}`, async () => {
        obtenerContextoPrincipal()[
            restriccion.campo
        ] = restriccion.estado;

        const resultado =
            await listarIntegrantesZona(
                1, 10, 100, 50
            );

        assert.equal(
            resultado.contexto_habilitado,
            false
        );

        assert.equal(resultado.total, 2);
    });


    test(`Impide asignar equipos en ${restriccion.nombre}`, async () => {
        obtenerContextoPrincipal()[
            restriccion.campo
        ] = restriccion.estado;

        await esperarError(
            () => asignar(),
            409
        );

        verificarSinEscrituras();
    });


    test(`Impide trasladar equipos en ${restriccion.nombre}`, async () => {
        obtenerContextoPrincipal()[
            restriccion.campo
        ] = restriccion.estado;

        await esperarError(
            () => trasladar(),
            409
        );

        verificarSinEscrituras();
    });


    test(`Impide desasignar equipos en ${restriccion.nombre}`, async () => {
        obtenerContextoPrincipal()[
            restriccion.campo
        ] = restriccion.estado;

        await esperarError(
            () => desasignar(),
            409
        );

        verificarSinEscrituras();
    });
}


test('Permite trasladar durante una edición en curso', async () => {
    obtenerContextoPrincipal().edicion_estado =
        'EN_CURSO';

    const resultado =
        await trasladar();

    assert.equal(resultado.zona_id, 51);
});


test('Permite desasignar durante una edición en curso', async () => {
    obtenerContextoPrincipal().edicion_estado =
        'EN_CURSO';

    const resultado =
        await desasignar();

    assert.equal(resultado.zona_id, null);
});


/* ==================================================
   11 - RETIRO Y REINCORPORACION
   ================================================== */

test('Un equipo retirado conserva su asignación original', async () => {
    const anterior =
        copiar(
            buscarAsignacion(100, 1)
        );

    // Simula el retiro realizado en HU-009.

    buscarInscripcion(100, 1).estado =
        'RETIRADO';

    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    const registro =
        resultado.distribucion.find(
            item => item.equipo_id === 1
        );

    assert.equal(
        registro.inscripcion_estado,
        'RETIRADO'
    );

    assert.equal(registro.zona_id, 50);

    assert.deepEqual(
        buscarAsignacion(100, 1),
        anterior
    );
});


test('La reincorporación recupera la participación en la zona original', async () => {
    const anterior =
        copiar(
            buscarAsignacion(100, 2)
        );

    // Simula la reincorporación realizada en HU-009.

    buscarInscripcion(100, 2).estado =
        'INSCRIPTO';

    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    const registro =
        resultado.distribucion.find(
            item => item.equipo_id === 2
        );

    assert.equal(
        registro.inscripcion_estado,
        'INSCRIPTO'
    );

    assert.equal(registro.zona_id, 50);

    assert.deepEqual(
        buscarAsignacion(100, 2),
        anterior
    );
});


test('Un equipo reincorporado puede trasladarse nuevamente', async () => {
    buscarInscripcion(100, 2).estado =
        'INSCRIPTO';

    const resultado =
        await trasladar(2, 50, 51);

    assert.equal(resultado.zona_id, 51);
});


test('Un equipo reincorporado puede desasignarse nuevamente', async () => {
    buscarInscripcion(100, 2).estado =
        'INSCRIPTO';

    const resultado =
        await desasignar(2, 50);

    assert.equal(resultado.zona_id, null);
    assert.equal(resultado.inscripcion_estado, 'INSCRIPTO');
});


test('Archivar globalmente un equipo no elimina su asignación', async () => {
    const anterior =
        copiar(
            buscarAsignacion(100, 1)
        );

    buscarEquipo(1).estado =
        'ARCHIVADO';

    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    const registro =
        resultado.distribucion.find(
            item => item.equipo_id === 1
        );

    assert.equal(registro.equipo_estado, 'ARCHIVADO');
    assert.equal(registro.inscripcion_estado, 'INSCRIPTO');
    assert.equal(registro.zona_id, 50);

    assert.deepEqual(
        buscarAsignacion(100, 1),
        anterior
    );
});


/* ==================================================
   12 - INDEPENDENCIA ENTRE CONTEXTOS
   ================================================== */

test('Un mismo equipo puede pertenecer a zonas de diferentes categorías', async () => {
    assert.equal(
        buscarAsignacion(100, 1).zona_id,
        50
    );

    assert.equal(
        buscarAsignacion(101, 1).zona_id,
        52
    );
});


test('Trasladar un equipo no modifica su zona en otra categoría', async () => {
    const anterior =
        copiar(
            buscarAsignacion(101, 1)
        );

    await trasladar();

    assert.deepEqual(
        buscarAsignacion(101, 1),
        anterior
    );
});


test('Desasignar un equipo no modifica su zona en otra categoría', async () => {
    const anterior =
        copiar(
            buscarAsignacion(101, 1)
        );

    await desasignar();

    assert.deepEqual(
        buscarAsignacion(101, 1),
        anterior
    );
});


test('Permite asignar el mismo equipo en distintas ediciones', async () => {
    await asignar([4], 51);

    await asignarEquipos(
        1,
        11,
        200,
        53,
        {
            equipo_ids: [4]
        }
    );

    assert.equal(
        buscarAsignacion(100, 4).zona_id,
        51
    );

    assert.equal(
        buscarAsignacion(200, 4).zona_id,
        53
    );
});


test('Permite asignar el mismo equipo en distintos torneos', async () => {
    zonas.push({
        id: 54,
        categoria_id: 300,
        nombre: 'ZONA A'
    });

    inscripciones.push({
        id: 18,
        equipo_id: 1,
        categoria_id: 300,
        estado: 'INSCRIPTO'
    });

    await asignarEquipos(
        2,
        20,
        300,
        54,
        {
            equipo_ids: [1]
        }
    );

    assert.equal(
        buscarAsignacion(100, 1).zona_id,
        50
    );

    assert.equal(
        buscarAsignacion(300, 1).zona_id,
        54
    );
});


/* ==================================================
   13 - ERRORES DE PERSISTENCIA
   ================================================== */

test('Convierte una asignación duplicada de MySQL en HTTP 409', async () => {
    simularErrorMySQL(
        'crear',
        'ER_DUP_ENTRY'
    );

    await esperarError(
        () => asignar(),
        409
    );

    assert.equal(cantidadLlamadas('rollback'), 1);
});


for (const codigo of [
    'ER_ROW_IS_REFERENCED',
    'ER_ROW_IS_REFERENCED_2'
]) {
    test(`Protege dependencias durante un traslado: ${codigo}`, async () => {
        simularErrorMySQL(
            'trasladar',
            codigo
        );

        await esperarError(
            () => trasladar(),
            409
        );

        assert.equal(
            buscarAsignacion(100, 1).zona_id,
            50
        );
    });


    test(`Protege dependencias durante una desasignación: ${codigo}`, async () => {
        simularErrorMySQL(
            'eliminar',
            codigo
        );

        await esperarError(
            () => desasignar(),
            409
        );

        assert.ok(
            buscarAsignacion(100, 1)
        );
    });
}


for (const codigo of [
    'ER_NO_REFERENCED_ROW',
    'ER_NO_REFERENCED_ROW_2'
]) {
    test(`Gestiona pérdida de referencias: ${codigo}`, async () => {
        simularErrorMySQL(
            'crear',
            codigo
        );

        await esperarError(
            () => asignar(),
            409
        );

        assert.equal(cantidadLlamadas('rollback'), 1);
    });
}


for (const codigo of [
    'ER_LOCK_DEADLOCK',
    'ER_LOCK_WAIT_TIMEOUT'
]) {
    for (const metodo of [
        'bloquearContexto',
        'bloquearEquipos',
        'bloquearInscripcion',
        'bloquearZonas',
        'bloquearAsignacion'
    ]) {
        test(`Gestiona conflicto concurrente en ${metodo}: ${codigo}`, async () => {
            const anteriores =
                asignaciones.map(copiar);

            simularErrorMySQL(
                metodo,
                codigo
            );

            await esperarError(
                () => asignar(),
                409
            );

            verificarSinEscrituras();

            assert.equal(
                cantidadLlamadas('rollback'),
                1
            );

            assert.deepEqual(
                asignaciones,
                anteriores
            );
        });
    }
}


test('Conserva los errores inesperados de persistencia', async () => {
    const errorOriginal =
        new Error('Fallo inesperado');

    fallos.crear = errorOriginal;

    await assert.rejects(
        () => asignar(),

        error => error === errorOriginal
    );
});


/* ==================================================
   14 - TRANSACCIONES Y BLOQUEOS
   ================================================== */

test('La consulta utiliza una transacción sin bloqueo de escritura', async () => {
    await listarDistribucion(
        1, 10, 100
    );

    assert.equal(cantidadLlamadas('conTransaccion'), 1);
    assert.equal(cantidadLlamadas('obtenerContexto'), 1);
    assert.equal(cantidadLlamadas('bloquearContexto'), 0);
    assert.equal(cantidadLlamadas('commit'), 1);
});


test('La asignación respeta el orden completo de bloqueo', async () => {
    await asignar([3, 4, 5]);

    verificarOrden(
        'bloquearContexto',
        'bloquearEquipos'
    );

    verificarOrden(
        'bloquearEquipos',
        'bloquearInscripcion'
    );

    verificarOrden(
        'bloquearInscripcion',
        'bloquearZonas'
    );

    verificarOrden(
        'bloquearZonas',
        'bloquearAsignacion'
    );

    verificarOrden(
        'bloquearAsignacion',
        'crear'
    );

    verificarOrden(
        'crear',
        'obtenerPorEquipo'
    );

    verificarOrden(
        'obtenerPorEquipo',
        'commit'
    );
});


test('Ordena los equipos por identificador antes de bloquearlos', async () => {
    await asignar([5, 3, 4]);

    const bloqueo =
        llamadas.find(
            llamada =>
                llamada.metodo === 'bloquearEquipos'
        );

    assert.deepEqual(
        bloqueo.argumentos[0],
        [3, 4, 5]
    );
});


test('Bloquea las inscripciones en orden ascendente de equipo', async () => {
    await asignar([5, 3, 4]);

    const bloqueos = llamadas
        .filter(
            llamada =>
                llamada.metodo === 'bloquearInscripcion'
        )
        .map(
            llamada => llamada.argumentos[1]
        );

    assert.deepEqual(
        bloqueos,
        [3, 4, 5]
    );
});


test('Bloquea las asignaciones en orden ascendente de equipo', async () => {
    await asignar([5, 3, 4]);

    const bloqueos = llamadas
        .filter(
            llamada =>
                llamada.metodo === 'bloquearAsignacion'
        )
        .map(
            llamada => llamada.argumentos[1]
        );

    assert.deepEqual(
        bloqueos,
        [3, 4, 5]
    );
});


test('Valida todas las asignaciones antes de escribir la primera', async () => {
    await asignar([3, 4, 5]);

    assert.equal(
        cantidadLlamadas('bloquearAsignacion'),
        3
    );

    verificarOrden(
        'bloquearAsignacion',
        'crear'
    );
});


test('El traslado respeta el orden de bloqueo establecido', async () => {
    await trasladar();

    verificarOrden(
        'bloquearContexto',
        'bloquearEquipos'
    );

    verificarOrden(
        'bloquearEquipos',
        'bloquearInscripcion'
    );

    verificarOrden(
        'bloquearInscripcion',
        'bloquearZonas'
    );

    verificarOrden(
        'bloquearZonas',
        'bloquearAsignacion'
    );

    verificarOrden(
        'bloquearAsignacion',
        'buscarParticipacionPartidoParaActualizar'
    );

    verificarOrden(
        'buscarParticipacionPartidoParaActualizar',
        'trasladar'
    );

    verificarOrden(
        'trasladar',
        'obtenerPorEquipo'
    );

    verificarOrden(
        'obtenerPorEquipo',
        'commit'
    );
});


test('Bloquea ambas zonas en orden ascendente independientemente del sentido del traslado', async () => {
    buscarAsignacion(100, 1).zona_id =
        51;

    await trasladar(1, 51, 50);

    const bloqueo =
        llamadas.find(
            llamada =>
                llamada.metodo === 'bloquearZonas'
        );

    assert.deepEqual(
        bloqueo.argumentos[1],
        [50, 51]
    );
});


test('La desasignación respeta el orden de bloqueo establecido', async () => {
    await desasignar();

    verificarOrden(
        'bloquearContexto',
        'bloquearEquipos'
    );

    verificarOrden(
        'bloquearEquipos',
        'bloquearInscripcion'
    );

    verificarOrden(
        'bloquearInscripcion',
        'bloquearZonas'
    );

    verificarOrden(
        'bloquearZonas',
        'bloquearAsignacion'
    );

    verificarOrden(
        'bloquearAsignacion',
        'buscarParticipacionPartidoParaActualizar'
    );

    verificarOrden(
        'buscarParticipacionPartidoParaActualizar',
        'eliminar'
    );

    verificarOrden(
        'eliminar',
        'obtenerPorEquipo'
    );

    verificarOrden(
        'obtenerPorEquipo',
        'commit'
    );
});


/* ==================================================
   15 - INDICADORES DEPORTIVOS
   ================================================== */

test('Devuelve indicadores generales correctos', async () => {
    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 2,
            inscriptos: 4,
            asignados: 1,
            sin_asignar: 3,
            retirados_asignados: 1
        }
    );
});


test('Actualiza indicadores después de una asignación individual', async () => {
    await asignar([4]);

    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 2,
            inscriptos: 4,
            asignados: 2,
            sin_asignar: 2,
            retirados_asignados: 1
        }
    );
});


test('Actualiza indicadores después de una asignación múltiple', async () => {
    await asignar([3, 4, 5]);

    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 2,
            inscriptos: 4,
            asignados: 4,
            sin_asignar: 0,
            retirados_asignados: 1
        }
    );

    assert.deepEqual(
        resultado.sin_asignar,
        []
    );
});


test('Trasladar conserva los indicadores generales de la categoría', async () => {
    const antes =
        await listarDistribucion(
            1, 10, 100
        );

    await trasladar();

    const despues =
        await listarDistribucion(
            1, 10, 100
        );

    assert.deepEqual(
        despues.indicadores,
        antes.indicadores
    );
});


test('Trasladar actualiza los indicadores individuales de ambas zonas', async () => {
    await trasladar();

    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    const origen =
        resultado.zonas.find(
            zona => zona.id === 50
        );

    const destino =
        resultado.zonas.find(
            zona => zona.id === 51
        );

    assert.equal(origen.total_asignaciones, 1);
    assert.equal(origen.inscriptos, 0);
    assert.equal(origen.retirados, 1);

    assert.equal(destino.total_asignaciones, 1);
    assert.equal(destino.inscriptos, 1);
    assert.equal(destino.retirados, 0);
});


test('Desasignar actualiza los indicadores generales', async () => {
    await desasignar();

    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 2,
            inscriptos: 4,
            asignados: 0,
            sin_asignar: 4,
            retirados_asignados: 1
        }
    );
});


test('Retirar un equipo asignado actualiza los indicadores vigentes', async () => {
    buscarInscripcion(100, 1).estado =
        'RETIRADO';

    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 2,
            inscriptos: 3,
            asignados: 0,
            sin_asignar: 3,
            retirados_asignados: 2
        }
    );
});


test('Reincorporar un equipo asignado actualiza los indicadores vigentes', async () => {
    buscarInscripcion(100, 2).estado =
        'INSCRIPTO';

    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 2,
            inscriptos: 5,
            asignados: 2,
            sin_asignar: 3,
            retirados_asignados: 0
        }
    );
});


test('Una operación fallida no modifica los indicadores', async () => {
    const antes =
        await listarDistribucion(
            1, 10, 100
        );

    await esperarError(
        () => asignar([4, 7]),
        409
    );

    const despues =
        await listarDistribucion(
            1, 10, 100
        );

    assert.deepEqual(
        despues,
        antes
    );
});


test('Las operaciones no modifican la distribución de otras categorías', async () => {
    const antes =
        await listarDistribucion(
            1, 10, 101
        );

    await asignar([3, 4, 5]);

    await trasladar();

    await desasignar(1, 51);

    const despues =
        await listarDistribucion(
            1, 10, 101
        );

    assert.deepEqual(
        despues,
        antes
    );
});


test('La cantidad de inscriptos equivale a asignados más disponibles', async () => {
    await asignar([4, 5]);

    const resultado =
        await listarDistribucion(
            1, 10, 100
        );

    const indicadores =
        resultado.indicadores;

    assert.equal(
        indicadores.inscriptos,

        indicadores.asignados +
        indicadores.sin_asignar
    );

    assert.equal(
        indicadores.sin_asignar,
        resultado.sin_asignar.length
    );
});


test('Devuelve indicadores en cero para una competición vacía', async () => {
    const resultado =
        await listarDistribucion(
            2, 20, 300
        );

    assert.deepEqual(
        resultado.indicadores,
        {
            zonas: 0,
            inscriptos: 0,
            asignados: 0,
            sin_asignar: 0,
            retirados_asignados: 0
        }
    );
});

/* ==================================================
   16 - DEPENDENCIAS DEL FIXTURE (HU-011)
   ================================================== */

function agregarParticipacion(equipoId = 1, categoriaId = 100) {
    participacionesPartidos.push({
        partido_id: 500,
        categoria_id: categoriaId,
        jornada_id: 1000,
        equipo_id: equipoId,
        zona_id: categoriaId === 101 ? 52 : 50,
        condicion: 'LOCAL'
    });
}

for (const [accion, operar] of [
    ['trasladar', trasladar],
    ['desasignar', desasignar]
]) {
    test(`Impide ${accion} un equipo con partidos asociados`, async () => {
        agregarParticipacion();

        const anteriores = asignaciones.map(copiar);
        const inscripcionesAnteriores = inscripciones.map(copiar);
        const partidosAnteriores = participacionesPartidos.map(copiar);

        await esperarError(
            () => operar(),
            409,
            new RegExp(`No se puede ${accion} al equipo LOS PIBES.*partidos asociados al fixture`)
        );

        verificarSinEscrituras();

        assert.deepEqual(asignaciones, anteriores);
        assert.deepEqual(inscripciones, inscripcionesAnteriores);
        assert.deepEqual(participacionesPartidos, partidosAnteriores);

        assert.equal(
            cantidadLlamadas('buscarParticipacionPartidoParaActualizar'),
            1
        );

        assert.equal(cantidadLlamadas('rollback'), 1);
        assert.equal(cantidadLlamadas('commit'), 0);
    });


    for (const caso of [
        {
            nombre: 'otra categoría',
            equipoId: 1,
            categoriaId: 101
        },
        {
            nombre: 'otro equipo',
            equipoId: 2,
            categoriaId: 100
        }
    ]) {
        test(`Permite ${accion} si los partidos pertenecen a ${caso.nombre}`, async () => {
            agregarParticipacion(
                caso.equipoId,
                caso.categoriaId
            );

            const anteriores = participacionesPartidos.map(copiar);

            const resultado = await operar();

            assert.equal(
                resultado.zona_id,
                accion === 'trasladar' ? 51 : null
            );

            assert.deepEqual(
                participacionesPartidos,
                anteriores
            );

            assert.ok(
                buscarAsignacion(
                    caso.categoriaId,
                    caso.equipoId
                )
            );

            assert.equal(cantidadLlamadas('commit'), 1);
        });
    }


    test(`Permite ${accion} después de eliminar la última dependencia del fixture`, async () => {
        agregarParticipacion();

        await esperarError(
            () => operar(),
            409,
            /partidos asociados al fixture/
        );

        // Simula la eliminación previa y confirmada
        // de un partido pendiente.

        participacionesPartidos = [];

        const resultado = await operar();

        assert.equal(
            resultado.zona_id,
            accion === 'trasladar' ? 51 : null
        );

        assert.ok(buscarInscripcion(100, 1));

        assert.equal(cantidadLlamadas('rollback'), 1);
        assert.equal(cantidadLlamadas('commit'), 1);
    });


    test(`Conserva la restricción de equipo retirado al ${accion}`, async () => {
        agregarParticipacion(2);

        const anteriores = asignaciones.map(copiar);

        await esperarError(
            () => operar(2),
            409,
            /está retirado/
        );

        verificarSinEscrituras();

        assert.deepEqual(asignaciones, anteriores);

        assert.equal(
            cantidadLlamadas('buscarParticipacionPartidoParaActualizar'),
            0
        );
    });


    for (const codigo of [
        'ER_LOCK_DEADLOCK',
        'ER_LOCK_WAIT_TIMEOUT'
    ]) {
        test(`Protege ${accion} ante conflictos de partidos: ${codigo}`, async () => {
            const anteriores = asignaciones.map(copiar);

            simularErrorMySQL(
                'buscarParticipacionPartidoParaActualizar',
                codigo
            );

            await esperarError(
                () => operar(),
                409
            );

            verificarSinEscrituras();

            assert.deepEqual(asignaciones, anteriores);

            assert.equal(cantidadLlamadas('rollback'), 1);
            assert.equal(cantidadLlamadas('commit'), 0);
        });
    }


    test(`No permite ${accion} si falla inesperadamente la consulta de partidos`, async () => {
        const errorOriginal = new Error(
            'Fallo al consultar partidos'
        );

        fallos.buscarParticipacionPartidoParaActualizar =
            errorOriginal;

        const anteriores = asignaciones.map(copiar);

        await assert.rejects(
            () => operar(),
            error => error === errorOriginal
        );

        verificarSinEscrituras();

        assert.deepEqual(asignaciones, anteriores);

        assert.equal(cantidadLlamadas('rollback'), 1);
        assert.equal(cantidadLlamadas('commit'), 0);
    });
}


test('Una asignación nueva no consulta dependencias de partidos', async () => {
    agregarParticipacion();

    const anteriores = participacionesPartidos.map(copiar);

    const resultado = await asignar([4]);

    assert.equal(resultado.total, 1);

    assert.equal(
        buscarAsignacion(100, 4).zona_id,
        51
    );

    assert.deepEqual(
        participacionesPartidos,
        anteriores
    );

    assert.equal(
        cantidadLlamadas('buscarParticipacionPartidoParaActualizar'),
        0
    );
});