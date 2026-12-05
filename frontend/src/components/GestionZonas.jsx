import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState
} from 'react';

import {
    LayoutGrid,
    Plus,
    Search,
    RefreshCw,
    X,
    CircleCheck,
    CircleAlert,
    LoaderCircle
} from 'lucide-react';

import { ApiError } from '../services/api';

import {
    zonaService
} from '../services/zona.service';

import {
    asignacionZonaService
} from '../services/asignacionZona.service';

import {
    useContextoDeportivo
} from '../contexts/ContextoDeportivo';

import {
    useProteccionContexto
} from '../hooks/useProteccionContexto';

import ZonasIndicadores from './ZonasIndicadores';

import ZonaFormulario from './ZonaFormulario';

import ZonaSelectorEquipos from './ZonaSelectorEquipos';

import ZonaConfirmacion from './ZonaConfirmacion';

import ZonasListado from './ZonasListado';


/* ==================================================
   ALTO-SISTEMA
   HU-010 — GESTION DE ZONAS
   COMPONENTE INTEGRADOR
   ================================================== */


/* ==================================================
   FUNCIONES AUXILIARES
   ================================================== */

function obtenerMensajeError(
    error,
    alternativo
) {
    return error instanceof ApiError
        ? error.message
        : alternativo;
}


function validarDistribucion(
    datos,
    contexto
) {
    if (
        !datos ||
        !Array.isArray(datos.zonas) ||
        !Array.isArray(datos.distribucion) ||
        !Array.isArray(datos.sin_asignar) ||
        !datos.indicadores ||
        typeof datos.contexto_habilitado !== 'boolean'
    ) {
        throw new Error(
            'Respuesta de distribución inválida.'
        );
    }

    if (
        Number(datos.torneo?.id) !==
            Number(contexto.torneoId) ||

        Number(datos.edicion?.id) !==
            Number(contexto.edicionId) ||

        Number(datos.categoria?.id) !==
            Number(contexto.categoriaId)
    ) {
        throw new Error(
            'La distribución pertenece a otro contexto deportivo.'
        );
    }

    return datos;
}


/* ==================================================
   GESTION DEL CONTEXTO SELECCIONADO
   ================================================== */

