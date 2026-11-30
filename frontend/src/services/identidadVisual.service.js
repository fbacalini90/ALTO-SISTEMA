import { api, ApiError } from './api';


/* CONFIGURACION */

export const LIMITES_LOGO = Object.freeze({
  bytes: 2 * 1024 * 1024,
  ancho: 4096,
  alto: 4096
});

export const MIME_LOGO_ADMITIDOS = Object.freeze([
  'image/png',
  'image/jpeg',
  'image/webp'
]);

export const PALETA_PREDETERMINADA = Object.freeze({
  color_principal: '#3333FF',
  color_secundario: '#FFFFFF',
  color_acento: '#F5C542',
  color_fondo: '#080808',
  color_texto: '#F5F5F5'
});

export const CAMPOS_CROMATICOS = Object.freeze([
  Object.freeze({
    campo: 'color_principal',
    etiqueta: 'Color principal'
  }),
  Object.freeze({
    campo: 'color_secundario',
    etiqueta: 'Color secundario'
  }),
  Object.freeze({
    campo: 'color_acento',
    etiqueta: 'Color de acento'
  }),
  Object.freeze({
    campo: 'color_fondo',
    etiqueta: 'Color de fondo'
  }),
  Object.freeze({
    campo: 'color_texto',
    etiqueta: 'Color de texto'
  })
]);

export const ORIGENES_IDENTIDAD = Object.freeze({
  predeterminado: 'Predeterminado',
  torneo: 'Torneo',
  edicion: 'Edición',
  categoria: 'Categoría'
});


/* VALIDACION DE IDENTIFICADORES */

function validarId(valor, etiqueta) {
  const texto = String(valor ?? '');

  if (
    !/^\d+$/.test(texto) ||
    Number(texto) < 1 ||
    Number(texto) > 2147483647
  ) {
    throw new ApiError(
      `Identificador de ${etiqueta} inválido.`,
      400
    );
  }

  return String(Number(texto));
}


/* CONSTRUCCION DE RUTAS */

export function construirRutaIdentidad({
  torneoId,
  edicionId,
  categoriaId
} = {}) {
  const torneo = validarId(torneoId, 'torneo');

  let ruta = `/torneos/${torneo}`;

  if (edicionId != null) {
    const edicion = validarId(edicionId, 'edición');

    ruta += `/ediciones/${edicion}`;
  }

  if (categoriaId != null) {
    if (edicionId == null) {
      throw new ApiError(
        'La categoría requiere una edición.',
        400
      );
    }

    const categoria = validarId(
      categoriaId,
      'categoría'
    );

    ruta += `/categorias/${categoria}`;
  }

  return `${ruta}/identidad-visual`;
}


/* VALIDACION PRELIMINAR DE ARCHIVOS */

export function validarArchivoLogo(archivo) {
  if (!(archivo instanceof Blob)) {
    throw new ApiError(
      'Seleccioná un archivo de imagen válido.',
      400
    );
  }

  if (archivo.size === 0) {
    throw new ApiError(
      'El archivo está vacío.',
      400
    );
  }

  if (archivo.size > LIMITES_LOGO.bytes) {
    throw new ApiError(
      'El logotipo no puede superar los 2 MiB.',
      413
    );
  }

  if (!MIME_LOGO_ADMITIDOS.includes(archivo.type)) {
    throw new ApiError(
      'Solo se admiten imágenes PNG, JPEG y WEBP.',
      415
    );
  }

  return archivo;
}


/* SERVICIO DE IDENTIDAD VISUAL */

export const identidadVisualService = Object.freeze({

  async obtener(contexto, opciones = {}) {
    const ruta = construirRutaIdentidad(contexto);

    const respuesta = await api.get(
      ruta,
      opciones
    );

    return respuesta.identidad;
  },

  async actualizarColores(
    contexto,
    colores,
    opciones = {}
  ) {
    const ruta = construirRutaIdentidad(contexto);

    const respuesta = await api.patch(
      `${ruta}/colores`,
      colores,
      opciones
    );

    return respuesta.identidad;
  },

  async obtenerLogo(
    contexto,
    modo = 'efectivo',
    opciones = {}
  ) {
    if (![
      'propio',
      'efectivo',
      'heredado'
    ].includes(modo)) {
      throw new ApiError(
        'Modo de consulta de logotipo inválido.',
        400
      );
    }

    const ruta = construirRutaIdentidad(contexto);

    return api.getBlob(
      `${ruta}/logo?modo=${modo}`,
      opciones
    );
  },

  async guardarLogo(
    contexto,
    archivo,
    opciones = {}
  ) {
    validarArchivoLogo(archivo);

    const ruta = construirRutaIdentidad(contexto);

    const respuesta = await api.putBlob(
      `${ruta}/logo`,
      archivo,
      opciones
    );

    return respuesta.identidad;
  },

  async eliminarLogo(
    contexto,
    opciones = {}
  ) {
    const ruta = construirRutaIdentidad(contexto);

    const respuesta = await api.delete(
      `${ruta}/logo`,
      opciones
    );

    return respuesta.identidad;
  },

  async restablecer(
    contexto,
    opciones = {}
  ) {
    const ruta = construirRutaIdentidad(contexto);

    const respuesta = await api.delete(
      ruta,
      opciones
    );

    return respuesta.identidad;
  }
});