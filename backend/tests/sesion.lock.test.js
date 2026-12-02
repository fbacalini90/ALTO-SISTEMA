
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { conBloqueoSesion } = require(
    '../src/utils/sesion.lock'
);


/* ==================================================
   ALTO-SISTEMA
   HU-008 — PRUEBAS DE CONCURRENCIA DE SESIONES
   ================================================== */


/* PROMESAS CONTROLADAS */

function crearEspera() {

    let resolver;

    const promesa = new Promise(resolve => {

        resolver = resolve;

    });

    return {
        promesa,
        resolver
    };

}


/* PRUEBAS BASICAS */

test('Ejecuta una operacion y devuelve su resultado', async () => {

    const resultado = await conBloqueoSesion(
        'sesion-basica',
        async () => 123
    );

    assert.equal(resultado, 123);

});


test('Admite operaciones sincronicas', async () => {

    const resultado = await conBloqueoSesion(
        'sesion-sincronica',
        () => 'correcto'
    );

    assert.equal(resultado, 'correcto');

});


/* VALIDACION DE PARAMETROS */

for (const [nombre, valor] of [

    ['nulo', null],
    ['indefinido', undefined],
    ['vacio', ''],
    ['numerico', 123],
    ['objeto', {}],
    ['booleano', true]

]) {

    test(
        `Rechaza identificador de sesion ${nombre}`,
        async () => {

            await assert.rejects(

                () => conBloqueoSesion(
                    valor,
                    async () => {}
                ),

                TypeError

            );

        }
    );

}


for (const [nombre, valor] of [

    ['nula', null],
    ['indefinida', undefined],
    ['texto', 'operacion'],
    ['numero', 123],
    ['objeto', {}]

]) {

    test(
        `Rechaza operacion invalida: ${nombre}`,
        async () => {

            await assert.rejects(

                () => conBloqueoSesion(
                    'sesion-validacion',
                    valor
                ),

                TypeError

            );

        }
    );

}


/* SERIALIZACION */

test(
    'Las operaciones de una misma sesion respetan el orden de llegada',
    { timeout: 3000 },
    async () => {

        const eventos = [];

        const inicio = crearEspera();
        const espera = crearEspera();

        const primera = conBloqueoSesion(

            'sesion-orden',

            async () => {

                eventos.push('inicio-1');

                inicio.resolver();

                await espera.promesa;

                eventos.push('fin-1');

                return 1;

            }

        );

        await inicio.promesa;

        const segunda = conBloqueoSesion(

            'sesion-orden',

            async () => {

                eventos.push('inicio-2');
                eventos.push('fin-2');

                return 2;

            }

        );

        const tercera = conBloqueoSesion(

            'sesion-orden',

            async () => {

                eventos.push('inicio-3');
                eventos.push('fin-3');

                return 3;

            }

        );

        await Promise.resolve();

        try {

            assert.deepEqual(
                eventos,
                ['inicio-1']
            );

        } finally {

            espera.resolver();

        }

        const resultados = await Promise.all([
            primera,
            segunda,
            tercera
        ]);

        assert.deepEqual(
            resultados,
            [1, 2, 3]
        );

        assert.deepEqual(eventos, [

            'inicio-1',
            'fin-1',
            'inicio-2',
            'fin-2',
            'inicio-3',
            'fin-3'

        ]);

    }
);


/* INDEPENDENCIA ENTRE SESIONES */

test(
    'Una sesion bloqueada no impide operar sobre otra',
    { timeout: 3000 },
    async () => {

        const inicio = crearEspera();
        const espera = crearEspera();

        const primera = conBloqueoSesion(

            'sesion-independiente-A',

            async () => {

                inicio.resolver();

                await espera.promesa;

                return 'A';

            }

        );

        await inicio.promesa;

        try {

            const segunda = await conBloqueoSesion(

                'sesion-independiente-B',

                async () => 'B'

            );

            assert.equal(segunda, 'B');

        } finally {

            espera.resolver();

        }

        assert.equal(
            await primera,
            'A'
        );

    }
);


/* RECUPERACION ANTE ERRORES */

test(
    'Libera el bloqueo despues de un error asincronico',
    { timeout: 3000 },
    async () => {

        const errorEsperado = new Error(
            'Error simulado'
        );

        await assert.rejects(

            () => conBloqueoSesion(

                'sesion-error-asincronico',

                async () => {

                    throw errorEsperado;

                }

            ),

            error => error === errorEsperado

        );

        const resultado = await conBloqueoSesion(

            'sesion-error-asincronico',

            async () => 'recuperada'

        );

        assert.equal(
            resultado,
            'recuperada'
        );

    }
);


test(
    'Libera el bloqueo despues de un error sincronico',
    { timeout: 3000 },
    async () => {

        await assert.rejects(

            () => conBloqueoSesion(

                'sesion-error-sincronico',

                () => {

                    throw new Error(
                        'Error sincronico'
                    );

                }

            ),

            /Error sincronico/

        );

        const resultado = await conBloqueoSesion(

            'sesion-error-sincronico',

            () => 'recuperada'

        );

        assert.equal(
            resultado,
            'recuperada'
        );

    }
);


test(
    'Una operacion fallida no cancela las operaciones pendientes',
    { timeout: 3000 },
    async () => {

        const inicio = crearEspera();
        const espera = crearEspera();

        const primera = conBloqueoSesion(

            'sesion-error-pendiente',

            async () => {

                inicio.resolver();

                await espera.promesa;

                throw new Error(
                    'Fallo de primera operacion'
                );

            }

        );

        const rechazo = assert.rejects(

            primera,

            /Fallo de primera operacion/

        );

        await inicio.promesa;

        const segunda = conBloqueoSesion(

            'sesion-error-pendiente',

            async () => 'segunda correcta'

        );

        const tercera = conBloqueoSesion(

            'sesion-error-pendiente',

            async () => 'tercera correcta'

        );

        espera.resolver();

        await rechazo;

        assert.equal(
            await segunda,
            'segunda correcta'
        );

        assert.equal(
            await tercera,
            'tercera correcta'
        );

    }
);


/* CONCURRENCIA MULTIPLE */

test(
    'Serializa 50 operaciones sin superposiciones',
    { timeout: 3000 },
    async () => {

        let operacionesActivas = 0;
        let maximoSimultaneas = 0;
        let contador = 0;

        const operaciones = Array.from(

            { length: 50 },

            () => conBloqueoSesion(

                'sesion-multiple',

                async () => {

                    operacionesActivas++;

                    maximoSimultaneas = Math.max(
                        maximoSimultaneas,
                        operacionesActivas
                    );

                    const anterior = contador;

                    await new Promise(resolve => {

                        setImmediate(resolve);

                    });

                    contador = anterior + 1;

                    operacionesActivas--;

                }

            )

        );

        await Promise.all(operaciones);

        assert.equal(contador, 50);

        assert.equal(
            maximoSimultaneas,
            1
        );

        assert.equal(
            operacionesActivas,
            0
        );

    }
);


/* REUTILIZACION DEL BLOQUEO */

test(
    'Permite reutilizar una sesion despues de completar su cola',
    { timeout: 3000 },
    async () => {

        for (let ciclo = 0; ciclo < 10; ciclo++) {

            const resultados = await Promise.all([

                conBloqueoSesion(
                    'sesion-reutilizable',
                    async () => ciclo
                ),

                conBloqueoSesion(
                    'sesion-reutilizable',
                    async () => ciclo + 1
                )

            ]);

            assert.deepEqual(

                resultados,

                [ciclo, ciclo + 1]

            );

        }

    }
);
