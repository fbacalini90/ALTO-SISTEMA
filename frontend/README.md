# ALTO-SISTEMA — Frontend

Interfaz web administrativa del sistema integral de gestión deportiva.

- Versión local de ALTO-SISTEMA: **0.9.0**.
- Sistema de Diseño: **1.0**.
- Incremento actual: HU-011 — Gestión de jornadas y fixture.
- Estado: CHECK integral aprobado (18/18); consolidación documental y Git en curso.
- Última versión publicada confirmada: v0.8.0 (`33d211c`).
- ETAPAS 02 y 03 finalizadas. ETAPA 04 — Jornadas, fixture y partidos en curso.
- Próximo incremento: HU-012 — Programación de partidos (v0.10.0); posteriormente HU-013 — Resultados y acontecimientos deportivos (v0.11.0).

## 1. Tecnologías

- React y React Router.
- Vite.
- JavaScript y CSS.
- Lucide React.
- Fontsource (Barlow Condensed e Inter).
- ESLint.
- `read-excel-file` 9.3.20 y `write-excel-file` 4.1.1 (HU-011).
- Node.js Test Runner para pruebas unitarias de la utilidad Excel.

HU-009 y HU-010 reutilizan las tecnologías existentes. El Sistema de Diseño conserva su versión 1.0. Durante HU-010 se actualizó el árbol de dependencias del frontend mediante `npm audit fix` sin `--force`, con auditoría posterior sin vulnerabilidades detectadas.

