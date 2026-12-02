# ALTO-SISTEMA — Frontend

Interfaz web administrativa del sistema integral de gestión deportiva.

- Versión de ALTO-SISTEMA: **0.7.0**.
- Sistema de Diseño: **1.0**.
- Incremento actual: HU-009 — Equipos e inscripciones deportivas.
- Estado: CHECK integral aprobado el 02/12/2026; consolidación documental y Git en curso.
- Última versión publicada confirmada: v0.6.0 (`a3e4908`).
- ETAPA 02: finalizada. ETAPA 03 — Equipos y zonas: en curso.
- Próximo incremento: HU-010 — Gestión de zonas.

## 1. Tecnologías

- React y React Router.
- Vite.
- JavaScript y CSS.
- Lucide React.
- Fontsource (Barlow Condensed e Inter).
- ESLint.

HU-009 reutiliza las tecnologías y dependencias directas existentes. El Sistema de Diseño conserva su versión 1.0.

## 2. Instalación y ejecución local

Requisitos: Node.js 24 LTS, npm y backend de ALTO-SISTEMA configurado con MySQL.

Desde el directorio `frontend`:

```powershell
npm ci
npm run dev
```

Acceso habitual: http://localhost:5173

El backend principal deberá estar disponible en http://localhost:3000.

Consultar el [manual de mantenimiento](../docs/MANTENIMIENTO.md) para preparar la base de datos, aplicar migraciones y crear el administrador inicial.

## 3. Configuración de la API

La URL predeterminada de la API es `http://localhost:3000/api`.

Puede configurarse mediante la variable de entorno de Vite:

```env
VITE_API_URL=http://localhost:3000/api
```

La configuración general se encuentra en `src/config/app.config.js`.

No incorporar contraseñas, secretos ni credenciales en las variables del frontend: sus valores pueden quedar expuestos al navegador.

## 4. Organización

```text
frontend/
├── public/
├── src/
│   ├── assets/
│   ├── config/
│   │   ├── app.config.js
│   │   └── modulos.config.js
│   ├── layouts/
│   │   ├── AppLayout.jsx
│   │   └── AppLayout.css
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Login.css
│   │   ├── Dashboard.jsx
│   │   ├── Dashboard.css
│   │   ├── ModuloPendiente.jsx
│   │   ├── ModuloPendiente.css
│   │   ├── Torneos.jsx
│   │   ├── Torneos.css
│   │   ├── Ediciones.jsx
│   │   ├── Ediciones.css
│   │   ├── Categorias.jsx
│   │   ├── Categorias.css
│   │   ├── IdentidadVisual.jsx
│   │   ├── IdentidadVisual.css
│   │   ├── Equipos.jsx
│   │   └── Equipos.css
│   ├── components/
│   │   ├── SelectorColor.jsx
│   │   ├── SelectorColor.css
│   │   ├── GestorLogo.jsx
│   │   ├── GestorLogo.css
│   │   ├── VistaPreviaIdentidad.jsx
│   │   ├── VistaPreviaIdentidad.css
│   │   ├── SelectorContextoDeportivo.jsx
│   │   ├── SelectorContextoDeportivo.css
│   │   ├── DialogoCambioContexto.jsx
│   │   ├── DialogoCambioContexto.css
│   │   ├── RequiereContextoDeportivo.jsx
│   │   ├── RequiereContextoDeportivo.css
│   │   ├── CatalogoEquipos.jsx
│   │   ├── InscripcionesEquipos.jsx
│   │   ├── EquiposIndicadores.jsx
│   │   ├── EquiposListado.jsx
│   │   ├── EquipoFormulario.jsx
│   │   ├── EquipoConfirmacion.jsx
│   │   └── InscripcionSelector.jsx
│   ├── contexts/
│   │   ├── ContextoDeportivo.js
│   │   └── ProveedorContextoDeportivo.jsx
│   ├── hooks/
│   │   └── useProteccionContexto.js
│   ├── services/
│   │   ├── api.js
│   │   ├── identidadVisual.service.js
│   │   ├── contexto.service.js
│   │   ├── equipo.service.js
│   │   └── inscripcion.service.js
│   ├── styles/
│   │   ├── tokens.css
│   │   ├── typography.css
│   │   └── components.css
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── package.json
├── package-lock.json
└── README.md
```

La estructura representa los principales componentes del frontend.

La comunicación HTTP se centraliza en `src/services/api.js`, con inclusión de credenciales de sesión, tratamiento de errores y soporte de cancelación de solicitudes.

HU-008 incorporó la infraestructura de comunicación y gestión del contexto deportivo. HU-009 la reutiliza para administrar inscripciones y mantiene el catálogo global independiente del contexto.

Las validaciones de la interfaz no sustituyen los controles de autenticación, origen e integridad del backend.

## 5. Funcionalidades disponibles

| Pantalla o componente | Responsabilidad |
|---|---|
| Acceso privado | Autenticación y acceso administrativo |
| Dashboard | Indicadores y accesos rápidos |
| TORNEOS | Creación, consulta, edición, archivado, reactivación y eliminación |
| EDICIONES | Administración de las ediciones de un torneo |
| CATEGORÍAS | Administración de categorías por edición |
| IDENTIDAD VISUAL | Editor contextual de colores y logotipos |
| Selector global | Selección de torneo, edición y categoría |
| Protección contextual | Validación de requisitos de contexto deportivo |
| EQUIPOS — CATÁLOGO GLOBAL | Administración de identidades permanentes de equipos |
| EQUIPOS — INSCRIPCIONES | Participación de equipos por categoría, con consulta histórica |
| Módulos pendientes | Pantallas provisionales identificadas |

