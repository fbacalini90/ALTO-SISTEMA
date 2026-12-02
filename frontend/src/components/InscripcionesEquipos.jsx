import {
    useEffect,
    useId,
    useRef,
    useState
} from 'react';

import {
    ClipboardList,
    Plus,
    Search,
    RefreshCw,
    CircleCheck,
    CircleAlert,
    Info,
    LockKeyhole,
    X
} from 'lucide-react';

import {
    equipoService,
    LIMITES_EQUIPO,
    normalizarBusquedaEquipo
} from '../services/equipo.service';

import {
    inscripcionService,
    ESTADOS_INSCRIPCION
} from '../services/inscripcion.service';

import {
    useContextoDeportivo
} from '../contexts/ContextoDeportivo';

import {
    useProteccionContexto
} from '../hooks/useProteccionContexto';

import EquiposIndicadores from './EquiposIndicadores';
import EquiposListado from './EquiposListado';
import EquipoFormulario from './EquipoFormulario';
import EquipoConfirmacion from './EquipoConfirmacion';
import InscripcionSelector from './InscripcionSelector';


/* ==================================================
   ALTO-SISTEMA
   HU-009 — EQUIPOS E INSCRIPCIONES
   GESTION DE INSCRIPCIONES DEPORTIVAS
   ================================================== */


/* FILTROS */

const FILTROS = Object.freeze([

    {
        valor: 'TODOS',
        etiqueta: 'TODOS'
    },

    {
        valor: ESTADOS_INSCRIPCION.INSCRIPTO,
        etiqueta: 'INSCRIPTOS'
    },

    {
        valor: ESTADOS_INSCRIPCION.RETIRADO,
        etiqueta: 'RETIRADOS'
    }

]);


/* MENSAJES DE ERROR */

function obtenerMensajeError(
    error,
    alternativo
) {
    return error?.message || alternativo;
}


/* ==================================================
   GESTION DE UNA CATEGORIA
   ================================================== */