HU-011 añade las bibliotecas Excel con versiones exactas y carga dinámica de sus módulos de navegador. El resto de la infraestructura se conserva.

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
│   │   ├── Equipos.css
│   │   ├── Partidos.jsx
│   │   └── Partidos.css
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
│   │   ├── InscripcionSelector.jsx
│   │   ├── GestionZonas.jsx
│   │   ├── ZonasIndicadores.jsx
│   │   ├── ZonasListado.jsx
│   │   ├── ZonaFormulario.jsx
│   │   ├── ZonaSelectorEquipos.jsx
│   │   ├── ZonaConfirmacion.jsx
│   │   ├── GestionFixture.jsx
│   │   ├── JornadaFormulario.jsx
│   │   ├── JornadasListado.jsx
│   │   ├── FixtureConfirmacion.jsx
│   │   ├── PartidoFormulario.jsx
│   │   ├── PartidosListado.jsx
│   │   └── FixtureImportacion.jsx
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
│   │   ├── inscripcion.service.js
│   │   ├── zona.service.js
│   │   ├── asignacionZona.service.js
│   │   ├── jornada.service.js
│   │   ├── partido.service.js
│   │   └── importacionFixture.service.js
│   ├── utils/
│   │   └── fixtureExcel.js
│   ├── styles/
│   │   ├── tokens.css
│   │   ├── typography.css
│   │   └── components.css
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── tests/
│   └── fixtureExcel.test.js
├── package.json
├── package-lock.json
└── README.md
```

La estructura representa los principales componentes del frontend.

La comunicación HTTP se centraliza en `src/services/api.js`, con inclusión de credenciales de sesión, tratamiento de errores y soporte de cancelación de solicitudes.

HU-008 incorporó la infraestructura de comunicación y gestión del contexto deportivo. HU-009 la reutiliza para administrar inscripciones y HU-010 para gestionar zonas y asignaciones. HU-011 integra jornadas, partidos e importación Excel en PARTIDOS. El catálogo global permanece independiente del contexto.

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
| EQUIPOS — ZONAS | Gestión de zonas y distribución de equipos inscriptos por categoría, con consulta histórica |
| PARTIDOS — FIXTURE | Gestión de jornadas, carga manual individual y múltiple, consulta e importación Excel por categoría |
| PARTIDOS — PROGRAMACIÓN | Pantalla pendiente, prevista para HU-012 |
| PARTIDOS — RESULTADOS | Pantalla pendiente, prevista para HU-013 |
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

Esta infraestructura se utiliza desde HU-009 en INSCRIPCIONES y desde HU-010 en ZONAS, ambas pestañas del módulo EQUIPOS. La pestaña CATÁLOGO GLOBAL no requiere contexto deportivo.

En v0.6.0 todavía no se implementaban equipos ni inscripciones. HU-009 incorporó ambas funcionalidades y HU-010 incorporó zonas. HU-011 incorpora el fixture y la gestión de partidos no iniciados en PARTIDOS, con contexto completo. La programación, carga de resultados, listas de buena fe, estadísticas y publicaciones deportivas continúan pendientes.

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

En v0.7.0, la pantalla `Equipos.jsx` organizaba dos pestañas. HU-010 añade ZONAS como tercera pestaña, sin incorporar un nuevo módulo al menú lateral. La siguiente tabla documenta el alcance original de HU-009.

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

HU-009 no incorporaba zonas, logotipos de equipos, listas de buena fe, jornadas, partidos, resultados, estadísticas ni exportación de publicaciones. La gestión de zonas se incorporó posteriormente mediante HU-010.

Los estilos específicos de EQUIPOS reorganizan pestañas, indicadores, listados, botones y formularios según el espacio disponible. El problema de escala visual del emulador también se reprodujo durante el CHECK 13 a 390 px, con desbordamiento documental igual a cero. La evidencia definitiva se obtuvo reduciendo el ancho de la página desde DevTools sin emulación táctil. El administrador confirmó la ausencia de desbordamiento y aprobó el control. No se acredita una matriz exhaustiva de resoluciones ni una prueba en un dispositivo físico.

### Gestión de zonas — HU-010

La versión 0.8.0 incorpora ZONAS como tercera pestaña de EQUIPOS. No añade una entrada independiente al menú lateral ni modifica la jerarquía del selector global.

| Pestaña | Requisito de contexto | Responsabilidad |
|---|---|---|
| CATÁLOGO GLOBAL | Ninguno | Identidad permanente de equipos |
| INSCRIPCIONES | Torneo, edición y categoría válidos | Participación deportiva |
| ZONAS | Torneo, edición y categoría válidos | Distribución de inscripciones en zonas de la categoría |

#### Reglas de operación

- Creación y edición de zonas mediante nombre obligatorio de hasta 100 caracteres, normalizado en Unicode NFC, espacios y mayúsculas.
- Unicidad del nombre dentro de la categoría, sin distinción de mayúsculas ni acentos.
- Cantidad configurable de zonas, incluida una única zona y zonas de tamaños desiguales.
- Eliminación exclusivamente de zonas sin asignaciones, incluso retiradas.
- Asignación individual o múltiple de inscripciones vigentes sin zona; selección de resultados visibles, búsqueda y conservación de la selección al filtrar.
- Una inscripción puede pertenecer a una sola zona o permanecer sin asignar.
- Traslado entre zonas de la misma categoría y desasignación sin eliminar la inscripción deportiva.
- Los equipos retirados conservan su zona y no pueden trasladarse ni desasignarse hasta reincorporarse. La reincorporación recupera la participación en la zona original.
- El archivo del equipo en el catálogo global no cancela una inscripción vigente ni su asignación. Una inscripción vigente de un equipo global archivado puede gestionarse en ZONAS.
- La eliminación de una inscripción con zona se rechaza en el backend, tanto si está vigente como retirada.
- Las escrituras requieren torneo ACTIVO, edición PLANIFICADA o EN_CURSO y categoría ACTIVA. Los contextos históricos permiten consultar la distribución, sin escrituras.

Las zonas son independientes por categoría. No constituyen nuevos niveles del selector global ni equivalen a copas o fases eliminatorias.

#### Distribución, indicadores y búsqueda

La pantalla obtiene el contexto, las zonas y la distribución de inscripciones mediante una consulta a `/distribucion`. La respuesta incluye inscripciones vigentes y retiradas; la lista de pendientes solo contiene inscripciones vigentes sin zona.

| Indicador | Interpretación |
|---|---|
| `zonas` | Zonas existentes en la categoría |
| `inscriptos` | Inscripciones vigentes |
| `asignados` | Inscripciones vigentes con zona |
| `sin_asignar` | Inscripciones vigentes sin zona |
| `retirados_asignados` | Inscripciones retiradas que conservan zona |

Se cumple `inscriptos = asignados + sin_asignar`. Los retirados con zona se cuentan por separado. Los indicadores generales no dependen de la búsqueda local.

La búsqueda admite nombres de equipos y zonas sin distinción de mayúsculas ni acentos. Las tarjetas presentan integrantes ordenados alfabéticamente, con retirados separados de los vigentes. Los controles identifican restricciones, equipos archivados y estados de carga, error o ausencia de registros. El traslado no se habilita si no existe otra zona de destino.

#### Arquitectura de la pestaña

```mermaid
flowchart TD
    E[Equipos.jsx] --> R[RequiereContextoDeportivo integrado]
    R --> G[GestionZonas]
    G --> I[ZonasIndicadores]
    G --> L[ZonasListado]
    G --> F[ZonaFormulario]
    G --> S[ZonaSelectorEquipos]
    G --> C[ZonaConfirmacion]
    G --> P[useProteccionContexto]
    G --> Z[zona.service.js]
    G --> A[asignacionZona.service.js]
    A --> Z
    Z --> H[api.js]
    A --> H
    H --> B[Backend REST]
