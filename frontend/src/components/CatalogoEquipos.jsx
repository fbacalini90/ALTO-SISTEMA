import {
    useEffect,
    useId,
    useRef,
    useState
} from 'react';

import {
    Library,
    Plus,
    Search,
    RefreshCw,
    CircleCheck,
    CircleAlert,
    Info,
    X
} from 'lucide-react';

import {
    equipoService,
    ESTADOS_EQUIPO,
    LIMITES_EQUIPO,
    normalizarNombreEquipo,
    normalizarBusquedaEquipo
} from '../services/equipo.service';

import {
    useProteccionContexto
} from '../hooks/useProteccionContexto';

import EquiposIndicadores from './EquiposIndicadores';

import EquiposListado from './EquiposListado';

import EquipoFormulario from './EquipoFormulario';

import EquipoConfirmacion from './EquipoConfirmacion';


/* ==================================================
   ALTO-SISTEMA
   HU-009 — EQUIPOS E INSCRIPCIONES
   CATALOGO GLOBAL DE EQUIPOS
   ================================================== */


/* CONSTANTES */

const FILTROS = Object.freeze([

    {
        valor: 'TODOS',
        etiqueta: 'TODOS'
    },

    {
        valor: ESTADOS_EQUIPO.ACTIVO,
        etiqueta: 'ACTIVOS'
    },

    {
        valor: ESTADOS_EQUIPO.ARCHIVADO,
        etiqueta: 'ARCHIVADOS'
    }

]);


/* TRATAMIENTO DE ERRORES */

function obtenerMensajeError(
    error,
    mensajeAlternativo
) {

    return error?.message ||
        mensajeAlternativo;

}


/* ==================================================
   COMPONENTE PRINCIPAL
   ================================================== */

