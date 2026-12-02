import {
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import {
  useNavigate,
  useParams,
  useBlocker
} from 'react-router-dom';

import {
  ArrowLeft,
  Palette,
  Save,
  RotateCcw,
  RefreshCw,
  CircleAlert,
  CircleCheck,
  X
} from 'lucide-react';

import { ApiError } from '../services/api';

import {
  useProteccionContexto
} from '../hooks/useProteccionContexto';

import {
  identidadVisualService,
  CAMPOS_CROMATICOS,
  ORIGENES_IDENTIDAD,
  LIMITES_LOGO
} from '../services/identidadVisual.service';

import SelectorColor from '../components/SelectorColor';
import GestorLogo from '../components/GestorLogo';
import VistaPreviaIdentidad from '../components/VistaPreviaIdentidad';

import './IdentidadVisual.css';


/* FUNCIONES AUXILIARES */

function obtenerMensajeError(error) {
  if (error instanceof ApiError) {
    return error.message;
  }

  return 'No se pudo completar la operación. Intentá nuevamente.';
}

function resolverColores(identidad, borrador) {
  if (!identidad || !borrador) {
    return {};
  }

  return Object.fromEntries(
    CAMPOS_CROMATICOS.map(({ campo }) => [
      campo,
      {
        valor:
          borrador[campo] ??
          identidad.heredada.colores[campo].valor,

        origen:
          borrador[campo] !== null
            ? identidad.nivel
            : identidad.heredada.colores[campo].origen
      }
    ])
  );
}

function obtenerCambios(identidad, borrador) {
  if (!identidad || !borrador) {
    return {};
  }

  return Object.fromEntries(
    CAMPOS_CROMATICOS
      .filter(({ campo }) =>
        borrador[campo] !==
        identidad.propia.colores[campo]
      )
      .map(({ campo }) => [
        campo,
        borrador[campo]
      ])
  );
}


/* MENSAJES REUTILIZABLES */

function Mensaje({
  texto,
  tipo = 'success',
  onCerrar
}) {
  if (!texto) return null;

  const Icono = tipo === 'success'
    ? CircleCheck
    : CircleAlert;

  return (
    <div
      className={`as-alert as-alert-${tipo}`}
      role={tipo === 'danger' ? 'alert' : 'status'}
    >
      <Icono aria-hidden="true" />

      <span className="as-alert-content">
        {texto}
      </span>

      {onCerrar && (
        <button
          type="button"
          className="as-button as-button-ghost as-button-icon"
          aria-label="Cerrar mensaje"
          onClick={onCerrar}
        >
          <X aria-hidden="true" />
        </button>
      )}
    </div>
  );
}


/* EDITOR PRINCIPAL */

function GestionIdentidadVisual({
  torneoId,
  edicionId,
  categoriaId
}) {
  const navigate = useNavigate();

  const contextoSolicitud = useMemo(
    () => ({
      torneoId,
      edicionId,
      categoriaId
    }),
    [torneoId, edicionId, categoriaId]
  );

  const nivel = categoriaId
    ? 'categoria'
    : edicionId
      ? 'edicion'
      : 'torneo';

  const rutaEdiciones =
    `/torneos/${encodeURIComponent(torneoId)}/ediciones`;

  const rutaRegreso = categoriaId
    ? `${rutaEdiciones}/${encodeURIComponent(edicionId)}/categorias`
    : edicionId
      ? rutaEdiciones
      : '/torneos';

  const textoRegreso = categoriaId
    ? 'VOLVER A CATEGORÍAS'
    : edicionId
      ? 'VOLVER A EDICIONES'
      : 'VOLVER A TORNEOS';


  /* ESTADOS */

  const [identidad, setIdentidad] = useState(null);
  const [borrador, setBorrador] = useState(null);

  const [campoActivo, setCampoActivo] = useState(
    'color_principal'
  );

  const [archivo, setArchivo] = useState(null);
  const [previaArchivo, setPreviaArchivo] = useState(null);
  const [logoCargado, setLogoCargado] = useState(null);

  const [revision, setRevision] = useState(0);
  const [revisionLogo, setRevisionLogo] = useState(0);

  const [guardando, setGuardando] = useState('');
  const [mensaje, setMensaje] = useState('');

  const [errorCarga, setErrorCarga] = useState('');
  const [errorOperacion, setErrorOperacion] = useState('');

  const operacionRef = useRef(false);


  /* CARGA DE IDENTIDAD */

  useEffect(() => {
    const controlador = new AbortController();

    async function cargar() {
      try {
        const resultado =
          await identidadVisualService.obtener(
            contextoSolicitud,
            { signal: controlador.signal }
          );

        if (controlador.signal.aborted) {
          return;
        }

        setIdentidad(resultado);

        setBorrador({
          ...resultado.propia.colores
        });

        setErrorCarga('');

      } catch (error) {
        if (
          controlador.signal.aborted ||
          error.name === 'AbortError'
        ) {
          return;
        }

        setErrorCarga(
          obtenerMensajeError(error)
        );
      }
    }

    cargar();

    return () => controlador.abort();

  }, [contextoSolicitud, revision]);


  /* RECUPERACION DEL LOGOTIPO EFECTIVO */

  useEffect(() => {
    if (!identidad?.efectiva.logo) {
      return undefined;
    }

    const controlador = new AbortController();

    let urlTemporal = null;

    async function cargarLogo() {
      try {
        const blob =
          await identidadVisualService.obtenerLogo(
            contextoSolicitud,
            'efectivo',
            { signal: controlador.signal }
          );

        if (controlador.signal.aborted) {
          return;
        }

        urlTemporal = URL.createObjectURL(blob);

        setLogoCargado({
          identidad,
          revision: revisionLogo,
          url: urlTemporal,
          error: ''
        });

      } catch (error) {
        if (
          controlador.signal.aborted ||
          error.name === 'AbortError'
        ) {
          return;
        }

        setLogoCargado({
          identidad,
          revision: revisionLogo,
          url: null,
          error: obtenerMensajeError(error)
        });
      }
    }

    cargarLogo();

    return () => {
      controlador.abort();

      if (urlTemporal) {
        URL.revokeObjectURL(urlTemporal);
      }
    };

  }, [
    identidad,
    contextoSolicitud,
    revisionLogo
  ]);


  /* PREVISUALIZACION DEL ARCHIVO SELECCIONADO */

  useEffect(() => {
    if (!archivo) {
      return undefined;
    }

    const urlTemporal = URL.createObjectURL(archivo);

    let cancelado = false;

    async function comprobarImagen() {
      try {
        const imagen = new window.Image();

        imagen.src = urlTemporal;

        await imagen.decode();

        if (cancelado) return;

        if (
          imagen.naturalWidth < 1 ||
          imagen.naturalHeight < 1 ||
          imagen.naturalWidth > LIMITES_LOGO.ancho ||
          imagen.naturalHeight > LIMITES_LOGO.alto
        ) {
          throw new Error(
            'El logotipo supera las dimensiones permitidas.'
          );
        }

        setPreviaArchivo({
          archivo,
          url: urlTemporal,
          error: ''
        });

      } catch (error) {
        if (cancelado) return;

        setPreviaArchivo({
          archivo,
          url: null,
          error:
            error.message ===
            'El logotipo supera las dimensiones permitidas.'
              ? error.message
              : 'No se pudo visualizar el archivo seleccionado.'
        });
      }
    }

    comprobarImagen();

    return () => {
      cancelado = true;

      URL.revokeObjectURL(urlTemporal);
    };

  }, [archivo]);


  /* ESTADOS DERIVADOS */

  const cargando = !identidad && !errorCarga;

  const coloresResueltos = resolverColores(
    identidad,
    borrador
  );

  const cambiosColores = obtenerCambios(
    identidad,
    borrador
  );

  const cantidadCambios =
    Object.keys(cambiosColores).length;

  const coloresPendientes = cantidadCambios > 0;

  const cambiosPendientes =
    coloresPendientes || Boolean(archivo);

  const paletaEfectiva = Object.fromEntries(
    Object.entries(coloresResueltos).map(
      ([campo, configuracion]) => [
        campo,
        configuracion.valor
      ]
    )
  );

  const datosLogoVigentes =
    logoCargado?.identidad === identidad &&
    logoCargado?.revision === revisionLogo;

  const urlEfectiva =
    identidad?.efectiva.logo && datosLogoVigentes
      ? logoCargado.url
      : null;

  const errorLogo =
    identidad?.efectiva.logo && datosLogoVigentes
      ? logoCargado.error
      : '';

  const cargandoLogo =
    Boolean(identidad?.efectiva.logo) &&
    !datosLogoVigentes;

  const previaVigente =
    archivo && previaArchivo?.archivo === archivo;

  const urlPrevia = previaVigente
    ? previaArchivo.url
    : null;

  const errorPrevia = previaVigente
    ? previaArchivo.error
    : '';

  const comprobandoArchivo =
    Boolean(archivo) && !previaVigente;

  const campoSeleccionado =
    CAMPOS_CROMATICOS.find(
      ({ campo }) => campo === campoActivo
    );

  const tieneConfiguracionPropia =
    Boolean(identidad?.propia.logo) ||
    CAMPOS_CROMATICOS.some(
      ({ campo }) =>
        identidad?.propia.colores[campo] != null
    );


  /* PROTECCION DE CAMBIOS PENDIENTES */


  const { cambioEnCurso } = useProteccionContexto({

    pendiente: cambiosPendientes,

    ocupado: Boolean(guardando),

    consultarOcupado: () => operacionRef.current,

    descartar: () => {

      if (identidad) {

        setBorrador({
          ...identidad.propia.colores
        });

      }

      setArchivo(null);
      setPreviaArchivo(null);

      setMensaje('');
      setErrorOperacion('');

    }

  });


  const ocupado =
    cargando ||
    Boolean(guardando) ||
    cambioEnCurso;


  const dialogoSalidaRef = useRef(null);

  const bloqueoNavegacion = useBlocker(
    cambiosPendientes || Boolean(guardando)
  );


  /* CONFIRMACION DE NAVEGACION INTERNA */

  useEffect(() => {
    const dialogo = dialogoSalidaRef.current;

    if (!dialogo) return;

    if (bloqueoNavegacion.state === 'blocked') {
      if (!dialogo.open) {
        dialogo.showModal();
      }
    } else if (dialogo.open) {
      dialogo.close();
    }

    return () => {
      if (dialogo.open) {
        dialogo.close();
      }
    };

  }, [bloqueoNavegacion.state]);


  /* CANCELAR NAVEGACION */

  function cancelarSalida() {
    if (bloqueoNavegacion.state === 'blocked') {
      bloqueoNavegacion.reset();
    }
  }


  /* CONFIRMAR NAVEGACION */

  function confirmarSalida() {
    if (guardando || operacionRef.current) {
      return;
    }

    if (bloqueoNavegacion.state === 'blocked') {
      bloqueoNavegacion.proceed();
    }
  }


  /* PROTECCION DE RECARGA Y CIERRE DE PESTANA */

  useEffect(() => {
    if (!cambiosPendientes && !guardando) {
      return undefined;
    }

    function advertirSalida(evento) {
      evento.preventDefault();
      evento.returnValue = '';
    }

    function protegerCierreSesion(evento) {
      if (guardando || operacionRef.current) {
        evento.preventDefault();

        window.alert(
          'Hay una operación en curso. Esperá a que finalice.'
        );

        return;
      }

      if (
        cambiosPendientes &&
        !window.confirm(
          '¿Cerrar sesión? Los cambios no guardados se perderán.'
        )
      ) {
        evento.preventDefault();
      }
    }

    window.addEventListener(
      'beforeunload',
      advertirSalida
    );

    window.addEventListener(
      'alto:solicitar-cierre-sesion',
      protegerCierreSesion
    );

    return () => {
      window.removeEventListener(
        'beforeunload',
        advertirSalida
      );

      window.removeEventListener(
        'alto:solicitar-cierre-sesion',
        protegerCierreSesion
      );
    };

  }, [cambiosPendientes, guardando]);


  /* NAVEGACION */

  function volver() {
    if (operacionRef.current) return;

    navigate(rutaRegreso);
  }

  function recargarIdentidad() {
    if (ocupado || operacionRef.current) return;

    if (
      cambiosPendientes &&
      !window.confirm(
        '¿Recargar la identidad y descartar los cambios pendientes?'
      )
    ) {
      return;
    }

    setIdentidad(null);
    setBorrador(null);
    setArchivo(null);

    setMensaje('');
    setErrorCarga('');
    setErrorOperacion('');

    setRevision(anterior => anterior + 1);
  }


  /* EDICION CROMATICA */

  function modificarColor(campo, valor) {
    if (ocupado || operacionRef.current) return;

    setBorrador(anterior => ({
      ...anterior,
      [campo]: valor
    }));

    setMensaje('');
    setErrorOperacion('');
  }

  function descartarColores() {
    if (
      ocupado ||
      operacionRef.current ||
      !coloresPendientes
    ) {
      return;
    }

    setBorrador({
      ...identidad.propia.colores
    });

    setMensaje('');
    setErrorOperacion('');
  }


  /* OPERACIONES CON EL BACKEND */

  async function ejecutarOperacion(
    tipo,
    operacion,
    mensajeExito,
    alCompletar
  ) {
    if (
      ocupado ||
      operacionRef.current ||
      !identidad
    ) {
      return;
    }

    operacionRef.current = true;

    setGuardando(tipo);
    setMensaje('');
    setErrorOperacion('');

    try {
      const resultado = await operacion();

      setIdentidad(resultado);

      if (alCompletar) {
        alCompletar(resultado);
      }

      setMensaje(mensajeExito);

    } catch (error) {
      setErrorOperacion(
        obtenerMensajeError(error)
      );

    } finally {
      operacionRef.current = false;

      setGuardando('');
    }
  }


  /* GUARDADO DE COLORES */

  function guardarColores() {
    if (!coloresPendientes) return;

    ejecutarOperacion(
      'colores',

      () => identidadVisualService.actualizarColores(
        contextoSolicitud,
        cambiosColores
      ),

      'Colores guardados correctamente.',

      resultado => {
        setBorrador({
          ...resultado.propia.colores
        });
      }
    );
  }


  /* GESTION DE LOGOTIPOS */

  function seleccionarLogo(nuevoArchivo) {
    if (ocupado || operacionRef.current) return;

    setArchivo(nuevoArchivo);
    setMensaje('');
    setErrorOperacion('');
  }

  function cancelarLogo() {
    if (ocupado || operacionRef.current) return;

    setArchivo(null);
    setPreviaArchivo(null);
  }

  function guardarLogo() {
    if (
      !archivo ||
      !urlPrevia ||
      errorPrevia ||
      comprobandoArchivo
    ) {
      return;
    }

    ejecutarOperacion(
      'logo',

      () => identidadVisualService.guardarLogo(
        contextoSolicitud,
        archivo
      ),

      'Logotipo guardado correctamente.',

      () => {
        setArchivo(null);
        setPreviaArchivo(null);
      }
    );
  }

  function eliminarLogo() {
    if (
      ocupado ||
      operacionRef.current ||
      archivo ||
      !identidad?.propia.logo
    ) {
      return;
    }

    if (!window.confirm(
      '¿Eliminar el logotipo propio? Se recuperará el logotipo heredado si existe. Los colores no serán modificados.'
    )) {
      return;
    }

    ejecutarOperacion(
      'eliminar-logo',

      () => identidadVisualService.eliminarLogo(
        contextoSolicitud
      ),

      'Logotipo propio eliminado correctamente.'
    );
  }


  /* RESTABLECIMIENTO COMPLETO */

  function restablecerIdentidad() {
    if (
      ocupado ||
      operacionRef.current ||
      !tieneConfiguracionPropia
    ) {
      return;
    }

    if (!window.confirm(
      '¿Restablecer toda la identidad visual?\n\nSe eliminarán los colores y el logotipo propios de este nivel. Se recuperará la identidad heredada o predeterminada y se descartarán los cambios pendientes.\n\nLas demás entidades no serán modificadas.'
    )) {
      return;
    }

    ejecutarOperacion(
      'restablecer',

      () => identidadVisualService.restablecer(
        contextoSolicitud
      ),

      'Identidad visual restablecida correctamente.',

      resultado => {
        setBorrador({
          ...resultado.propia.colores
        });

        setArchivo(null);
        setPreviaArchivo(null);
      }
    );
  }


  /* CONTEXTO ADMINISTRATIVO */

  const contexto = identidad?.contexto;

  const contextoRestringido =
    contexto?.torneo_estado === 'ARCHIVADO' ||
    contexto?.edicion_estado === 'FINALIZADA' ||
    contexto?.categoria_estado === 'ARCHIVADA';


  /* INTERFAZ */

  return (
    <main className="identidad-visual-pagina">

      {/* CONFIRMACION DE SALIDA */}

      <dialog
        ref={dialogoSalidaRef}
        aria-labelledby="identidad-dialogo-titulo"
        aria-describedby="identidad-dialogo-descripcion"
        onCancel={evento => {
          evento.preventDefault();
          cancelarSalida();
        }}
        className="identidad-visual-dialogo"
      >
        <div className="identidad-visual-dialogo-contenido">

          <CircleAlert aria-hidden="true" />

          <h2 id="identidad-dialogo-titulo">
            {guardando
              ? 'OPERACIÓN EN CURSO'
              : '¿ABANDONAR EL EDITOR?'}
          </h2>

          <p id="identidad-dialogo-descripcion">
            {guardando
              ? 'Esperá a que finalice la operación antes de abandonar esta pantalla.'
              : cambiosPendientes
                ? 'Los cambios que no hayas guardado se perderán si abandonás esta pantalla.'
                : 'No quedan cambios pendientes. Podés continuar con la navegación.'}
          </p>

          <div className="identidad-visual-dialogo-acciones">

            <button
              type="button"
              className="as-button as-button-secondary"
              onClick={cancelarSalida}
            >
              PERMANECER
            </button>

            <button
              type="button"
              className={
                cambiosPendientes
                  ? 'as-button as-button-danger'
                  : 'as-button as-button-primary'
              }
              disabled={Boolean(guardando)}
              onClick={confirmarSalida}
            >
              {cambiosPendientes
                ? 'SALIR SIN GUARDAR'
                : 'CONTINUAR'}
            </button>

          </div>

        </div>
      </dialog>


      {/* NAVEGACION */}

      <nav
        className="identidad-visual-navegacion"
        aria-label="Contexto de identidad visual"
      >
        <button
          type="button"
          className="as-button as-button-secondary"
          disabled={Boolean(guardando)}
          onClick={volver}
        >
          <ArrowLeft aria-hidden="true" />

          {textoRegreso}
        </button>

        {contexto && (
          <span className="identidad-visual-ruta">
            {[
              'TORNEOS',
              contexto.torneo_nombre,
              contexto.edicion_nombre,
              contexto.categoria_nombre,
              'IDENTIDAD VISUAL'
            ].filter(Boolean).join(' / ')}
          </span>
        )}
      </nav>


      {/* CABECERA */}

      <header className="identidad-visual-cabecera">
        <div>
          <h1>IDENTIDAD VISUAL</h1>

          <p>
            Personalización de colores y logotipo de{' '}
            {ORIGENES_IDENTIDAD[nivel].toLowerCase()}.
          </p>
        </div>

        <button
          type="button"
          className="as-button as-button-secondary"
          disabled={ocupado}
          onClick={recargarIdentidad}
        >
          <RefreshCw aria-hidden="true" />

          ACTUALIZAR
        </button>
      </header>


      {/* CARGA INICIAL */}

      {cargando && (
        <section
          className="identidad-visual-estado-vacio"
          role="status"
        >
          <span
            className="as-spinner"
            aria-hidden="true"
          />

          <h2>CARGANDO IDENTIDAD VISUAL</h2>

          <p>
            Obteniendo colores y logotipos...
          </p>
        </section>
      )}


      {/* ERROR DE CARGA */}

      {errorCarga && (
        <section
          className="identidad-visual-estado-vacio"
          role="alert"
        >
          <CircleAlert aria-hidden="true" />

          <h2>NO SE PUDO CARGAR LA IDENTIDAD</h2>

          <p>{errorCarga}</p>

          <button
            type="button"
            className="as-button as-button-secondary"
            onClick={recargarIdentidad}
          >
            <RefreshCw aria-hidden="true" />

            REINTENTAR
          </button>
        </section>
      )}


      {/* EDITOR */}

      {identidad && borrador && (
        <>

          {/* CONTEXTO JERARQUICO */}

          <section
            className="identidad-visual-contexto"
            aria-label="Jerarquía deportiva"
          >
            {[
              [
                'TORNEO',
                contexto.torneo_nombre,
                contexto.torneo_estado
              ],
              [
                'EDICIÓN',
                contexto.edicion_nombre,
                contexto.edicion_estado
              ],
              [
                'CATEGORÍA',
                contexto.categoria_nombre,
                contexto.categoria_estado
              ]
            ]
              .filter(([, nombre]) => Boolean(nombre))
              .map(([etiqueta, nombre, estado]) => (
                <div
                  key={etiqueta}
                  className="identidad-visual-contexto-dato"
                >
                  <span>{etiqueta}</span>

                  <strong>{nombre}</strong>

                  <small>
                    {estado?.replaceAll('_', ' ')}
                  </small>
                </div>
              ))}
          </section>


          {/* ADVERTENCIAS */}

          {contextoRestringido && (
            <Mensaje
              tipo="warning"
              texto="El contexto deportivo está archivado o finalizado. La edición de su identidad visual continúa permitida."
            />
          )}

          {cambiosPendientes && (
            <Mensaje
              tipo="warning"
              texto="Hay cambios sin guardar. Los colores y el logotipo se guardan por separado."
            />
          )}

          <Mensaje
            texto={mensaje}
            onCerrar={() => setMensaje('')}
          />

          <Mensaje
            texto={errorOperacion}
            tipo="danger"
            onCerrar={() => setErrorOperacion('')}
          />


          {/* ESTADO DE OPERACION */}

          {guardando && (
            <div
              className="identidad-visual-operacion"
              role="status"
            >
              <span
                className="as-spinner"
                aria-hidden="true"
              />

              Procesando cambios...
            </div>
          )}


          {/* DISTRIBUCION DEL EDITOR */}

          <div className="identidad-visual-distribucion">

            {/* PALETA CROMATICA */}

            <section className="identidad-visual-colores">

              <header className="identidad-visual-panel-cabecera">
                <div>
                  <Palette aria-hidden="true" />

                  <h2>PALETA CROMÁTICA</h2>
                </div>

                <p>
                  Personalizá cada color o recuperá
                  su valor heredado.
                </p>
              </header>


              {/* SELECTORES DE CAMPOS */}

              <div
                className="identidad-visual-campos"
                aria-label="Colores disponibles"
              >
                {CAMPOS_CROMATICOS.map(
                  ({ campo, etiqueta }) => {
                    const configuracion =
                      coloresResueltos[campo];

                    const seleccionado =
                      campo === campoActivo;

                    const modificado =
                      Object.hasOwn(cambiosColores, campo);

                    return (
                      <button
                        key={campo}
                        type="button"
                        className={
                          seleccionado
                            ? 'identidad-visual-campo seleccionado'
                            : 'identidad-visual-campo'
                        }
                        aria-pressed={seleccionado}
                        disabled={ocupado}
                        onClick={() => setCampoActivo(campo)}
                      >
                        <span
                          className="identidad-visual-muestra"
                          style={{
                            backgroundColor:
                              configuracion.valor
                          }}
                          aria-hidden="true"
                        />

                        <span className="identidad-visual-campo-datos">
                          <strong>{etiqueta}</strong>

                          <small>
                            {ORIGENES_IDENTIDAD[
                              configuracion.origen
                            ]}
                          </small>
                        </span>

                        <span className="identidad-visual-campo-hex">
                          {configuracion.valor}
                        </span>

                        {modificado && (
                          <span
                            className="identidad-visual-campo-pendiente"
                            title="Cambio sin guardar"
                            aria-label="Cambio sin guardar"
                          />
                        )}
                      </button>
                    );
                  }
                )}
              </div>


              {/* SELECTOR CROMATICO ACTIVO */}

              <SelectorColor
                key={`${campoActivo}:${revision}`}
                etiqueta={campoSeleccionado.etiqueta}
                valor={coloresResueltos[campoActivo].valor}
                origen={coloresResueltos[campoActivo].origen}
                propio={borrador[campoActivo] !== null}
                disabled={ocupado}
                onChange={valor =>
                  modificarColor(campoActivo, valor)
                }
                onReset={() =>
                  modificarColor(campoActivo, null)
                }
              />


              {/* GUARDADO CROMATICO */}

              <div className="identidad-visual-acciones-colores">
                <button
                  type="button"
                  className="as-button as-button-primary"
                  disabled={ocupado || !coloresPendientes}
                  onClick={guardarColores}
                >
                  <Save aria-hidden="true" />

                  {guardando === 'colores'
                    ? 'GUARDANDO...'
                    : 'GUARDAR COLORES'}
                </button>

                <button
                  type="button"
                  className="as-button as-button-secondary"
                  disabled={ocupado || !coloresPendientes}
                  onClick={descartarColores}
                >
                  <X aria-hidden="true" />

                  DESCARTAR CAMBIOS
                </button>
              </div>

              {coloresPendientes && (
                <p className="identidad-visual-ayuda">
                  {cantidadCambios}{' '}
                  {cantidadCambios === 1
                    ? 'color modificado'
                    : 'colores modificados'}.
                </p>
              )}

            </section>


            {/* LOGOTIPO */}

            <div className="identidad-visual-logotipo">

              <GestorLogo
                logoPropio={identidad.propia.logo}
                logoEfectivo={identidad.efectiva.logo}
                urlEfectiva={urlEfectiva}
                archivo={archivo}
                urlPrevia={urlPrevia}
                cargandoLogo={cargandoLogo}
                disabled={ocupado}
                onSeleccionar={seleccionarLogo}
                onCancelar={cancelarLogo}
                onGuardar={guardarLogo}
                onEliminar={eliminarLogo}
              />

              {comprobandoArchivo && (
                <p
                  className="identidad-visual-ayuda"
                  role="status"
                >
                  Comprobando imagen seleccionada...
                </p>
              )}

              <Mensaje
                texto={errorPrevia}
                tipo="danger"
              />

              {errorLogo && (
                <>
                  <Mensaje
                    texto={errorLogo}
                    tipo="danger"
                  />

                  <button
                    type="button"
                    className="as-button as-button-secondary"
                    disabled={ocupado || cargandoLogo}
                    onClick={() =>
                      setRevisionLogo(
                        anterior => anterior + 1
                      )
                    }
                  >
                    <RefreshCw aria-hidden="true" />

                    RECARGAR LOGOTIPO
                  </button>
                </>
              )}

            </div>


            {/* VISTA PREVIA */}

            <div className="identidad-visual-previsualizacion">
              <VistaPreviaIdentidad
                colores={paletaEfectiva}
                contexto={contexto}
                logoUrl={urlPrevia ?? urlEfectiva}
                cambiosPendientes={cambiosPendientes}
              />
            </div>

          </div>


          {/* RESTABLECIMIENTO COMPLETO */}

          <section className="identidad-visual-restablecimiento">
            <div>
              <h2>RESTABLECER IDENTIDAD VISUAL</h2>

              <p>
                Elimina todas las personalizaciones propias
                de este nivel. Recupera los colores y el
                logotipo heredados sin modificar los datos
                deportivos ni las otras identidades.
              </p>
            </div>

            <button
              type="button"
              className="as-button as-button-danger"
              disabled={
                ocupado ||
                !tieneConfiguracionPropia
              }
              onClick={restablecerIdentidad}
            >
              <RotateCcw aria-hidden="true" />

              RESTABLECER IDENTIDAD
            </button>
          </section>

        </>
      )}

    </main>
  );
}


/* COMPONENTE DE RUTA */

export default function IdentidadVisual() {
  const {
    torneoId,
    edicionId,
    categoriaId
  } = useParams();

  return (
    <GestionIdentidadVisual
      key={`${torneoId}:${edicionId ?? ''}:${categoriaId ?? ''}`}
      torneoId={torneoId}
      edicionId={edicionId}
      categoriaId={categoriaId}
    />
  );
}