```

| Archivo | Responsabilidad |
|---|---|
| `GestionZonas.jsx` | Coordinación contextual, consulta de distribución, selección, diálogos, operaciones y recarga |
| `ZonasIndicadores.jsx` | Cinco indicadores generales; estados de carga y error |
| `ZonasListado.jsx` | Tarjetas de zonas, integrantes, pendientes, búsqueda y acciones |
| `ZonaFormulario.jsx` | Creación y edición; normalización, validación y contador de caracteres |
| `ZonaSelectorEquipos.jsx` | Selección individual y múltiple, búsqueda, selección visible y conservación de selección |
| `ZonaConfirmacion.jsx` | Confirmación de eliminación, traslado y desasignación |
| `zona.service.js` | Rutas contextualizadas, validación de nombres e identificadores y CRUD |
| `asignacionZona.service.js` | Distribución, integrantes, asignación, traslado y desasignación |
| `Equipos.jsx` y `Equipos.css` | Integración de la tercera pestaña y estilos específicos |

`GestionZonas` vincula el estado local a los identificadores del contexto, cancela consultas obsoletas y comprueba la correspondencia de la respuesta con el contexto solicitado. Los diálogos conservan la referencia al contexto de origen y las escrituras se protegen contra envíos simultáneos desde la interfaz. Después de una operación satisfactoria se recarga la distribución; los conflictos 404/409 también provocan una recarga para actualizar el estado. No se aplican escrituras optimistas.

La protección contextual reutiliza `useProteccionContexto` y el bloqueo de pestañas de EQUIPOS. Los diálogos nativos modales impiden la interacción con el contenido de fondo mientras permanecen abiertos. Las validaciones del servidor y las transacciones constituyen la protección definitiva ante operaciones concurrentes.

#### Servicios HTTP

Ruta base privada:

`/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId/zonas`

| Método | Ruta relativa | Operación |
|---|---|---|
| GET | `/` | Listar zonas e indicadores |
| GET | `/:zonaId` | Consultar zona |
| POST | `/` | Crear zona (`nombre`) |
| PUT | `/:zonaId` | Editar zona (`nombre`) |
| DELETE | `/:zonaId` | Eliminar zona vacía |
| GET | `/distribucion` | Consultar distribución, pendientes e indicadores |
| GET | `/:zonaId/equipos` | Consultar integrantes de una zona |
| POST | `/:zonaId/equipos` | Asignar uno o varios equipos (`equipo_ids`) |
| PATCH | `/:zonaId/equipos/:equipoId/traslado` | Trasladar equipo (`zona_destino_id`) |
| DELETE | `/:zonaId/equipos/:equipoId` | Desasignar equipo |

Los identificadores de equipos corresponden al catálogo global; las asignaciones se validan contra las inscripciones de la categoría. La asignación múltiple es atómica en el backend. La migración `007_zonas.sql` establece las restricciones relacionales necesarias. La interfaz consume los resultados del servidor y no sustituye la validación de integridad.

#### Alcance

HU-010 no incorpora generación de fixtures, partidos interzonales, programación de jornadas, resultados, estadísticas, listas de buena fe, logotipos de equipos, copas ni publicaciones. HU-011 amplía las restricciones: no se permite eliminar zonas o inscripciones referenciadas por partidos, ni trasladar o desasignar equipos con partidos en la categoría. La gestión de resultados posteriores permanece pendiente.

### Jornadas y fixture — HU-011

La versión 0.9.0 inicia la ETAPA 04. La pantalla `Partidos.jsx` se registra en `App.jsx` mediante la ruta privada `/partidos`, reutilizando la navegación y los requisitos de contexto deportivo existentes.

| Pestaña | Estado | Responsabilidad |
|---|---|---|
| FIXTURE | Operativa | Jornadas y enfrentamientos por categoría |
| PROGRAMACIÓN | Pendiente (HU-012) | Fechas y horarios |
| RESULTADOS | Pendiente (HU-013) | Resultados y acontecimientos deportivos |

#### Reglas de operación

- Jornadas independientes por categoría, con número entero positivo único hasta 2147483647; sin cantidad funcional fija ni exigencia de numeración consecutiva.
- Creación y renumeración manual; eliminación solo de jornadas vacías. No se renumeran jornadas con partidos iniciados o finalizados.
- Carga manual individual o múltiple, con selección de local y visitante y clasificación automática ZONAL o INTERZONAL según las zonas de ambos participantes.
- Como máximo un partido por equipo en cada jornada de la categoría. No se admiten autoenfrentamientos. Los mismos equipos pueden enfrentarse en jornadas diferentes.
- Las nuevas participaciones requieren inscripción vigente y zona asignada; un equipo global archivado con inscripción vigente sigue siendo elegible.
- Pueden quedar equipos libres y jornadas vacías; se admiten zonas únicas o desiguales y jornadas exclusivamente interzonales.
- Solo se editan o eliminan partidos NO_INICIADO. La edición conserva el ID y la jornada; para mover un encuentro se elimina y recrea antes de su inicio.
- Los retirados conservan sus referencias deportivas; no se eliminan sus partidos automáticamente. La resolución de encuentros pendientes de equipos retirados se abordará posteriormente.
- Las escrituras requieren torneo ACTIVO, edición PLANIFICADA o EN_CURSO y categoría ACTIVA. En contexto histórico se conserva la consulta sin escrituras.

#### Arquitectura de la interfaz

```mermaid
flowchart TD
    A[Partidos.jsx] --> G[GestionFixture]
    G --> J[JornadasListado y JornadaFormulario]
    G --> P[PartidosListado y PartidoFormulario]
    G --> C[FixtureConfirmacion]
    G --> I[FixtureImportacion]
    G --> H[useProteccionContexto]
    G --> JS[jornada.service.js]
    G --> PS[partido.service.js]
    G --> IS[importacionFixture.service.js]
    G --> X[fixtureExcel.js]
    PS --> JS
    IS --> PS
    JS --> API[api.js]
    PS --> API
    IS --> API
    API --> B[Backend REST]