export default function CatalogoEquipos({

    onBloquearPestanas

}) {

    /* IDENTIFICADORES */

    const busquedaId = useId();


    /* REFERENCIAS */

    const operacionRef = useRef(false);


    /* FILTROS */

    const [busqueda, setBusqueda] =
        useState('');

    const [filtroEstado, setFiltroEstado] =
        useState('TODOS');

    const [recarga, setRecarga] =
        useState(0);


    /* RESULTADOS */

    const [resultado, setResultado] =
        useState(null);


    /* OPERACIONES ADMINISTRATIVAS */

    const [formulario, setFormulario] =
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


    /* FILTROS NORMALIZADOS */

    const busquedaNormalizada =
        normalizarBusquedaEquipo(busqueda);

    const hayFiltros =

        busquedaNormalizada !== '' ||

        filtroEstado !== 'TODOS';


    /* IDENTIDAD DE LA CONSULTA */

    const claveConsulta = JSON.stringify([

        busquedaNormalizada,

        filtroEstado,

        recarga

    ]);


    /* RESULTADOS DE LA CONSULTA VIGENTE */

    const resultadoVigente =

        resultado?.clave === claveConsulta

            ? resultado

            : null;

    const cargando =
        resultadoVigente === null;

    const registros =
        resultadoVigente?.equipos ?? [];

    const indicadores =
        resultadoVigente?.indicadores ?? null;

    const errorCarga =
        resultadoVigente?.error ?? '';


    /* PROTECCION DEL CONTEXTO DEPORTIVO */

    const cambiosPendientes = Boolean(

        formulario &&

        normalizarNombreEquipo(
            formulario.nombre
        ) !== formulario.nombreOriginal

    );

    const { cambioEnCurso } =
        useProteccionContexto({

            pendiente:
                cambiosPendientes ||
                Boolean(confirmacion),

            ocupado: procesando,

            consultarOcupado: () =>
                operacionRef.current,

            descartar: () => {

                setFormulario(null);

                setConfirmacion(null);

                setErrorOperacion('');

                setMensaje('');

            }

        });


    /* ESTADOS DE BLOQUEO */

    const ocupado =
        procesando || cambioEnCurso;

    const dialogoAbierto =
        Boolean(formulario || confirmacion);

    const controlesBloqueados =
        ocupado || dialogoAbierto;

    /* ==================================================
       PROTECCION DE LA NAVEGACION ENTRE PESTANAS
       ================================================== */

    useEffect(() => {

        onBloquearPestanas?.(
            controlesBloqueados
        );

        return () => {

            onBloquearPestanas?.(false);

        };

    }, [

        controlesBloqueados,

        onBloquearPestanas

    ]);        

    /* ==================================================
       CONSULTA DEL CATALOGO GLOBAL
       ================================================== */

    useEffect(() => {

        const controlador =
            new AbortController();

        async function cargarEquipos() {

            try {

                const datos =
                    await equipoService.listar(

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

                    equipos: datos.equipos,

                    indicadores: datos.indicadores,

                    error: ''

                });

            } catch (error) {

                if (controlador.signal.aborted) {

                    return;

                }

                setResultado({

                    clave: claveConsulta,

                    equipos: [],

                    indicadores: null,

                    error: obtenerMensajeError(

                        error,

                        'No se pudo cargar el catálogo global.'

                    )

                });

            }

        }


        /* REDUCIR CONSULTAS DURANTE LA ESCRITURA */

        const temporizador =
            window.setTimeout(

                cargarEquipos,

                busquedaNormalizada ? 250 : 0

            );


        /* CANCELAR CONSULTAS OBSOLETAS */

        return () => {

            window.clearTimeout(
                temporizador
            );

            controlador.abort();

        };

    }, [

        busquedaNormalizada,

        filtroEstado,

        claveConsulta

    ]);


    /* ==================================================
       FUNCIONES DE CONSULTA Y FILTRADO
       ================================================== */

    function actualizarListado() {

        setRecarga(
            anterior => anterior + 1
        );

    }


    function cambiarBusqueda(evento) {

        if (controlesBloqueados) {

            return;

        }

        const valor =
            evento.target.value;

        if (
            normalizarBusquedaEquipo(valor) !==
            busquedaNormalizada
        ) {

            actualizarListado();

        }

        setBusqueda(valor);

    }


    function cambiarFiltro(estado) {

        if (
            controlesBloqueados ||
            estado === filtroEstado
        ) {

            return;

        }

        setFiltroEstado(estado);

        actualizarListado();

    }


    function limpiarFiltros() {

        if (controlesBloqueados) {

            return;

        }

        setBusqueda('');

        setFiltroEstado('TODOS');

        actualizarListado();

    }


    function recargarCatalogo() {

        if (controlesBloqueados) {

            return;

        }

        actualizarListado();

    }


    /* ==================================================
       FORMULARIO DE EQUIPOS
       ================================================== */

    function abrirCreacion() {

        if (controlesBloqueados) {

            return;

        }

        setMensaje('');

        setErrorOperacion('');

        setFormulario({

            modo: 'CREAR',

            id: null,

            nombre: '',

            nombreOriginal: ''

        });

    }


    function abrirEdicion(equipo) {

        if (
            controlesBloqueados ||
            cargando ||
            errorCarga
        ) {

            return;

        }

        setMensaje('');

        setErrorOperacion('');

        setFormulario({

            modo: 'EDITAR',

            id: equipo.id,

            nombre: equipo.nombre,

            nombreOriginal: equipo.nombre

        });

    }


    function cambiarNombre(nombre) {

        if (
            ocupado ||
            operacionRef.current
        ) {

            return;

        }

        setFormulario(anterior =>

            anterior

                ? {

                    ...anterior,

                    nombre

                }

                : null

        );

        setErrorOperacion('');

    }


    function cerrarFormulario() {

        if (
            ocupado ||
            operacionRef.current
        ) {

            return;

        }

        setFormulario(null);

        setErrorOperacion('');

    }


    /* GUARDAR EQUIPO */

    async function guardarEquipo(nombre) {

        if (
            !formulario ||
            ocupado ||
            operacionRef.current
        ) {

            return;

        }

        const datosFormulario =
            formulario;


        /* BLOQUEO INMEDIATO */

        operacionRef.current = true;

        setProcesando(true);

        setErrorOperacion('');

        setMensaje('');

        try {

            let respuesta;

            if (
                datosFormulario.modo === 'EDITAR'
            ) {

                respuesta =
                    await equipoService.actualizar(

                        datosFormulario.id,

                        { nombre }

                    );

            } else {

                respuesta =
                    await equipoService.crear(

                        { nombre }

                    );

            }

            setMensaje(

                respuesta.mensaje ||

                (

                    datosFormulario.modo === 'EDITAR'

                        ? 'Equipo actualizado correctamente.'

                        : 'Equipo creado correctamente.'

                )

            );

            setFormulario(null);

            actualizarListado();

        } catch (error) {

            setErrorOperacion(

                obtenerMensajeError(

                    error,

                    'No se pudo guardar el equipo.'

                )

            );

        } finally {

            operacionRef.current = false;

            setProcesando(false);

        }

    }


    /* ==================================================
       CONFIRMACIONES ADMINISTRATIVAS
       ================================================== */

    function solicitarCambioEstado(equipo) {

        if (
            controlesBloqueados ||
            cargando ||
            errorCarga
        ) {

            return;

        }

        setMensaje('');

        setErrorOperacion('');

        setConfirmacion({

            operacion:

                equipo.estado === ESTADOS_EQUIPO.ACTIVO

                    ? 'ARCHIVAR_EQUIPO'

                    : 'REACTIVAR_EQUIPO',

            registro: equipo

        });

    }


    function solicitarEliminacion(equipo) {

        if (
            controlesBloqueados ||
            cargando ||
            errorCarga
        ) {

            return;

        }

        setMensaje('');

        setErrorOperacion('');

        setConfirmacion({

            operacion: 'ELIMINAR_EQUIPO',

            registro: equipo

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


    /* EJECUTAR OPERACION CONFIRMADA */

    async function confirmarOperacion(datos) {

        if (
            !confirmacion ||
            datos !== confirmacion ||
            ocupado ||
            operacionRef.current
        ) {

            return;

        }

        const equipo =
            datos.registro;

        if (!equipo) {

            return;

        }


        /* BLOQUEO INMEDIATO */

        operacionRef.current = true;

        setProcesando(true);

        setErrorOperacion('');

        setMensaje('');

        try {

            let respuesta;

            switch (datos.operacion) {

                case 'ARCHIVAR_EQUIPO':

                    respuesta =
                        await equipoService.archivar(

                            equipo.id

                        );

                    break;


                case 'REACTIVAR_EQUIPO':

                    respuesta =
                        await equipoService.reactivar(

                            equipo.id

                        );

                    break;


                case 'ELIMINAR_EQUIPO':

                    respuesta =
                        await equipoService.eliminar(

                            equipo.id

                        );

                    break;


                default:

                    throw new Error(
                        'Operación administrativa inválida.'
                    );

            }

            setMensaje(

                respuesta.mensaje ||

                'Operación completada correctamente.'

            );

            setConfirmacion(null);

            actualizarListado();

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

            className="equipos-panel equipos-catalogo"

            aria-label="Catálogo global de equipos"

            aria-busy={procesando}

        >

            {/* CABECERA */}

            <header className="equipos-panel-cabecera">

                <div className="equipos-panel-identidad">

                    <div className="equipos-panel-titulo">

                        <Library aria-hidden="true" />

                        <h2>

                            CATÁLOGO GLOBAL

                        </h2>

                    </div>

                    <p>

                        Administración centralizada de equipos,
                        independiente de las competiciones.

                    </p>

                </div>


                {/* ACCIONES PRINCIPALES */}

                <div className="equipos-panel-acciones">

                    <button

                        type="button"

                        className="as-button as-button-secondary as-button-icon"

                        aria-label="Actualizar catálogo"

                        title="Actualizar catálogo"

                        disabled={
                            controlesBloqueados ||
                            cargando
                        }

                        onClick={recargarCatalogo}

                    >

                        <RefreshCw aria-hidden="true" />

                    </button>

                    <button

                        type="button"

                        className="as-button as-button-primary"

                        disabled={controlesBloqueados}

                        onClick={abrirCreacion}

                    >

                        <Plus aria-hidden="true" />

                        NUEVO EQUIPO

                    </button>

                </div>

            </header>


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

                !formulario &&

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


            {/* INDICADORES GENERALES */}

            <EquiposIndicadores

                modo="CATALOGO"

                indicadores={indicadores}

                cargando={cargando}

                error={errorCarga}

            />


            {/* INFORMACION DEL CATALOGO */}

            <div className="as-alert as-alert-info">

                <Info aria-hidden="true" />

                <div className="as-alert-content">

                    Los equipos registrados en este catálogo
                    pueden participar en distintas categorías,
                    ediciones y torneos sin duplicar su identidad.

                </div>

            </div>


            {/* BUSQUEDA Y FILTROS */}

            <div className="as-toolbar equipos-herramientas">

                <div className="as-search equipos-busqueda">

                    <label

                        htmlFor={busquedaId}

                        className="as-sr-only"

                    >

                        Buscar equipo por nombre

                    </label>

                    <Search aria-hidden="true" />

                    <input

                        id={busquedaId}

                        type="search"

                        className="as-input"

                        value={busqueda}

                        placeholder="Buscar equipo por nombre..."

                        maxLength={LIMITES_EQUIPO.BUSQUEDA}

                        autoComplete="off"

                        disabled={controlesBloqueados}

                        onChange={cambiarBusqueda}

                    />

                </div>


                {/* FILTROS POR ESTADO */}

                <div

                    className="as-filters equipos-filtros"

                    aria-label="Filtrar equipos por estado"

                >

                    {FILTROS.map(filtro => (

                        <button

                            key={filtro.valor}

                            type="button"

                            className="as-filter"

                            aria-pressed={
                                filtroEstado === filtro.valor
                            }

                            disabled={controlesBloqueados}

                            onClick={() =>
                                cambiarFiltro(filtro.valor)
                            }

                        >

                            {filtro.etiqueta}

                        </button>

                    ))}

                </div>

            </div>


            {/* LISTADO DE EQUIPOS */}

            <EquiposListado

                modo="CATALOGO"

                registros={registros}

                cargando={cargando}

                error={errorCarga}

                ocupado={controlesBloqueados}

                soloLectura={false}

                hayFiltros={hayFiltros}

                onEditar={abrirEdicion}

                onCambiarEstado={solicitarCambioEstado}

                onEliminar={solicitarEliminacion}

                onLimpiarFiltros={limpiarFiltros}

                onReintentar={recargarCatalogo}

            />


            {/* FORMULARIO DE CREACION Y EDICION */}

            {formulario && (

                <EquipoFormulario

                    key={
                        `${formulario.modo}-${formulario.id ?? 'nuevo'}`
                    }

                    modo={formulario.modo}

                    nombre={formulario.nombre}

                    guardando={ocupado}

                    error={errorOperacion}

                    onCambiarNombre={cambiarNombre}

                    onGuardar={guardarEquipo}

                    onCancelar={cerrarFormulario}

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

                onConfirmar={confirmarOperacion}

                onCancelar={cancelarConfirmacion}

            />

        </section>

    );

}