### Gestión de EDICIONES — HU-005

La pantalla se accede desde la tarjeta del torneo correspondiente, sin agregar un módulo independiente al menú lateral.

Ruta privada: `/torneos/:torneoId/ediciones`.

- Indicadores de cantidad total, planificadas, en curso y finalizadas.
- Búsqueda por nombre y descripción y filtrado por estado.
- Nombre obligatorio y descripción opcional.
- Fechas de inicio y finalización opcionales, editables y eliminables.
- Transiciones manuales: PLANIFICADA → EN_CURSO → FINALIZADA; reapertura a EN_CURSO.
- Confirmación de operaciones de cambio de estado y eliminación.
- Identificación del torneo seleccionado y retorno a TORNEOS.
- Indicadores de ediciones totales y en curso en las tarjetas de TORNEOS.
- Estados de carga, error, ausencia de registros y búsqueda sin coincidencias.

Los torneos archivados permiten consultar, editar, finalizar y eliminar ediciones sin dependencias, pero no crear, iniciar ni reabrir ediciones.

Las restricciones definitivas se aplican en el backend.

Las fechas no modifican automáticamente el estado deportivo.

Las categorías se incorporaron en HU-006 y el selector global de contexto deportivo en HU-008.

### Gestión de CATEGORÍAS — HU-006

Ruta privada: `/torneos/:torneoId/ediciones/:edicionId/categorias`.

Acceso desde GESTIONAR CATEGORÍAS en EDICIONES.

Incluye indicadores independientes de filtros, búsqueda, creación, edición, archivado, reactivación y eliminación con confirmación.

El nombre es único por edición y no se permite modificar el contexto padre.

Se respetan las restricciones deportivas y se muestran indicadores de categorías y activas en EDICIONES.

### Identidad visual — HU-007

El acceso IDENTIDAD VISUAL se integra en las tarjetas de TORNEOS, EDICIONES y CATEGORÍAS, sin nueva opción del menú lateral.

Las rutas privadas corresponden a las rutas de la API sin el prefijo `/api`.

`IdentidadVisual.jsx` reutiliza `SelectorColor`, `GestorLogo` y `VistaPreviaIdentidad`, con hojas CSS propias y un servicio contextual.

El selector incorpora:

- Campo de saturación y brillo.
- Control de tono.
- Entrada HEX sincronizada.
- Muestras rápidas.
- EyeDropper cuando está disponible.

La alternativa manual permanece disponible.

Se muestra el origen de cada propiedad y una vista previa ilustrativa con tabla de muestra.

El contraste se informa de forma orientativa:

- 4,5:1 para texto/fondo.
- 4,5:1 para secundario/principal.
- 3:1 para acento/fondo.

Estas advertencias no bloquean el guardado ni constituyen una auditoría de accesibilidad.

#### Protección de cambios pendientes

`App.jsx` utiliza `createBrowserRouter`, `createRoutesFromElements` y `RouterProvider`, con contexto de sesión y una instancia estable del router.

El editor utiliza `useBlocker` y un diálogo modal para VOLVER, menú lateral e historial interno.

`beforeunload` solicita confirmación al recargar o cerrar la pestaña según las capacidades del navegador.

El evento cancelable `alto:solicitar-cierre-sesion` se emite antes de llamar al endpoint de logout.

Cancelar conserva el borrador; confirmar lo descarta al salir.

Durante el guardado se impide confirmar una salida interna o cerrar sesión.

La advertencia de recarga nativa no garantiza impedir el cierre del navegador.

HU-008 incorpora mecanismos adicionales de protección vinculados a cambios del contexto deportivo.

Estas protecciones deben integrarse explícitamente en los módulos que las requieran.

#### Herencia de identidad visual

La identidad es opcional y se resuelve por cada propiedad, no por bloques completos.

Se utiliza el primer valor propio disponible:

```text
CATEGORÍA → EDICIÓN → TORNEO → PREDETERMINADO
```

En una edición se omite el nivel categoría; en un torneo se omiten ambos niveles inferiores.

Un valor nulo representa ausencia de personalización.

Los valores heredados no se copian a los descendientes.

Un cambio superior se refleja en la siguiente consulta de las entidades que no tengan esa propiedad personalizada.

Los colores son sólidos, normalizados a `#RRGGBB`.

El logotipo se resuelve independientemente; si no existe ninguno se presenta un marcador neutro.

| Propiedad | Campo | Predeterminado |
|---|---|---|
| Principal | `color_principal` | `#3333FF` |
| Secundario | `color_secundario` | `#FFFFFF` |
| Acento | `color_acento` | `#F5C542` |
| Fondo | `color_fondo` | `#080808` |
| Texto | `color_texto` | `#F5F5F5` |

Restablecer un color o eliminar el logotipo propio recupera la herencia sin alterar otras propiedades.

