import { APP_CONFIG } from '../config/app.config';

/* CONTROL GLOBAL DE AUTENTICACION */

export const EVENTO_SESION_EXPIRADA =
  'alto:sesion-expirada';

let generacionSesion = 0;

export function renovarGeneracionSesion() {
  generacionSesion++;
}

/* SINCRONIZACION INSTITUCIONAL */

function esModificacionInstitucional(ruta, metodo) {

  const rutaLimpia = ruta
    .split('?')[0]
    .replace(/\/+$/, '');

  const coleccion =
    /^\/torneos(?:\/\d+\/ediciones(?:\/\d+\/categorias)?)?$/;

  const entidad =
    /^\/torneos\/\d+(?:\/ediciones\/\d+(?:\/categorias\/\d+)?)?$/;

  const estado =
    /^\/torneos\/\d+(?:\/ediciones\/\d+(?:\/categorias\/\d+)?)?\/estado$/;

  switch (metodo) {

    case 'POST':
      return coleccion.test(rutaLimpia);

    case 'PUT':
    case 'DELETE':
      return entidad.test(rutaLimpia);

    case 'PATCH':
      return estado.test(rutaLimpia);

    default:
      return false;

  }

}

export class ApiError extends Error {
  constructor(mensaje, status, datos = null) {
    super(mensaje);

    this.name = 'ApiError';
    this.status = status;
    this.datos = datos;
  }
}

async function solicitud(ruta, opciones = {}) {
  const generacionSolicitud = generacionSesion;
  const {
    method = 'GET',
    body,
    headers = {},
    signal,
    binario = false,
    respuestaBinaria = false
  } = opciones;

  const rutaNormalizada = ruta.startsWith('/')
    ? ruta
    : `/${ruta}`;

  const configuracion = {
    method,
    credentials: 'include',
    headers: {
      Accept: respuestaBinaria
        ? 'image/png, image/jpeg, image/webp, application/json'
        : 'application/json',
      ...headers
    },
    signal
  };

  if (body !== undefined) {
    if (binario) {
      configuracion.body = body;
    } else {
      configuracion.headers['Content-Type'] = 'application/json';
      configuracion.body = JSON.stringify(body);
    }
  }

  let respuesta;

  try {
    respuesta = await fetch(
      `${APP_CONFIG.apiUrl}${rutaNormalizada}`,
      configuracion
    );
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error;
    }

    throw new ApiError(
      'No se pudo establecer conexión con el servidor.',
      0
    );
  }

  /* DETECCION DE SESION EXPIRADA */

  const rutaAutenticacion = rutaNormalizada
    .split('?')[0]
    .replace(/\/+$/, '');

  const rutasExcluidas = [
    '/auth/login',
    '/auth/me',
    '/health'
  ];

  if (
    respuesta.status === 401 &&
    !signal?.aborted &&
    generacionSolicitud === generacionSesion &&
    !rutasExcluidas.includes(rutaAutenticacion) &&
    typeof window !== 'undefined'
  ) {
    renovarGeneracionSesion();

    window.dispatchEvent(
      new Event(EVENTO_SESION_EXPIRADA)
    );
  }

  let datos = null;

  if (respuesta.status !== 204) {
    const tipoContenido =
      respuesta.headers.get('content-type') || '';

    if (tipoContenido.includes('application/json')) {
      datos = await respuesta.json();
    } else if (
      respuesta.ok &&
      respuestaBinaria &&
      tipoContenido.startsWith('image/')
    ) {
      datos = await respuesta.blob();
    } else {
      datos = await respuesta.text();
    }
  }

  if (!respuesta.ok) {
    throw new ApiError(
      datos?.mensaje ||
        `Error en la solicitud (${respuesta.status}).`,
      respuesta.status,
      datos
    );
  }

  if (
    respuestaBinaria &&
    !(datos instanceof Blob)
  ) {
    throw new ApiError(
      'El servidor no devolvió una imagen válida.',
      respuesta.status,
      datos
    );
  }

  /* NOTIFICAR MODIFICACIONES INSTITUCIONALES */

  if (
    generacionSolicitud === generacionSesion &&
    typeof window !== 'undefined' &&
    esModificacionInstitucional(
      rutaNormalizada,
      method
    )
  ) {

    window.dispatchEvent(
      new Event('alto:competicion-modificada')
    );

  }

  return datos;
}

export const api = Object.freeze({
  get(ruta, opciones = {}) {
    return solicitud(ruta, {
      ...opciones,
      method: 'GET'
    });
  },

  post(ruta, body, opciones = {}) {
    return solicitud(ruta, {
      ...opciones,
      method: 'POST',
      body
    });
  },

  put(ruta, body, opciones = {}) {
    return solicitud(ruta, {
      ...opciones,
      method: 'PUT',
      body
    });
  },

  patch(ruta, body, opciones = {}) {
    return solicitud(ruta, {
      ...opciones,
      method: 'PATCH',
      body
    });
  },

  delete(ruta, opciones = {}) {
    return solicitud(ruta, {
      ...opciones,
      method: 'DELETE'
    });
  },

  getBlob(ruta, opciones = {}) {
    return solicitud(ruta, {
      ...opciones,
      method: 'GET',
      respuestaBinaria: true
    });
  },

  putBlob(ruta, archivo, opciones = {}) {
    if (!(archivo instanceof Blob)) {
      return Promise.reject(
        new ApiError(
          'El archivo seleccionado no es válido.',
          400
        )
      );
    }

    return solicitud(ruta, {
      ...opciones,
      method: 'PUT',
      body: archivo,
      binario: true,
      headers: {
        ...opciones.headers,
        'Content-Type':
          archivo.type || 'application/octet-stream'
      }
    });
  }
});