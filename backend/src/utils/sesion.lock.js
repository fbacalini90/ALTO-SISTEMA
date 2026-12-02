
'use strict';


/* ==================================================
   ALTO-SISTEMA
   HU-008 — CONTROL DE CONCURRENCIA DE SESIONES
   ================================================== */


/* OPERACIONES PENDIENTES POR SESION */

const operacionesPendientes = new Map();


/* EJECUCION SERIALIZADA */

async function conBloqueoSesion(
    sessionId,
    operacion
) {

    if (
        typeof sessionId !== 'string' ||
        sessionId.length === 0
    ) {

        throw new TypeError(
            'El identificador de sesion no es valido.'
        );

    }

    if (typeof operacion !== 'function') {

        throw new TypeError(
            'La operacion de sesion no es valida.'
        );

    }


    /* RECUPERAR TURNO ANTERIOR */

    const anterior =
        operacionesPendientes.get(sessionId) ??
        Promise.resolve();


    /* RESERVAR NUEVO TURNO */

    let liberar;

    const turno = new Promise(resolve => {

        liberar = resolve;

    });

    operacionesPendientes.set(
        sessionId,
        turno
    );


    /* ESPERAR OPERACIONES ANTERIORES */

    await anterior;


    /* EJECUTAR OPERACION */

    try {

        return await operacion();

    } finally {

        liberar();

        if (
            operacionesPendientes.get(sessionId) === turno
        ) {

            operacionesPendientes.delete(sessionId);

        }

    }

}


/* EXPORTACIONES */

module.exports = {
    conBloqueoSesion
};