El restablecimiento integral elimina únicamente la personalización del nivel solicitado, previa confirmación.

Los datos deportivos y las personalizaciones propias de otras entidades se conservan.

La edición de identidad está permitida incluso en torneos archivados, ediciones finalizadas o categorías archivadas.

Esto no modifica las restricciones deportivas de creación, reactivación o reapertura.

#### Gestión de logotipos

Formatos admitidos:

- PNG.
- JPEG.
- WEBP estático.

Tamaño máximo: 2 MiB (2.097.152 bytes).

Dimensiones máximas: 4096 × 4096 px, hasta 16.777.216 píxeles.

El backend valida MIME, firma, metadatos y decodificación completa mediante Sharp; rechaza animaciones y archivos inválidos.

Se conservan los bytes originales, incluidos los metadatos que pudieran contener.

No se promete saneamiento de metadatos.

La interfaz realiza comprobaciones preliminares que no sustituyen las del servidor.

El logo se guarda por separado de los colores.

El servicio HTTP central añade `getBlob` y `putBlob`; no incluye BLOB en respuestas JSON ni codifica imágenes en base64.

Las URL de previsualización se liberan al cambiar o desmontar el editor.

### Selección del contexto deportivo — HU-008

La versión 0.6.0 incorpora un selector global de contexto deportivo integrado en la interfaz administrativa.

Su finalidad es identificar la competición sobre la cual trabaja el administrador y proporcionar una infraestructura común para los futuros módulos deportivos.

La selección se realiza jerárquicamente:

```mermaid
flowchart TD
    T[TORNEO] --> E[EDICIÓN]
    E --> C[CATEGORÍA]
```

#### Contextos disponibles

| Nivel | Descripción |
|---|---|
| Vacío | Sin competición seleccionada |
| Torneo | Torneo seleccionado |
| Edición | Torneo y edición seleccionados |
| Categoría | Torneo, edición y categoría seleccionados |

Cada nivel depende de los niveles superiores correspondientes.

El contexto deportivo no constituye una nueva entidad deportiva.

Su selección no crea, modifica ni elimina torneos, ediciones o categorías.

#### Arquitectura del frontend

```mermaid
flowchart TD
    A[App.jsx]
    P[ProveedorContextoDeportivo]
    C[ContextoDeportivo]
    L[AppLayout]
    S[SelectorContextoDeportivo]
    D[DialogoCambioContexto]
    R[RequiereContextoDeportivo]
    H[useProteccionContexto]
    V[contexto.service.js]
    API[api.js]
    B[Backend]

    A --> P
    P --> C
    P --> V
    C --> L
    L --> S
    C --> R
    S --> D
    H --> C
    V --> API
    API --> B
```

El diagrama representa la distribución conceptual de responsabilidades de la infraestructura contextual.

| Componente | Responsabilidad |
|---|---|
| `ContextoDeportivo.js` | Definición del contexto compartido |
| `ProveedorContextoDeportivo.jsx` | Administración y disponibilidad del estado contextual |
| `SelectorContextoDeportivo.jsx` | Interfaz de selección jerárquica |
| `DialogoCambioContexto.jsx` | Confirmación de cambios de contexto cuando corresponde |
| `RequiereContextoDeportivo.jsx` | Protección de módulos que requieren una selección deportiva |
| `useProteccionContexto.js` | Integración de mecanismos de protección contextual |
| `contexto.service.js` | Comunicación con el servicio de contexto del backend |
| `api.js` | Infraestructura HTTP compartida |
| `AppLayout.jsx` | Integración visual del selector global |
| `modulos.config.js` | Configuración de módulos y requisitos de contexto |

La lógica contextual se mantiene separada de las pantallas institucionales y de los futuros módulos deportivos.

#### Funcionalidades incorporadas

- Selector global integrado en la interfaz autenticada.
- Selección jerárquica de torneo, edición y categoría.
- Contextos parciales y completos.
- Aplicación inmediata de selecciones.
- Consulta de contextos históricos.
- Identificación del contexto seleccionado.
- Persistencia asociada a la sesión autenticada.
- Recuperación de la selección al recargar.
- Sincronización e invalidación de contextos.
- Tratamiento de errores de comunicación.
- Protección frente a cambios de contexto cuando corresponde.
- Control de requisitos contextuales de los módulos.
- Presentación diferenciada para escritorio y dispositivos móviles.
- Independencia respecto de la gestión institucional.

#### Persistencia del contexto

El frontend consume el contexto gestionado por el backend.

La selección se conserva mediante la infraestructura de sesiones persistentes en MySQL.

La recarga del navegador permite recuperar el contexto asociado a una sesión vigente.

Una nueva sesión comienza sin contexto seleccionado.

El cierre de sesión elimina el contexto asociado.

La información presentada por el frontend no sustituye la validación del servidor.

#### Integridad jerárquica

El contexto debe mantener relaciones coherentes entre los tres niveles deportivos.

La selección de una edición depende del torneo correspondiente.

La selección de una categoría depende de la edición correspondiente.

Los cambios de nivel superior requieren revisar la validez de los niveles inferiores.

Las comprobaciones de la interfaz facilitan la operación, pero la validación definitiva corresponde al backend.

#### Independencia de la gestión institucional

