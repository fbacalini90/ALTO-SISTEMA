
import { useId } from 'react';

import {
    Layers,
    ChevronDown,
    CircleCheck,
    CircleAlert,
    Archive,
    RefreshCw,
    X
} from 'lucide-react';

import {
    useContextoDeportivo
} from '../contexts/ContextoDeportivo';

import './SelectorContextoDeportivo.css';


/* ==================================================
   ALTO-SISTEMA
   HU-008 — CONTEXTO DEPORTIVO GLOBAL
   SELECTOR ADAPTATIVO
   ================================================== */


/* FORMATEAR ESTADOS */

function formatearEstado(estado) {

    return estado?.replaceAll('_', ' ') ?? '';

}


/* RESUMEN DEL CONTEXTO */

function describirContexto(contexto) {

    const nombres = [

        contexto?.torneo?.nombre,

        contexto?.edicion?.nombre,

        contexto?.categoria?.nombre

    ].filter(Boolean);

    return nombres.length

        ? nombres.join(' / ')

        : 'Sin contexto seleccionado';

}


/* SELECTOR JERARQUICO REUTILIZABLE */

function SelectorNivel({

    etiqueta,

    valor,

    opciones = [],

    placeholder,

    mensajeVacio,

    disabled,

    onChange

}) {

    const id = useId();

    return (

        <div className="contexto-selector-campo">

            <label htmlFor={id}>

                {etiqueta}

            </label>

            <select
                id={id}
                value={valor ?? ''}
                disabled={disabled}
                onChange={evento => {

                    const valorSeleccionado =
                        evento.target.value;

                    void onChange(

                        valorSeleccionado === ''

                            ? null

                            : Number(valorSeleccionado)

                    );

                }}
            >

                <option value="">

                    {placeholder}

                </option>

                {opciones.map(entidad => (

                    <option
                        key={entidad.id}
                        value={entidad.id}
                    >

                        {entidad.nombre}
                        {' — '}
                        {formatearEstado(entidad.estado)}

                    </option>

                ))}

            </select>

            {mensajeVacio && (

                <small className="contexto-selector-ayuda">

                    {mensajeVacio}

                </small>

            )}

        </div>

    );

}


/* COMPONENTE PRINCIPAL */

