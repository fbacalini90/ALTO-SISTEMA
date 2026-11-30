import { useId, useRef, useState } from 'react';

import {
  Image as ImageIcon,
  Upload,
  Save,
  Trash2,
  X,
  CircleAlert,
  RefreshCw
} from 'lucide-react';

import {
  validarArchivoLogo,
  MIME_LOGO_ADMITIDOS,
  ORIGENES_IDENTIDAD
} from '../services/identidadVisual.service';

import './GestorLogo.css';


/* FUNCIONES AUXILIARES */

function formatearBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return '—';
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KiB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

function formatearFormato(mime) {
  const formatos = {
    'image/png': 'PNG',
    'image/jpeg': 'JPEG',
    'image/webp': 'WEBP'
  };

  return formatos[mime] ?? 'Imagen';
}


/* PREVISUALIZACION */

function VistaLogo({
  url,
  texto,
  cargando = false
}) {
  const [errorImagen, setErrorImagen] = useState(false);

  return (
    <div
      className="gestor-logo-imagen"
      aria-busy={cargando}
    >
      {cargando ? (
        <div className="gestor-logo-vacio">
          <RefreshCw
            size={28}
            className="gestor-logo-cargando"
          />

          <span>Cargando logotipo...</span>
        </div>
      ) : url && !errorImagen ? (
        <img
          src={url}
          alt={texto}
          draggable={false}
          onError={() => setErrorImagen(true)}
        />
      ) : (
        <div className="gestor-logo-vacio">
          {errorImagen ? (
            <>
              <CircleAlert size={32} />

              <span>
                No se pudo visualizar la imagen.
              </span>
            </>
          ) : (
            <>
              <ImageIcon size={36} />

              <span>Sin logotipo disponible</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}


/* COMPONENTE PRINCIPAL */

export default function GestorLogo({
  logoPropio = null,
  logoEfectivo = null,
  urlEfectiva = null,

  archivo = null,
  urlPrevia = null,

  cargandoLogo = false,
  disabled = false,

  onSeleccionar,
  onCancelar,
  onGuardar,
  onEliminar
}) {
  const id = useId();

  const inputRef = useRef(null);

  const [errorArchivo, setErrorArchivo] = useState('');

  const tieneLogoPropio = Boolean(logoPropio);

  const origen = logoEfectivo?.origen;

  const origenTexto =
    ORIGENES_IDENTIDAD[origen] ?? 'Sin definir';


  /* SELECCION DE ARCHIVOS */

  function abrirSelector() {
    if (disabled) return;

    setErrorArchivo('');

    inputRef.current?.click();
  }

  function seleccionarArchivo(evento) {
    const seleccionado = evento.target.files?.[0];

    evento.target.value = '';

    if (!seleccionado || disabled) {
      return;
    }

    setErrorArchivo('');

    try {
      validarArchivoLogo(seleccionado);

      onSeleccionar(seleccionado);

    } catch (error) {
      setErrorArchivo(
        error.message ||
        'No se pudo seleccionar el archivo.'
      );
    }
  }

  function cancelarSeleccion() {
    setErrorArchivo('');

    onCancelar();
  }


  /* INTERFAZ */

  return (
    <section
      className="gestor-logo"
      aria-labelledby={`${id}-titulo`}
    >
      <header className="gestor-logo-cabecera">
        <div className="gestor-logo-titulo">
          <ImageIcon size={22} />

          <h2 id={`${id}-titulo`}>
            Logotipo
          </h2>
        </div>

        <span className="gestor-logo-estado">
          {tieneLogoPropio
            ? 'Personalizado'
            : logoEfectivo
              ? 'Heredado'
              : 'Sin logotipo'}
        </span>
      </header>

      <div className={
        archivo
          ? 'gestor-logo-vistas gestor-logo-vistas-dobles'
          : 'gestor-logo-vistas'
      }>

        {/* LOGOTIPO ACTUAL */}

        <div className="gestor-logo-vista">
          <h3>Logotipo actual</h3>

          <VistaLogo
            key={urlEfectiva ?? 'sin-logo'}
            url={urlEfectiva}
            texto="Logotipo actual de la identidad visual"
            cargando={cargandoLogo}
          />

          <div className="gestor-logo-detalles">
            {logoEfectivo ? (
              <>
                <span>
                  Origen: {origenTexto}
                </span>

                <span>
                  {formatearFormato(logoEfectivo.mime)}
                  {' · '}
                  {formatearBytes(logoEfectivo.bytes)}
                </span>
              </>
            ) : (
              <span>
                No existe un logotipo propio ni heredado.
              </span>
            )}
          </div>
        </div>


        {/* LOGOTIPO PENDIENTE */}

        {archivo && (
          <div className="gestor-logo-vista">
            <h3>Nuevo logotipo</h3>

            <VistaLogo
              key={urlPrevia ?? 'pendiente'}
              url={urlPrevia}
              texto="Vista previa del nuevo logotipo"
            />

            <div className="gestor-logo-detalles">
              <span className="gestor-logo-nombre">
                {archivo.name ?? 'Nuevo logotipo'}
              </span>

              <span>
                {formatearFormato(archivo.type)}
                {' · '}
                {formatearBytes(archivo.size)}
              </span>

              <span className="gestor-logo-pendiente">
                Cambios sin guardar
              </span>
            </div>
          </div>
        )}
      </div>


      {/* SELECCION DE ARCHIVO */}

      <input
        ref={inputRef}
        type="file"
        accept={MIME_LOGO_ADMITIDOS.join(',')}
        className="gestor-logo-input"
        disabled={disabled}
        onChange={seleccionarArchivo}
        hidden
      />

      <button
        type="button"
        className="gestor-logo-seleccionar"
        disabled={disabled}
        aria-describedby={`${id}-formatos`}
        onClick={abrirSelector}
      >
        <Upload size={19} />

        {archivo
          ? 'Seleccionar otro archivo'
          : tieneLogoPropio
            ? 'Sustituir logotipo'
            : 'Seleccionar logotipo'}
      </button>

      <p
        id={`${id}-formatos`}
        className="gestor-logo-ayuda"
      >
        PNG, JPEG o WEBP. Máximo 2 MiB y
        dimensiones de hasta 4096 × 4096 píxeles.
      </p>

      {errorArchivo && (
        <div
          className="gestor-logo-error"
          role="alert"
        >
          <CircleAlert size={17} />

          <span>{errorArchivo}</span>
        </div>
      )}


      {/* ACCIONES SOBRE ARCHIVO PENDIENTE */}

      {archivo && (
        <div className="gestor-logo-acciones">
          <button
            type="button"
            className="gestor-logo-guardar"
            disabled={disabled || !urlPrevia}
            onClick={onGuardar}
          >
            <Save size={17} />

            Guardar logotipo
          </button>

          <button
            type="button"
            className="gestor-logo-cancelar"
            disabled={disabled}
            onClick={cancelarSeleccion}
          >
            <X size={17} />

            Cancelar
          </button>
        </div>
      )}


      {/* ELIMINACION DEL LOGOTIPO PROPIO */}

      {tieneLogoPropio && (
        <div className="gestor-logo-eliminacion">
          <button
            type="button"
            className="gestor-logo-eliminar"
            disabled={disabled || Boolean(archivo)}
            onClick={onEliminar}
          >
            <Trash2 size={17} />

            Eliminar logotipo propio
          </button>

          <p className="gestor-logo-ayuda">
            Se recuperará el logotipo heredado,
            si existe. Los colores personalizados
            no serán modificados.
          </p>
        </div>
      )}

    </section>
  );
}