Las pantallas TORNEOS, EDICIONES, CATEGORÍAS e IDENTIDAD VISUAL conservan su navegación y administración jerárquica.

El administrador puede gestionar las entidades institucionales independientemente del contexto deportivo seleccionado.

Los cambios administrativos que afecten el contexto vigente deben contemplar su sincronización o invalidación.

No se incorpora un nuevo módulo independiente al menú lateral.

#### Protección de módulos deportivos

El componente `RequiereContextoDeportivo` permite condicionar el acceso operativo a los módulos que necesiten una selección deportiva válida.

Los requisitos se establecen según las necesidades de cada módulo.

Esta infraestructura se utiliza desde HU-009 en la pestaña INSCRIPCIONES del módulo EQUIPOS. La pestaña CATÁLOGO GLOBAL no requiere contexto deportivo.

En v0.6.0 todavía no se implementaban equipos ni inscripciones. HU-009 incorpora ambas funcionalidades; zonas, listas de buena fe, partidos, estadísticas y publicaciones deportivas continúan pendientes.

#### Protección de cambios de contexto

`DialogoCambioContexto` y `useProteccionContexto` proporcionan mecanismos para gestionar cambios de selección cuando una operación requiere protección.

El objetivo es evitar que un cambio contextual provoque la pérdida involuntaria de modificaciones pendientes.

La protección debe incorporarse explícitamente en los módulos que administren borradores u operaciones sensibles.

No constituye una garantía automática para todos los formularios futuros.

#### Adaptación responsive

El selector dispone de una presentación diferenciada para escritorio y dispositivos móviles.

En HU-008 se registró un recorte lateral durante la emulación del navegador (caso de 809 × 1777 px), cuya revisión transversal se trasladó a HU-009. El diagnóstico posterior comprobó que el viewport de distribución tenía 810 px y un desbordamiento documental de 0 px, mientras el viewport visual era de aproximadamente 676 px (escala 1,1976).

La incidencia se atribuyó a la ampliación visual de la emulación, no a un desbordamiento demostrado del CSS. El administrador confirmó la resolución y cerró el control transversal sin cambios adicionales de estilos. La compactación del selector no se ejecutó como rediseño independiente.

### Equipos e inscripciones — HU-009

La versión 0.7.0 incorpora el módulo EQUIPOS en la navegación existente. Una misma identidad de equipo puede participar en múltiples categorías, ediciones y torneos mediante inscripciones independientes.

La pantalla `Equipos.jsx` organiza dos pestañas. No se agrega un módulo separado para INSCRIPCIONES.

| Pestaña | Requisito de contexto | Responsabilidad |
|---|---|---|
| CATÁLOGO GLOBAL | Ninguno | Administrar equipos permanentes |
| INSCRIPCIONES | Torneo, edición y categoría completos y válidos | Administrar o consultar la participación en la categoría |

El catálogo global permanece operativo incluso si el contexto seleccionado es histórico. Las inscripciones históricas se consultan en modo de solo lectura.

#### Catálogo global

- Nombre obligatorio de hasta 100 caracteres, sin descripción ni logotipo.
- Normalización de espacios, Unicode NFC y mayúsculas; conservación de tildes.
- Unicidad global sin distinción de mayúsculas ni acentos, validada por el backend.
- Creación y edición mediante formulario modal.
- Búsqueda parcial y filtros TODOS, ACTIVOS y ARCHIVADOS.
- Indicadores globales independientes de los filtros.
- Listado alfabético numerado, estados y acciones mediante iconos.
- Archivo reversible, reactivación y eliminación con confirmación.
- El equipo archivado conserva su identidad, nombre e inscripciones, pero no admite nuevas inscripciones.
- La eliminación definitiva solo se permite sin inscripciones asociadas; el backend protege las dependencias históricas.

#### Inscripciones deportivas

- Identificación del torneo, edición y categoría seleccionados.
- Inscripción individual o múltiple, con selección de equipos disponibles.
- Búsqueda de disponibles, selección de todos los resultados visibles y conservación de la selección al filtrar.
- Creación rápida de equipos desde el selector: se registra el equipo global y se incorpora a la selección, sin inscripción automática.
- Confirmación explícita de la inscripción; la operación múltiple es atómica en el backend.
- Exclusión de equipos archivados y de equipos con una inscripción existente en esa categoría, incluidos los retirados.
- Indicadores totales, inscriptos y retirados independientes de los filtros; búsqueda y listado alfabético numerado.
- Retiro y reincorporación de la misma inscripción; eliminación cuando no existen dependencias y el contexto está habilitado.
- Protección de borradores y operaciones pendientes ante cambios de contexto y pestaña.

Para escribir inscripciones se requiere un torneo ACTIVO, una edición PLANIFICADA o EN_CURSO y una categoría ACTIVA. Para inscribir o reincorporar un equipo, este debe estar ACTIVO en el catálogo global. El retiro no archiva ni elimina el equipo global, ni modifica otras participaciones.

| Operación | Contexto habilitado | Histórico / solo lectura |
|---|---|---|
| Consulta, búsqueda y filtros | Permitida | Permitida |
| Nueva inscripción | Permitida si el equipo está disponible | Bloqueada |
| Retiro | Permitido | Bloqueado |
| Reincorporación | Permitida si el equipo está activo | Bloqueada |
| Eliminación sin dependencias | Permitida | Bloqueada |

