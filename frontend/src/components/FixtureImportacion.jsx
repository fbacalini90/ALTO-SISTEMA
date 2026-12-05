import { useEffect, useId, useRef } from 'react';
import {
    FileSpreadsheet,
    Download,
    Upload,
    Search,
    Save,
    X,
    LoaderCircle,
    CircleAlert,
    CheckCircle2
} from 'lucide-react';

import {
    CONFIGURACION_FIXTURE_EXCEL,
    LIMITES_FIXTURE_EXCEL
} from '../utils/fixtureExcel';

/* ==================================================
   ALTO-SISTEMA
   HU-011 — INTERFAZ DE IMPORTACION EXCEL
   ================================================== */

const ETIQUETAS_FASE = {
    DESCARGAR: 'Generando plantilla...',
    LEER: 'Leyendo archivo...',
    PREVISUALIZAR: 'Validando fixture...',
    CONFIRMAR: 'Importando fixture...'
};

export default function FixtureImportacion({
    archivo = null,
    previsualizacion = null,
    fase = null,
    soloLectura = false,
    error = '',
    onDescargarPlantilla,
    onSeleccionarArchivo,
    onPrevisualizar,
    onConfirmar,
    onCancelar
}) {
    const dialogoRef = useRef(null);
    const archivoRef = useRef(null);
    const id = useId();

    const ocupado = Boolean(fase);
    const bloqueado = ocupado || soloLectura;
    const tieneArchivo = Boolean(archivo?.filas?.length);
    const resumen = previsualizacion?.resumen;
    const filas = previsualizacion?.filas ?? [];

    const puedeConfirmar = !bloqueado &&
        tieneArchivo &&
        previsualizacion?.valida === true &&
        /^[a-f0-9]{64}$/.test(previsualizacion?.huella ?? '') &&
        resumen?.filas_invalidas === 0 &&
        filas.length === archivo.filas.length &&
        filas.every(fila => fila.errores.length === 0);

    useEffect(() => {
        const dialogo = dialogoRef.current;
        if (!dialogo) return undefined;

        if (!dialogo.open) dialogo.showModal();
        archivoRef.current?.focus();

        return () => {
            if (dialogo.open) dialogo.close();
        };
    }, []);

    function cancelar() {
        if (!ocupado) onCancelar?.();
    }

    function seleccionar(evento) {
        const seleccionado = evento.target.files?.[0];

        // Permite volver a seleccionar el mismo archivo corregido.
        evento.target.value = '';

        if (!bloqueado && seleccionado) {
            onSeleccionarArchivo?.(seleccionado);
        }
    }

    function confirmar(evento) {
        evento.preventDefault();
        if (puedeConfirmar) onConfirmar?.();
    }

    return (
        <dialog
            ref={dialogoRef}
            className="fixture-dialogo fixture-importacion"
            aria-labelledby={`${id}-titulo`}
            aria-describedby={`${id}-descripcion`}
            onCancel={evento => {
                evento.preventDefault();
                cancelar();
            }}
        >
            <form onSubmit={confirmar} aria-busy={ocupado}>
                <header className="fixture-dialogo-cabecera">
                    <div className="fixture-dialogo-identidad">
                        <div className="fixture-dialogo-icono">
                            <FileSpreadsheet size={24} aria-hidden="true" />
                        </div>
                        <div>
                            <h2 id={`${id}-titulo`}>IMPORTAR FIXTURE</h2>
                            <p id={`${id}-descripcion`}>
                                Cargá partidos desde una planilla Excel.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="fixture-dialogo-cerrar"
                        disabled={ocupado}
                        aria-label="Cerrar importación"
                        onClick={cancelar}
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </header>

                <div className="fixture-dialogo-cuerpo">
                    <div className="fixture-importacion-paso">
                        <h3>1. DESCARGAR PLANTILLA</h3>
                        <p className="fixture-formulario-ayuda">
                            Completá la hoja FIXTURE con las columnas
                            JORNADA, LOCAL y VISITANTE. Usá los nombres
                            de los equipos registrados en esta categoría.
                        </p>
                        <button
                            type="button"
                            className="fixture-boton fixture-boton--secundario"
                            disabled={ocupado}
                            onClick={onDescargarPlantilla}
                        >
                            <Download size={17} aria-hidden="true" />
                            DESCARGAR PLANTILLA
                        </button>
                    </div>

                    <div className="fixture-importacion-paso">
                        <h3>2. SELECCIONAR ARCHIVO</h3>
                        <div className="fixture-formulario-campo">
                            <label htmlFor={`${id}-archivo`}>
                                <Upload size={17} aria-hidden="true" />
                                ARCHIVO EXCEL
                            </label>
                            <input
                                ref={archivoRef}
                                id={`${id}-archivo`}
                                type="file"
                                accept={`${CONFIGURACION_FIXTURE_EXCEL.EXTENSION},${CONFIGURACION_FIXTURE_EXCEL.MIME}`}
                                disabled={bloqueado}
                                aria-describedby={`${id}-limites`}
                                onChange={seleccionar}
                            />
                            <p id={`${id}-limites`} className="fixture-formulario-ayuda">
                                Formato XLSX. Hasta 2 MB y {LIMITES_FIXTURE_EXCEL.FILAS.toLocaleString('es-AR')} partidos.
                            </p>
                        </div>
                        {tieneArchivo && (
                            <div className="fixture-formulario-vista-previa">
                                <span>ARCHIVO CARGADO</span>
                                <strong>{archivo.nombre_archivo}</strong>
                                <span>{archivo.filas.length} filas · {(archivo.tamano_bytes / 1024).toLocaleString('es-AR', { maximumFractionDigits: 1 })} KB</span>
                            </div>
                        )}
                    </div>

                    <div className="fixture-importacion-paso">
                        <h3>3. PREVISUALIZAR</h3>
                        <p className="fixture-formulario-ayuda">
                            La previsualización no guarda partidos.
                            Las jornadas inexistentes se crearán al confirmar.
                            No se reemplazan partidos existentes.
                        </p>
                        <button
                            type="button"
                            className="fixture-boton fixture-boton--secundario"
                            disabled={bloqueado || !tieneArchivo}
                            onClick={onPrevisualizar}
                        >
                            <Search size={17} aria-hidden="true" />
                            PREVISUALIZAR FIXTURE
                        </button>

                        {previsualizacion && resumen && (
                            <>
                                <div className="fixture-importacion-resumen">
                                    <span><strong>{resumen.filas}</strong> filas</span>
                                    <span><strong>{resumen.filas_validas}</strong> válidas</span>
                                    <span><strong>{resumen.filas_invalidas}</strong> con errores</span>
                                    <span><strong>{resumen.jornadas_nuevas}</strong> jornadas nuevas</span>
                                    <span><strong>{resumen.jornadas_existentes}</strong> jornadas existentes</span>
                                </div>
                                <div
                                    className={previsualizacion.valida
                                        ? 'fixture-importacion-valida'
                                        : 'fixture-formulario-error'}
                                    role="status"
                                >
                                    {previsualizacion.valida
                                        ? <CheckCircle2 size={18} aria-hidden="true" />
                                        : <CircleAlert size={18} aria-hidden="true" />}
                                    <span>{previsualizacion.valida
                                        ? 'Revisá los enfrentamientos antes de confirmar.'
                                        : 'Corregí todas las filas con errores en Excel y volvé a seleccionar el archivo.'}</span>
                                </div>
                                <ul className="fixture-importacion-filas" aria-label="Detalle de la previsualización">
                                    {filas.map((fila, indice) => {
                                        const errores = fila.errores;

                                        return (
                                            <li
                                                key={`${fila.fila}-${indice}`}
                                                className={`fixture-importacion-fila${errores.length ? ' fixture-importacion-fila--error' : ''}`}
                                            >
                                                <div className="fixture-importacion-fila-cabecera">
                                                    <strong>FILA {fila.fila}</strong>
                                                    <span>JORNADA {fila.jornada ?? '—'}</span>
                                                </div>
                                                <div className="fixture-importacion-cruce">
                                                    <div>
                                                        <span>LOCAL</span>
                                                        <strong>{fila.local ?? '—'}</strong>
                                                        <span>{fila.zona_local_nombre ?? 'Sin zona identificada'}</span>
                                                    </div>
                                                    <div>
                                                        <span>VISITANTE</span>
                                                        <strong>{fila.visitante ?? '—'}</strong>
                                                        <span>{fila.zona_visitante_nombre ?? 'Sin zona identificada'}</span>
                                                    </div>
                                                </div>
                                                {errores.length > 0 ? (
                                                    <ul className="fixture-importacion-errores">
                                                        {errores.map((mensaje, posicion) => (
                                                            <li key={posicion}>{mensaje}</li>
                                                        ))}
                                                    </ul>
                                                ) : (
                                                    <span className="fixture-importacion-valida">
                                                        <CheckCircle2 size={16} aria-hidden="true" />
                                                        VÁLIDO · {fila.tipo}
                                                    </span>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </>
                        )}
                    </div>

                    {ocupado && (
                        <div className="fixture-estado" role="status">
                            <LoaderCircle size={22} className="fixture-icono-cargando" aria-hidden="true" />
                            <strong>{ETIQUETAS_FASE[fase] ?? 'Procesando...'}</strong>
                        </div>
                    )}

                    {(error || soloLectura) && (
                        <div className="fixture-formulario-error" role="alert">
                            <CircleAlert size={18} aria-hidden="true" />
                            <span>{error || 'El contexto deportivo es de solo lectura.'}</span>
                        </div>
                    )}
                </div>

                <footer className="fixture-dialogo-acciones">
                    <button
                        type="button"
                        className="fixture-boton fixture-boton--secundario"
                        disabled={ocupado}
                        onClick={cancelar}
                    >
                        <X size={17} aria-hidden="true" />
                        CANCELAR
                    </button>
                    <button
                        type="submit"
                        className="fixture-boton fixture-boton--primario"
                        disabled={!puedeConfirmar}
                    >
                        {fase === 'CONFIRMAR' ? (
                            <LoaderCircle size={17} className="fixture-icono-cargando" aria-hidden="true" />
                        ) : (
                            <Save size={17} aria-hidden="true" />
                        )}
                        {fase === 'CONFIRMAR' ? 'IMPORTANDO...' : 'CONFIRMAR IMPORTACIÓN'}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}