```

| Archivo | Responsabilidad |
|---|---|
| `Partidos.jsx` y `Partidos.css` | Pantalla, pestañas, navegación por teclado y estilos específicos |
| `GestionFixture.jsx` | Contexto, consultas, indicadores, selección, diálogos, operaciones y recarga |
| `JornadasListado.jsx` | Jornadas ordenadas, selección, contadores y acciones protegidas |
| `JornadaFormulario.jsx` | Creación y renumeración con validación |
| `PartidosListado.jsx` | Encuentros, estados, zonas, equipos elegibles y acciones |
| `PartidoFormulario.jsx` | Alta individual, múltiple y edición; prevención de equipos repetidos |
| `FixtureConfirmacion.jsx` | Confirmación de eliminación de jornada o partido |
| `FixtureImportacion.jsx` | Plantilla, selección de archivo, previsualización, errores por fila y confirmación |
| `jornada.service.js` | Rutas de contexto, validadores y CRUD de jornadas |
| `partido.service.js` | Consultas y operaciones de partidos; carga múltiple |
| `importacionFixture.service.js` | Previsualización y confirmación de importaciones |
| `fixtureExcel.js` | Lectura, transformación y descarga de plantilla XLSX |
| `tests/fixtureExcel.test.js` | Pruebas unitarias de la utilidad Excel |

El componente integrador se vincula a la identidad del contexto y la revisión de las consultas, cancela solicitudes obsoletas y valida la correspondencia de la respuesta. Selecciona la primera jornada disponible si no existe una selección válida. Las escrituras tienen bloqueo síncrono contra envíos simultáneos y provocan una nueva consulta, sin modificar los datos de forma optimista. Se reutilizan `useProteccionContexto`, los diálogos modales nativos y el bloqueo de navegación entre pestañas durante operaciones pendientes.

Los indicadores generales muestran jornadas, partidos, pendientes, en juego y finalizados. El detalle de jornada distingue zonales, interzonales y equipos elegibles sin partido. La interfaz identifica los retirados en los encuentros conservados. La disponibilidad y las restricciones definitivas provienen del servidor; la interfaz no reemplaza sus transacciones ni sus controles de integridad.

#### Servicios HTTP

Base privada: `/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId`.

| Método | Ruta relativa | Operación |
|---|---|---|
| GET | `/jornadas` | Listado e indicadores |
| GET | `/jornadas/:jornadaId` | Consulta individual |
| POST | `/jornadas` | Crear jornada (`numero`) |
| PUT | `/jornadas/:jornadaId` | Renumerar jornada (`numero`) |
| DELETE | `/jornadas/:jornadaId` | Eliminar jornada vacía |
| GET | `/partidos` | Fixture completo |
| GET | `/jornadas/:jornadaId/partidos` | Partidos, equipos y disponibilidad de jornada |
| GET | `/jornadas/:jornadaId/partidos/:partidoId` | Consultar partido |
| POST | `/jornadas/:jornadaId/partidos` | Alta individual |
| POST | `/jornadas/:jornadaId/partidos/multiple` | Alta múltiple atómica |
| PUT | `/jornadas/:jornadaId/partidos/:partidoId` | Editar participantes |
| DELETE | `/jornadas/:jornadaId/partidos/:partidoId` | Eliminar partido pendiente |
| POST | `/partidos/importacion/previsualizar` | Validar filas sin escrituras |
| POST | `/partidos/importacion/confirmar` | Confirmar importación atómica |

El cuerpo de alta y edición individual contiene `equipo_local_id` y `equipo_visitante_id`. La carga múltiple utiliza `partidos`, un arreglo de estos objetos. Todas las operaciones requieren autenticación. Las consultas de detalle incluyen disponibilidad de equipos; los motivos de indisponibilidad distinguen contexto histórico, retiro, ausencia de zona y partido asignado. Durante la edición se consideran también los participantes vigentes del propio encuentro.

#### Importación Excel

La carga manual sigue siendo el mecanismo principal. La importación es opcional y no genera automáticamente cruces deportivos.

1. Descargar `PLANTILLA_FIXTURE.xlsx`, con hoja `FIXTURE` y encabezados `JORNADA`, `LOCAL`, `VISITANTE` en ese orden.
2. Completar y seleccionar un archivo `.xlsx` de hasta 2 MiB y 2000 filas de partidos. La utilidad del navegador lee la hoja, omite filas completamente vacías y conserva la referencia de fila para los errores.
3. Previsualizar: el frontend envía `{ filas: [...] }`, con `fila`, `jornada`, `local` y `visitante`. El servidor resuelve nombres por categoría y devuelve filas, errores, resumen, validez y huella.
4. Confirmar únicamente si todas las filas son válidas, mediante las filas originales y `huella` SHA-256. El backend vuelve a validar bajo transacción y bloqueo, crea las jornadas faltantes e incorpora todos los partidos o ninguno.

La selección de otro archivo invalida la previsualización anterior. Los conflictos al confirmar requieren una nueva previsualización. La huella es una comprobación de consistencia, no una firma ni un sustituto de la autenticación. No se reemplazan encuentros existentes ni se crean equipos o zonas mediante Excel. El procesamiento XLSX se realiza en el navegador y los datos se transmiten como JSON; el backend contempla un límite específico de 3 MB para los endpoints de importación, frente al límite general de 100 KB.

La descarga y apertura de la plantilla, la lectura, previsualización y confirmación fueron aprobadas en el CHECK funcional con un archivo real. Las 66 pruebas de la utilidad son unitarias; no constituyen una suite automatizada de React ni de navegador.

#### Alcance y restricciones posteriores

HU-011 no incorpora generación automática de fixture, programación de fechas, horarios o canchas, carga de resultados, goles, sanciones, tablas ni publicaciones PNG. Los estados EN_JUEGO y FINALIZADO ya se reconocen y protegen, pero las transiciones deportivas operativas corresponden a HU-013. La migración `008_fixture.sql` y las restricciones referenciales se describen en el [README principal](../README.md).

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
| Partido NO_INICIADO | Neutro |
| Partido EN_JUEGO | Ámbar |
| Partido FINALIZADO | Verde |
| Partido INTERZONAL | Azul informativo |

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

### Integración de HU-010

ZONAS reutiliza la identidad institucional y los componentes compartidos del Sistema de Diseño v1.0. Sus estilos se incorporan a `Equipos.css`, sin crear un módulo visual independiente.

La interfaz incluye cinco indicadores generales, tarjetas de zonas con contadores internos, listado de equipos pendientes, diálogos de formulario, selección y confirmación. Las zonas se distribuyen en columnas según el ancho disponible y se reorganizan en una columna en pantallas estrechas. Los controles de asignación, traslado y desasignación distinguen sus estados habilitados, deshabilitados y protegidos; los equipos retirados mantienen una identificación textual.

Los estados históricos conservan los datos y muestran un aviso de solo lectura. Se reutilizan los criterios de foco, accesibilidad de controles y movimiento reducido. El CHECK móvil se realizó mediante emulación del navegador; no acredita pruebas físicas ni una auditoría exhaustiva de accesibilidad.

### Integración de HU-011

FIXTURE conserva el Sistema de Diseño v1.0 y concentra sus estilos en `Partidos.css`, con clases `partidos-` y `fixture-` y tokens institucionales. La distribución utiliza paneles de jornadas y partidos en escritorio y una columna cuando el ancho del contenedor es de 960 px o menos. Los indicadores pasan de cinco a tres, dos y una columna según el espacio disponible; se utilizan puntos de corte de 960, 560 y 400 px. Los diálogos se adaptan al viewport, con desplazamiento vertical y controles táctiles de 44 px como objetivo de diseño.

Durante el CHECK 11.15 a 390 × 844 px se detectó un corte de palabras en PROGRAMACIÓN y RESULTADOS. Se corrigieron el tamaño tipográfico, los espaciados y la separación de palabras en las pestañas móviles; el administrador verificó nuevamente la presentación y el listado de partidos. La compilación posterior al ajuste fue satisfactoria. La captura 82 registra el estado responsive definitivo; no se afirma una auditoría exhaustiva ni una prueba en un dispositivo físico.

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
| `node --test tests/fixtureExcel.test.js` | Pruebas unitarias de lectura, validación y plantilla Excel |

No versionar `node_modules/`, `dist/` ni archivos privados de entorno.

La vista previa de Vite no constituye un despliegue de producción.

## 8. Verificaciones y control de calidad

### Verificaciones de HU-011 — v0.9.0

| Control | Resultado |
|---|---|
| CHECK funcional | 18/18 aprobados por el administrador |
| ESLint frontend | Sin errores ni advertencias informados |
| Compilación de producción | Exitosa, 3,21 s; posterior a corrección CSS: 3,09 s |
| Auditoría npm frontend y backend | 0 vulnerabilidades detectadas en ambos |
| Regresión estándar backend | 1408 detectadas; 1399 aprobadas, 9 omitidas, 0 fallidas |
| Pruebas unitarias Excel frontend | 66/66 aprobadas, 0 omitidas ni fallidas |
| Integración aislada nueva de fixture | 1/1 aprobada |
| Migraciones principal y aislada | 8/8; principal al cierre: 8 registradas, 0 pendientes |
| Arranque local | Backend 3000 con MySQL y sesiones ONLINE; Vite 5173 operativo |
| Descarga y lectura de Excel real | Aprobadas en CHECK funcional |
| Responsive | Aprobado en emulación 390 × 844 tras corrección de pestañas |
| Evidencias | 6 nuevas (77–82), 82 acumuladas |
| Limpieza del contexto de prueba | Confirmada por el administrador; sin consulta SQL final aportada |
| Versionado | Paquetes y configuración interna actualizados a 0.9.0 según confirmación |
| Publicación | Pendiente de commit y push |

La última regresión estándar del backend duró 2873,6483 ms; la de Excel, 166,1992 ms; la integración nueva aislada, 2551,1655 ms. Se aprobaron 1466 pruebas distintas durante HU-011 (1399 + 66 + 1). Las ocho integraciones previas se aprobaron en HU-010 y no se reejecutaron en este incremento. Las verificaciones técnicas precedieron a la actualización de versión; no se declara un build posterior al versionado. DT-001 permanece no bloqueante.

#### CHECK funcional de HU-011

| N.º | Funcionalidad | Resultado |
|---:|---|---|
| 01 | Acceso a PARTIDOS y estado inicial | Aprobado |
| 02 | Creación de jornada | Aprobado |
| 03 | Protección de número duplicado | Aprobado |
| 04 | Renumeración | Aprobado |
| 05 | Eliminación de jornada vacía | Aprobado |
| 06 | Preparación de equipos y zonas | Aprobado |
| 07 | Carga individual interzonal | Aprobado |
| 08 | Carga múltiple zonal | Aprobado |
| 09 | Edición de partido y localía | Aprobado |
| 10 | Eliminación y liberación de equipos | Aprobado |
| 11 | Descarga y apertura de plantilla Excel | Aprobado |
| 12 | Previsualización de fixture | Aprobado |
| 13 | Confirmación de importación | Aprobado |
| 14 | Persistencia tras recarga | Aprobado |
| 15 | Diseño responsive | Aprobado |
| 16 | Navegación entre pestañas | Aprobado |
| 17 | Independencia entre categorías | Aprobado |
| 18 | Consulta histórica | Aprobado |

Los controles 07 y 08 utilizaron escenarios diferenciados: el administrador eliminó intencionalmente el encuentro individual antes de mostrar los dos partidos de la carga múltiple. No se trató de una pérdida de datos. El escenario final de importación quedó con dos jornadas y cinco partidos, conservados al recargar. No se documentan capturas independientes de cada control por decisión del administrador.

#### Evidencias de HU-011

Las seis capturas corresponden a datos ficticios y fueron obtenidas antes del versionado interno definitivo; pueden mostrar v0.8.0.

| Captura | Evidencia |
|---:|---|
| 77 | [Estado inicial de FIXTURE](../docs/capturas/77-partidos-fixture-estado-inicial-v090.png) |
| 78 | [Creación de jornada](../docs/capturas/78-creacion-jornada-v090.png) |
| 79 | [Creación individual interzonal](../docs/capturas/79-creacion-partido-interzonal-v090.png) |
| 80 | [Carga múltiple zonal](../docs/capturas/80-carga-multiple-partidos-v090.png) |
| 81 | [Interfaz de importación Excel](../docs/capturas/81-interfaz-importacion-excel-v090.png) |
| 82 | [Fixture responsive móvil](../docs/capturas/82-fixture-responsive-movil-v090.png) |

La captura 81 documenta el diálogo, no la apertura del archivo ni la previsualización; esas operaciones fueron confirmadas por el administrador. La 82 es la última evidencia del incremento.

### Verificaciones históricas de HU-010 — v0.8.0

| Control | Resultado |
|---|---|
| CHECK funcional | 15/15 aprobados por el administrador |
| Pruebas unitarias de backend | 1085/1085 |
| Integraciones aisladas | 8/8 |
| Total acumulado | 1093/1093, en ejecuciones separadas |
| ESLint | Sin errores ni advertencias informados |
| Compilación Vite posterior a audit fix | Exitosa, 1,09 s; advertencia DT-001 |
| Auditoría npm frontend | 0 vulnerabilidades detectadas tras `npm audit fix` |
| Auditoría npm backend de cierre | Pendiente de verificar |
| Migraciones principal y aislada | 7/7 |
| Idempotencia aislada | 7 registradas, 0 pendientes |
| Instalación limpia | 7/7; ausencia de la base temporal confirmada, revocación de permisos pendiente de comprobar |
| Adaptación responsive | Aprobada mediante emulación y confirmación del administrador |
| Evidencias | 12 nuevas, 76 acumuladas; archivos verificados en el paquete documental |
| Limpieza de datos demostrativos | Confirmada por el administrador; sin salida final de COMMIT ni contadores aportados |
| Versionado | Paquetes actualizados a 0.8.0 según confirmación; configuración interna indicada para 0.8.0 |
| Validación posterior al versionado y publicación | Pendientes de confirmar |

La primera visualización de EQUIPOS no mostraba ZONAS. El reinicio del servidor Vite con `npm run dev -- --force` y la recarga del navegador recuperaron la pestaña sin cambios de código. No se confirmó la causa exacta.

La auditoría detectó una vulnerabilidad baja de `minimatch` que se corrigió mediante `npm audit fix` sin `--force`. Se repitieron satisfactoriamente el lint y la compilación. Estos resultados preceden al cambio de versión y deberán complementarse con las verificaciones finales.

El registro precedente conserva las verificaciones al momento de su redacción. HU-010 fue posteriormente consolidada y publicada en `33d211c`; las referencias a validaciones y Git pendientes corresponden a aquel estado histórico.

#### CHECK funcional de HU-010

| N.º | Funcionalidad | Resultado |
|---:|---|---|
| 01 | Acceso y contexto deportivo | Aprobado |
| 02 | Creación de zonas | Aprobado |
| 03 | Validación de duplicados | Aprobado |
| 04 | Edición de zonas | Aprobado |
| 05 | Eliminación de zonas vacías | Aprobado |
| 06 | Asignación individual | Aprobado |
| 07 | Asignación múltiple | Aprobado |
| 08 | Protección contra asignaciones duplicadas | Aprobado |
| 09 | Traslado entre zonas | Aprobado |
| 10 | Desasignación sin eliminar inscripción | Aprobado |
| 11 | Retiro y reincorporación | Aprobado |
| 12 | Independencia entre categorías | Aprobado |
| 13 | Indicadores y búsquedas | Aprobado |
| 14 | Contextos históricos y operaciones pendientes | Aprobado |
| 15 | Adaptación responsive | Aprobado |

La aprobación reúne pruebas automatizadas del backend, evidencias visuales y confirmaciones del administrador. Las búsquedas, la reincorporación, la protección de operaciones y el diálogo móvil no disponen todos de capturas independientes. La concurrencia y la atomicidad se verificaron en integración contra el backend aislado, no mediante una prueba de carga del frontend.

#### Evidencias de HU-010

Las capturas 65 a 76 se conservan en `../docs/capturas/`. Fueron obtenidas antes de sincronizar la versión interna de la aplicación; el pie del menú puede mostrar v0.6.0. Los nombres 70 y 71 se normalizaron al consolidar la documentación, sin modificar las imágenes.

| Captura | Evidencia |
|---:|---|
| 65 | [Estado inicial de ZONAS](../docs/capturas/65-zonas-estado-inicial-v080.png) |
| 66 | [Validación de nombre duplicado](../docs/capturas/66-validacion-zona-duplicada-v080.png) |
| 67 | [Zonas creadas](../docs/capturas/67-zonas-creadas-v080.png) |
| 68 | [Asignación múltiple](../docs/capturas/68-asignacion-multiple-zonas-v080.png) |
| 69 | [Distribución de equipos](../docs/capturas/69-distribucion-equipos-zonas-v080.png) |
| 70 | [Traslado entre zonas](../docs/capturas/70-traslado-equipo-zona-v080.png) |
| 71 | [Desasignación sin cancelar inscripción](../docs/capturas/71-desasignacion-equipo-v080.png) |
| 72 | [Equipo retirado con zona](../docs/capturas/72-equipo-retirado-con-zona-v080.png) |
| 73 | [Independencia entre categorías](../docs/capturas/73-zonas-independencia-categorias-v080.png) |
| 74 | [Protección de inscripción con zona](../docs/capturas/74-proteccion-inscripcion-con-zona-v080.png) |
| 75 | [Contexto histórico](../docs/capturas/75-zonas-contexto-historico-v080.png) |
| 76 | [Adaptación responsive](../docs/capturas/76-zonas-responsive-v080.png) |

La evidencia 76 corresponde a emulación móvil; no acredita una prueba en un teléfono físico. No se agregan capturas redundantes de las funciones ya documentadas. Consultar el [README principal](../README.md) para la descripción completa.

#### DT-001 — Code Splitting

Vite advierte sobre un chunk superior a 500 kB minificados. La compilación finalizó satisfactoriamente; la advertencia se registra como deuda técnica abierta y no bloqueante del incremento. Queda pendiente evaluar carga diferida de módulos, división de paquetes y rendimiento de carga inicial antes del despliegue online. No se modifica el umbral para ocultar la advertencia.

### Verificaciones históricas de HU-009 — v0.7.0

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
| Consolidación documental y Git de HU-009 | Publicación confirmada en `ef9534b` |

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
| Pruebas únicas acumuladas hasta v0.8.0 | 1093 |
| Nuevas pruebas de jornadas | 91 |
| Nuevas pruebas de partidos | 100 |
| Nuevas pruebas de importación backend | 87 |
| Nuevas pruebas de Excel frontend | 66 |
| Nuevas pruebas de protección de inscripciones | 10 |
| Nuevas pruebas de zonas | 9 |
| Nuevas pruebas de asignaciones | 17 |
| Nueva integración aislada de fixture | 1 |
| Total nuevo en HU-011 | 381 |
| Unitarias de backend aprobadas en HU-011 | 1399 |
| Unitarias de frontend aprobadas en HU-011 | 66 |
| Integraciones aprobadas en HU-011 | 1 |
| Integraciones anteriores aprobadas en HU-010 | 8 |
| Total acumulado histórico | **1474/1474** |

El total histórico comprende 1465 unitarias y 9 integraciones. No supone una ejecución conjunta ni acredita la regresión de las ocho integraciones anteriores sobre v0.9.0. Las 66 pruebas unitarias del frontend no son pruebas automatizadas de sus componentes visuales.

#### Registro histórico de regresión de HU-010

| Indicador | Resultado |
|---|---:|
| Pruebas acumuladas hasta v0.7.0 | 750 |
| Nuevas pruebas unitarias de protección de inscripciones | 8 |
| Nuevas pruebas unitarias de zonas y asignaciones | 334 |
| Nueva prueba de integración de HU-010 | 1 |
| Pruebas estándar aprobadas | 1085 |
| Integraciones aprobadas por separado | 8 |
| Total acumulado aprobado | **1093/1093** |
| Fallos en las ejecuciones satisfactorias | 0 |

La regresión estándar previa a la incorporación de la nueva integración detectó 1092 pruebas, con 1085 aprobadas, siete omitidas intencionalmente y cero fallidas. Con la octava integración incorporada, el total de pruebas únicas asciende a 1093. La nueva integración se aprobó por separado; la regresión conjunta de ocho integraciones finalizó con ocho aprobadas y cero fallidas u omitidas. La primera ejecución conjunta había fallado en autenticación por un puerto incorrecto; se corrigió el entorno y se repitió sin reducir las exigencias de la prueba.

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
| v0.8.0 | 1093/1093 |
| v0.9.0 | 1474/1474 (acumuladas históricas) |

```mermaid
xychart-beta
    title "Evolución de pruebas automatizadas"
    x-axis ["v0.2.0", "v0.3.0", "v0.4.0", "v0.5.0", "v0.6.0", "v0.7.0", "v0.8.0", "v0.9.0"]
    y-axis "Pruebas aprobadas" 0 --> 1600
    bar [45, 105, 217, 316, 430, 750, 1093, 1474]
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