La unicidad de la pareja equipo-categoría, las restricciones de estados, las transacciones y la integridad referencial se garantizan en el servidor; no dependen únicamente de la interfaz. La conservación de resultados y estadísticas ante retiros es una regla para los futuros módulos, no una funcionalidad estadística implementada en HU-009.

#### Arquitectura del módulo

```mermaid
flowchart TD
    A[Equipos.jsx] --> C[CatalogoEquipos]
    A --> R[RequiereContextoDeportivo integrado]
    R --> I[InscripcionesEquipos]
    C --> V[EquiposIndicadores y EquiposListado]
    I --> V
    C --> F[EquipoFormulario y EquipoConfirmacion]
    I --> F
    I --> S[InscripcionSelector]
    C --> E[equipo.service.js]
    I --> E
    I --> N[inscripcion.service.js]
    E --> H[api.js]
    N --> H
    H --> B[Backend REST]
```

| Archivo | Responsabilidad |
|---|---|
| `Equipos.jsx` y `Equipos.css` | Pantalla, navegación entre pestañas y estilos específicos adaptables |
| `CatalogoEquipos.jsx` | Gestión del catálogo, filtros y operaciones administrativas |
| `InscripcionesEquipos.jsx` | Gestión de inscripciones contextual, disponibles y solo lectura |
| `EquiposIndicadores.jsx` | Contadores generales por modo |
| `EquiposListado.jsx` | Listados numerados, estados, acciones y mensajes de carga o ausencia de registros |
| `EquipoFormulario.jsx` | Creación, edición y creación rápida |
| `EquipoConfirmacion.jsx` | Confirmación de operaciones sensibles y tratamiento de errores |
| `InscripcionSelector.jsx` | Selección individual y múltiple de equipos disponibles |
| `equipo.service.js` | Comunicación con la API del catálogo global y normalización |
| `inscripcion.service.js` | Comunicación con la API de inscripciones por contexto |
| `RequiereContextoDeportivo.jsx` | Protección contextual integrada en la pestaña INSCRIPCIONES |
| `useProteccionContexto.js` | Protección de cambios y operaciones pendientes |
| `App.jsx` y `modulos.config.js` | Registro del módulo y acceso independiente al catálogo |

La comunicación reutiliza `api.js` y sus mecanismos de sesión, errores y cancelación. El módulo diferencia estados de carga, error, ausencia de registros y ausencia de coincidencias. La selección y las operaciones de escritura se vinculan al contexto correspondiente.

#### Servicios HTTP

Las rutas se expresan con el prefijo `/api`; los servicios utilizan la URL base configurada en el frontend.

| Método | Ruta | Operación |
|---|---|---|
| GET | `/api/equipos` | Listado, búsqueda, filtros e indicadores |
| GET | `/api/equipos/:equipoId` | Consulta individual |
| POST | `/api/equipos` | Crear equipo |
| PUT | `/api/equipos/:equipoId` | Editar nombre |
| PATCH | `/api/equipos/:equipoId/estado` | Archivar o reactivar |
| DELETE | `/api/equipos/:equipoId` | Eliminar sin dependencias |

Ruta base de inscripciones:

`/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId/inscripciones`

| Método | Ruta relativa | Operación |
|---|---|---|
| GET | `/` | Listado, contexto, filtros e indicadores |
| GET | `/disponibles` | Equipos activos sin inscripción en la categoría |
| GET | `/:inscripcionId` | Consulta individual |
| POST | `/` | Inscripción individual o múltiple (`equipo_ids`) |
| PATCH | `/:inscripcionId/estado` | Retiro o reincorporación |
| DELETE | `/:inscripcionId` | Eliminar inscripción sin dependencias |

Los listados admiten `busqueda` y `estado`; el selector de disponibles utiliza `busqueda`. Todas las operaciones requieren autenticación. Las restricciones y respuestas completas se documentan en el [README principal](../README.md).

#### Alcance visual y deportivo

HU-009 no incorpora zonas, logotipos de equipos, listas de buena fe, jornadas, partidos, resultados, estadísticas ni exportación de publicaciones. La gestión de zonas corresponde a HU-010.

Los estilos específicos de EQUIPOS reorganizan pestañas, indicadores, listados, botones y formularios según el espacio disponible. El problema de escala visual del emulador también se reprodujo durante el CHECK 13 a 390 px, con desbordamiento documental igual a cero. La evidencia definitiva se obtuvo reduciendo el ancho de la página desde DevTools sin emulación táctil. El administrador confirmó la ausencia de desbordamiento y aprobó el control. No se acredita una matriz exhaustiva de resoluciones ni una prueba en un dispositivo físico.

## 6. Sistema de Diseño

Se mantiene el Sistema de Diseño v1.0, incorporado durante HU-004.

### Identidad institucional

- Identidad institucional oscura.
- Azul eléctrico `#3333FF`.
- Barlow Condensed para encabezados.
- Inter para la interfaz.
- Iconografía Lucide React.
- Design Tokens centralizados.
- Componentes CSS reutilizables con prefijo `as-`.
- Estados administrativos diferenciados mediante texto y color.
- Acciones destructivas diferenciadas.
- Distribución responsive.

