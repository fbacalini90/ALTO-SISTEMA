
import {
    useLayoutEffect,
    useRef
} from 'react';

import {
    useContextoDeportivo
} from '../contexts/ContextoDeportivo';


/* ==================================================
   ALTO-SISTEMA
   HU-008 — CONTEXTO DEPORTIVO GLOBAL
   HOOK DE PROTECCION DE CAMBIOS
   ================================================== */


export function useProteccionContexto({

    pendiente = false,

    ocupado = false,

    consultarOcupado = null,

    descartar = null

} = {}) {

    /* CONTEXTO GLOBAL */

    const {
        registrarProteccion,
        ocupado: operacionContexto
    } = useContextoDeportivo();


    /* ESTADO VIGENTE DEL FORMULARIO */

    const estadoRef = useRef(null);


    /* SINCRONIZACION DEL ESTADO */

    useLayoutEffect(() => {

        estadoRef.current = {

            pendiente,

            ocupado,

            consultarOcupado,

            descartar

        };

    }, [
        pendiente,
        ocupado,
        consultarOcupado,
        descartar
    ]);


    /* REGISTRO DE LA PROTECCION */

    useLayoutEffect(() => {

        function consultarProteccion() {

            const estado = estadoRef.current;

            if (!estado) {

                return {
                    pendiente: false,
                    ocupado: false
                };

            }

            return {

                pendiente: Boolean(
                    estado.pendiente
                ),

                ocupado: Boolean(
                    estado.ocupado ||
                    estado.consultarOcupado?.()
                ),

                descartar: () => {

                    estadoRef.current?.descartar?.();

                }

            };

        }

        const cancelarRegistro =
            registrarProteccion(
                consultarProteccion
            );

        return cancelarRegistro;

    }, [registrarProteccion]);


    /* ESTADO DE CAMBIO GLOBAL */

    return {

        cambioEnCurso:
            operacionContexto === 'cambio'

    };

}