function GestionInscripciones({

    torneoId,

    edicionId,

    categoriaId,

    onBloquearPestanas

}) {

    /* CONTEXTO GLOBAL */

    const {

        contexto,

        historico,

        vigente,

        ocupado: operacionContexto

    } = useContextoDeportivo();


    /* IDENTIFICADORES Y REFERENCIAS */

    const busquedaId = useId();

    const operacionRef = useRef(false);


    /* FILTROS DEL LISTADO */

    const [busqueda, setBusqueda] =
        useState('');

    const [filtroEstado, setFiltroEstado] =
        useState('TODOS');

    const [recarga, setRecarga] =
        useState(0);


    /* RESULTADO DEL LISTADO */

    const [resultado, setResultado] =
        useState(null);


    /* SELECTOR DE INSCRIPCION */

    const [selectorAbierto, setSelectorAbierto] =
        useState(false);

    const [busquedaDisponibles, setBusquedaDisponibles] =
        useState('');

    const [seleccionados, setSeleccionados] =
        useState([]);

    const [resultadoDisponibles, setResultadoDisponibles] =
        useState(null);

    const [recargaDisponibles, setRecargaDisponibles] =
        useState(0);


    /* FORMULARIO Y CONFIRMACIONES */

    const [formularioRapido, setFormularioRapido] =
        useState(null);

    const [confirmacion, setConfirmacion] =
        useState(null);

    const [procesando, setProcesando] =
        useState(false);


    /* MENSAJES */

    const [mensaje, setMensaje] =
        useState('');

    const [errorOperacion, setErrorOperacion] =
        useState('');


    /* IDENTIDAD DEPORTIVA */

    const seleccionContexto = {

        torneoId,

        edicionId,

        categoriaId

    };

    const claveContexto = [

        torneoId,

        edicionId,

        categoriaId

    ].join(':');


    /* ESTADOS INSTITUCIONALES */

    const claveInstitucional = [

        contexto?.torneo?.estado,

        contexto?.edicion?.estado,

        contexto?.categoria?.estado,

        historico,

        vigente

    ].join(':');


    /* FILTROS NORMALIZADOS */

    const busquedaNormalizada =
        normalizarBusquedaEquipo(busqueda);

    const busquedaDisponiblesNormalizada =
        normalizarBusquedaEquipo(
            busquedaDisponibles
        );

    const hayFiltros =

        busquedaNormalizada !== '' ||

        filtroEstado !== 'TODOS';


    /* IDENTIDAD DE LAS CONSULTAS */

    const claveConsulta = JSON.stringify([

        claveContexto,

        claveInstitucional,

        busquedaNormalizada,

        filtroEstado,

        recarga

    ]);

    const claveConsultaDisponibles = JSON.stringify([

        claveContexto,

        claveInstitucional,

        busquedaDisponiblesNormalizada,

        recargaDisponibles

    ]);


    /* RESULTADOS VIGENTES */

    const resultadoVigente =

        resultado?.clave === claveConsulta

            ? resultado

            : null;

    const disponiblesVigentes =

        resultadoDisponibles?.clave ===
            claveConsultaDisponibles

            ? resultadoDisponibles

            : null;


    /* LISTADO PRINCIPAL */

    const cargando =
        resultadoVigente === null;

    const registros =
        resultadoVigente?.datos?.inscripciones ?? [];

    const indicadores =
        resultadoVigente?.datos?.indicadores ?? null;

    const errorCarga =
        resultadoVigente?.error ?? '';


    /* EQUIPOS DISPONIBLES */

    const cargandoDisponibles =

        selectorAbierto &&

        disponiblesVigentes === null;

    const equiposDisponibles =
        disponiblesVigentes?.datos?.equipos ?? [];

    const errorDisponibles =
        disponiblesVigentes?.error ?? '';


    /* CONTEXTO DEVUELTO POR EL BACKEND */

    const datosContexto =

        resultadoVigente?.datos

            ? {

                torneo:
                    resultadoVigente.datos.torneo,

                edicion:
                    resultadoVigente.datos.edicion,

                categoria:
                    resultadoVigente.datos.categoria

            }

            : contexto;


    /* HABILITACION DE OPERACIONES */

    const contextoHabilitado =

        vigente &&

        !historico &&

        resultadoVigente?.datos?.contexto_habilitado === true;

    const soloLectura =
        !contextoHabilitado;


    /* ==================================================
       PROTECCION DEL CONTEXTO DEPORTIVO
       ================================================== */

    const cambiosPendientes = Boolean(

        selectorAbierto ||

        seleccionados.length > 0 ||

        formularioRapido ||

        confirmacion

    );

    const { cambioEnCurso } =
        useProteccionContexto({

            pendiente: cambiosPendientes,

            ocupado: procesando,

            consultarOcupado: () =>
                operacionRef.current,

            descartar: () => {

                setSelectorAbierto(false);

                setSeleccionados([]);

                setBusquedaDisponibles('');

                setResultadoDisponibles(null);

                setFormularioRapido(null);

                setConfirmacion(null);

                setErrorOperacion('');

                setMensaje('');

            }

        });


    /* ESTADOS DE BLOQUEO */

    const ocupado =

        procesando ||

        cambioEnCurso ||

        Boolean(operacionContexto);

    const dialogoAbierto =
        Boolean(formularioRapido || confirmacion);

    const controlesBloqueados =

        ocupado ||

        dialogoAbierto;

    /* ==================================================
       PROTECCION DE LA NAVEGACION ENTRE PESTANAS
       ================================================== */

    const bloquearPestanas =

        controlesBloqueados ||

        cambiosPendientes;

    useEffect(() => {

        onBloquearPestanas?.(
            bloquearPestanas
        );

        return () => {

            onBloquearPestanas?.(false);

        };

    }, [

        bloquearPestanas,

        onBloquearPestanas

    ]);

    /* ==================================================
       CONSULTA DE INSCRIPCIONES
       ================================================== */

    useEffect(() => {

        if (!vigente) {
            return;
        }

        const controlador =
            new AbortController();

        async function cargarInscripciones() {

            try {

                const datos =
                    await inscripcionService.listar(

                        {
                            torneoId,
                            edicionId,
                            categoriaId
                        },

                        {
                            busqueda:
                                busquedaNormalizada,

                            estado:
                                filtroEstado === 'TODOS'

                                    ? null

                                    : filtroEstado
                        },

                        {
                            signal:
                                controlador.signal
                        }

                    );

                if (controlador.signal.aborted) {
                    return;
                }

                setResultado({

                    clave: claveConsulta,

                    datos,

                    error: ''

                });

            } catch (error) {

                if (controlador.signal.aborted) {
                    return;
                }

                setResultado({

                    clave: claveConsulta,

                    datos: null,

                    error: obtenerMensajeError(

                        error,

                        'No se pudieron recuperar las inscripciones.'

                    )

                });

            }

        }

        const temporizador =
            window.setTimeout(

                cargarInscripciones,

                busquedaNormalizada ? 250 : 0

            );

        return () => {

            window.clearTimeout(temporizador);

            controlador.abort();

        };

    }, [

        torneoId,

        edicionId,

        categoriaId,

        vigente,

        busquedaNormalizada,

        filtroEstado,

        claveConsulta

    ]);


    /* ==================================================
       CONSULTA DE EQUIPOS DISPONIBLES
       ================================================== */

    useEffect(() => {

        if (
            !selectorAbierto ||
            !contextoHabilitado
        ) {
            return;
        }

        const controlador =
            new AbortController();

        async function cargarDisponibles() {

            try {

                const datos =
                    await inscripcionService.listarDisponibles(

                        {
                            torneoId,
                            edicionId,
                            categoriaId
                        },

                        {
                            busqueda:
                                busquedaDisponiblesNormalizada
                        },

                        {
                            signal:
                                controlador.signal
                        }

                    );

                if (controlador.signal.aborted) {
                    return;
                }

                setResultadoDisponibles({

                    clave: claveConsultaDisponibles,

                    datos,

                    error: ''

                });

            } catch (error) {

                if (controlador.signal.aborted) {
                    return;
                }

                setResultadoDisponibles({

                    clave: claveConsultaDisponibles,

                    datos: null,

                    error: obtenerMensajeError(

                        error,

                        'No se pudieron recuperar los equipos disponibles.'

                    )

                });

            }

        }

        const temporizador =
            window.setTimeout(

                cargarDisponibles,

                busquedaDisponiblesNormalizada

                    ? 250

                    : 0

            );

        return () => {

            window.clearTimeout(temporizador);

            controlador.abort();

        };

    }, [

        torneoId,

        edicionId,

        categoriaId,

        selectorAbierto,

        contextoHabilitado,

        busquedaDisponiblesNormalizada,

        claveConsultaDisponibles

    ]);


    /* ==================================================
       CONSULTAS Y FILTROS
       ================================================== */

    function actualizarListado() {

        setRecarga(
            anterior => anterior + 1
        );

    }


    function actualizarDisponibles() {

        setRecargaDisponibles(
            anterior => anterior + 1
        );

    }


    function recargarInscripciones() {

        if (controlesBloqueados) {
            return;
        }

        actualizarListado();

        if (selectorAbierto) {

            actualizarDisponibles();

        }

    }


    function cambiarBusqueda(evento) {

        if (controlesBloqueados) {
            return;
        }

        setBusqueda(
            evento.target.value
        );

    }


    function cambiarFiltro(estado) {

        if (
            controlesBloqueados ||
            estado === filtroEstado
        ) {
            return;
        }

        setFiltroEstado(estado);

    }


    function limpiarFiltros() {

        if (controlesBloqueados) {
            return;
        }

        setBusqueda('');

        setFiltroEstado('TODOS');

        actualizarListado();

    }


    /* ==================================================
       SELECTOR DE INSCRIPCION
       ================================================== */

    function abrirSelector() {

        if (

            controlesBloqueados ||

            selectorAbierto ||

            !contextoHabilitado ||

            cargando ||

            errorCarga

        ) {
            return;
        }

        setMensaje('');

        setErrorOperacion('');

        setSeleccionados([]);

        setBusquedaDisponibles('');

        setResultadoDisponibles(null);

        actualizarDisponibles();

        setSelectorAbierto(true);

    }


    function limpiarSelector() {

        setSelectorAbierto(false);

        setSeleccionados([]);

        setBusquedaDisponibles('');

        setResultadoDisponibles(null);

    }


    function cerrarSelector() {

        if (

            controlesBloqueados ||

            operacionRef.current

        ) {
            return;
        }

        limpiarSelector();

        setErrorOperacion('');

    }


    function cambiarBusquedaDisponibles(valor) {

        if (controlesBloqueados) {
            return;
        }

        setBusquedaDisponibles(valor);

    }


    function cambiarSeleccion(equipos) {

        if (

            controlesBloqueados ||

            !contextoHabilitado ||

            !selectorAbierto

        ) {
            return;
        }

        setSeleccionados(equipos);

    }


    function reintentarDisponibles() {

        if (
            controlesBloqueados ||
            !contextoHabilitado
        ) {
            return;
        }

        actualizarDisponibles();

    }


    /* ==================================================
       CREACION RAPIDA DE EQUIPOS
       ================================================== */

    function abrirFormularioRapido() {

        if (

            controlesBloqueados ||

            !contextoHabilitado ||

            !selectorAbierto

        ) {
            return;
        }

        setErrorOperacion('');

        setFormularioRapido({

            nombre: ''

        });

    }


    function cambiarNombreRapido(nombre) {

        if (
            ocupado ||
            operacionRef.current
        ) {
            return;
        }

        setFormularioRapido(anterior =>

            anterior

                ? {
                    ...anterior,
                    nombre
                }

                : null

        );

        setErrorOperacion('');

    }


    function cerrarFormularioRapido() {

        if (
            ocupado ||
            operacionRef.current
        ) {
            return;
        }

        setFormularioRapido(null);

        setErrorOperacion('');

    }


    /* GUARDAR NUEVO EQUIPO GLOBAL */

    async function guardarEquipoRapido(nombre) {

        if (

            !formularioRapido ||

            !selectorAbierto ||

            !contextoHabilitado ||

            ocupado ||

            operacionRef.current

        ) {
            return;
        }

        operacionRef.current = true;

        setProcesando(true);

        setErrorOperacion('');

        setMensaje('');

        try {

            const respuesta =
                await equipoService.crear({

                    nombre

                });

            const equipo =
                respuesta.equipo;

            if (!equipo?.id) {

                throw new Error(
                    'El servidor no devolvió el equipo creado. Actualizá el catálogo antes de reintentar.'
                );

            }


            /* SELECCION AUTOMATICA */

            setSeleccionados(anterior => {

                const existe = anterior.some(

                    item =>
                        Number(item.id) ===
                        Number(equipo.id)

                );

                return existe

                    ? anterior

                    : [
                        ...anterior,
                        equipo
                    ];

            });


            /* RECUPERAR LISTADO COMPLETO */

            setBusquedaDisponibles('');

            actualizarDisponibles();

            setFormularioRapido(null);

            setMensaje(

                `${equipo.nombre} fue creado en el catálogo global y agregado a la selección. Todavía no está inscripto.`

            );

        } catch (error) {

            setErrorOperacion(

                obtenerMensajeError(

                    error,

                    'No se pudo crear el equipo.'

                )

            );

        } finally {

            operacionRef.current = false;

            setProcesando(false);

        }

    }


    /* ==================================================
       CONFIRMACION DE INSCRIPCIONES
       ================================================== */

    function solicitarInscripcion(equipos) {

        if (

            controlesBloqueados ||

            !contextoHabilitado ||

            !selectorAbierto ||

            cargandoDisponibles ||

            errorDisponibles ||

            equipos.length === 0

        ) {
            return;
        }

        setMensaje('');

        setErrorOperacion('');

        setConfirmacion({

            operacion: 'INSCRIBIR_EQUIPOS',

            equipos: [...equipos],

            contexto: datosContexto,

            claveContexto

        });

    }


    /* ==================================================
       RETIRO Y REINCORPORACION
       ================================================== */

    function solicitarCambioEstado(inscripcion) {

        if (

            controlesBloqueados ||

            !contextoHabilitado ||

            cargando ||

            errorCarga ||

            selectorAbierto

        ) {
            return;
        }

        if (

            inscripcion.estado ===
                ESTADOS_INSCRIPCION.RETIRADO &&

            inscripcion.equipo_estado ===
                'ARCHIVADO'

        ) {
            return;
        }

        setMensaje('');

        setErrorOperacion('');

        setConfirmacion({

            operacion:

                inscripcion.estado ===
                    ESTADOS_INSCRIPCION.INSCRIPTO

                    ? 'RETIRAR_INSCRIPCION'

                    : 'REINCORPORAR_INSCRIPCION',

            registro: inscripcion,

            contexto: datosContexto,

            claveContexto

        });

    }


    /* ==================================================
       ELIMINACION DE INSCRIPCIONES
       ================================================== */

    function solicitarEliminacion(inscripcion) {

        if (

            controlesBloqueados ||

            !contextoHabilitado ||

            cargando ||

            errorCarga ||

            selectorAbierto

        ) {
            return;
        }

        setMensaje('');

        setErrorOperacion('');

        setConfirmacion({

            operacion: 'ELIMINAR_INSCRIPCION',

            registro: inscripcion,

            contexto: datosContexto,

            claveContexto

        });

    }


    function cancelarConfirmacion() {

        if (
            ocupado ||
            operacionRef.current
        ) {
            return;
        }

        setConfirmacion(null);

        setErrorOperacion('');

    }


    /* ==================================================
       EJECUTAR OPERACION CONFIRMADA
       ================================================== */

    async function confirmarOperacion(datos) {

        if (

            !confirmacion ||

            datos !== confirmacion ||

            ocupado ||

            operacionRef.current ||

            !contextoHabilitado ||

            datos.claveContexto !== claveContexto

        ) {
            return;
        }


        /* CONTEXTO FIJO DE LA OPERACION */

        const contextoOperacion = {

            ...seleccionContexto

        };


        /* BLOQUEO INMEDIATO */

        operacionRef.current = true;

        setProcesando(true);

        setErrorOperacion('');

        setMensaje('');

        try {

            let respuesta;

            switch (datos.operacion) {

                /* INSCRIPCION MULTIPLE */

                case 'INSCRIBIR_EQUIPOS':

                    respuesta =
                        await inscripcionService.crear(

                            contextoOperacion,

                            datos.equipos.map(
                                equipo => equipo.id
                            )

                        );

                    limpiarSelector();

                    break;


                /* RETIRAR EQUIPO */

                case 'RETIRAR_INSCRIPCION':

                    respuesta =
                        await inscripcionService.retirar(

                            contextoOperacion,

                            datos.registro.id

                        );

                    break;


                /* REINCORPORAR EQUIPO */

                case 'REINCORPORAR_INSCRIPCION':

                    respuesta =
                        await inscripcionService.reincorporar(

                            contextoOperacion,

                            datos.registro.id

                        );

                    break;


                /* ELIMINAR INSCRIPCION */

                case 'ELIMINAR_INSCRIPCION':

                    respuesta =
                        await inscripcionService.eliminar(

                            contextoOperacion,

                            datos.registro.id

                        );

                    break;


                default:

                    throw new Error(
                        'Operación de inscripción inválida.'
                    );

            }

            setMensaje(

                respuesta.mensaje ||

                'Operación completada correctamente.'

            );

            setConfirmacion(null);

            actualizarListado();

            actualizarDisponibles();

        } catch (error) {

            setErrorOperacion(

                obtenerMensajeError(

                    error,

                    'No se pudo completar la operación.'

                )

            );

        } finally {

            operacionRef.current = false;

            setProcesando(false);

        }

    }


    /* ==================================================
       INTERFAZ
       ================================================== */

    return (

        <section

            className="equipos-panel equipos-inscripciones"

            aria-label="Inscripciones deportivas"

            aria-busy={procesando}

        >

            {/* CABECERA */}

            <header className="equipos-panel-cabecera">

                <div className="equipos-panel-identidad">

                    <div className="equipos-panel-titulo">

                        <ClipboardList aria-hidden="true" />

                        <h2>
                            INSCRIPCIONES
                        </h2>

                    </div>

                    <p>
                        Administración de los equipos
                        participantes en la categoría
                        seleccionada.
                    </p>

                </div>


                {/* ACCIONES PRINCIPALES */}

                <div className="equipos-panel-acciones">

                    <button

                        type="button"

                        className="as-button as-button-secondary as-button-icon"

                        aria-label="Actualizar inscripciones"

                        title="Actualizar inscripciones"

                        disabled={
                            controlesBloqueados ||
                            cargando
                        }

                        onClick={recargarInscripciones}

                    >

                        <RefreshCw aria-hidden="true" />

                    </button>

                    <button

                        type="button"

                        className="as-button as-button-primary"

                        disabled={

                            controlesBloqueados ||

                            soloLectura ||

                            selectorAbierto ||

                            cargando ||

                            Boolean(errorCarga)

                        }

                        onClick={abrirSelector}

                    >

                        <Plus aria-hidden="true" />

                        INSCRIBIR EQUIPOS

                    </button>

                </div>

            </header>


            {/* CONTEXTO DEPORTIVO */}

            <section

                className="equipos-contexto-actual"

                aria-label="Contexto deportivo actual"

            >

                <span className="equipos-confirmacion-etiqueta">

                    CONTEXTO DEPORTIVO

                </span>

                <strong>

                    {datosContexto?.torneo?.nombre}

                </strong>

                <p>

                    {datosContexto?.edicion?.nombre}

                    {' / '}

                    {datosContexto?.categoria?.nombre}

                </p>

                {!cargando && !errorCarga && (

                    <span

                        className={

                            contextoHabilitado

                                ? 'as-status as-status-active'

                                : 'as-status as-status-archived'

                        }

                    >

                        {

                            contextoHabilitado

                                ? 'CONTEXTO HABILITADO'

                                : 'SOLO LECTURA'

                        }

                    </span>

                )}

            </section>


            {/* CONTEXTO HISTORICO */}

            {(

                historico ||

                (

                    !cargando &&

                    !errorCarga &&

                    !contextoHabilitado

                )

            ) && (

                <div

                    className="as-alert as-alert-warning"

                    role="status"

                >

                    <LockKeyhole aria-hidden="true" />

                    <div className="as-alert-content">

                        Este contexto deportivo está
                        disponible únicamente para consulta.
                        No se permiten nuevas inscripciones,
                        retiros, reincorporaciones ni
                        eliminaciones.

                    </div>

                </div>

            )}


            {/* MENSAJE DE EXITO */}

            {mensaje && (

                <div

                    className="as-alert as-alert-success"

                    role="status"

                >

                    <CircleCheck aria-hidden="true" />

                    <div className="as-alert-content">

                        {mensaje}

                    </div>

                    <button

                        type="button"

                        className="as-button as-button-ghost as-button-icon"

                        aria-label="Cerrar mensaje"

                        title="Cerrar mensaje"

                        onClick={() => setMensaje('')}

                    >

                        <X aria-hidden="true" />

                    </button>

                </div>

            )}


            {/* ERROR ADMINISTRATIVO GENERAL */}

            {

                errorOperacion &&

                !formularioRapido &&

                !confirmacion && (

                    <div

                        className="as-alert as-alert-danger"

                        role="alert"

                    >

                        <CircleAlert aria-hidden="true" />

                        <div className="as-alert-content">

                            {errorOperacion}

                        </div>

                        <button

                            type="button"

                            className="as-button as-button-ghost as-button-icon"

                            aria-label="Cerrar mensaje de error"

                            title="Cerrar mensaje de error"

                            onClick={() =>
                                setErrorOperacion('')
                            }

                        >

                            <X aria-hidden="true" />

                        </button>

                    </div>

                )

            }


            {/* INDICADORES */}

            <EquiposIndicadores

                modo="INSCRIPCIONES"

                indicadores={indicadores}

                cargando={cargando}

                error={errorCarga}

            />


            {/* INFORMACION DE PARTICIPACION */}

            <div className="as-alert as-alert-info">

                <Info aria-hidden="true" />

                <div className="as-alert-content">

                    Cada inscripción corresponde
                    exclusivamente a esta categoría.
                    Retirar un equipo no lo elimina
                    del catálogo global ni modifica
                    sus participaciones en otras
                    competiciones.

                </div>

            </div>


            {/* SELECTOR DE EQUIPOS */}

            {selectorAbierto && (

                <InscripcionSelector

                    contexto={datosContexto}

                    equipos={equiposDisponibles}

                    seleccionados={seleccionados}

                    busqueda={busquedaDisponibles}

                    cargando={

                        cargandoDisponibles &&

                        contextoHabilitado

                    }

                    procesando={controlesBloqueados}

                    error={errorDisponibles}

                    soloLectura={

                        soloLectura ||

                        disponiblesVigentes?.datos
                            ?.contexto_habilitado === false

                    }

                    onCambiarBusqueda={
                        cambiarBusquedaDisponibles
                    }

                    onCambiarSeleccion={
                        cambiarSeleccion
                    }

                    onCrearEquipo={
                        abrirFormularioRapido
                    }

                    onConfirmar={
                        solicitarInscripcion
                    }

                    onCancelar={
                        cerrarSelector
                    }

                    onReintentar={
                        reintentarDisponibles
                    }

                />

            )}


            {/* BUSQUEDA Y FILTROS */}

            <div className="as-toolbar equipos-herramientas">

                <div className="as-search equipos-busqueda">

                    <label

                        htmlFor={busquedaId}

                        className="as-sr-only"

                    >

                        Buscar equipo inscripto

                    </label>

                    <Search aria-hidden="true" />

                    <input

                        id={busquedaId}

                        type="search"

                        className="as-input"

                        value={busqueda}

                        placeholder="Buscar equipo inscripto..."

                        maxLength={
                            LIMITES_EQUIPO.BUSQUEDA
                        }

                        autoComplete="off"

                        disabled={controlesBloqueados}

                        onChange={cambiarBusqueda}

                    />

                </div>


                {/* FILTROS POR ESTADO */}

                <div

                    className="as-filters equipos-filtros"

                    aria-label="Filtrar inscripciones"

                >

                    {FILTROS.map(filtro => (

                        <button

                            key={filtro.valor}

                            type="button"

                            className="as-filter"

                            aria-pressed={

                                filtroEstado === filtro.valor

                            }

                            disabled={
                                controlesBloqueados
                            }

                            onClick={() =>
                                cambiarFiltro(filtro.valor)
                            }

                        >

                            {filtro.etiqueta}

                        </button>

                    ))}

                </div>

            </div>


            {/* LISTADO DE INSCRIPCIONES */}

            <EquiposListado

                modo="INSCRIPCIONES"

                registros={registros}

                cargando={cargando}

                error={errorCarga}

                ocupado={

                    controlesBloqueados ||

                    selectorAbierto

                }

                soloLectura={soloLectura}

                hayFiltros={hayFiltros}

                onCambiarEstado={
                    solicitarCambioEstado
                }

                onEliminar={
                    solicitarEliminacion
                }

                onLimpiarFiltros={
                    limpiarFiltros
                }

                onReintentar={
                    recargarInscripciones
                }

            />


            {/* FORMULARIO DE CREACION RAPIDA */}

            {formularioRapido && (

                <EquipoFormulario

                    key="creacion-rapida"

                    modo="RAPIDO"

                    nombre={formularioRapido.nombre}

                    guardando={ocupado}

                    error={errorOperacion}

                    onCambiarNombre={
                        cambiarNombreRapido
                    }

                    onGuardar={
                        guardarEquipoRapido
                    }

                    onCancelar={
                        cerrarFormularioRapido
                    }

                />

            )}


            {/* CONFIRMACIONES ADMINISTRATIVAS */}

            <EquipoConfirmacion

                confirmacion={confirmacion}

                procesando={ocupado}

                error={

                    confirmacion

                        ? errorOperacion

                        : null

                }

                onConfirmar={
                    confirmarOperacion
                }

                onCancelar={
                    cancelarConfirmacion
                }

            />

        </section>

    );

}


/* ==================================================
   COMPONENTE EXPORTADO
   AISLAMIENTO ENTRE CONTEXTOS DEPORTIVOS
   ================================================== */

export default function InscripcionesEquipos({

    onBloquearPestanas

}) {

    const {

        seleccion,

        completo

    } = useContextoDeportivo();


    if (!completo) {

        return null;

    }

    const {

        torneoId,

        edicionId,

        categoriaId

    } = seleccion;

    const clave = [

        torneoId,

        edicionId,

        categoriaId

    ].join(':');


    return (

        <GestionInscripciones

            key={clave}

            torneoId={torneoId}

            edicionId={edicionId}

            categoriaId={categoriaId}

            onBloquearPestanas={
                onBloquearPestanas
            }

        />

    );

}