### Estados deportivos

| Estado | Identificación visual |
|---|---|
| PLANIFICADA | Azul informativo |
| EN CURSO | Verde |
| FINALIZADA | Gris |
| ACTIVO / INSCRIPTO | Verde |
| ARCHIVADO / RETIRADO | Gris |

### Integración de HU-008

El selector global, el diálogo de cambio de contexto y los componentes de protección contextual utilizan la identidad institucional existente.

No se modifica la versión del Sistema de Diseño.

Los estilos específicos del contexto deportivo se distribuyen en:

- `SelectorContextoDeportivo.css`.
- `DialogoCambioContexto.css`.
- `RequiereContextoDeportivo.css`.
- `AppLayout.css`.

La identidad institucional es independiente de las identidades visuales configurables de las competiciones.

La selección del contexto deportivo no debe alterar automáticamente la identidad institucional del sistema.

### Integración de HU-009

EQUIPOS conserva el Sistema de Diseño v1.0. Los estilos específicos se centralizan en `Equipos.css`, con componentes compartidos y estados visuales semánticos. Las acciones de archivo y retiro utilizan ámbar; reactivación y reincorporación, verde; eliminación, rojo. Los estados históricos se presentan con aviso de solo lectura y acciones de escritura deshabilitadas.

La revisión del recorte lateral heredado de HU-008 se cerró mediante el diagnóstico de la escala visual del navegador, sin modificar los estilos compartidos para compensar la emulación. No se modificó la identidad institucional.

Consultar el [Sistema de Diseño v1.0](../docs/SISTEMA_DE_DISENO.md).

## 7. Comandos de desarrollo

Ejecutar desde `frontend`:

| Comando | Responsabilidad |
|---|---|
| `npm ci` | Instalación reproducible de dependencias |
| `npm run dev` | Servidor de desarrollo |
| `npm run lint` | Análisis estático |
| `npm run build` | Compilación de producción en `dist/` |
| `npm run preview` | Vista previa local de la compilación |
| `npm audit` | Auditoría de dependencias |

No versionar `node_modules/`, `dist/` ni archivos privados de entorno.

La vista previa de Vite no constituye un despliegue de producción.

## 8. Verificaciones y control de calidad

### Verificaciones de HU-009 — v0.7.0

| Control | Resultado |
|---|---|
| CHECK funcional | 13/13 aprobados por el administrador |
| ESLint | 0 errores y 0 advertencias después de HOTFIX 02 |
| Compilación Vite | Exitosa, 3,19 s |
| Auditoría npm del frontend | 0 vulnerabilidades detectadas |
| Auditoría npm del backend | 0 vulnerabilidades detectadas |
| Regresión automatizada del backend | 750 detectadas; 743 aprobadas, 7 omitidas intencionalmente, 0 fallidas |
| Integraciones aisladas | 7/7 aprobadas, ninguna omitida ni fallida |
| Total acumulado | 750/750 |
| Migraciones de instalaciones existentes | 6/6 |
| Idempotencia | 6 registradas, 0 pendientes |
| Instalación limpia | 6/6, base temporal eliminada y permisos revocados |
| Adaptación responsive | Aprobada en navegador; recorte de emulación diagnosticado como ampliación visual |
| Limpieza de registros de prueba | 16 registros deportivos eliminados, usuarios y estructura conservados |
| Versionado de paquetes | 0.7.0 en backend y frontend, confirmado por el administrador |
| Evidencias documentales | 14 nuevas, 64 acumuladas |
| Consolidación documental y Git de HU-009 | En curso |

La primera integración de EQUIPOS detectó un problema en la búsqueda insensible a acentos. HOTFIX 01 sustituyó `LOCATE` por `LIKE` con intercalación explícita y escape de comodines. La prueba original se repitió satisfactoriamente y la regresión final de siete integraciones fue aprobada. HOTFIX 02 corrigió una exportación innecesaria en `EquipoFormulario.jsx` detectada por ESLint.

La ejecución final de `npm test` duró 1367,3928 ms; la ejecución secuencial de las siete integraciones, 14265,8106 ms. Las duraciones corresponden al entorno local, no a pruebas de carga. Lint, build, auditorías y regresión documentados precedieron al cambio de numeración de los paquetes; no se declara un nuevo build posterior al versionado hasta verificarlo.

#### CHECK funcional

| N.º | Funcionalidad | Resultado |
|---:|---|---|
| 01 | Catálogo global | Aprobado |
| 02 | Creación y edición | Aprobado |
| 03 | Buscador, filtros e indicadores | Aprobado |
| 04 | Archivo y reactivación | Aprobado |
| 05 | Eliminación | Aprobado |
| 06 | Inscripción individual | Aprobado |
| 07 | Inscripción múltiple | Aprobado |
| 08 | Creación rápida | Aprobado |
| 09 | Retiro y reincorporación | Aprobado |
| 10 | Restricciones de eliminación | Aprobado |
| 11 | Independencia entre contextos | Aprobado |
| 12 | Consulta histórica | Aprobado |
| 13 | Adaptación responsive | Aprobado |

La inscripción individual fue confirmada sin captura documental independiente por decisión del administrador. La selección automática previa a la inscripción rápida y la reincorporación no disponen de evidencias visuales independientes. Los resultados de backend complementan las verificaciones manuales.