export default function SelectorContextoDeportivo() {

    const {

        contexto,

        seleccion,

        completo,

        historico,

        vigente,

        ocupado,

        cargando,

        error,

        cambiarTorneo,

        cambiarEdicion,

        cambiarCategoria,

        cambiarHistoricos,

        limpiarContexto,

        revalidar,

        selectorAbierto,

        setSelectorAbierto

    } = useContextoDeportivo();


    /* IDENTIFICADORES */

    const panelId = useId();


    /* ESTADOS DERIVADOS */

    const opciones = contexto?.opciones;

    const bloqueado =
        Boolean(ocupado) ||
        !contexto ||
        !vigente;

    const tieneSeleccion =
        seleccion.torneoId !== null;

    const puedeLimpiar =
        tieneSeleccion ||
        seleccion.incluirHistoricos;

    const resumen =
        describirContexto(contexto);


    /* ESTADO VISUAL */

    let estadoTexto = 'SIN CONTEXTO';

    let estadoClase = 'sin-contexto';

    let IconoEstado = Layers;


    if (cargando) {

        estadoTexto = 'CARGANDO CONTEXTO';

        estadoClase = 'cargando';

        IconoEstado = RefreshCw;

    } else if (ocupado === 'cambio') {

        estadoTexto = 'CAMBIANDO CONTEXTO';

        estadoClase = 'cargando';

        IconoEstado = RefreshCw;

    } else if (!vigente) {

        estadoTexto = 'CONTEXTO SIN VALIDAR';

        estadoClase = 'incompleto';

        IconoEstado = CircleAlert;

    } else if (historico) {

        estadoTexto = completo

            ? 'CONTEXTO HISTÓRICO'

            : 'CONTEXTO HISTÓRICO INCOMPLETO';

        estadoClase = 'historico';

        IconoEstado = Archive;

    } else if (completo) {

        estadoTexto = 'CONTEXTO COMPLETO';

        estadoClase = 'completo';

        IconoEstado = CircleCheck;

    } else if (tieneSeleccion) {

        estadoTexto = 'CONTEXTO INCOMPLETO';

        estadoClase = 'incompleto';

        IconoEstado = CircleAlert;

    }


    /* INTERFAZ */

    return (

        <section
            id="selector-contexto-deportivo"
            className="contexto-selector"
            aria-label="Selector de contexto deportivo"
            aria-busy={Boolean(ocupado)}
        >

            {/* CABECERA COMPACTA PARA MOVILES */}

            <button
                type="button"
                className="contexto-selector-toggle"
                aria-expanded={selectorAbierto}
                aria-controls={panelId}
                onClick={() => {

                    setSelectorAbierto(
                        anterior => !anterior
                    );

                }}
            >

                <Layers
                    className="contexto-selector-icono"
                    aria-hidden="true"
                />

                <span className="contexto-selector-resumen">

                    <span>

                        CONTEXTO DEPORTIVO

                    </span>

                    <strong>

                        {resumen}

                    </strong>

                    <small
                        className={
                            `contexto-selector-estado ${estadoClase}`
                        }
                    >

                        {estadoTexto}

                    </small>

                </span>

                <ChevronDown
                    className={
                        selectorAbierto

                            ? 'contexto-selector-flecha abierta'

                            : 'contexto-selector-flecha'
                    }
                    aria-hidden="true"
                />

            </button>


            {/* PANEL DE SELECCION */}

            <div
                id={panelId}
                className={
                    selectorAbierto

                        ? 'contexto-selector-panel abierto'

                        : 'contexto-selector-panel'
                }
            >

                {/* CABECERA DE ESCRITORIO */}

                <div className="contexto-selector-cabecera">

                    <div className="contexto-selector-titulo">

                        <Layers aria-hidden="true" />

                        <span>

                            CONTEXTO DEPORTIVO

                        </span>

                    </div>

                    <span
                        className={
                            `contexto-selector-estado ${estadoClase}`
                        }
                        role="status"
                    >

                        <IconoEstado aria-hidden="true" />

                        {estadoTexto}

                    </span>

                </div>


                {/* SELECTORES JERARQUICOS */}

                <div className="contexto-selector-campos">

                    <SelectorNivel

                        etiqueta="TORNEO"

                        valor={seleccion.torneoId}

                        opciones={opciones?.torneos}

                        placeholder="Seleccionar torneo"

                        disabled={bloqueado}

                        mensajeVacio={

                            vigente &&
                            opciones?.torneos.length === 0

                                ? 'No hay torneos disponibles.'

                                : ''

                        }

                        onChange={cambiarTorneo}

                    />

                    <SelectorNivel

                        etiqueta="EDICIÓN"

                        valor={seleccion.edicionId}

                        opciones={opciones?.ediciones}

                        placeholder="Seleccionar edición"

                        disabled={

                            bloqueado ||
                            seleccion.torneoId === null

                        }

                        mensajeVacio={

                            vigente &&
                            seleccion.torneoId !== null &&
                            opciones?.ediciones.length === 0

                                ? 'No hay ediciones disponibles.'

                                : ''

                        }

                        onChange={cambiarEdicion}

                    />

                    <SelectorNivel

                        etiqueta="CATEGORÍA"

                        valor={seleccion.categoriaId}

                        opciones={opciones?.categorias}

                        placeholder="Seleccionar categoría"

                        disabled={

                            bloqueado ||
                            seleccion.edicionId === null

                        }

                        mensajeVacio={

                            vigente &&
                            seleccion.edicionId !== null &&
                            opciones?.categorias.length === 0

                                ? 'No hay categorías disponibles.'

                                : ''

                        }

                        onChange={cambiarCategoria}

                    />

                </div>


                {/* ACCIONES COMPLEMENTARIAS */}

                <div className="contexto-selector-acciones">

                    <label className="contexto-selector-historicos">

                        <input
                            type="checkbox"
                            checked={
                                seleccion.incluirHistoricos
                            }
                            disabled={
                                bloqueado || historico
                            }
                            onChange={evento => {

                                void cambiarHistoricos(
                                    evento.target.checked
                                );

                            }}
                        />

                        <Archive aria-hidden="true" />

                        <span>

                            INCLUIR HISTÓRICOS

                        </span>

                    </label>

                    <div className="contexto-selector-botones">

                        <button
                            type="button"
                            className="as-button as-button-secondary contexto-selector-boton"
                            disabled={Boolean(ocupado)}
                            onClick={() => {

                                void revalidar();

                            }}
                        >

                            <RefreshCw aria-hidden="true" />

                            ACTUALIZAR

                        </button>

                        <button
                            type="button"
                            className="as-button as-button-secondary contexto-selector-boton"
                            disabled={
                                bloqueado || !puedeLimpiar
                            }
                            onClick={() => {

                                void limpiarContexto();

                            }}
                        >

                            <X aria-hidden="true" />

                            LIMPIAR

                        </button>

                    </div>

                </div>


                {/* INFORMACION DE HISTORICOS */}

                {historico && (

                    <div className="contexto-selector-aviso">

                        <Archive aria-hidden="true" />

                        <span>

                            Hay una competición histórica
                            seleccionada. Para excluir los
                            históricos, primero cambiá o
                            limpiá el contexto.

                        </span>

                    </div>

                )}


                {/* ESTADO DE CARGA */}

                {ocupado && (

                    <div
                        className="contexto-selector-proceso"
                        role="status"
                    >

                        <span
                            className="as-spinner"
                            aria-hidden="true"
                        />

                        {ocupado === 'cambio'

                            ? 'Procesando cambio de contexto...'

                            : 'Actualizando competiciones...'

                        }

                    </div>

                )}


                {/* ERRORES */}

                {error && (

                    <div
                        className="contexto-selector-error"
                        role="alert"
                    >

                        <CircleAlert aria-hidden="true" />

                        <span>

                            {error}

                        </span>

                    </div>

                )}

            </div>

        </section>

    );

}