El editor de identidad visual no sustituye las publicaciones PNG, actualmente previstas en ETAPA 09.

## 9. Limitaciones actuales

- Sin despliegue en producción.
- Pruebas automatizadas de componentes React y navegación del frontend pendientes; la utilidad Excel dispone de 66 pruebas unitarias aprobadas.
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
- DT-001: división de código y optimización del tamaño de los chunks pendiente.
- Programación, carga de resultados y acontecimientos, listas de buena fe, estadísticas y otros módulos deportivos posteriores pendientes.
- Generación automática de fixtures fuera del alcance de HU-011.
- Resolución deportiva de partidos pendientes de equipos retirados y nuevas dependencias de resultados pendientes.
- Regresión conjunta de las nueve integraciones sobre v0.9.0 pendiente.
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
| v0.7.0 | HU-009 — Equipos e inscripciones deportivas | Aprobada y publicada (`ef9534b`) |
| v0.8.0 | HU-010 — Gestión de zonas | Aprobada y publicada (`33d211c`) |
| v0.9.0 | HU-011 — Gestión de jornadas y fixture | CHECK 18/18 aprobado; documentación y Git en curso |

### Estado de transición

La ETAPA 02 se encuentra finalizada. HU-008 fue consolidada en `a3e4908` y sus evidencias complementarias se incorporaron al cierre documental de HU-009.