#### Evidencias de HU-009

Se conservan las capturas 51 a 64 en `../docs/capturas/`; la numeración final omite la captura independiente de inscripción individual.

| Captura | Evidencia |
|---:|---|
| 51 | Catálogo global vacío |
| 52 | Equipos registrados |
| 53 | Validación de duplicados |
| 54 | Búsqueda sin distinción de tildes |
| 55 | Archivo y filtro por estado |
| 56 | Reactivación y edición |
| 57 | Eliminación sin dependencias |
| 58 | Inscripción múltiple |
| 59 | Formulario de creación rápida |
| 60 | Retiro de equipo |
| 61 | Restricción de eliminación |
| 62 | Independencia de categorías |
| 63 | Consulta histórica |
| 64 | Distribución responsive a ancho reducido |

Consultar el [README principal](../README.md) para las imágenes y sus descripciones. La política de evidencias se limita a funcionalidades nuevas o modificadas en cada incremento; los controles automatizados de regresión mantienen su alcance transversal.

### Verificaciones históricas de HU-008 — v0.6.0

| Control | Resultado |
|---|---|
| Selección jerárquica del contexto | Aprobada |
| Contextos parciales y completos | Aprobados |
| Persistencia y recuperación | Aprobadas |
| Validación jerárquica | Aprobada |
| Sincronización e invalidación | Aprobadas |
| Independencia de sesiones | Aprobada |
| Control de concurrencia del backend | Aprobado |
| Independencia de gestión institucional | Aprobada |
| ESLint | Aprobado |
| Compilación de producción | Aprobada |
| Auditoría npm del frontend | 0 vulnerabilidades detectadas |
| Auditoría npm del backend | 0 vulnerabilidades detectadas |
| Nuevas migraciones estructurales | Ninguna |
| Nuevas dependencias directas | Ninguna |
| Sincronización de versiones y package-lock.json | Confirmada |
| CHECK integral de HU-008 | Aprobado |
| Commit principal | `a3e4908` |
| Publicación remota | Confirmada |
| Estado del repositorio tras publicación principal | Limpio y sincronizado |
| Evidencias visuales complementarias | 8 revisadas; consolidación documental incorporada al cierre de HU-009 |
| Revisión transversal responsive | Trasladada a HU-009 y cerrada mediante diagnóstico de la escala visual del navegador |

### Regresión automatizada acumulada

| Indicador | Resultado |
|---|---:|
| Pruebas acumuladas hasta v0.6.0 | 430 |
| Nuevas pruebas unitarias de HU-009 | 319 |
| Nueva prueba de integración de HU-009 | 1 |
| Pruebas estándar aprobadas | 743 |
| Integraciones aprobadas por separado | 7 |
| Total acumulado aprobado | **750/750** |
| Fallos | 0 |

Los resultados de las pruebas automatizadas del backend no constituyen pruebas automatizadas de la interfaz.

Las integraciones se contabilizan una única vez dentro del resultado acumulado.

Los controles internos y las repeticiones de regresión no se suman como pruebas adicionales.

Las auditorías de dependencias corresponden al momento de su ejecución.

### Evolución de pruebas automatizadas

| Versión | Pruebas acumuladas aprobadas |
|---|---:|
| v0.2.0 | 45/45 |
| v0.3.0 | 105/105 |
| v0.4.0 | 217/217 |
| v0.5.0 | 316/316 |
| v0.6.0 | 430/430 |
| v0.7.0 | 750/750 |

```mermaid
xychart-beta
    title "Evolución de pruebas automatizadas"
    x-axis ["v0.2.0", "v0.3.0", "v0.4.0", "v0.5.0", "v0.6.0", "v0.7.0"]
    y-axis "Pruebas aprobadas" 0 --> 800
    bar [45, 105, 217, 316, 430, 750]
```

### Verificaciones históricas de HU-005

- ESLint: ejecución satisfactoria, sin errores informados.
- Compilación de producción: exitosa (2,52 s en el entorno local).
- Validación funcional y responsive: 17/17 controles confirmados durante HU-005, incluyendo comprobaciones integradas con el backend.
- Simulación móvil en navegador: 390 × 844 px, confirmada por el administrador.
- Pruebas automatizadas del backend: 105/105, acumuladas mediante ejecuciones separadas.

Las ejecuciones de lint, build y pruebas automatizadas precedieron al cambio de numeración a 0.3.0.

La coherencia de versiones y los reinicios de los servidores principales se verificaron posteriormente.

Los resultados del backend no constituyen pruebas automatizadas de la interfaz.

HU-005 fue consolidada en `ccfb4d2`.

### Verificaciones históricas de HU-006

- 217/217 pruebas acumuladas de backend.
- 17 controles funcionales aprobados.
- Adaptación móvil emulada.
- Compilación de producción aprobada.
- ESLint aprobado.
- Cierre integral aprobado.

HU-006 fue consolidada en `7ef577e`.

### Verificaciones históricas de HU-007