function GestionZonasContexto({
    torneoId,
    edicionId,
    categoriaId,
    onBloquearPestanas
}) {

    /* CONTEXTO GLOBAL */

    const {
        contexto: contextoGlobal,
        historico,
        vigente,
        ocupado: operacionContexto
    } = useContextoDeportivo();


    /* ESTADOS */

    const [resultado, setResultado] =
        useState(null);

    const [revision, setRevision] =
        useState(0);

    const [busqueda, setBusqueda] =
        useState('');

    const [dialogo, setDialogo] =
        useState(null);

    const [seleccionados, setSeleccionados] =
        useState([]);

    const [procesando, setProcesando] =
        useState(false);

    const [mensaje, setMensaje] =
        useState('');

    const [errorOperacion, setErrorOperacion] =
        useState('');

    const [errorDialogo, setErrorDialogo] =
        useState('');


    /* REFERENCIAS */

    const operacionRef = useRef(false);

    const montadoRef = useRef(false);


    /* ==================================================
       CICLO DE VIDA
       ================================================== */

    useEffect(() => {
        montadoRef.current = true;

        return () => {
            montadoRef.current = false;
        };
    }, []);


    /* ==================================================
       PROTECCION DE CAMBIOS
       ================================================== */

    function descartarDialogo() {
        if (operacionRef.current) {
            return;
        }

        setDialogo(null);

        setSeleccionados([]);

        setErrorDialogo('');
    }


    const {
        cambioEnCurso
    } = useProteccionContexto({

        pendiente: Boolean(dialogo),

        ocupado: procesando,

        consultarOcupado:
            () => operacionRef.current,

        descartar: descartarDialogo

    });


    const ocupado =
        procesando ||
        cambioEnCurso ||
        Boolean(operacionContexto);

    const bloquearPestanas =
        ocupado ||
        Boolean(dialogo);


    useLayoutEffect(() => {
        onBloquearPestanas?.(
            bloquearPestanas
        );
    }, [
        bloquearPestanas,
        onBloquearPestanas
    ]);


    useLayoutEffect(() => {
        return () => {
            onBloquearPestanas?.(false);
        };
    }, [onBloquearPestanas]);


    /* ==================================================
       RESULTADO VIGENTE
       ================================================== */

    const resultadoVigente =
        resultado?.revision === revision &&

        resultado?.contextoGlobal ===
            contextoGlobal

            ? resultado

            : null;

    const datos =
        vigente
            ? resultadoVigente?.datos ?? null
            : null;

    const cargando =
        vigente &&
        !resultadoVigente;

    const errorCarga =
        resultadoVigente?.error ?? '';

    const zonas =
        datos?.zonas ?? [];

    const distribucion =
        datos?.distribucion ?? [];

    const disponibles =
        datos?.sin_asignar ?? [];

    const indicadores =
        datos?.indicadores ?? null;

    const soloLectura =
        !vigente ||
        historico ||
        datos?.contexto_habilitado !== true;

    const puedeOperar =
        !soloLectura &&
        !ocupado &&
        !cargando &&
        !errorCarga;

    const puedeAbrirDialogo =
        puedeOperar &&
        !dialogo;


    /* ==================================================
       CARGA DE DISTRIBUCION
       ================================================== */

    useEffect(() => {

        if (!vigente) {
            return undefined;
        }

        const controlador =
            new AbortController();

        let activa = true;

        const contextoSolicitud = {
            torneoId,
            edicionId,
            categoriaId
        };


        async function cargarDistribucion() {
            try {

                const respuesta =
                    await asignacionZonaService
                        .listarDistribucion(
                            contextoSolicitud,
                            {
                                signal: controlador.signal
                            }
                        );

                if (
                    !activa ||
                    controlador.signal.aborted
                ) {
                    return;
                }

                const datosValidados =
                    validarDistribucion(
                        respuesta,
                        contextoSolicitud
                    );

                setResultado({

                    revision,

                    contextoGlobal,

                    datos: datosValidados,

                    error: ''

                });

            } catch (error) {

                if (
                    !activa ||
                    controlador.signal.aborted
                ) {
                    return;
                }

                setResultado({

                    revision,

                    contextoGlobal,

                    datos: null,

                    error: obtenerMensajeError(
                        error,
                        'No se pudo cargar la distribución deportiva.'
                    )

                });

            }
        }


        void cargarDistribucion();


        return () => {
            activa = false;

            controlador.abort();
        };

    }, [
        torneoId,
        edicionId,
        categoriaId,
        contextoGlobal,
        vigente,
        revision
    ]);


    /* ==================================================
       ACTUALIZAR DISTRIBUCION
       ================================================== */

    function actualizarDistribucion() {
        setRevision(
            anterior => anterior + 1
        );
    }


    function limpiarMensajes() {
        setMensaje('');

        setErrorOperacion('');

        setErrorDialogo('');
    }


    function reintentar() {
        if (
            ocupado ||
            operacionRef.current
        ) {
            return;
        }

        limpiarMensajes();

        actualizarDistribucion();
    }


    /* ==================================================
       EJECUCION CENTRALIZADA DE OPERACIONES
       ================================================== */

    async function ejecutarOperacion(
        accion,
        mensajeAlternativo
    ) {

        if (
            !puedeOperar ||
            operacionRef.current
        ) {
            return;
        }

        const contextoOperacion = {
            torneoId,
            edicionId,
            categoriaId
        };

        operacionRef.current = true;

        setProcesando(true);

        limpiarMensajes();


        try {

            const respuesta =
                await accion(
                    contextoOperacion
                );

            if (!montadoRef.current) {
                return;
            }

            setMensaje(
                respuesta?.mensaje ??
                mensajeAlternativo
            );

            setDialogo(null);

            setSeleccionados([]);

            actualizarDistribucion();

        } catch (error) {

            if (!montadoRef.current) {
                return;
            }

            const descripcion =
                obtenerMensajeError(
                    error,
                    'No se pudo completar la operación. Intentá nuevamente.'
                );

            setErrorDialogo(
                descripcion
            );

            if (
                error instanceof ApiError &&
                (
                    error.status === 404 ||
                    error.status === 409
                )
            ) {
                actualizarDistribucion();
            }

        } finally {

            operacionRef.current = false;

            if (montadoRef.current) {
                setProcesando(false);
            }

        }

    }


    /* ==================================================
       CREAR ZONA
       ================================================== */

    function abrirCreacion() {
        if (!puedeAbrirDialogo) {
            return;
        }

        limpiarMensajes();

        setDialogo({
            tipo: 'FORMULARIO',
            modo: 'CREAR',
            zonaId: null,
            nombre: ''
        });
    }


    /* ==================================================
       EDITAR ZONA
       ================================================== */

    function abrirEdicion(zona) {
        if (
            !puedeAbrirDialogo ||
            !zonas.some(
                registro =>
                    registro.id === zona?.id
            )
        ) {
            return;
        }

        limpiarMensajes();

        setDialogo({
            tipo: 'FORMULARIO',
            modo: 'EDITAR',
            zonaId: zona.id,
            nombre: zona.nombre
        });
    }


    function cambiarNombre(nombre) {
        if (
            ocupado ||
            operacionRef.current
        ) {
            return;
        }

        setErrorDialogo('');

        setDialogo(anterior => {

            if (
                anterior?.tipo !==
                'FORMULARIO'
            ) {
                return anterior;
            }

            return {
                ...anterior,
                nombre
            };

        });
    }


    async function guardarZona(nombre) {

        if (
            dialogo?.tipo !== 'FORMULARIO' ||
            !puedeOperar
        ) {
            return;
        }

        const formulario = dialogo;

        if (formulario.modo === 'CREAR') {

            await ejecutarOperacion(

                contexto =>
                    zonaService.crear(
                        contexto,
                        { nombre }
                    ),

                'Zona creada correctamente.'

            );

            return;
        }

        if (
            formulario.modo !== 'EDITAR' ||

            !zonas.some(
                zona =>
                    zona.id === formulario.zonaId
            )
        ) {
            setErrorDialogo(
                'La zona seleccionada ya no está disponible.'
            );

            return;
        }

        await ejecutarOperacion(

            contexto =>
                zonaService.actualizar(
                    contexto,
                    formulario.zonaId,
                    { nombre }
                ),

            'Zona actualizada correctamente.'

        );

    }


    /* ==================================================
       ELIMINAR ZONA
       ================================================== */

    function abrirEliminacion(zona) {

        if (!puedeAbrirDialogo) {
            return;
        }

        const zonaActual =
            zonas.find(
                registro =>
                    registro.id === zona?.id
            );

        if (
            !zonaActual ||
            zonaActual.total_asignaciones !== 0
        ) {
            setErrorOperacion(
                'Solo pueden eliminarse zonas sin equipos asignados.'
            );

            return;
        }

        limpiarMensajes();

        setDialogo({
            tipo: 'CONFIRMACION',
            operacion: 'ELIMINAR_ZONA',
            zonaId: zonaActual.id,
            equipoId: null
        });

    }


    /* ==================================================
       ASIGNAR EQUIPOS
       ================================================== */

    function abrirAsignacion(
        zona,
        preseleccion = []
    ) {

        if (
            !puedeAbrirDialogo ||
            disponibles.length === 0 ||

            !zonas.some(
                registro =>
                    registro.id === zona?.id
            )
        ) {
            return;
        }

        const idsDisponibles =
            new Set(
                disponibles.map(
                    equipo => equipo.equipo_id
                )
            );

        const seleccionInicial = [
            ...new Set(preseleccion)
        ].filter(
            equipoId =>
                idsDisponibles.has(equipoId)
        );

        limpiarMensajes();

        setSeleccionados(
            seleccionInicial
        );

        setDialogo({
            tipo: 'ASIGNACION',
            zonaId: zona.id
        });

    }


    function cambiarSeleccion(ids) {

        if (
            ocupado ||
            operacionRef.current
        ) {
            return;
        }

        setErrorDialogo('');

        setSeleccionados(ids);

    }


    async function confirmarAsignacion(
        zonaId,
        equipoIds
    ) {

        if (
            !puedeOperar ||
            dialogo?.tipo !== 'ASIGNACION' ||
            dialogo.zonaId !== zonaId
        ) {
            return;
        }

        const zonaActual =
            zonas.find(
                zona => zona.id === zonaId
            );

        if (!zonaActual) {
            setErrorDialogo(
                'La zona de destino ya no está disponible.'
            );

            return;
        }

        const idsDisponibles =
            new Set(
                disponibles.map(
                    equipo => equipo.equipo_id
                )
            );

        if (
            !Array.isArray(equipoIds) ||
            equipoIds.length === 0 ||

            equipoIds.some(
                equipoId =>
                    !idsDisponibles.has(equipoId)
            )
        ) {
            setErrorDialogo(
                'La disponibilidad de los equipos cambió. Revisá la selección.'
            );

            actualizarDistribucion();

            return;
        }

        await ejecutarOperacion(

            contexto =>
                asignacionZonaService.asignar(
                    contexto,
                    zonaId,
                    equipoIds
                ),

            'Equipos asignados correctamente.'

        );

    }


    /* ==================================================
       VALIDAR EQUIPO ASIGNADO
       ================================================== */

    function buscarEquipoAsignado(
        zona,
        equipo
    ) {
        return distribucion.find(
            registro =>

                registro.equipo_id ===
                    equipo?.equipo_id &&

                registro.zona_id ===
                    zona?.id &&

                registro.inscripcion_estado ===
                    'INSCRIPTO'
        );
    }


    /* ==================================================
       TRASLADAR EQUIPO
       ================================================== */

    function abrirTraslado(
        zona,
        equipo
    ) {

        if (
            !puedeAbrirDialogo ||
            zonas.length < 2
        ) {
            return;
        }

        const equipoActual =
            buscarEquipoAsignado(
                zona,
                equipo
            );

        if (!equipoActual) {
            setErrorOperacion(
                'El equipo no se encuentra disponible para el traslado.'
            );

            return;
        }

        limpiarMensajes();

        setDialogo({
            tipo: 'CONFIRMACION',
            operacion: 'TRASLADAR_EQUIPO',
            zonaId: zona.id,
            equipoId: equipoActual.equipo_id
        });

    }


    /* ==================================================
       DESASIGNAR EQUIPO
       ================================================== */

    function abrirDesasignacion(
        zona,
        equipo
    ) {

        if (!puedeAbrirDialogo) {
            return;
        }

        const equipoActual =
            buscarEquipoAsignado(
                zona,
                equipo
            );

        if (!equipoActual) {
            setErrorOperacion(
                'El equipo no se encuentra disponible para la desasignación.'
            );

            return;
        }

        limpiarMensajes();

        setDialogo({
            tipo: 'CONFIRMACION',
            operacion: 'DESASIGNAR_EQUIPO',
            zonaId: zona.id,
            equipoId: equipoActual.equipo_id
        });

    }


    /* ==================================================
       CONFIRMAR OPERACIONES DEPORTIVAS
       ================================================== */

    async function confirmarOperacion(
        operacion
    ) {

        if (
            !puedeOperar ||
            dialogo?.tipo !== 'CONFIRMACION' ||
            operacion.tipo !== dialogo.operacion ||
            operacion.zonaId !== dialogo.zonaId
        ) {
            return;
        }

        const zonaActual =
            zonas.find(
                zona =>
                    zona.id === operacion.zonaId
            );

        if (!zonaActual) {
            setErrorDialogo(
                'La zona ya no está disponible.'
            );

            return;
        }

        if (
            operacion.tipo ===
            'ELIMINAR_ZONA'
        ) {

            if (
                zonaActual.total_asignaciones !== 0
            ) {
                setErrorDialogo(
                    'La zona conserva equipos asignados.'
                );

                return;
            }

            await ejecutarOperacion(

                contexto =>
                    zonaService.eliminar(
                        contexto,
                        operacion.zonaId
                    ),

                'Zona eliminada correctamente.'

            );

            return;
        }


        if (
            operacion.equipoId !==
            dialogo.equipoId
        ) {
            return;
        }

        const equipoActual =
            buscarEquipoAsignado(
                zonaActual,
                {
                    equipo_id: operacion.equipoId
                }
            );

        if (!equipoActual) {
            setErrorDialogo(
                'El equipo ya no pertenece a la zona o no está inscripto.'
            );

            return;
        }


        /* TRASLADO */

        if (
            operacion.tipo ===
            'TRASLADAR_EQUIPO'
        ) {

            const destinoValido =
                zonas.some(
                    zona =>

                        zona.id ===
                            operacion.zonaDestinoId &&

                        zona.id !==
                            operacion.zonaId
                );

            if (!destinoValido) {
                setErrorDialogo(
                    'Seleccioná una zona de destino válida.'
                );

                return;
            }

            await ejecutarOperacion(

                contexto =>
                    asignacionZonaService.trasladar(

                        contexto,

                        operacion.zonaId,

                        operacion.equipoId,

                        operacion.zonaDestinoId

                    ),

                'Equipo trasladado correctamente.'

            );

            return;
        }


        /* DESASIGNACION */

        if (
            operacion.tipo ===
            'DESASIGNAR_EQUIPO'
        ) {

            await ejecutarOperacion(

                contexto =>
                    asignacionZonaService.desasignar(

                        contexto,

                        operacion.zonaId,

                        operacion.equipoId

                    ),

                'Equipo desasignado correctamente.'

            );

        }

    }


    /* ==================================================
       DATOS VIGENTES DE LOS DIALOGOS
       ================================================== */

    const datosDialogo =
        datos ??
        resultado?.datos ??
        null;

    const zonasDialogo =
        datosDialogo?.zonas ?? [];

    const zonaDialogo =
        zonasDialogo.find(
            zona =>
                zona.id === dialogo?.zonaId
        ) ?? null;

    const equipoDialogo =
        datosDialogo?.distribucion?.find(
            equipo =>
                equipo.equipo_id ===
                dialogo?.equipoId
        ) ?? null;

    const confirmacion =
        dialogo?.tipo === 'CONFIRMACION'

            ? {
                tipo: dialogo.operacion,
                zona: zonaDialogo,
                equipo: equipoDialogo
            }

            : null;

    const formularioDisponible =
        dialogo?.tipo === 'FORMULARIO' &&

        !soloLectura &&

        (
            dialogo.modo === 'CREAR' ||
            Boolean(zonaDialogo)
        );

    const formularioSuspendido =
        dialogo?.tipo === 'FORMULARIO' &&
        !formularioDisponible;


    /* ==================================================
       INTERFAZ PRINCIPAL
       ================================================== */

    return (
        <section className="zonas-gestion">

            {/* CABECERA */}

            <header className="zonas-cabecera">

                <div className="zonas-cabecera-identidad">

                    <div className="zonas-cabecera-icono">

                        <LayoutGrid
                            size={26}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />

                    </div>

                    <div className="zonas-cabecera-titulos">

                        <h2>
                            ZONAS DE COMPETICIÓN
                        </h2>

                        <p>
                            Organizá los equipos inscriptos
                            en las zonas de la categoría.
                        </p>

                    </div>

                </div>

                <button
                    type="button"

                    className="zona-boton zona-boton--primario zonas-nueva"

                    disabled={!puedeAbrirDialogo}

                    onClick={abrirCreacion}
                >
                    <Plus
                        size={19}
                        aria-hidden="true"
                    />

                    NUEVA ZONA

                </button>

            </header>


            {/* INDICADORES */}

            <ZonasIndicadores

                indicadores={indicadores}

                cargando={cargando}

                error={errorCarga}

            />


            {/* MENSAJE EXITOSO */}

            {
                mensaje && (

                    <div
                        className="zonas-mensaje zonas-mensaje--exito"

                        role="status"
                    >

                        <CircleCheck
                            size={20}
                            aria-hidden="true"
                        />

                        <span>
                            {mensaje}
                        </span>

                        <button
                            type="button"

                            className="zonas-mensaje-cerrar"

                            onClick={
                                () => setMensaje('')
                            }

                            aria-label="Cerrar mensaje"
                        >
                            <X
                                size={17}
                                aria-hidden="true"
                            />
                        </button>

                    </div>

                )
            }


            {/* ERROR GENERAL */}

            {
                errorOperacion && (

                    <div
                        className="zonas-mensaje zonas-mensaje--error"

                        role="alert"
                    >

                        <CircleAlert
                            size={20}
                            aria-hidden="true"
                        />

                        <span>
                            {errorOperacion}
                        </span>

                        <button
                            type="button"

                            className="zonas-mensaje-cerrar"

                            onClick={
                                () =>
                                    setErrorOperacion('')
                            }

                            aria-label="Cerrar error"
                        >
                            <X
                                size={17}
                                aria-hidden="true"
                            />
                        </button>

                    </div>

                )
            }


            {/* HERRAMIENTAS */}

            <div className="zonas-herramientas">

                <div className="zonas-busqueda">

                    <Search
                        size={19}
                        aria-hidden="true"
                    />

                    <input
                        type="search"

                        value={busqueda}

                        placeholder="Buscar zona o equipo..."

                        autoComplete="off"

                        disabled={
                            ocupado ||
                            Boolean(dialogo)
                        }

                        aria-label="Buscar zonas o equipos"

                        onChange={
                            evento =>
                                setBusqueda(
                                    evento.target.value
                                )
                        }
                    />

                    {
                        busqueda && (

                            <button
                                type="button"

                                className="zonas-busqueda-limpiar"

                                disabled={
                                    ocupado ||
                                    Boolean(dialogo)
                                }

                                onClick={
                                    () => setBusqueda('')
                                }

                                aria-label="Limpiar búsqueda"

                                title="Limpiar búsqueda"
                            >
                                <X
                                    size={17}
                                    aria-hidden="true"
                                />
                            </button>

                        )
                    }

                </div>

                <button
                    type="button"

                    className="zona-boton zona-boton--secundario zonas-actualizar"

                    disabled={
                        ocupado ||
                        cargando ||
                        Boolean(dialogo)
                    }

                    onClick={reintentar}
                >

                    {
                        cargando

                            ? (
                                <LoaderCircle
                                    className="zona-icono-cargando"
                                    size={18}
                                    aria-hidden="true"
                                />
                            )

                            : (
                                <RefreshCw
                                    size={18}
                                    aria-hidden="true"
                                />
                            )
                    }

                    ACTUALIZAR

                </button>

            </div>


            {/* DISTRIBUCION DEPORTIVA */}

            <ZonasListado

                zonas={zonas}

                distribucion={distribucion}

                busqueda={busqueda}

                cargando={cargando}

                error={errorCarga}

                ocupado={
                    ocupado ||
                    Boolean(dialogo)
                }

                soloLectura={soloLectura}

                onCrear={abrirCreacion}

                onEditar={abrirEdicion}

                onEliminar={abrirEliminacion}

                onAsignar={abrirAsignacion}

                onTrasladar={abrirTraslado}

                onDesasignar={abrirDesasignacion}

                onLimpiarBusqueda={
                    () => setBusqueda('')
                }

                onReintentar={reintentar}

            />


            {/* FORMULARIO DE ZONAS */}

            {
                formularioDisponible && (

                    <ZonaFormulario

                        key={
                            `formulario-${dialogo.modo}-${dialogo.zonaId ?? 'nuevo'}`
                        }

                        modo={dialogo.modo}

                        nombre={dialogo.nombre}

                        guardando={ocupado}

                        error={errorDialogo}

                        onCambiarNombre={cambiarNombre}

                        onGuardar={guardarZona}

                        onCancelar={descartarDialogo}

                    />

                )
            }


            {/* FORMULARIO TEMPORALMENTE SUSPENDIDO */}

            {
                formularioSuspendido && (

                    <div
                        className="zonas-mensaje zonas-mensaje--error"

                        role="status"
                    >

                        <CircleAlert
                            size={20}
                            aria-hidden="true"
                        />

                        <div>

                            <strong>
                                Formulario pendiente
                            </strong>

                            <p>
                                {
                                    cargando

                                        ? 'Estamos actualizando la información de la categoría.'

                                        : 'La zona o el contexto ya no permiten completar esta operación.'
                                }
                            </p>

                            {
                                errorDialogo && (
                                    <p>
                                        {errorDialogo}
                                    </p>
                                )
                            }

                            {
                                errorCarga && (
                                    <p>
                                        {errorCarga}
                                    </p>
                                )
                            }

                            {
                                errorCarga && (

                                    <button
                                        type="button"

                                        className="zona-boton zona-boton--secundario"

                                        disabled={ocupado}

                                        onClick={actualizarDistribucion}
                                    >
                                        REINTENTAR
                                    </button>

                                )
                            }

                            <button
                                type="button"

                                className="zona-boton zona-boton--secundario"

                                disabled={ocupado}

                                onClick={descartarDialogo}
                            >
                                DESCARTAR FORMULARIO
                            </button>

                        </div>

                    </div>

                )
            }


            {/* SELECTOR DE EQUIPOS */}

            {
                dialogo?.tipo === 'ASIGNACION' && (

                    <ZonaSelectorEquipos

                        key={
                            `asignacion-${dialogo.zonaId}`
                        }

                        zona={zonaDialogo}

                        equipos={
                            datosDialogo?.sin_asignar ?? []
                        }

                        seleccionados={seleccionados}

                        procesando={ocupado}

                        soloLectura={
                            soloLectura ||
                            !zonaDialogo
                        }

                        error={
                            errorDialogo ||
                            errorCarga
                        }

                        onCambiarSeleccion={
                            cambiarSeleccion
                        }

                        onConfirmar={
                            confirmarAsignacion
                        }

                        onCancelar={
                            descartarDialogo
                        }

                    />

                )
            }


            {/* CONFIRMACIONES DEPORTIVAS */}

            {
                confirmacion && (

                    <ZonaConfirmacion

                        key={
                            `${dialogo.operacion}-${dialogo.zonaId}-${dialogo.equipoId ?? ''}`
                        }

                        confirmacion={confirmacion}

                        zonas={zonasDialogo}

                        procesando={ocupado}

                        soloLectura={
                            soloLectura ||
                            !zonaDialogo
                        }

                        error={
                            errorDialogo ||
                            errorCarga
                        }

                        onConfirmar={
                            confirmarOperacion
                        }

                        onCancelar={
                            descartarDialogo
                        }

                    />

                )
            }

        </section>
    );
}


/* ==================================================
   COMPONENTE PUBLICO
   ================================================== */

export default function GestionZonas({
    onBloquearPestanas
}) {

    const {
        seleccion,
        completo
    } = useContextoDeportivo();

    if (
        !completo ||
        !seleccion?.torneoId ||
        !seleccion?.edicionId ||
        !seleccion?.categoriaId
    ) {
        return null;
    }

    const {
        torneoId,
        edicionId,
        categoriaId
    } = seleccion;

    const claveContexto =
        `${torneoId}-${edicionId}-${categoriaId}`;

    return (
        <GestionZonasContexto

            key={claveContexto}

            torneoId={torneoId}

            edicionId={edicionId}

            categoriaId={categoriaId}

            onBloquearPestanas={
                onBloquearPestanas
            }

        />
    );
}