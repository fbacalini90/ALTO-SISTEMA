
import {
    useCallback,
    useEffect,
    useRef,
    useState
} from 'react';

import {
    ContextoDeportivo
} from './ContextoDeportivo';

import {
    contextoService,
    CONTEXTO_VACIO
} from '../services/contexto.service';

import { ApiError } from '../services/api';


/* ==================================================
   ALTO-SISTEMA
   HU-008 — CONTEXTO DEPORTIVO GLOBAL
   PROVEEDOR
   ================================================== */


/* FUNCIONES AUXILIARES */

function obtenerMensajeError(error) {

    return error instanceof ApiError
        ? error.message
        : 'No se pudo completar la operación de contexto deportivo.';

}


function mismaJerarquia(anterior, nueva) {

    return (
        anterior.torneoId === nueva.torneoId &&
        anterior.edicionId === nueva.edicionId &&
        anterior.categoriaId === nueva.categoriaId
    );

}


function mismaSeleccion(anterior, nueva) {

    return (
        mismaJerarquia(anterior, nueva) &&
        anterior.incluirHistoricos ===
            nueva.incluirHistoricos
    );

}


/* PROVEEDOR GLOBAL */

export default function ProveedorContextoDeportivo({
    children
}) {

    /* ESTADOS */

    const [contexto, setContexto] = useState(null);

    const [ocupado, setOcupado] = useState('');

    const [error, setError] = useState('');

    const [vigente, setVigente] = useState(false);

    const [confirmacion, setConfirmacion] =
        useState(null);

    const [selectorAbierto, setSelectorAbierto] =
        useState(false);


    /* REFERENCIAS INTERNAS */

    const contextoRef = useRef(null);

    const operacionRef = useRef(null);

    const montadoRef = useRef(false);

    const proteccionesRef = useRef(new Set());

    const confirmacionRef = useRef(null);


    /* ACTUALIZAR ESTADO GLOBAL */

    const publicarContexto = useCallback(resultado => {

        contextoRef.current = resultado;

        setContexto(resultado);

        setVigente(true);

    }, []);


    /* REGISTRO DE PROTECCIONES */

    const registrarProteccion = useCallback(proteccion => {

        if (typeof proteccion !== 'function') {

            throw new TypeError(
                'La protección de contexto no es válida.'
            );

        }

        proteccionesRef.current.add(proteccion);

        return () => {

            proteccionesRef.current.delete(proteccion);

        };

    }, []);


    /* CONFIRMACION DE CAMBIOS PENDIENTES */

    const solicitarConfirmacion = useCallback(
        (anterior, nueva) => {

            return new Promise(resolve => {

                confirmacionRef.current = resolve;

                setConfirmacion({
                    anterior,
                    nueva
                });

            });

        },
        []
    );


    const responderConfirmacion = useCallback(aceptar => {

        const resolver = confirmacionRef.current;

        confirmacionRef.current = null;

        setConfirmacion(null);

        resolver?.(aceptar === true);

    }, []);


    /* EJECUCION EXCLUSIVA DE OPERACIONES */

    const ejecutarOperacion = useCallback(
        (tipo, tarea) => {

            if (
                operacionRef.current ||
                !montadoRef.current
            ) {
                return Promise.resolve(false);
            }

            const controlador = new AbortController();

            const operacion = {
                tipo,
                controlador,
                promesa: null
            };

            operacionRef.current = operacion;

            setOcupado(tipo);
            setError('');

            operacion.promesa = Promise.resolve()
                .then(async () => {

                    try {

                        if (controlador.signal.aborted) {
                            return false;
                        }

                        return await tarea(
                            controlador.signal
                        );

                    } catch (errorOperacion) {

                        if (
                            controlador.signal.aborted ||
                            errorOperacion.name === 'AbortError'
                        ) {
                            return false;
                        }

                        if (montadoRef.current) {

                            setError(
                                obtenerMensajeError(
                                    errorOperacion
                                )
                            );

                            if (
                                tipo === 'consulta' ||
                                !(errorOperacion instanceof ApiError) ||
                                errorOperacion.status === 0 ||
                                errorOperacion.status === 401 ||
                                errorOperacion.status === 409 ||
                                errorOperacion.status >= 500
                            ) {

                                setVigente(false);

                            }

                        }

                        return false;

                    } finally {

                        if (
                            operacionRef.current === operacion
                        ) {

                            operacionRef.current = null;

                            if (montadoRef.current) {

                                setOcupado('');

                            }

                        }

                    }

                });

            return operacion.promesa;

        },
        []
    );


    /* RECUPERAR Y REVALIDAR CONTEXTO */

    const revalidar = useCallback(async () => {

        while (operacionRef.current) {

            const operacion = operacionRef.current;

            if (operacion.tipo === 'consulta') {

                return operacion.promesa;

            }

            await operacion.promesa;

            if (!montadoRef.current) {
                return false;
            }

        }

        return ejecutarOperacion(

            'consulta',

            async signal => {

                const resultado =
                    await contextoService.obtener({
                        signal
                    });

                if (
                    signal.aborted ||
                    !montadoRef.current
                ) {
                    return false;
                }

                publicarContexto(resultado);

                return true;

            }

        );

    }, [
        ejecutarOperacion,
        publicarContexto
    ]);


    /* CAMBIO PROTEGIDO DE SELECCION */

    const aplicarSeleccion = useCallback(
        (nueva, limpiar = false) => {

            const anterior =
                contextoRef.current?.seleccion;

            if (!anterior) {
                return Promise.resolve(false);
            }

            if (
                !limpiar &&
                mismaSeleccion(anterior, nueva)
            ) {
                return Promise.resolve(true);
            }

            return ejecutarOperacion(

                'cambio',

                async signal => {

                    const cambiaJerarquia =
                        !mismaJerarquia(
                            anterior,
                            nueva
                        );

                    let pendientes = [];


                    /* CONSULTAR PROTECCIONES */

                    if (cambiaJerarquia) {

                        const protecciones = Array.from(
                            proteccionesRef.current,
                            consultar => ({
                                consultar,
                                estado: consultar()
                            })
                        );

                        if (
                            protecciones.some(
                                item => item.estado?.ocupado
                            )
                        ) {

                            setError(
                                'Hay una operación en curso. Esperá a que finalice.'
                            );

                            return false;

                        }

                        pendientes = protecciones.filter(
                            item => item.estado?.pendiente
                        );


                        /* CONFIRMAR DESCARTE */

                        if (pendientes.length > 0) {

                            const autorizado =
                                await solicitarConfirmacion(
                                    contextoRef.current,
                                    nueva
                                );

                            if (
                                !autorizado ||
                                signal.aborted ||
                                !montadoRef.current
                            ) {
                                return false;
                            }

                        }


                        /* REVALIDAR BLOQUEOS */

                        const hayOperacion = Array.from(
                            proteccionesRef.current
                        ).some(
                            consultar =>
                                consultar()?.ocupado
                        );

                        if (hayOperacion) {

                            setError(
                                'Hay una operación en curso.'
                            );

                            return false;

                        }

                    }


                    /* PERSISTIR EN EL BACKEND */

                    const resultado = limpiar

                        ? await contextoService.limpiar({
                            signal
                        })

                        : await contextoService.actualizar(
                            nueva,
                            { signal }
                        );


                    if (
                        signal.aborted ||
                        !montadoRef.current
                    ) {
                        return false;
                    }


                    /* PUBLICAR SELECCION VALIDADA */

                    publicarContexto(resultado);


                    /* DESCARTAR SOLO TRAS EL EXITO */

                    for (const item of pendientes) {

                        if (
                            proteccionesRef.current.has(
                                item.consultar
                            )
                        ) {

                            try {

                                item.estado.descartar?.();

                            } catch (errorDescarte) {

                                console.error(
                                    'Error al descartar cambios:',
                                    errorDescarte
                                );

                                setError(
                                    'El contexto cambió, pero no se pudo limpiar completamente el formulario anterior.'
                                );

                            }

                        }

                    }

                    return true;

                }

            );

        },
        [
            ejecutarOperacion,
            publicarContexto,
            solicitarConfirmacion
        ]
    );


    /* SELECCION DE TORNEO */

    const cambiarTorneo = useCallback(torneoId => {

        const seleccion =
            contextoRef.current?.seleccion;

        if (!seleccion) {
            return Promise.resolve(false);
        }

        if (seleccion.torneoId === torneoId) {
            return Promise.resolve(true);
        }

        return aplicarSeleccion({

            ...seleccion,

            torneoId,

            edicionId: null,

            categoriaId: null

        });

    }, [aplicarSeleccion]);


    /* SELECCION DE EDICION */

    const cambiarEdicion = useCallback(edicionId => {

        const seleccion =
            contextoRef.current?.seleccion;

        if (!seleccion) {
            return Promise.resolve(false);
        }

        if (seleccion.edicionId === edicionId) {
            return Promise.resolve(true);
        }

        return aplicarSeleccion({

            ...seleccion,

            edicionId,

            categoriaId: null

        });

    }, [aplicarSeleccion]);


    /* SELECCION DE CATEGORIA */

    const cambiarCategoria = useCallback(categoriaId => {

        const seleccion =
            contextoRef.current?.seleccion;

        if (!seleccion) {
            return Promise.resolve(false);
        }

        if (seleccion.categoriaId === categoriaId) {
            return Promise.resolve(true);
        }

        return aplicarSeleccion({

            ...seleccion,

            categoriaId

        });

    }, [aplicarSeleccion]);


    /* FILTRO DE HISTORICOS */

    const cambiarHistoricos = useCallback(valor => {

        const seleccion =
            contextoRef.current?.seleccion;

        if (!seleccion) {
            return Promise.resolve(false);
        }

        return aplicarSeleccion({

            ...seleccion,

            incluirHistoricos: valor === true

        });

    }, [aplicarSeleccion]);


    /* LIMPIEZA MANUAL */

    const limpiarContexto = useCallback(() => {

        return aplicarSeleccion(
            { ...CONTEXTO_VACIO },
            true
        );

    }, [aplicarSeleccion]);


    /* SINCRONIZACION Y CICLO DE VIDA */

    useEffect(() => {

        montadoRef.current = true;

        let activo = true;


        /* RECUPERACION INICIAL */

        Promise.resolve().then(() => {

            if (activo) {

                void revalidar();

            }

        });


        /* CAMBIOS INSTITUCIONALES */

        async function sincronizar() {

            const operacion = operacionRef.current;

            if (operacion) {

                await operacion.promesa;

            }

            if (activo && montadoRef.current) {

                void revalidar();

            }

        }


        /* RECUPERACION DEL FOCO */

        function recuperarFoco() {

            if (
                document.visibilityState === 'visible'
            ) {

                void revalidar();

            }

        }


        /* PROTEGER CIERRE DURANTE UN CAMBIO */

        function protegerCierreSesion(evento) {

            if (
                operacionRef.current?.tipo === 'cambio'
            ) {

                evento.preventDefault();

            }

        }


        /* PROTEGER RECARGA DURANTE UN CAMBIO */

        function protegerRecarga(evento) {

            if (
                operacionRef.current?.tipo === 'cambio'
            ) {

                evento.preventDefault();

                evento.returnValue = '';

            }

        }


        /* REGISTRO DE EVENTOS */

        window.addEventListener(
            'alto:competicion-modificada',
            sincronizar
        );

        window.addEventListener(
            'focus',
            recuperarFoco
        );

        document.addEventListener(
            'visibilitychange',
            recuperarFoco
        );

        window.addEventListener(
            'alto:solicitar-cierre-sesion',
            protegerCierreSesion
        );

        window.addEventListener(
            'beforeunload',
            protegerRecarga
        );


        /* LIMPIEZA DEL PROVEEDOR */

        return () => {

            activo = false;

            montadoRef.current = false;

            operacionRef.current?.controlador.abort();

            operacionRef.current = null;

            confirmacionRef.current?.(false);

            confirmacionRef.current = null;

            window.removeEventListener(
                'alto:competicion-modificada',
                sincronizar
            );

            window.removeEventListener(
                'focus',
                recuperarFoco
            );

            document.removeEventListener(
                'visibilitychange',
                recuperarFoco
            );

            window.removeEventListener(
                'alto:solicitar-cierre-sesion',
                protegerCierreSesion
            );

            window.removeEventListener(
                'beforeunload',
                protegerRecarga
            );

        };

    }, [revalidar]);


    /* API DEL CONTEXTO GLOBAL */

    const valor = {

        contexto,

        seleccion:
            contexto?.seleccion ?? CONTEXTO_VACIO,

        completo:
            contexto?.completo === true,

        historico:
            contexto?.historico === true,

        vigente,

        ocupado,

        cargando:
            !contexto && !error,

        error,

        cambiarTorneo,

        cambiarEdicion,

        cambiarCategoria,

        cambiarHistoricos,

        limpiarContexto,

        revalidar,

        registrarProteccion,

        confirmacion,

        responderConfirmacion,

        selectorAbierto,

        setSelectorAbierto

    };


    /* PROVEEDOR */

    return (

        <ContextoDeportivo.Provider value={valor}>

            {children}

        </ContextoDeportivo.Provider>

    );

}
