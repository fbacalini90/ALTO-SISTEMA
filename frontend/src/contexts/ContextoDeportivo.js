
import {
    createContext,
    useContext
} from 'react';


/* ==================================================
   ALTO-SISTEMA
   HU-008 — CONTEXTO DEPORTIVO GLOBAL
   CONTEXTO BASE DE REACT
   ================================================== */


/* CONTEXTO GLOBAL */

export const ContextoDeportivo = createContext(null);

ContextoDeportivo.displayName = 'ContextoDeportivo';


/* HOOK DE ACCESO AL CONTEXTO */

export function useContextoDeportivo() {

    const contexto = useContext(ContextoDeportivo);

    if (contexto === null) {

        throw new Error(
            'useContextoDeportivo debe utilizarse dentro de ProveedorContextoDeportivo.'
        );

    }

    return contexto;

}