| Control | Resultado |
|---|---|
| Pruebas unitarias | 311/311 |
| Integraciones aisladas | 5/5 |
| Total acumulado | 316/316 |
| Regresión unitaria | 316 detectadas, 311 aprobadas, 5 omitidas, 0 fallidas |
| Instalación limpia | 5/5 en `altosistemahu007fresh` |
| Idempotencia | 5 registradas, 0 pendientes |
| ESLint posterior a corrección | Sin errores ni advertencias informadas |
| Build posterior a corrección | Exitoso, 2,44 s |
| Auditoría npm | 0 vulnerabilidades detectadas en ambos proyectos |
| Emulación móvil | 390 × 844 px, satisfactoria |
| Versionado local | Seis archivos actualizados a 0.5.0 |
| CHECK integral y aprobación de HU-007 | Aprobados el 30/11/2026 |
| Publicación de v0.5.0 | Confirmada |

La ejecución de `npm test` duró 1545,4563 ms.

Las cinco integraciones se aprobaron por separado durante HU-007; el total no cuenta sus controles internos ni repeticiones como pruebas adicionales.

Las auditorías y duraciones corresponden al entorno y momento de ejecución.

El administrador confirmó el arranque del backend y el Dashboard v0.5.0, la limpieza de registros demostrativos, las ocho evidencias (42 acumuladas) y la aprobación integral de HU-007.

El build de 2,44 s precedió al cambio de versión; no se documenta una nueva compilación posterior dentro de HU-007.

HU-007 fue consolidada en `2752a76`.

El editor de identidad visual no sustituye las publicaciones PNG de ETAPA 10.

## 9. Limitaciones actuales

- Sin despliegue en producción.
- Pruebas automatizadas específicas del frontend pendientes.
- Pruebas visuales automatizadas pendientes.
- Validación en dispositivos físicos pendiente.
- Auditoría formal de accesibilidad pendiente.
- Pruebas de carga pendientes.
- Optimización tipográfica pendiente.
- Compactación adicional del selector global no realizada como rediseño; podrá evaluarse si se necesita.
- Validación responsive no exhaustiva; el recorte por ampliación visual del emulador se resolvió durante HU-009.
- Concurrencia distribuida entre múltiples instancias del backend no verificada.
- Validación visual específica de WEBP en frontend pendiente.
- EyeDropper sujeto a compatibilidad del navegador.
- Indicadores de contraste orientativos.
- Restauración efectiva de respaldos pendiente de verificación.
- Zonas (HU-010), listas de buena fe, partidos, estadísticas y otros módulos deportivos posteriores pendientes.
- Generación y exportación de publicaciones PNG pendiente.

La protección de cambios pendientes requiere integración explícita en los módulos correspondientes.

Las validaciones responsive realizadas mediante el navegador no constituyen pruebas en dispositivos físicos.

## 10. Historial de versiones

| Versión | Incremento | Estado |
|---|---|---|
| v0.1.0 | HU-001 — Infraestructura funcional | Aprobada |
| v0.1.1 | HU-002 — Autenticación | Aprobada |
| v0.1.2 | HU-003 — Interfaz base | Aprobada |
| v0.1.3 | Consolidación arquitectónica | Aprobada |
| v0.2.0 | HU-004 — Gestión de torneos y Sistema de Diseño | Consolidada |
| v0.3.0 | HU-005 — Gestión de ediciones | Consolidada |
| v0.4.0 | HU-006 — Gestión de categorías | Consolidada |
| v0.5.0 | HU-007 — Identidad visual de competiciones | Consolidada |
| v0.6.0 | HU-008 — Selección del contexto deportivo | Aprobada y publicada (`a3e4908`) |
| v0.7.0 | HU-009 — Equipos e inscripciones deportivas | CHECK integral aprobado; consolidación documental y Git en curso |

### Estado de transición

La ETAPA 02 se encuentra finalizada. El código fuente de HU-008 fue consolidado mediante el commit `a3e4908` y publicado correctamente en la rama `master` del repositorio remoto. Sus evidencias complementarias se incorporan al cierre documental de HU-009.

HU-009 inicia la ETAPA 03 — Equipos y zonas — y cuenta con el CHECK integral aprobado el 02/12/2026: 13 controles funcionales, 750 pruebas automatizadas aprobadas en conjunto, seis migraciones, cero vulnerabilidades detectadas y 14 evidencias nuevas. La base principal quedó sin los datos deportivos demostrativos de este incremento.

El versionado local a 0.7.0 fue confirmado por el administrador. Permanecen pendientes las verificaciones finales posteriores al versionado, el commit y el push de HU-009. No se declara publicada la v0.7.0 antes de confirmar esos pasos.

HU-010 — Gestión de zonas — será el siguiente incremento tras el cierre de HU-009.

## 11. Documentación oficial

- [README principal](../README.md)
- [Arquitectura](../docs/ARQUITECTURA.md)
- [Normas de desarrollo](../docs/DESARROLLO.md)
- [Manual de mantenimiento](../docs/MANTENIMIENTO.md)
- [Modelo multitorneo](../docs/MODELO_MULTITORNEO.md)
- [Sistema de Diseño](../docs/SISTEMA_DE_DISENO.md)

La documentación principal constituye la referencia para las reglas deportivas y operativas.

Este README describe exclusivamente el frontend y no modifica las decisiones de negocio aprobadas.

---

**ALTO-SISTEMA | Tecnología aplicada al fútbol amateur.**