HU-009 inició la ETAPA 03 — Equipos y zonas — con el catálogo global e inscripciones. Su CHECK integral fue aprobado el 02/12/2026: 13 controles funcionales, 750 pruebas acumuladas, seis migraciones y 14 evidencias nuevas. Su publicación en la rama `master` se confirmó mediante `ef9534b`.

HU-010 completa funcionalmente la ETAPA 03 con la gestión de zonas y asignaciones: 15 controles funcionales aprobados, 1093 pruebas acumuladas, siete migraciones y 12 nuevas evidencias. La revisión documental verificó la presencia de las 76 capturas y normalizó dos nombres de archivo.

HU-010 quedó consolidada y publicada mediante `33d211c`, completando ETAPA 03.

HU-011 inicia ETAPA 04 — Jornadas, fixture y partidos. El 05/12/2026 se aprobó el CHECK 18/18, con 381 nuevas pruebas, 1474 pruebas acumuladas históricas, ocho migraciones y seis nuevas capturas. Se confirmó la limpieza del contexto de prueba, la compilación final posterior al ajuste CSS y la actualización de paquetes y constantes internas a 0.9.0. La documentación se consolida antes del commit y push; no se declara publicada la nueva versión.

DT-001 sigue abierta como deuda técnica no bloqueante. El próximo incremento es HU-012 — Programación de partidos (v0.10.0), seguido por HU-013 — Resultados y acontecimientos deportivos (v0.11.0).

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
