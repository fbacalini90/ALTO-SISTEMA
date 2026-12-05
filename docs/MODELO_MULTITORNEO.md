# ALTO-SISTEMA — Modelo multitorneo

Versión de referencia: 0.9.0

Versión local: **v0.9.0**. Última versión publicada: **v0.8.0** (`33d211c`).
HU-011 — Jornadas y fixture: desarrollo, validación técnica y CHECK funcional (18/18) completados; cierre documental y Git pendientes.
ETAPAS 02 y 03 finalizadas. ETAPA 04 — Jornadas, fixture y partidos en curso.
Próximo incremento: HU-012 — Programación de partidos (v0.10.0); HU-013 — Resultados y acontecimientos deportivos (v0.11.0).

Los registros de verificación de HU anteriores se conservan como evidencia histórica de su momento de ejecución; los pendientes de cierre de HU-010 quedaron resueltos con la publicación de `33d211c`. Las cifras y procedimientos vigentes de HU-011 se detallan en la última sección.

---

## 1. OBJETIVO

Administrar múltiples torneos de fútbol amateur
simultáneamente desde una única aplicación y una
única base de datos.

Cada torneo deberá conservar su independencia
deportiva, administrativa y estadística.

La independencia disciplinaria tendrá como
excepción las sanciones DEFINITIVAS, conforme
al reglamento establecido.

---

## 2. PRINCIPIOS GENERALES

- Una única aplicación.
- Una única base de datos operativa.
- Un administrador inicial.
- Múltiples torneos simultáneos.
- Múltiples ediciones por torneo.
- Múltiples categorías por edición.
- Reglamentos configurables.
- Identidad visual configurable.
- Conservación del historial.
- Independencia de los datos deportivos.

No deberán establecerse cantidades máximas de
torneos, ediciones, categorías, zonas o equipos
mediante constantes arbitrarias en el código.

Las competiciones deberán poder administrarse
sin requerir modificaciones del código fuente.

Las bases aisladas de pruebas, instalación
y restauración no constituyen instalaciones
deportivas independientes.

---

## 3. JERARQUÍA DEPORTIVA

### 3.1. Modelo conceptual

```text
ALTO-SISTEMA
└── Torneo
    └── Edición
        └── Categoría de la edición
            ├── Reglamento
            ├── Configuración visual
            ├── Equipos inscritos
            ├── Listas de buena fe
            ├── Fases
            ├── Zonas
            ├── Jornadas
            ├── Partidos
            ├── Copas
            ├── Estadísticas
            ├── Disciplina
            └── Publicaciones
```

Esta jerarquía representa el modelo conceptual
del sistema.

Las tablas y relaciones definitivas de las
entidades pendientes se diseñarán durante
las historias de usuario correspondientes.

### 3.2. Jerarquía implementada

En v0.4.0 se encuentran implementados
los tres niveles principales:

```mermaid
flowchart TD
    T[TORNEO]
    E[EDICIÓN]
    C[CATEGORÍA]
    D[Entidades deportivas futuras]

    T --> E
    E --> C
    C -.-> D
```

| Nivel | Historia | Versión | Estado |
|---|---|---|---|
| Torneo | HU-004 | 0.2.0 | Consolidado |
| Edición | HU-005 | 0.3.0 | Consolidado |
| Categoría | HU-006 | 0.4.0 | Implementado y verificado |

### 3.3. Relaciones implementadas

```mermaid
erDiagram
    TORNEOS ||--o{ EDICIONES : contiene
    EDICIONES ||--o{ CATEGORIAS : contiene
```

Cada torneo puede contener cero, una
o múltiples ediciones.

Cada edición pertenece a un único torneo.

Cada edición puede contener cero, una
o múltiples categorías.

Cada categoría pertenece a una única edición.

Las relaciones utilizan claves foráneas
restrictivas para proteger la integridad
de los datos deportivos.

### 3.4. Ejemplo de independencia

```text
NOCTURNO
├── NOCTURNO 2027
│   ├── LIBRE
│   ├── SENIOR
│   └── FEMENINO
└── NOCTURNO 2028
    ├── LIBRE
    └── SENIOR

DIURNO
└── DIURNO 2027
    ├── LIBRE
    └── MAYORES DE 40
```

Los nombres utilizados son ilustrativos.

No representan registros obligatorios
ni configuraciones predeterminadas.

Cada categoría constituye un registro
independiente dentro de su edición,
aunque comparta nombre con categorías
de otras ediciones o torneos.

---

## 4. TORNEOS

Un torneo representa una competición institucional
con identidad propia y continuidad en el tiempo.

Ejemplos:

- NOCTURNO.
- DIURNO.

Cada torneo podrá disponer de:

- Identificador único.
- Nombre.
- Descripción.
- Estado administrativo.
- Identidad visual.
- Ediciones.
- Configuraciones particulares.

Los nombres de los torneos no deberán formar
parte de las condiciones fijas del código.

### 4.1. Implementación inicial

| Propiedad | Valor |
|---|---|
| Historia de usuario | HU-004 |
| Versión | 0.2.0 |
| Entidad | Torneo |
| Tabla | `torneos` |
| Migración | `002_torneos.sql` |
| Estado | Aprobado y consolidado |

HU-004 establece la identidad administrativa
básica de cada competición y su ciclo de vida.

### 4.2. Modelo de persistencia

| Campo | Tipo | Restricción |
|---|---|---|
| id | INT | Clave primaria autoincremental |
| nombre | VARCHAR(100) | Obligatorio y único |
| descripcion | VARCHAR(500) | Opcional |
| estado | ENUM | ACTIVO o ARCHIVADO |
| fecha_creacion | TIMESTAMP | Creación automática |
| fecha_actualizacion | TIMESTAMP | Actualización automática |

El nombre dispone de una restricción de unicidad.

El estado administrativo dispone de un índice
para facilitar las consultas correspondientes.

### 4.3. Funcionalidades implementadas

- Creación de torneos.
- Consulta individual.
- Listado general.
- Edición de nombre y descripción.
- Búsqueda.
- Filtrado por estado.
- Archivado reversible.
- Reactivación.
- Eliminación definitiva.
- Confirmación de operaciones destructivas.
- Indicadores administrativos.
- Persistencia en MySQL.
- Protección mediante autenticación.

### 4.4. Estados administrativos

Los estados disponibles son:

- ACTIVO.
- ARCHIVADO.

Todo torneo nuevo se registra como ACTIVO.

```mermaid
stateDiagram-v2
    [*] --> ACTIVO: Creación
    ACTIVO --> ARCHIVADO: Archivar
    ARCHIVADO --> ACTIVO: Reactivar
    ACTIVO --> [*]: Eliminar sin dependencias
    ARCHIVADO --> [*]: Eliminar sin dependencias
```

El archivado permite conservar una competición
sin mantenerla administrativamente activa.

El archivado no implica la eliminación de datos
ni equivale a la finalización de una edición.

Los torneos archivados conservan:

- Identificador.
- Nombre.
- Descripción.
- Fechas registradas.
- Ediciones asociadas.
- Categorías de sus ediciones.
- Estados administrativos y deportivos de sus entidades.
- Información histórica que se incorpore posteriormente.

La edición de sus datos básicos permanece
disponible.

Archivar un torneo no finaliza automáticamente
sus ediciones ni modifica sus fechas.

Tampoco archiva automáticamente las categorías
asociadas a sus ediciones.

Las restricciones de operación se detallan
en las secciones 5.6 y 6.6.

### 4.5. Eliminación definitiva

La eliminación definitiva de torneos se encuentra
disponible desde la interfaz y la API.

Puede utilizarse sobre torneos activos y archivados,
siempre que no existan registros dependientes
que impidan su eliminación.

La operación elimina físicamente el registro
correspondiente de MySQL.

No existe un estado administrativo ELIMINADO
ni una papelera de recuperación.

La interfaz deberá solicitar confirmación expresa,
identificando el nombre del torneo y advirtiendo
que la operación no puede deshacerse.

Si el administrador cancela la confirmación,
el registro deberá permanecer intacto.

Una eliminación exitosa deberá:

- Retirar el torneo del listado.
- Actualizar los indicadores administrativos.
- Liberar el nombre anteriormente reservado.
- Preservar los restantes torneos.

La creación posterior de un torneo con el mismo
nombre generará una nueva identidad persistente.

No constituirá una restauración del torneo anterior.

### 4.6. Validaciones

El nombre del torneo deberá:

- Ser obligatorio.
- Tener hasta 100 caracteres.
- Ser único dentro del sistema.
- Utilizar normalización Unicode NFC.
- Eliminar espacios externos.
- Reducir espacios consecutivos.

No se permitirán nombres duplicados que solamente
difieran en mayúsculas, minúsculas o espacios
normalizados.

La descripción es opcional y admite hasta
500 caracteres.

Los nombres de torneos archivados continúan
reservados.

Los nombres de torneos eliminados podrán
utilizarse nuevamente.

### 4.7. Independencia administrativa

Cada torneo posee un identificador persistente.

La creación, edición, archivado, reactivación
o eliminación de una competición no deberá
alterar los datos de otra competición.

NOCTURNO y DIURNO son ejemplos de torneos
administrables.

No constituyen registros obligatorios ni
deberán crearse automáticamente durante
la instalación del sistema.

### 4.8. Alcance de HU-004

La versión 0.2.0 implementa la gestión
administrativa básica de torneos.

HU-005 incorpora EDICIONES en v0.3.0.

HU-006 incorpora CATEGORÍAS en v0.4.0.

HU-007 incorpora la identidad visual en v0.5.0.
HU-008 incorpora la selección global del contexto en v0.6.0.

Permanecen pendientes:

- Reglamentos deportivos.
- Equipos inscritos.
- Restantes entidades deportivas dependientes.

### 4.9. Protección de registros dependientes

La relación TORNEO–EDICIÓN se encuentra implementada
mediante la migración `003_ediciones.sql`.

La clave foránea `fk_ediciones_torneo` impide eliminar
un torneo con ediciones asociadas, independientemente
de su estado administrativo o deportivo.

La restricción utiliza:

- ON DELETE RESTRICT.
- ON UPDATE RESTRICT.

No existe eliminación en cascada.

El backend traduce el error de dependencia
en una respuesta HTTP 409.

La interfaz conserva el torneo y permite
utilizar el archivado como alternativa.

La protección real fue verificada durante HU-005.

Desde HU-006, las ediciones también se encuentran
protegidas frente a eliminaciones incompatibles
con sus categorías.

No deberán eliminarse ediciones o categorías
históricas únicamente para permitir la
eliminación de su torneo.

### 4.10. Comparación de operaciones

| Característica | Archivar | Eliminar |
|---|---|---|
| Conserva el registro | Sí | No |
| Es reversible desde la aplicación | Sí | No |
| Conserva el nombre reservado | Sí | No |
| Retira el torneo de los activos | Sí | Sí |
| Requiere confirmación | Sí | Sí |
| Permite recuperar el mismo registro | Sí | No |
| Preserva los demás torneos | Sí | Sí |
| Disponible con ediciones asociadas | Sí | No |

---

## 5. EDICIONES

Una edición representa una realización determinada
de un torneo.

Ejemplos ilustrativos:

- NOCTURNO 2027.
- DIURNO 2027.
- NOCTURNO 2028.
- DIURNO 2028.

Cada edición pertenece a un único torneo.

Podrán existir ediciones simultáneas.

La finalización de una edición no deberá eliminar
sus datos ni afectar otras ediciones.

Una edición no deberá identificarse exclusivamente
mediante el año, ya que un torneo podría disponer
de más de una edición durante un mismo año.

### 5.1. Estado de implementación

| Propiedad | Valor |
|---|---|
| Historia de usuario | HU-005 |
| Versión | 0.3.0 |
| Entidad | Edición |
| Tabla | `ediciones` |
| Migración | `003_ediciones.sql` |
| Estado | Aprobado y consolidado |

HU-005 permite gestionar las ediciones
de cada torneo.

Desde HU-006, cada edición también permite
administrar sus propias categorías.

### 5.2. Identidad y denominación

Cada edición posee un identificador persistente
propio y pertenece a un único torneo.

```mermaid
erDiagram
    TORNEOS ||--o{ EDICIONES : contiene

    TORNEOS {
        int id PK
        varchar nombre UK
        enum estado
    }

    EDICIONES {
        int id PK
        int torneo_id FK
        varchar nombre
        varchar descripcion
        date fecha_inicio
        date fecha_finalizacion
        enum estado
        timestamp fecha_creacion
        timestamp fecha_actualizacion
    }
```

El nombre es libre, obligatorio y admite
hasta 100 caracteres.

El año, cuando corresponda, forma parte del nombre.

No existe un campo `anio` independiente
ni se exige incluir un año.

La unicidad del nombre se limita
al torneo correspondiente.

Se permiten nombres iguales en torneos diferentes,
pero no nombres duplicados dentro del mismo torneo.

Se aplica normalización Unicode NFC y de espacios.

La unicidad se protege mediante la intercalación
`utf8mb4_unicode_ci` de MySQL, que no distingue
mayúsculas, minúsculas ni acentos para estas
comparaciones.

La descripción es opcional y admite
hasta 500 caracteres.

Un nombre reservado por una edición finalizada
continúa reservado.

La eliminación definitiva libera el nombre
dentro de su torneo.

Una creación posterior con ese nombre
tendrá otro identificador.

Ejemplos de ediciones de un mismo torneo:

- NOCTURNO 2027.
- COPA DE VERANO 2027.
- NOCTURNO 2028.

Se permiten múltiples ediciones en el mismo año.

### 5.3. Modelo de persistencia

| Campo | Tipo | Restricción |
|---|---|---|
| id | INT | PK, autoincremental |
| torneo_id | INT | Obligatorio, FK a torneos.id |
| nombre | VARCHAR(100) | Obligatorio; único dentro del torneo |
| descripcion | VARCHAR(500) | Opcional, admite NULL |
| fecha_inicio | DATE | Opcional, admite NULL |
| fecha_finalizacion | DATE | Opcional, admite NULL |
| estado | ENUM | PLANIFICADA, EN_CURSO, FINALIZADA |
| fecha_creacion | TIMESTAMP | Creación automática |
| fecha_actualizacion | TIMESTAMP | Actualización automática |

El estado inicial es PLANIFICADA.

Restricciones e índices:

| Nombre | Responsabilidad |
|---|---|
| uq_ediciones_torneo_nombre | UNIQUE (torneo_id, nombre) |
| idx_ediciones_torneo_estado | Índice (torneo_id, estado) |
| fk_ediciones_torneo | FK restrictiva a torneos.id |
| chk_ediciones_fechas | Finalización igual o posterior al inicio cuando ambas existen |

Motor InnoDB, codificación utf8mb4
e intercalación utf8mb4_unicode_ci.

No existe eliminación automática de ediciones
al archivar el torneo asociado.

### 5.4. Fechas de la edición

Las fechas de inicio y finalización son
independientes, opcionales y editables.

Pueden incorporarse, modificarse o retirarse
sin cambiar automáticamente el estado deportivo.

Reglas:

- Se admiten ambas fechas vacías.
- Se admite una sola fecha informada.
- Se admiten ambas fechas informadas.
- Las fechas deben ser reales y válidas.
- La finalización no puede ser anterior al inicio.
- Se permite que ambas fechas sean iguales.
- Se almacenan como DATE.
- Se intercambian con la API en formato YYYY-MM-DD.
- No requieren conversiones de zona horaria.
- La interfaz permite retirar cualquiera de ellas.

Estas fechas representan datos de planificación
o registro.

No son condiciones automáticas para iniciar,
finalizar o reabrir una edición.

Tampoco impiden la coexistencia de ediciones
cuyas fechas se superpongan.

### 5.5. Ciclo de vida deportivo

| Estado | Significado |
|---|---|
| PLANIFICADA | Edición registrada, aún no iniciada |
| EN_CURSO | Edición iniciada o reabierta |
| FINALIZADA | Edición cerrada deportivamente; conserva sus datos |

```mermaid
stateDiagram-v2
    [*] --> PLANIFICADA: Crear
    PLANIFICADA --> EN_CURSO: Iniciar
    EN_CURSO --> FINALIZADA: Finalizar
    FINALIZADA --> EN_CURSO: Reabrir
```

Las transiciones de estado son manuales
y se validan en el backend.

El estado inicial siempre es PLANIFICADA.

No se permite finalizar directamente
una edición planificada ni volver
a PLANIFICADA desde los otros estados.

Reiterar el estado actual no requiere
modificar el registro.

Pueden existir múltiples ediciones EN_CURSO
del mismo torneo.

Finalizar una edición:

- No finaliza otras ediciones.
- No archiva el torneo.
- No elimina información registrada.
- No archiva automáticamente sus categorías.

Reabrir una edición finalizada conserva
su identidad y sus fechas.

Si el torneo está activo, la reapertura
recupera la posibilidad de crear
o reactivar categorías.

Las consecuencias sobre partidos, estadísticas
y disciplina se resolverán conforme a las
reglas aprobadas en las etapas correspondientes.

### 5.6. Relación con el estado administrativo del torneo

El estado ACTIVO o ARCHIVADO del torneo
es independiente del estado deportivo
de cada edición.

| Operación sobre edición | Torneo ACTIVO | Torneo ARCHIVADO |
|---|---|---|
| Consultar y listar | Permitida | Permitida |
| Buscar y filtrar | Permitida | Permitida |
| Crear | Permitida | No permitida |
| Editar datos y fechas | Permitida | Permitida |
| Iniciar una PLANIFICADA | Permitida | No permitida |
| Finalizar una EN_CURSO | Permitida | Permitida |
| Reabrir una FINALIZADA | Permitida | No permitida |
| Eliminar sin dependencias | Permitida | Permitida |

La interfaz informa las restricciones
del torneo archivado.

El backend las hace cumplir independientemente
de la interfaz.

La reactivación de un torneo recupera
la posibilidad de crear, iniciar y reabrir
ediciones conforme a su estado deportivo.

Archivar o reactivar no cambia automáticamente
los estados de sus ediciones.

### 5.7. Operaciones administrativas y navegación

Desde cada tarjeta de TORNEOS se accede
a GESTIONAR EDICIONES.

La pantalla identifica el torneo seleccionado
y muestra exclusivamente sus ediciones.

Funcionalidades:

- Creación y consulta de ediciones.
- Listado.
- Búsqueda por nombre y descripción.
- Filtros por estado.
- Edición de datos básicos y fechas.
- Inicio, finalización y reapertura.
- Eliminación definitiva con confirmación.
- Indicadores administrativos.
- Estados de carga.
- Estados vacíos.
- Mensajes de error.
- Adaptación responsive.
- Acceso a la gestión de categorías.

Cada tarjeta de edición incorpora:

- Indicador CATEGORÍAS.
- Indicador ACTIVAS.
- Botón GESTIONAR CATEGORÍAS.

No existe una opción independiente
en el menú lateral.

La gestión de ediciones depende
del torneo seleccionado.

Esta navegación es independiente del selector global
de contexto deportivo incorporado en HU-008.

### 5.8. Eliminación y conservación histórica

La eliminación de una edición es física,
no un cambio de estado.

Está disponible para ediciones:

- PLANIFICADAS.
- EN_CURSO.
- FINALIZADAS.

Siempre que no existan dependencias incompatibles.

No existe una papelera ni un estado ELIMINADA.

La interfaz identifica el registro,
advierte que la operación es irreversible
y permite cancelar.

El backend verifica el identificador,
la pertenencia al torneo y las restricciones
aplicables antes de eliminar el registro.

El resultado exitoso actualiza
el listado y los indicadores.

La eliminación de una edición
no afecta otras ediciones.

Desde HU-006, una edición con categorías
asociadas no puede eliminarse.

La restricción se aplica independientemente
del estado de las categorías.

Una categoría archivada también constituye
una dependencia.

La finalización de ediciones no equivale
a su eliminación.

Las futuras entidades dependientes deberán
proteger la información deportiva histórica.

### 5.9. Independencia y operaciones concurrentes

Las consultas y escrituras verifican:

- Identificador del torneo.
- Identificador de la edición.
- Pertenencia de la edición al torneo.

Una edición de otro torneo no deberá
devolverse ni modificarse mediante
una ruta ajena.

Las escrituras se ejecutan mediante
transacciones que bloquean el torneo padre
utilizando SELECT ... FOR UPDATE.

Los conflictos de unicidad, dependencias
y concurrencia se gestionan como errores
controlados de negocio.

La transacción se revierte ante errores.

Las restricciones de MySQL complementan
las validaciones del servicio.

### 5.10. Contrato de acceso

Ruta base:

`/api/torneos/:torneoId/ediciones`

| Método | Ruta relativa | Operación |
|---|---|---|
| GET | / | Listado e indicadores |
| GET | /:edicionId | Consulta individual |
| POST | / | Crear |
| PUT | /:edicionId | Editar datos |
| PATCH | /:edicionId/estado | Cambiar estado |
| DELETE | /:edicionId | Eliminar |

Todos requieren autenticación.

Las escrituras respetan los controles
de origen de solicitudes.

El listado admite los filtros:

- busqueda.
- estado.

Los indicadores representan el conjunto
completo de ediciones del torneo,
independientemente del filtrado.

El contrato técnico completo se detalla en:

[ARQUITECTURA.md](ARQUITECTURA.md)

### 5.11. Límites de HU-005

HU-005 incorpora exclusivamente la gestión
de ediciones y su relación con torneos.

La gestión de categorías fue incorporada
posteriormente mediante HU-006.

No se encuentran implementados todavía:

- Equipos inscritos.
- Listas de buena fe.
- Zonas.
- Jornadas.
- Partidos.
- Copas.
- Estadísticas deportivas.
- Disciplina.

La identidad visual y el selector global fueron incorporados
por HU-007 y HU-008, respectivamente.

Las reglas previamente documentadas para
estas funcionalidades se conservan.

---

## 6. CATEGORÍAS

Las categorías deberán ser configurables.

Ejemplos:

- LIBRE.
- SENIOR.
- FEMENINO.
- MAYORES DE 40.

Cada torneo y edición podrá disponer
de diferentes categorías, sin estar
obligado a utilizar todas las existentes.

Cada categoría dentro de una edición
podrá disponer posteriormente de:

- Reglamento de edad.
- Equipos participantes.
- Formato de competición.
- Zonas.
- Calendario.
- Copas.
- Identidad visual.
- Estadísticas independientes.

El nombre de una categoría no determina
automáticamente sus reglas deportivas.

### 6.1. Estado de implementación

| Propiedad | Valor |
|---|---|
| Historia de usuario | HU-006 |
| Versión | 0.4.0 |
| Entidad | Categoría |
| Tabla | `categorias` |
| Migración | `004_categorias.sql` |
| Estado | Aprobado y consolidado en v0.4.0 |

HU-006 incorpora el tercer nivel
de la arquitectura multitorneo.

No deberán incorporarse categorías obligatorias
mediante condiciones fijas del código.

### 6.2. Identidad y pertenencia

Cada categoría posee un identificador
persistente propio.

Cada categoría pertenece a una única edición.

Su torneo se determina mediante
la edición asociada.

```mermaid
erDiagram
    TORNEOS ||--o{ EDICIONES : contiene
    EDICIONES ||--o{ CATEGORIAS : contiene

    TORNEOS {
        int id PK
        varchar nombre UK
        enum estado
    }

    EDICIONES {
        int id PK
        int torneo_id FK
        varchar nombre
        enum estado
    }

    CATEGORIAS {
        int id PK
        int edicion_id FK
        varchar nombre
        varchar descripcion
        enum estado
        timestamp fecha_creacion
        timestamp fecha_actualizacion
    }
```

No existe un catálogo global obligatorio
de categorías que condicione la creación
de categorías particulares.

Cada edición administra sus propias categorías.

La categoría no puede trasladarse a otra edición
mediante una modificación de sus datos.

### 6.3. Denominación y unicidad

El nombre de la categoría es libre.

Validaciones:

- Nombre obligatorio.
- Hasta 100 caracteres.
- Normalización Unicode NFC.
- Eliminación de espacios externos.
- Reducción de espacios consecutivos.
- Unicidad dentro de la edición.

La descripción:

- Es opcional.
- Admite hasta 500 caracteres.
- Puede modificarse o eliminarse.

La unicidad se protege mediante:

```text
edicion_id + nombre
```

La comparación no distingue mayúsculas,
minúsculas ni acentos, conforme a la
intercalación utf8mb4_unicode_ci.

Ejemplos:

| Torneo | Edición | Categoría | Resultado |
|---|---|---|---|
| NOCTURNO | 2027 | LIBRE | Permitido |
| NOCTURNO | 2027 | SENIOR | Permitido |
| NOCTURNO | 2028 | LIBRE | Permitido |
| DIURNO | 2027 | LIBRE | Permitido |
| NOCTURNO | 2027 | libre | Duplicado |

El archivado conserva la reserva del nombre.

La eliminación definitiva libera el nombre
dentro de la edición correspondiente.

Una nueva categoría con el mismo nombre
poseerá una identidad persistente diferente.

### 6.4. Modelo de persistencia

| Campo | Tipo | Restricción |
|---|---|---|
| id | INT | PK, autoincremental |
| edicion_id | INT | Obligatorio, FK a ediciones.id |
| nombre | VARCHAR(100) | Obligatorio; único dentro de la edición |
| descripcion | VARCHAR(500) | Opcional, admite NULL |
| estado | ENUM | ACTIVA o ARCHIVADA |
| fecha_creacion | TIMESTAMP | Creación automática |
| fecha_actualizacion | TIMESTAMP | Actualización automática |

El estado inicial es ACTIVA.

Restricciones e índices:

| Nombre | Responsabilidad |
|---|---|
| uq_categorias_edicion_nombre | UNIQUE (edicion_id, nombre) |
| idx_categorias_edicion_estado | Índice (edicion_id, estado) |
| fk_categorias_edicion | FK restrictiva a ediciones.id |

La clave foránea utiliza:

- ON DELETE RESTRICT.
- ON UPDATE RESTRICT.

Configuración de almacenamiento:

- Motor InnoDB.
- Codificación utf8mb4.
- Intercalación utf8mb4_unicode_ci.

La tabla no incorpora un campo torneo_id.

El torneo se obtiene mediante la edición,
evitando duplicar el contexto jerárquico.

### 6.5. Estados administrativos

| Estado | Significado |
|---|---|
| ACTIVA | Categoría administrativamente habilitada |
| ARCHIVADA | Categoría conservada, pero desactivada |

```mermaid
stateDiagram-v2
    [*] --> ACTIVA: Crear
    ACTIVA --> ARCHIVADA: Archivar
    ARCHIVADA --> ACTIVA: Reactivar
    ACTIVA --> [*]: Eliminar sin dependencias
    ARCHIVADA --> [*]: Eliminar sin dependencias
```

Toda categoría nueva se registra como ACTIVA.

El archivado conserva:

- Identificador.
- Nombre.
- Descripción.
- Edición asociada.
- Fecha de creación.
- Información deportiva asociada que se incorpore posteriormente.

La reactivación recupera el mismo registro.

Repetir el estado vigente no requiere
una nueva escritura.

ACTIVA y ARCHIVADA constituyen estados
administrativos de la categoría.

No representan estados deportivos
de sus futuras fases o competiciones.

### 6.6. Restricciones del contexto deportivo

La creación y reactivación de categorías
requieren simultáneamente:

- Torneo ACTIVO.
- Edición PLANIFICADA o EN_CURSO.

| Operación sobre categoría | Contexto habilitado | Contexto restringido |
|---|---|---|
| Listar | Permitida | Permitida |
| Consultar | Permitida | Permitida |
| Buscar y filtrar | Permitida | Permitida |
| Crear | Permitida | No permitida |
| Editar datos | Permitida | Permitida |
| Archivar | Permitida | Permitida |
| Reactivar | Permitida | No permitida |
| Eliminar sin dependencias | Permitida | Permitida |

Un contexto restringido corresponde a:

- Torneo ARCHIVADO.
- Edición FINALIZADA.
- Ambas condiciones simultáneamente.

La interfaz informa las restricciones
aplicables y deshabilita las acciones
incompatibles.

El backend hace cumplir las mismas reglas
independientemente de la interfaz.

### 6.7. Matriz de creación y reactivación

| Estado del torneo | Estado de la edición | Crear categoría | Reactivar categoría |
|---|---|---|---|
| ACTIVO | PLANIFICADA | Sí | Sí |
| ACTIVO | EN_CURSO | Sí | Sí |
| ACTIVO | FINALIZADA | No | No |
| ARCHIVADO | PLANIFICADA | No | No |
| ARCHIVADO | EN_CURSO | No | No |
| ARCHIVADO | FINALIZADA | No | No |

La reactivación indicada corresponde
al cambio efectivo de ARCHIVADA a ACTIVA.

Una solicitud que repite el estado
vigente no constituye una nueva transición.

### 6.8. Independencia de estados

Los estados administrativos y deportivos
de los tres niveles son independientes.

Archivar un torneo:

- No finaliza sus ediciones.
- No archiva sus categorías.
- Restringe determinadas operaciones.

Finalizar una edición:

- No archiva el torneo.
- No archiva sus categorías.
- Restringe la creación y reactivación de categorías.

Reactivar un torneo:

- No inicia automáticamente sus ediciones.
- No reabre automáticamente sus ediciones.
- No reactiva automáticamente sus categorías.

Reabrir una edición:

- No reactiva categorías archivadas.
- Recupera las operaciones permitidas cuando el torneo está activo.

No existen cambios automáticos
de estado en cascada.

### 6.9. Operaciones administrativas y navegación

Desde cada tarjeta de EDICIONES se accede
mediante GESTIONAR CATEGORÍAS.

Ruta privada:

`/torneos/:torneoId/ediciones/:edicionId/categorias`

La pantalla permite:

- Identificar el torneo correspondiente.
- Identificar la edición correspondiente.
- Consultar los estados del contexto.
- Listar las categorías.
- Crear categorías.
- Editar nombre y descripción.
- Archivar categorías.
- Reactivar categorías.
- Eliminar categorías sin dependencias.
- Buscar por nombre y descripción.
- Filtrar por estado.
- Consultar indicadores.
- Regresar a EDICIONES.

La pantalla incorpora formularios,
contadores de caracteres, mensajes
de confirmación, errores y advertencias.

No existe una opción independiente
en el menú lateral.

La gestión permanece disponible
en torneos archivados y ediciones
finalizadas, respetando sus restricciones.

### 6.10. Indicadores administrativos

Cada edición dispone de tres indicadores:

- Total de categorías.
- Categorías activas.
- Categorías archivadas.

La relación esperada es:

```text
TOTAL = ACTIVAS + ARCHIVADAS
```

Los indicadores representan el conjunto
completo de categorías de la edición.

No dependen de los filtros aplicados.

Cada tarjeta de EDICIONES muestra
los indicadores:

- CATEGORÍAS.
- ACTIVAS.

Al regresar desde CATEGORÍAS,
los indicadores externos se actualizan.

Una consulta fallida no deberá
representarse mediante un cero ficticio.

### 6.11. Búsqueda y filtros

La búsqueda permite consultar categorías
por nombre y descripción.

La comparación es insensible
a mayúsculas y acentos.

Filtros administrativos:

- Todas.
- Activas.
- Archivadas.

La API admite los parámetros:

- busqueda.
- estado.

La implementación SQL de categorías
utiliza LIKE con intercalación explícita
y consultas parametrizadas.

Los caracteres especiales del patrón
se escapan para permitir búsquedas literales.

Durante HU-006 se corrigió un defecto
detectado mediante integración con MySQL
en la búsqueda de descripciones acentuadas.

La prueba original fue aprobada
después de la corrección.

### 6.12. Eliminación definitiva

La eliminación de una categoría es física.

No constituye un archivado ni una
transición administrativa reversible.

Puede utilizarse sobre categorías
activas y archivadas cuando no existan
dependencias incompatibles.

La interfaz deberá:

- Identificar el registro.
- Solicitar confirmación.
- Advertir sobre su irreversibilidad.
- Permitir cancelar.
- Actualizar el listado después de una respuesta exitosa.
- Actualizar los indicadores.

El backend deberá verificar:

- Identificadores válidos.
- Existencia del contexto.
- Pertenencia de la categoría a la edición.
- Restricciones referenciales.

Una eliminación exitosa:

- Retira físicamente la categoría.
- Libera su nombre.
- Preserva las restantes categorías.
- Preserva las demás ediciones y torneos.

No existe una papelera de recuperación.

### 6.13. Protección de la edición

Una edición no podrá eliminarse
mientras posea categorías asociadas.

Esta protección se aplica a:

- Categorías activas.
- Categorías archivadas.

No depende del estado deportivo
de la edición.

La eliminación incompatible produce
una respuesta HTTP 409.

No existe eliminación en cascada.

Las futuras entidades dependientes
de categorías deberán incorporar
sus propias restricciones de integridad.

La protección real entre categorías
y sus futuras entidades dependientes
todavía no puede verificarse porque
dichas entidades no están implementadas.

### 6.14. Independencia entre categorías

Cada categoría deberá administrar
sus propios datos deportivos.

Crear una categoría LIBRE en una edición
no deberá modificar una categoría LIBRE
existente en otra edición.

Archivar, editar, reactivar o eliminar
una categoría no deberá afectar
los registros de otros contextos.

Las coincidencias de nombre no constituyen
relaciones entre categorías.

Las futuras reglas disciplinarias
transversales serán excepciones controladas,
conforme a la sección 12.

### 6.15. Validación jerárquica y transacciones

Las operaciones de categorías comprueban:

1. Identificador del torneo.
2. Identificador de la edición.
3. Pertenencia de la edición al torneo.
4. Identificador de la categoría, cuando corresponda.
5. Pertenencia de la categoría a la edición.
6. Restricciones administrativas aplicables.

Las escrituras utilizan transacciones
con un orden jerárquico de bloqueo:

```text
TORNEO
    ↓
EDICIÓN
    ↓
OPERACIÓN SOBRE CATEGORÍA
```

El repositorio bloquea primero el torneo
y posteriormente la edición.

Las operaciones utilizan la misma
conexión de la transacción.

Los errores conocidos de unicidad,
dependencias y concurrencia se traducen
a respuestas controladas.

La unicidad y las claves foráneas
constituyen mecanismos adicionales
de protección en MySQL.

No se considera que estas medidas
sustituyan futuras pruebas de carga
o concurrencia intensiva.

### 6.16. Contrato de acceso

Ruta base:

`/api/torneos/:torneoId/ediciones/:edicionId/categorias`

| Método | Ruta relativa | Operación |
|---|---|---|
| GET | / | Listado e indicadores |
| GET | /:categoriaId | Consulta individual |
| POST | / | Creación |
| PUT | /:categoriaId | Actualización |
| PATCH | /:categoriaId/estado | Cambio de estado |
| DELETE | /:categoriaId | Eliminación |

Todos los endpoints requieren autenticación.

Las escrituras respetan los controles
de origen del servidor.

El listado devuelve:

- torneo.
- edicion.
- categorias.
- total.
- indicadores.

Los indicadores incluyen:

- total.
- activas.
- archivadas.

Los campos editables de una categoría son:

- nombre.
- descripcion.

El estado se administra mediante
su endpoint específico.

El contrato técnico completo se detalla en:

[ARQUITECTURA.md](ARQUITECTURA.md)

### 6.17. Límites de HU-006

HU-006 incorpora la gestión administrativa
de categorías y su relación con ediciones.

En el alcance original de HU-006 no se establecían:

- Edades mínimas o máximas.
- Excepciones reglamentarias de edad.
- Formatos deportivos.
- Cantidades de equipos.
- Cantidades de zonas.
- Fases clasificatorias.
- Calendarios.
- Sistemas de puntuación.
- Identidades visuales personalizadas.
- Reglas particulares de copas.
- Estadísticas.
- Sanciones.
- Selección global de contexto.

La identidad visual y la selección global ya se incorporaron
mediante HU-007 y HU-008. Las restantes funcionalidades se
incorporarán en las historias correspondientes.

No deberán introducirse reglas deportivas
implícitas basadas únicamente en nombres
como LIBRE, SENIOR o FEMENINO.

---

## 7. CONTEXTO DEPORTIVO

El contexto deportivo se determina mediante:

- Identificador del torneo.
- Identificador de la edición.
- Identificador de la categoría de la edición.

### 7.1. Selector de contexto

El frontend ofrece un selector
que permite cambiar de competición
sin cerrar la sesión del administrador.

El contexto seleccionado deberá permanecer
visible durante las operaciones deportivas.

### 7.2. Validación del contexto

El backend deberá verificar que los identificadores
recibidos correspondan a relaciones válidas.

No se deberá confiar exclusivamente en los filtros
aplicados por el frontend.

El cambio de contexto deberá impedir que datos
cargados anteriormente se utilicen accidentalmente
en operaciones de otra competición.

### 7.3. Estado de implementación

| Propiedad | Valor |
|---|---|
| Historia de usuario | HU-008 |
| Versión | 0.6.0 |
| Estado | Aprobada; código consolidado (`a3e4908`) |

El selector global está implementado en la interfaz autenticada.
La navegación administrativa sigue utilizando las rutas de cada entidad.
HU-005 y HU-006 conservan la validación de pertenencia de sus recursos.

### 7.4. Navegación jerárquica actual

```mermaid
flowchart TD
    T[TORNEOS]
    E[EDICIONES DEL TORNEO]
    C[CATEGORÍAS DE LA EDICIÓN]

    T -->|Gestionar ediciones| E
    E -->|Gestionar categorías| C
    C -->|Volver| E
    E -->|Volver| T
```

Las rutas parametrizadas permiten
identificar el contexto correspondiente.

El backend rechaza combinaciones
de identificadores que no pertenezcan
a relaciones válidas.

### 7.5. Selección global y persistencia (HU-008)

El contexto global admite una selección vacía, parcial o completa:

| Selección | Interpretación |
|---|---|
| Sin torneo | Sin contexto seleccionado |
| Torneo | Contexto de torneo |
| Torneo y edición | Contexto de edición |
| Torneo, edición y categoría | Contexto completo |

Cada nivel inferior depende del superior. El backend comprueba la
existencia y pertenencia de los identificadores y sincroniza o invalida
selecciones que dejan de ser válidas. Se admiten contextos históricos.
Seleccionar un contexto no modifica sus estados ni habilita operaciones
que estén restringidas por reglas administrativas o deportivas.

La selección se aplica inmediatamente y se conserva en la sesión
persistida en MySQL. Una sesión nueva comienza vacía, la recarga
recupera la selección vigente y el cierre de sesión la elimina.
Los contextos son independientes entre sesiones.

Los futuros módulos deportivos deberán determinar si requieren un
contexto completo y aplicar sus propias validaciones de pertenencia.
La selección no crea inscripciones, equipos ni relaciones deportivas.

---

## 8. EQUIPOS E INSCRIPCIONES

### 8.1. Estado de implementación

Implementado y aprobado en HU-009 (v0.7.0), primera historia de la ETAPA 03.

La identidad del equipo es permanente y pertenece a un catálogo global.
La participación deportiva se representa mediante una inscripción vinculada
a una categoría; esta determina su edición y torneo. No se duplican equipos
para permitir su participación en distintas competiciones.

```mermaid
erDiagram
    TORNEOS ||--o{ EDICIONES : contiene
    EDICIONES ||--o{ CATEGORIAS : contiene
    CATEGORIAS ||--o{ INSCRIPCIONES_EQUIPOS : recibe
    EQUIPOS ||--o{ INSCRIPCIONES_EQUIPOS : participa
```

### 8.2. Catálogo global

El equipo tiene identificador permanente, nombre obligatorio (hasta 100
caracteres), estado ACTIVO o ARCHIVADO y fechas de creación/actualización.
El nombre es único en todo el catálogo, insensible a mayúsculas y acentos;
se normalizan espacios, Unicode NFC y mayúsculas. No se incluyen descripción,
logotipos ni otros datos institucionales en HU-009.

Archivar reserva el nombre, impide nuevas inscripciones y no cambia las
inscripciones existentes. Reactivar conserva la identidad. La eliminación
definitiva está permitida únicamente si no existen inscripciones, incluso
históricas o retiradas. La edición del nombre no crea una nueva identidad.

### 8.3. Inscripción contextual

Cada inscripción posee su propio ID, equipo_id, categoria_id, estado y
fechas. La combinación equipo-categoría es única, incluso si está retirada.
Un equipo puede participar en varias categorías, ediciones y torneos.

| Operación | Regla |
|---|---|
| Inscribir | Equipo ACTIVO, torneo ACTIVO, edición PLANIFICADA o EN_CURSO, categoría ACTIVA |
| Retirar | Cambiar a RETIRADO en contexto habilitado, conservando la inscripción |
| Reincorporar | Recuperar la inscripción original si el equipo global está activo y el contexto habilitado |
| Eliminar | Contexto habilitado y sin dependencias deportivas |
| Consultar históricos | Permitido; no se permiten escrituras |

El retiro no elimina ni archiva el equipo global ni altera sus inscripciones
en otras competiciones. Los equipos retirados no aparecen entre disponibles
para una nueva inscripción en la misma categoría. La inscripción múltiple
se ejecuta atómicamente. La creación rápida incorpora un equipo al catálogo
y a la selección; confirmar la inscripción es una operación independiente.

### 8.4. Reglas deportivas para las etapas siguientes

Se admitirán incorporaciones durante la edición EN_CURSO; un nuevo
participante comienza sin estadísticas propias. El retiro excluirá al equipo
de las clasificaciones activas, goleadores y valla menos vencida de esa
categoría, preservando sus antecedentes y los resultados, puntos, goles y
partidos de los rivales. La reincorporación excepcional conservará el mismo
ID de inscripción. Estas reglas deberán materializarse y probarse cuando
se implementen los módulos de resultados y estadísticas.

HU-009 incorporó equipos e inscripciones; HU-010 incorporó zonas; HU-011 incorpora jornadas y fixture referenciando inscripciones y zonas. Listas de buena fe y estadísticas reales continúan pendientes.

---

## 9. JUGADORES Y LISTAS DE BUENA FE

Las listas de buena fe constituyen registros
administrativos independientes de las estadísticas
de goleadores.

Un jugador podrá participar en distintas categorías
conforme al reglamento aplicable.

No podrá representar a diferentes equipos dentro
de una misma edición y categoría.

Los datos personales deberán protegerse y no
formar parte de las publicaciones deportivas.

Las reglas de identidad y habilitación deberán
permitir el control disciplinario transversal.

La identidad disciplinaria del jugador deberá
permitir reconocerlo aunque participe en diferentes
torneos, categorías, ediciones o equipos.

### 9.1. Estado de implementación

Pendiente de la ETAPA 10 — Listas de buena fe y control de ingreso.

Las reglas de edad, identidad, inscripción
y habilitación deberán implementarse
durante las historias correspondientes.

HU-006 no introduce validaciones
automáticas de edad.

---

## 10. FORMATOS DE COMPETICIÓN

Cada categoría podrá disponer de formatos propios.

El modelo deberá permitir:

- Fases clasificatorias.
- Zonas.
- Partidos interzonales.
- Jornadas distribuidas en diferentes días.
- Copas.
- Eliminatorias a partido único.
- Eliminatorias de ida y vuelta.
- Definiciones mediante penales.

La programación de los partidos será manual.

No deberán establecerse días de juego obligatorios
mediante constantes en el código.

La implementación de los formatos deberá respetar
las reglas particulares de cada competición.

### 10.1. Estado de implementación

Zonas y asignaciones implementadas en HU-010; jornadas y fixture zonal e interzonal implementados en HU-011. Programación, resultados, fases posteriores y copas permanecen pendientes.

La existencia de categorías independientes
no implica que sus formatos de competición
se encuentren definidos automáticamente.

---

### 10.2. Gestión de zonas (HU-010)

- Cada zona pertenece exclusivamente a una categoría de una edición y torneo determinados. No hay nombres, cantidad ni tamaños de zona predeterminados; se admite una única zona.
- Nombre obligatorio, máximo 100 caracteres Unicode, normalización NFC, espacios y mayúsculas; unicidad por categoría, insensible a acentos y mayúsculas.
- Un equipo inscripto puede tener cero o una zona en esa categoría. La misma identidad global puede participar en otras categorías sin compartir su distribución.
- Asignación individual o múltiple atómica, traslado a otra zona y desasignación sin eliminar la inscripción. No se crean nuevas inscripciones desde ZONAS.
- El retiro conserva la zona original. Un retirado no se asigna, traslada ni desasigna hasta reincorporarse por su inscripción original. La reincorporación exige equipo global activo.
- Un equipo global archivado con inscripción vigente conserva sus vínculos y admite operaciones de distribución; no se habilitan nuevas inscripciones por ese motivo.
- Solo se elimina una zona sin asignaciones, incluidas las de retirados. Una inscripción con zona no se elimina: debe desasignarse previamente, o retirarse si corresponde conservar su historial.
- Escritura únicamente con torneo ACTIVO, edición PLANIFICADA o EN_CURSO y categoría ACTIVA; consulta histórica de solo lectura.
- Zonas no equivalen a copas Oro, Plata, Bronce o Cobre. No se generan fixtures, interzonales, clasificaciones, fases ni partidos automáticamente. En HU-010 las restricciones por partidos aún no estaban implementadas; HU-011 incorpora protección referencial del fixture (ver sección de HU-011).

La tercera pestaña ZONAS se incorpora a EQUIPOS, sin una nueva entrada en el menú lateral. Comparte el Sistema de Diseño 1.0; requiere contexto completo y admite consulta histórica. Los indicadores son ZONAS, INSCRIPTOS, ASIGNADOS, SIN ASIGNAR y RETIRADOS CON ZONA. Los tres indicadores de participación vigente excluyen retirados; el último los cuenta separadamente cuando conservan zona. La búsqueda por zona o equipo es insensible a acentos y no altera los indicadores generales. Los paneles muestran integrantes vigentes, retirados con bloqueo y equipos pendientes de asignar. Los formularios y diálogos nativos protegen operaciones pendientes; en histórico se deshabilitan las escrituras. Se permite seleccionar varios equipos, todos los resultados visibles y conservar la selección al filtrar. En ancho reducido se reorganizan paneles, indicadores, pestañas y acciones. La emulación móvil fue aprobada por el administrador; no constituye una prueba física ni una matriz exhaustiva de resoluciones.

---

## 11. ESTADÍSTICAS

Las estadísticas deberán calcularse utilizando
exclusivamente los partidos correspondientes
al contexto deportivo consultado.

Las tablas de posiciones, goleadores y valla menos
vencida no deberán mezclar información de
diferentes torneos, ediciones o categorías.

### 11.1. Partidos interzonales

Los partidos interzonales deberán computarse
según las reglas deportivas aprobadas.

### 11.2. Acumulación estadística

Las estadísticas acumuladas entre fases y copas
deberán respetar el reglamento de la competición.

### 11.3. Fuente de verdad

Los resultados y eventos registrados constituirán
la fuente de verdad para los cálculos deportivos.

Las correcciones deberán evitar duplicaciones
y permitir recalcular las estadísticas afectadas.

### 11.4. Indicadores administrativos

Los indicadores administrativos no constituyen
estadísticas de rendimiento deportivo.

#### TORNEOS — v0.2.0

- Total de torneos registrados.
- Total de torneos activos.
- Total de torneos archivados.

El Dashboard incorpora un contador
de torneos activos obtenido mediante la API.

#### EDICIONES — v0.3.0

- Total de ediciones.
- Ediciones PLANIFICADAS.
- Ediciones EN CURSO.
- Ediciones FINALIZADAS.

La pantalla EDICIONES presenta
los cuatro indicadores.

Las tarjetas de TORNEOS muestran
el total de ediciones y las que
se encuentran EN CURSO.

#### CATEGORÍAS — v0.4.0

- Total de categorías.
- Categorías ACTIVA.
- Categorías ARCHIVADA.

La pantalla CATEGORÍAS presenta
los tres indicadores.

Las tarjetas de EDICIONES muestran
el total de categorías y las activas.

### 11.5. Consistencia de indicadores

Los indicadores deberán representar
el conjunto completo de registros
de su contexto correspondiente.

No dependerán de los filtros
aplicados sobre el listado.

Las creaciones, cambios de estado
y eliminaciones deberán reflejarse
en los indicadores correspondientes.

Una consulta fallida no deberá
interpretarse como ausencia de registros.

Los valores deberán obtenerse
de información real del sistema.

### 11.6. Estado de implementación

Los indicadores administrativos de torneos,
ediciones y categorías están implementados.

Las estadísticas deportivas
permanecen pendientes.

---

## 12. DISCIPLINA

### 12.1. Independencia disciplinaria

El NOCTURNO y el DIURNO dispondrán de sistemas
disciplinarios paralelos e independientes.

Las sanciones temporales aplicadas en un torneo
no afectarán la habilitación del jugador en el otro.

La única excepción será la sanción DEFINITIVA.

### 12.2. Tipos de sanciones

El sistema contemplará:

- Sanciones por cantidad de fechas.
- Sanciones FIN DE TORNEO.
- Sanciones DEFINITIVAS.

Cada sanción deberá conservar
su contexto deportivo de origen.

### 12.3. Sanciones por fechas

Una sanción por cantidad de fechas afectará
exclusivamente al torneo donde fue aplicada.

Dentro de ese torneo, el jugador quedará
inhabilitado en todas sus categorías mientras
la sanción permanezca vigente.

El cumplimiento se computará exclusivamente
en la categoría de origen.

Los partidos disputados en otras categorías
o en otro torneo no descontarán fechas.

Cada partido posterior finalizado del equipo
correspondiente en la categoría de origen
descontará una fecha, incluyendo partidos
resueltos por incomparecencia.

No descontarán fechas:

- El partido donde se produjo la expulsión.
- Las jornadas libres.
- Los partidos pendientes.
- Los partidos de otras categorías.
- Los partidos de otros torneos.

### 12.4. Sanciones FIN DE TORNEO

El jugador quedará inhabilitado en todas las
categorías del torneo donde recibió la sanción
hasta la finalización de la edición correspondiente.

Esta sanción no afectará su habilitación
en el otro torneo.

### 12.5. Sanciones DEFINITIVAS

Una sanción DEFINITIVA aplicada en el NOCTURNO
o en el DIURNO producirá la inhabilitación
permanente del jugador en ambos torneos.

La inhabilitación comprenderá:

- Todas las categorías.
- Todas las ediciones presentes y futuras.
- Todos los equipos.

La sanción no expirará por:

- El transcurso del tiempo.
- La finalización de una edición.
- El cambio de categoría.
- El cambio de equipo.

### 12.6. Identidad disciplinaria

Las sanciones deberán vincularse a la identidad
del jugador y no exclusivamente a su inscripción
en un equipo determinado.

El sistema deberá evitar que un cambio de equipo,
categoría o edición permita eludir una sanción
vigente dentro de su alcance reglamentario.

La identificación disciplinaria deberá contemplar
el DNI como identificador personal, protegiendo
su confidencialidad.

### 12.7. Ejemplos reglamentarios

#### Ejemplo A — Sanción de tres fechas

Origen: NOCTURNO LIBRE.

| Competición | Situación |
|---|---|
| NOCTURNO LIBRE | Suspendido |
| NOCTURNO SENIOR | Suspendido |
| DIURNO | No afectado por esta sanción |

Las fechas se descontarán exclusivamente
mediante los partidos correspondientes
a la categoría de origen.

#### Ejemplo B — FIN DE TORNEO

Origen: NOCTURNO LIBRE.

| Competición | Situación |
|---|---|
| NOCTURNO LIBRE | Suspendido |
| NOCTURNO SENIOR | Suspendido |
| DIURNO | No afectado por esta sanción |

La sanción expirará al finalizar
la edición correspondiente.

#### Ejemplo C — DEFINITIVA

Origen: NOCTURNO LIBRE.

| Competición | Situación |
|---|---|
| NOCTURNO LIBRE | Inhabilitado permanentemente |
| NOCTURNO SENIOR | Inhabilitado permanentemente |
| DIURNO | Inhabilitado permanentemente |

Las mismas reglas se aplicarán de manera
recíproca cuando la sanción se origine
en el DIURNO.

La habilitación efectiva del jugador dependerá
también de otras sanciones vigentes y de los
requisitos reglamentarios correspondientes.

### 12.8. Resumen del alcance disciplinario

| Sanción | Categoría de origen | Otras categorías del torneo | Otro torneo |
|---|---|---|---|
| Por fechas | Afectada | Afectadas | No afectado |
| FIN DE TORNEO | Afectada | Afectadas | No afectado |
| DEFINITIVA | Afectada | Afectadas | Afectado |

El resumen representa las reglas aprobadas
para NOCTURNO y DIURNO.

### 12.9. Escalabilidad disciplinaria

El alcance de las sanciones deberá formar parte
del modelo de configuración reglamentaria.

No se deberán utilizar los nombres NOCTURNO
y DIURNO como condiciones fijas del código.

La incorporación de futuros torneos requerirá
definir expresamente su vinculación con los
regímenes disciplinarios existentes.

No se extenderá automáticamente el alcance
de las sanciones DEFINITIVAS a nuevos torneos
sin una definición reglamentaria aprobada.

### 12.10. Pruebas disciplinarias obligatorias

La futura implementación deberá comprobar:

- Independencia de sanciones temporales entre torneos.
- Bloqueo transversal entre categorías del mismo torneo.
- Cumplimiento de fechas en la categoría de origen.
- Ausencia de descuentos por partidos de otro torneo.
- Expiración correcta de sanciones FIN DE TORNEO.
- Inhabilitación DEFINITIVA en ambos torneos.
- Persistencia de la inhabilitación DEFINITIVA.
- Control de identidad ante cambios de equipo.
- Conservación del historial disciplinario.

No deberán implementarse excepciones disciplinarias
sin una regla previamente aprobada.

### 12.11. Estado de implementación

Pendiente de la ETAPA 09.

Las reglas de esta sección constituyen
una definición reglamentaria para
su futura implementación.

HU-006 no incorpora el motor disciplinario
ni modifica las reglas previamente aprobadas.

---

## 13. IDENTIDAD VISUAL

### 13.1. Separación de identidades

La identidad institucional (Sistema de Diseño v1.0) conserva su
apariencia, tipografía y colores semánticos. La identidad de las
competiciones configura logotipos y colores destinados a vistas y
futuras publicaciones del contexto deportivo.

### 13.2. Reglas de herencia de HU-007

La identidad es opcional y se resuelve por cada propiedad, no por
bloques completos. Se utiliza el primer valor propio disponible:

```text
CATEGORÍA → EDICIÓN → TORNEO → PREDETERMINADO
```

En una edición se omite el nivel categoría; en un torneo se omiten
ambos niveles inferiores. Un valor nulo representa ausencia de
personalización. Los valores heredados no se copian a los descendientes.
Un cambio superior se refleja en la siguiente consulta de las entidades
que no tengan esa propiedad personalizada. Los colores son sólidos,
normalizados a `#RRGGBB`. El logotipo se resuelve independientemente;
si no existe ninguno se presenta un marcador neutro.

| Propiedad | Campo | Predeterminado |
|---|---|---|
| Principal | `color_principal` | `#3333FF` |
| Secundario | `color_secundario` | `#FFFFFF` |
| Acento | `color_acento` | `#F5C542` |
| Fondo | `color_fondo` | `#080808` |
| Texto | `color_texto` | `#F5F5F5` |

Restablecer un color o eliminar el logotipo propio recupera la herencia
sin alterar otras propiedades. El restablecimiento integral elimina
únicamente la personalización del nivel solicitado, previa confirmación.
Los datos deportivos y las personalizaciones propias de otras entidades
se conservan. La edición de identidad está permitida incluso en torneos
archivados, ediciones finalizadas o categorías archivadas. Esto no modifica
las restricciones deportivas de creación, reactivación o reapertura.

### 13.3. Logotipos

PNG, JPEG y WEBP estáticos, hasta 2 MiB (2.097.152 bytes) y dimensiones
máximas de 4096 × 4096 px, hasta 16.777.216 píxeles. El backend valida
MIME, firma, metadatos y decodificación completa mediante Sharp; rechaza
animaciones y archivos inválidos. Se conservan los bytes originales,
incluidos los metadatos que pudieran contener. No se promete saneamiento
de metadatos. La interfaz realiza comprobaciones preliminares que no
sustituyen las del servidor. El logo se guarda por separado de los colores.

### 13.4. Persistencia e integridad

`005_identidad_visual.sql` crea tres tablas InnoDB con `utf8mb4_unicode_ci`:

| Tabla | PK y FK |
|---|---|
| `identidad_visual_torneos` | `torneo_id` |
| `identidad_visual_ediciones` | `edicion_id` |
| `identidad_visual_categorias` | `categoria_id` |

Cada entidad posee cero o una fila de identidad propia. La PK es INT y
FK obligatoria, con `ON DELETE CASCADE` y `ON UPDATE RESTRICT`.
Cinco campos `color_*` de tipo CHAR(7) admiten NULL. `logo_datos`
MEDIUMBLOB y `logo_mime` VARCHAR(50) admiten NULL; una restricción CHECK
exige ambos nulos o ambos presentes, MIME permitido y entre 1 y 2.097.152
bytes. Se registran fechas de creación y actualización automáticas.
La validación HEX corresponde al servicio. La cascada elimina solo la
identidad de la entidad eliminada; las relaciones deportivas siguen
usando RESTRICT. El repositorio aplica transacciones y bloqueos de
contexto en orden torneo → edición → categoría; no guarda copias de
valores heredados. Los BLOB no se incluyen en la consulta JSON.

### 13.5. Alcance actual y evolución

| Funcionalidad | Estado |
|---|---|
| Sistema de Diseño institucional | Consolidado |
| Identidad de torneos, ediciones y categorías | Aprobada y consolidada |
| Identidad de copas | Pendiente (ETAPA 08) |
| Logotipos de equipos | Fuera del alcance de HU-009; eventual ampliación no definida |
| Selector global de contexto | Aprobado en HU-008 (v0.6.0) |
| Publicaciones deportivas PNG | Pendiente (ETAPA 10) |

La vista previa actual utiliza datos ilustrativos. No contiene
estadísticas reales ni exporta archivos. Las futuras publicaciones
deberán utilizar la identidad efectiva del contexto; sus estándares
se definirán durante la etapa correspondiente. No se alteran reglas
de competición, estadísticas, disciplina ni ciclos de vida aprobados.

Consultar [Sistema de Diseño](SISTEMA_DE_DISENO.md).

---

## 14. INTEGRIDAD DE LOS DATOS

El diseño de la base de datos deberá utilizar:

- Claves primarias.
- Claves foráneas.
- Restricciones de unicidad contextual.
- Índices apropiados.
- Transacciones cuando corresponda.
- Validaciones de relaciones.
- Migraciones versionadas.

### 14.1. Independencia de operaciones

Las operaciones de escritura deberán verificar
el contexto deportivo de todos los registros
involucrados.

Una operación sobre un torneo no deberá modificar
accidentalmente los datos de otro torneo.

Una operación sobre una edición no deberá afectar
categorías de otras ediciones.

Las excepciones disciplinarias expresamente
aprobadas deberán aplicarse mediante operaciones
controladas, verificables y documentadas.

### 14.2. Migraciones implementadas

| Migración | Responsabilidad |
|---|---|
| 001_usuarios.sql | Usuarios administrativos |
| 002_torneos.sql | Gestión de torneos |
| 003_ediciones.sql | Gestión de ediciones e integridad TORNEO–EDICIÓN |
| 004_categorias.sql | Gestión de categorías e integridad EDICIÓN–CATEGORÍA |
| 005_identidad_visual.sql | Identidad visual opcional por entidad |
| 006_equipos.sql | Catálogo global e inscripciones por categoría |
| 007_zonas.sql | Zonas y asignaciones por categoría |
| 008_fixture.sql | Jornadas, partidos y participaciones |

Las migraciones aplicadas deberán conservarse
sin modificaciones posteriores.

Toda evolución estructural deberá incorporarse
mediante una nueva migración versionada.

La eliminación definitiva de torneos no requirió
modificar la estructura existente.

### 14.3. Fuente de verdad

MySQL constituye la fuente de verdad
de los datos persistentes.

Las validaciones del frontend deberán
complementarse con validaciones
del backend y restricciones
de integridad de la base de datos.

### 14.4. Integridad referencial actual

| Entidad padre | Entidad dependiente | Clave foránea |
|---|---|---|
| torneos | ediciones | fk_ediciones_torneo |
| ediciones | categorias | fk_categorias_edicion |
| equipos | inscripciones_equipos | fk_inscripciones_equipos_equipo |
| categorias | inscripciones_equipos | fk_inscripciones_equipos_categoria |

Las cuatro relaciones utilizan:

- ON DELETE RESTRICT.
- ON UPDATE RESTRICT.

No se permite eliminar un torneo
con ediciones asociadas.

No se permite eliminar una edición
con categorías asociadas.

Tampoco se permite eliminar un equipo o categoría con inscripciones asociadas.

Las restricciones fueron verificadas
mediante integraciones con MySQL.

No deberán existir registros deportivos
huérfanos como consecuencia de
operaciones administrativas.

### 14.5. Unicidad contextual

| Entidad | Restricción de unicidad |
|---|---|
| Torneo | nombre |
| Edición | torneo_id + nombre |
| Categoría | edicion_id + nombre |
| Equipo | nombre (global) |
| Inscripción | equipo_id + categoria_id |

La unicidad deberá responder al alcance
de cada entidad deportiva.

No deberán utilizarse nombres como
identificadores globales cuando
el dominio permita su repetición
en contextos diferentes.

### 14.6. Restricciones adicionales

Las ediciones disponen de una restricción
CHECK que protege la coherencia de sus fechas.

Los estados administrativos y deportivos
se limitan a los valores correspondientes
a cada entidad.

Las futuras entidades deberán definir
sus propias restricciones de negocio
e integridad referencial.

### 14.7. Orden de eliminación

```mermaid
flowchart TD
    A[Eliminar asignaciones temporales autorizadas]
    Z[Eliminar zonas vacías]
    I[Eliminar inscripciones temporales autorizadas]
    C[Eliminar categorías sin dependencias]
    E[Eliminar ediciones sin dependencias]
    T[Eliminar torneo sin ediciones]
    Q[Eliminar equipo sin inscripciones]

    A --> Z
    A --> I
    Z --> C
    I --> C
    I --> Q
    C --> E
    E --> T
```

El orden anterior corresponde
a contextos que pueden eliminarse
legítimamente sin comprometer
información deportiva histórica.

No autoriza la eliminación indiscriminada
de registros reales.

Las futuras entidades deportivas
deberán ampliar este orden conforme
a sus relaciones.

### 14.8. Verificación histórica de migraciones

En HU-005 se verificó:

- Actualización desde v0.2.0.
- Aplicación en la base principal.
- Aplicación en el entorno aislado.
- Instalación desde cero.
- Tres migraciones aplicadas.
- Segunda ejecución sin pendientes.

La base de instalación limpia utilizada fue:

`altosistemahu005fresh`

### 14.9. Verificación de migraciones en HU-006

Registro histórico de HU-006 previo a su cierre. HU-006 quedó aprobada y
consolidada en `7ef577e`; las tareas que se enumeraban como pendientes
corresponden a ese momento, no al estado actual de v0.9.0.


| Entorno | Migraciones aplicadas |
|---|---:|
| alto_sistema | 4/4 |
| altosistemahu004test | 4/4 |

La migración 004 fue aplicada
correctamente sobre ambas instalaciones
existentes.

Se verificó posteriormente la relación
EDICIÓN–CATEGORÍA mediante integración.

Permanecen pendientes del cierre técnico:

- Instalación limpia de las cuatro migraciones.
- Idempotencia de las cuatro migraciones.
- Verificación final del inventario de migraciones.

La restauración de respaldos deportivos
continúa pendiente de verificación específica.

---

## 15. HISTORIAL

La finalización de un torneo o edición
no deberá implicar la eliminación
automática de sus datos.

El sistema deberá permitir consultar:

- Ediciones anteriores.
- Equipos participantes.
- Resultados.
- Clasificaciones.
- Goleadores.
- Campeones.
- Sanciones.
- Publicaciones históricas.

### 15.1. Conservación disciplinaria

Las sanciones DEFINITIVAS deberán conservarse
independientemente del estado de la edición
donde fueron aplicadas.

### 15.2. Archivado administrativo

El archivado de torneos implementado
en HU-004 constituye el primer mecanismo
administrativo de conservación.

HU-005 incorpora la finalización
y reapertura de ediciones.

HU-006 incorpora el archivado
y reactivación de categorías.

Estas operaciones conservan
las identidades de los registros.

Los torneos archivados, las ediciones
finalizadas y las categorías archivadas
permanecen disponibles para consulta.

La política definitiva de archivo
y conservación de las restantes
entidades se definirá posteriormente.

### 15.3. Eliminación y conservación histórica

La eliminación definitiva deberá utilizarse
para retirar registros que puedan eliminarse
sin comprometer información deportiva asociada.

El archivado será la alternativa correspondiente
cuando existan dependencias que deban conservarse.

Una competición eliminada y posteriormente
creada con el mismo nombre constituirá
un registro diferente.

Las futuras relaciones deberán utilizar
identificadores persistentes y no nombres
como referencias de identidad.

### 15.4. Independencia histórica

Una nueva edición no deberá reemplazar
los registros de una edición anterior.

Una nueva categoría no deberá reutilizar
la identidad de una categoría eliminada.

Las coincidencias de denominación
no deberán utilizarse para fusionar
información deportiva histórica.

### 15.5. Estado de implementación

Se encuentran implementados:

- Archivado y eliminación de torneos.
- Finalización y reapertura de ediciones.
- Eliminación de ediciones sin dependencias.
- Archivado y reactivación de categorías.
- Eliminación de categorías sin dependencias.

La finalización de una edición todavía
no genera un historial de resultados,
campeones, estadísticas o sanciones.

El historial deportivo integral
permanece pendiente de la ETAPA 12.

---

## 16. ESCALABILIDAD FUNCIONAL

La incorporación de un nuevo torneo,
edición o categoría deberá realizarse
mediante operaciones administrativas.

No deberá requerir:

- Duplicar el proyecto.
- Crear otra base de datos operativa.
- Modificar el código fuente.
- Crear una nueva instalación.
- Reiniciar el sistema por cada registro creado.

La arquitectura deberá permitir
nuevas modalidades de competición
mediante ampliaciones controladas.

### 16.1. Capacidad incorporada en HU-004

La versión 0.2.0 permite administrar
múltiples torneos desde la interfaz.

Cada torneo dispone de una identidad
persistente y un estado administrativo
independiente.

Su ciclo de vida comprende:

- Creación.
- Edición.
- Archivado.
- Reactivación.
- Eliminación definitiva.

### 16.2. Evolución prevista

Las siguientes historias de usuario
incorporarán las entidades dependientes
restantes de cada competición.

El desarrollo deberá conservar
la independencia de los datos
y evitar límites arbitrarios.

### 16.3. Capacidad incorporada en HU-005

La versión 0.3.0 permite crear
y administrar múltiples ediciones
por torneo.

Se permiten:

- Nombres configurables.
- Fechas opcionales.
- Ediciones simultáneas.
- Ediciones EN_CURSO del mismo torneo.

Las ediciones se mantienen
dentro de su propio torneo.

### 16.4. Capacidad incorporada en HU-006

La versión 0.4.0 permite crear
y administrar múltiples categorías
por edición.

No existen cantidades fijas
ni denominaciones obligatorias.

La creación de categorías:

- No requiere modificar código.
- No requiere reiniciar servidores.
- No requiere nuevas bases operativas.
- No modifica otras categorías.
- No modifica otros contextos deportivos.

### 16.5. Escalabilidad de indicadores

Los indicadores de entidades dependientes
se consultan actualmente mediante
solicitudes adicionales.

TORNEOS consulta indicadores de EDICIONES.

EDICIONES consulta indicadores de CATEGORÍAS.

La estrategia podrá optimizarse
mediante consultas agregadas
cuando el volumen de registros
o las mediciones lo justifiquen.

No se han establecido todavía
límites de rendimiento comprobados
mediante pruebas de carga.

---

## 17. CRITERIOS DE ACEPTACIÓN ARQUITECTÓNICA

Las implementaciones deberán demostrar:

- Creación de múltiples torneos.
- Gestión simultánea del NOCTURNO y DIURNO.
- Independencia de sus ediciones.
- Independencia de sus categorías.
- Separación de equipos inscritos.
- Separación de resultados y estadísticas.
- Selección segura del contexto deportivo.
- Conservación del historial.
- Rechazo de relaciones deportivas incompatibles.
- Independencia disciplinaria temporal.
- Aplicación transversal de sanciones DEFINITIVAS.

Deberán incorporarse pruebas automatizadas
que comprueben expresamente que las operaciones
sobre un torneo no alteran indebidamente otro.

Las sanciones DEFINITIVAS constituirán
una excepción reglamentaria controlada
y deberán contar con pruebas específicas.

Los criterios correspondientes a módulos
todavía no implementados permanecen pendientes.

### 17.1. Criterios específicos de HU-004

| ID | Criterio | Verificación |
|---|---|---|
| CA-01 | Creación de torneos | Satisfactoria |
| CA-02 | Validación de campos obligatorios | Satisfactoria |
| CA-03 | Prevención de nombres duplicados | Satisfactoria |
| CA-04 | Listado de torneos | Satisfactoria |
| CA-05 | Búsqueda y filtros | Satisfactoria |
| CA-06 | Edición de nombre y descripción | Satisfactoria |
| CA-07 | Archivado con confirmación | Satisfactoria |
| CA-08 | Reactivación | Satisfactoria |
| CA-09 | Persistencia después del reinicio | Satisfactoria |
| CA-10 | Independencia entre torneos | Satisfactoria |
| CA-11 | Protección mediante autenticación | Satisfactoria |
| CA-12 | Adaptación responsive | Satisfactoria |
| CA-13 | Pruebas automatizadas | Satisfactoria |
| CA-14 | Regresión | Satisfactoria |
| CA-15 | Eliminación definitiva | Satisfactoria |
| CA-16 | Cancelación de eliminación | Satisfactoria |
| CA-17 | Independencia tras eliminación | Satisfactoria |
| CA-18 | Reutilización de nombres eliminados | Satisfactoria |

HU-004 fue aprobada y consolidada
mediante el commit `27654c0`.

### 17.2. Controles complementarios de HU-004

| Control | Resultado |
|---|---|
| Sistema de Diseño v1.0 | Verificado |
| Integridad de migraciones | Verificada |
| Consistencia de versión | Verificada |
| Limpieza de torneos temporales | Completada |
| Documentación | Consolidada |
| CHECK integral | Aprobado |

### 17.3. Verificaciones funcionales de HU-005

| N.º | Control | Resultado |
|---:|---|---|
| 01 | Integración visual con TORNEOS | Verificado |
| 02 | Navegación hacia EDICIONES | Verificado |
| 03 | Creación de ediciones | Verificado |
| 04 | Fechas opcionales | Verificado |
| 05 | Modificación de fechas | Verificado |
| 06 | Inicio | Verificado |
| 07 | Finalización | Verificado |
| 08 | Reapertura | Verificado |
| 09 | Indicadores internos | Verificado |
| 10 | Ediciones simultáneas | Verificado |
| 11 | Modificación de nombre y descripción | Verificado |
| 12 | Eliminación de fechas | Verificado |
| 13 | Búsqueda y filtros | Verificado |
| 14 | Indicadores externos | Verificado |
| 15 | Restricciones de torneos archivados | Verificado |
| 16 | Eliminación e integridad referencial | Verificado |
| 17 | Adaptación responsive | Verificado mediante emulación |

Resultado funcional: 17/17.

HU-005 fue aprobada y consolidada
mediante el commit `ccfb4d2`.

### 17.4. Reglas funcionales implementadas en HU-006

La gestión de categorías deberá satisfacer:

| Requisito | Estado |
|---|---|
| Categorías configurables | Implementado |
| Categorías sin denominaciones obligatorias | Implementado |
| Pertenencia a una edición | Implementado |
| Nombre obligatorio | Implementado |
| Descripción opcional | Implementado |
| Unicidad dentro de la edición | Implementado |
| Unicidad insensible a mayúsculas y acentos | Implementado |
| Independencia entre contextos | Implementado |
| Estado inicial ACTIVA | Implementado |
| Archivado reversible | Implementado |
| Reactivación condicionada | Implementado |
| Edición de datos básicos | Implementado |
| Eliminación definitiva | Implementado |
| Confirmación de operaciones | Implementado |
| Restricciones del contexto | Implementado |
| Integridad EDICIÓN–CATEGORÍA | Implementado |
| Indicadores administrativos | Implementado |
| Búsqueda y filtros | Implementado |
| Integración con EDICIONES | Implementado |
| Autenticación | Implementado |
| Adaptación responsive | Implementado |

La aprobación formal del conjunto
corresponde al CHECK integral de HU-006.

Esta tabla describe las reglas implementadas;
no establece nuevos criterios de aceptación.

### 17.5. Verificaciones funcionales de HU-006

| N.º | Control |
|---:|---|
| 01 | Integración con EDICIONES |
| 02 | Estado inicial vacío |
| 03 | Creación sin descripción |
| 04 | Creación con descripción |
| 05 | Prevención de duplicados |
| 06 | Edición de categoría |
| 07 | Archivado |
| 08 | Reactivación |
| 09 | Búsqueda y filtros |
| 10 | Actualización de indicadores externos |
| 11 | Independencia entre ediciones |
| 12 | Restricciones de edición finalizada |
| 13 | Reapertura de edición |
| 14 | Restricciones de torneo archivado |
| 15 | Integridad referencial |
| 16 | Eliminación de registros |
| 17 | Adaptación responsive |

Los 17 controles fueron revisados durante
la validación funcional.

Se recibieron confirmaciones satisfactorias
del administrador.

La secuencia de eliminación fue parcialmente
abreviada debido a la eliminación anticipada
de registros temporales.

La independencia de contextos, reapertura
y eliminación ordenada cuentan también
con verificación automatizada.

La adaptación responsive fue confirmada
mediante emulación del navegador.

No constituye una validación física
en un dispositivo móvil.

### 17.6. Verificación automatizada de HU-006

Las pruebas unitarias de categorías
registraron 111 aprobaciones.

La integración de categorías fue aprobada
después de corregir el defecto de búsqueda
SQL detectado en su primera ejecución.

La prueba integral comprende 28 controles
internos relacionados con:

- Autenticación.
- Aislamiento de datos.
- Validaciones.
- Unicidad contextual.
- Creación.
- Consulta.
- Edición.
- Estados administrativos.
- Restricciones del contexto.
- Búsqueda.
- Indicadores.
- Persistencia.
- Integridad referencial.
- Eliminación.
- Limpieza de registros.

Los controles internos forman parte
de una única prueba de integración.

No se contabilizan como pruebas
automatizadas independientes.

### 17.7. Controles pendientes de HU-006

Registro histórico de HU-006 previo a su cierre. HU-006 quedó aprobada y
consolidada en `7ef577e`; las tareas que se enumeraban como pendientes
corresponden a ese momento, no al estado actual de v0.9.0.


- Instalación limpia de cuatro migraciones.
- Idempotencia.
- ESLint final.
- Compilación de producción final.
- Verificación conjunta de versiones.
- Limpieza de registros demostrativos.
- Consolidación documental.
- Verificación de evidencias.
- CHECK integral.
- Aprobación formal.
- Commit y publicación.

---

## 18. ESTADO DE IMPLEMENTACIÓN

### 18.1. Evolución del modelo

| Versión | Incorporación |
|---|---|
| 0.1.0 | Infraestructura inicial |
| 0.1.1 | Autenticación |
| 0.1.2 | Interfaz administrativa |
| 0.1.3 | Consolidación arquitectónica |
| 0.2.0 | Gestión integral de torneos y Sistema de Diseño v1.0 |
| 0.3.0 | Gestión de ediciones e integridad TORNEO–EDICIÓN |
| 0.4.0 | Gestión de categorías e integridad EDICIÓN–CATEGORÍA |
| 0.5.0 | Identidad visual independiente con herencia dinámica |
| 0.6.0 | Contexto deportivo global validado y persistente en sesión |
| 0.7.0 | Catálogo global e inscripciones deportivas por categoría |
| 0.8.0 | Zonas y asignaciones por categoría |
| 0.9.0 | Jornadas y fixture por categoría; importación Excel |

```mermaid
flowchart LR
    A["v0.2.0 — TORNEOS"]
    B["v0.3.0 — EDICIONES"]
    C["v0.4.0 — CATEGORÍAS"]

    A --> B
    B --> C
```

### 18.2. Entidades y funcionalidades

| Entidad o funcionalidad | Estado |
|---|---|
| Torneos | Implementado y consolidado |
| Ediciones | Implementado y consolidado |
| Categorías | Aprobado y consolidado en v0.4.0 |
| Reglamentos deportivos | Pendiente |
| Identidad visual de competiciones | Consolidada en v0.5.0 |
| Selector de contexto deportivo | Aprobado en v0.6.0 |
| Equipos e inscripciones | Implementados y aprobados en v0.7.0 |
| Listas de buena fe | Pendiente |
| Zonas y asignaciones | Implementadas y aprobadas en v0.8.0 |
| Fases de competición | Pendiente |
| Jornadas y partidos | Fixture implementado en v0.9.0; programación y resultados pendientes |
| Tablas de posiciones | Pendiente |
| Goleadores | Pendiente |
| Valla menos vencida | Pendiente |
| Copas y playoffs | Pendiente |
| Disciplina | Pendiente |
| Publicaciones deportivas | Pendiente |
| Historial deportivo | Pendiente |

### 18.3. Verificación histórica de torneos

| Control | Resultado |
|---|---|
| Unitarias de autenticación | 13/13 |
| Unitarias de torneos | 30/30 |
| Integración de autenticación | 1/1 |
| Integración de torneos | 1/1 |
| Total de pruebas automatizadas | 45/45 |
| Controles internos de integración | 20/20 |
| Pruebas fallidas | 0 |
| Migraciones aplicadas | 2 |
| Idempotencia | Verificada |
| Instalación desde cero | Verificada |
| ESLint | 0 errores y 0 advertencias |
| Compilación de producción | Exitosa |
| Tiempo de compilación final | 3,49 segundos |
| Revisión visual inicial | 8/8 |
| Validación funcional | Satisfactoria |
| Limpieza de registros temporales | Completada |
| CHECK integral | Aprobado |
| Consolidación | Commit 27654c0 |

Las 45 pruebas corresponden a 43 unitarias
y dos integraciones.

Durante HU-004 la protección de dependencias
se verificó mediante simulación.

HU-005 incorporó la restricción real
entre torneos y ediciones.

HU-006 incorporó la restricción real
entre ediciones y categorías.

### 18.4. Evolución de la ETAPA 02

| Historia | Responsabilidad | Estado |
|---|---|---|
| HU-004 | Gestión integral de torneos | Aprobada y consolidada |
| HU-005 | Gestión de ediciones | Aprobada y consolidada |
| HU-006 | Gestión de categorías | Consolidada en v0.4.0 |
| HU-007 | Identidad visual | Consolidada en v0.5.0 |
| HU-008 | Selección del contexto deportivo | Aprobada y código consolidado en v0.6.0 (`a3e4908`) |

La ETAPA 02 se encuentra finalizada. HU-009 inicia la ETAPA 03;
HU-010 completa funcionalmente la ETAPA 03 mediante zonas y asignaciones.

### 18.5. Conservación de las reglas deportivas

La implementación de torneos, ediciones
y categorías no modifica las reglas
previamente establecidas sobre:

- Independencia deportiva.
- Independencia estadística.
- Identidad de jugadores.
- Habilitaciones.
- Formatos de competición.
- Disciplina.
- Conservación del historial.

El reglamento disciplinario será implementado
durante la etapa correspondiente.

Este documento constituye una referencia
obligatoria para las futuras historias.

### 18.6. Verificación histórica de ediciones — v0.3.0

| Control | Resultado |
|---|---|
| Unitarias de autenticación | 13/13 |
| Unitarias de torneos | 30/30 |
| Unitarias de ediciones | 59/59 |
| Integración de autenticación | 1/1 |
| Integración de torneos | 1/1 |
| Integración de ediciones | 1/1 |
| Total de pruebas automatizadas | 105/105 |
| Pruebas fallidas en ejecuciones satisfactorias | 0 |
| Migraciones registradas | 3 |
| Migraciones pendientes | 0 |
| Instalación desde cero e idempotencia | Verificadas |
| Integridad TORNEO–EDICIÓN | Verificada |
| ESLint | Sin errores informados |
| Compilación de producción | Exitosa |
| Validaciones funcionales | 17/17 |
| Limpieza de registros temporales | Completada |
| Coherencia de versiones | 8/8 |
| CHECK integral | Aprobado |
| Consolidación | Commit ccfb4d2 |

Las 105 pruebas corresponden a 102 unitarias
y tres integraciones ejecutadas por separado.

La integración de EDICIONES comprende
14 bloques internos de verificación.

Se recibió el resultado global satisfactorio,
no el detalle individual de cada diagnóstico.

Los bloques no se contabilizan
como pruebas independientes.

### 18.7. Verificación de categorías — v0.4.0

| Grupo | Resultado |
|---|---:|
| Unitarias de autenticación | 13/13 |
| Unitarias de torneos | 30/30 |
| Unitarias de ediciones | 59/59 |
| Unitarias de categorías | 111/111 |
| Total de pruebas unitarias | 213/213 |
| Integración de autenticación | 1/1 |
| Integración de torneos | 1/1 |
| Integración de ediciones | 1/1 |
| Integración de categorías | 1/1 |
| Total de integraciones | 4/4 |
| Total acumulado aprobado | 217/217 |

Las integraciones se ejecutaron
de manera separada.

La ejecución general de npm test
registra 217 pruebas detectadas,
213 aprobadas y cuatro integraciones
omitidas intencionalmente.

Las cuatro integraciones fueron
ejecutadas y aprobadas por separado.

### 18.8. Controles complementarios de categorías

Registro histórico de HU-006 previo a su cierre. HU-006 quedó aprobada y
consolidada en `7ef577e`; las tareas que se enumeraban como pendientes
corresponden a ese momento, no al estado actual de v0.9.0.


| Control | Resultado |
|---|---|
| Migración 004 sobre base principal | Satisfactoria |
| Migración 004 sobre base de pruebas | Satisfactoria |
| Unicidad por edición | Verificada |
| Independencia entre contextos | Verificada |
| Restricciones por estado del torneo | Verificadas |
| Restricciones por estado de la edición | Verificadas |
| Integridad EDICIÓN–CATEGORÍA | Verificada |
| Búsqueda de categorías | Corregida y verificada |
| Integración de categorías | 1/1 |
| Controles internos de integración | 28/28 |
| Validaciones funcionales | 17 controles revisados |
| Adaptación responsive | Confirmada mediante emulación |
| Limpieza automática de integración | Completada |
| Backend v0.4.0 | Operativo |
| Frontend v0.4.0 | Operativo |
| Capturas esenciales | 5/5 revisadas |
| Instalación limpia | Pendiente |
| Idempotencia final | Pendiente |
| ESLint final | Pendiente |
| Compilación final | Pendiente |
| CHECK integral | Pendiente |

### 18.9. Evidencias visuales de HU-006

| Archivo | Evidencia |
|---|---|
| 30-ediciones-categorias-v040.png | Integración con EDICIONES |
| 31-categorias-listado-v040.png | Gestión de categorías |
| 32-categorias-formulario-v040.png | Formulario |
| 33-movil-categorias-v040.png | Adaptación móvil |
| 34-pruebas-v040.png | Regresión automatizada |

Las evidencias se encuentran referenciadas
en el README principal.

Las capturas históricas se conservan.

La política de documentación visual
prioriza las novedades de cada versión.

### 18.10. Evolución de las pruebas

| Versión | Unitarias | Integraciones | Total aprobado |
|---|---:|---:|---:|
| 0.2.0 | 43 | 2 | 45 |
| 0.3.0 | 102 | 3 | 105 |
| 0.4.0 | 213 | 4 | 217 |
| 0.5.0 | 311 | 5 | 316 |
| 0.6.0 | 424 | 6 | 430 |
| 0.7.0 | 743 | 7 | 750 |
| 0.8.0 | 1085 | 8 | 1093 |
| 0.9.0 | 1465 | 9 | 1474 |

En v0.9.0 se incluyen 66 unitarias frontend y nueve integraciones aprobadas históricamente (ocho en HU-010 y una en HU-011).

```mermaid
xychart-beta
    title "Evolución de pruebas automatizadas"
    x-axis ["v0.2.0", "v0.3.0", "v0.4.0", "v0.5.0", "v0.6.0", "v0.7.0", "v0.8.0", "v0.9.0"]
    y-axis "Pruebas aprobadas históricamente" 0 --> 1600
    bar [45, 105, 217, 316, 430, 750, 1093, 1474]
```

La cantidad de pruebas constituye
un indicador de evolución.

No representa por sí sola una medición
completa de cobertura o calidad.

### 18.11. Limitaciones actuales

- Identidad visual de copas y logotipos de equipos pendientes.
- Validación visual específica de WEBP pendiente.
- Compactación adicional del selector global no implementada; el recorte observado se atribuyó al zoom del emulador.
- Integración de inscripciones y zonas con fixture implementada; resultados, estadísticas y demás entidades deportivas posteriores pendientes.
- Reglamentos de edad pendientes.
- Entidades deportivas restantes pendientes.
- Motor disciplinario pendiente.
- Historial deportivo integral pendiente.
- Publicaciones PNG pendientes.
- Restauración de respaldos deportivos pendiente.
- Pruebas de carga pendientes.
- Pruebas físicas en dispositivos móviles pendientes.
- Optimización de indicadores jerárquicos pendiente si resulta necesaria.
- Despliegue en producción pendiente.

### 18.12. Estado actual

Versión local: **v0.9.0**. Última versión publicada: **v0.8.0** (`33d211c`).
HU-011 — Jornadas y fixture: desarrollo, validación técnica y CHECK funcional (18/18) completados; cierre documental y Git pendientes.
ETAPAS 02 y 03 finalizadas. ETAPA 04 — Jornadas, fixture y partidos en curso.
Próximo incremento: HU-012 — Programación de partidos (v0.10.0); HU-013 — Resultados y acontecimientos deportivos (v0.11.0).
La jerarquía TORNEO → EDICIÓN → CATEGORÍA conserva sus relaciones
restrictivas e identidad visual opcional por nivel.

### 18.13. Verificación de HU-007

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
| Publicación de v0.5.0 | Consolidada (`2752a76`) |

La ejecución de `npm test` duró 1545,4563 ms. Las cinco integraciones
se aprobaron por separado durante HU-007; el total no cuenta sus
controles internos ni repeticiones como pruebas adicionales.
Las auditorías y duraciones corresponden al entorno y momento de ejecución.

El administrador confirmó el arranque del backend y el Dashboard v0.5.0,
la limpieza de registros demostrativos, las ocho evidencias (42 acumuladas)
y la aprobación integral de HU-007. El cierre Git se completó
mediante el commit `2752a76` y su publicación remota. El build de 2,44 s precedió al cambio de versión;
no se documenta una nueva compilación posterior. La validación
móvil física, la confirmación visual específica de WEBP (validado en
backend), la restauración efectiva del respaldo, las pruebas de carga
y la auditoría formal de accesibilidad no se han acreditado.

### 18.14. Verificación de HU-008

| Control | Resultado |
|---|---|
| Pruebas estándar aprobadas | 424/424 |
| Integraciones aisladas aprobadas | 6/6 |
| Total acumulado | 430/430 |
| Incremento respecto de v0.5.0 | 114 pruebas |
| Regresión estándar | 430 detectadas, 424 aprobadas, 6 omitidas, 0 fallidas |
| Auditoría backend / frontend | 0 vulnerabilidades detectadas en cada uno |
| Migraciones estructurales | 5 existentes; ninguna nueva |
| Dependencias directas nuevas | Ninguna |
| CHECK integral HU-008 | Aprobado |
| Consolidación de código HU-008 | `a3e4908`; documentación complementaria incorporada al cierre de HU-009 |

Las seis integraciones se aprobaron por separado; sus controles internos
no se suman al total. Las auditorías reflejan el momento de ejecución.
La concurrencia se verificó en una instancia del backend; no acredita
concurrencia distribuida ni capacidad de carga.

Durante HU-008 se observó un recorte lateral en el emulador (809 × 1777 px).
La incidencia se difirió a HU-009. En HU-009 se midieron 0 px de
desbordamiento documental y una escala visual superior a 1; el recorte
se atribuyó a la ampliación táctil del navegador. El administrador
confirmó la visualización correcta en ancho reducido, sin modificar los
estilos compartidos para compensar el zoom. No se acredita una matriz
exhaustiva de resoluciones, gestos táctiles ni una prueba en un teléfono
físico. La compactación adicional del selector no se implementó.

No se modifican las reglas deportivas, los criterios estadísticos ni
las reglas disciplinarias aprobadas para etapas posteriores.


### 18.15. Verificación de HU-009

| Control | Resultado |
|---|---|
| Regresión estándar | 750 detectadas, 743 aprobadas, 7 omitidas intencionalmente, 0 fallidas |
| Duración de regresión | 1367,3928 ms |
| Integraciones aisladas | 7/7; 0 fallidas y 0 omitidas |
| Duración de integraciones secuenciales | 14265,8106 ms |
| Total acumulado | **750/750** |
| Nuevas pruebas respecto de v0.6.0 | 320 (319 unitarias y 1 integración) |
| CHECK funcional | 13/13 aprobados por el administrador |
| ESLint | 0 errores y 0 advertencias |
| Build Vite previo al versionado | Exitoso, 3,19 s |
| Auditoría npm backend y frontend | 0 vulnerabilidades detectadas en cada uno |
| Migración sobre principal y pruebas | 006 aplicada; 6 migraciones acumuladas |
| Idempotencia aislada | 6 registradas, 0 pendientes |
| Instalación limpia | 6/6 en `altosistemahu009clean` |
| Limpieza de datos demostrativos | Confirmada; 16 registros deportivos eliminados |
| Evidencias visuales | 14 nuevas (51 a 64), 64 acumuladas |
| Versionado local | Ambos paquetes y lockfiles actualizados a 0.7.0, según confirmación del administrador |
| Consolidación documental y Git | Consolidada y publicada (`ef9534b`) |

Las pruebas de integración se contabilizan una sola vez; sus controles
internos y las repeticiones no aumentan el total. Las auditorías se
refieren al momento de ejecución. Los tiempos corresponden al entorno
local, no a una prueba de carga. El build y el arranque de integración
registrados preceden al versionado final; no se acredita aún un build
ni un arranque posterior al cambio de versión.

| CHECK | Funcionalidad |
|---:|---|
| 01 | Catálogo global |
| 02 | Creación, edición y duplicados |
| 03 | Búsqueda, filtros e indicadores |
| 04 | Archivo y reactivación |
| 05 | Eliminación sin dependencias |
| 06 | Inscripción individual |
| 07 | Inscripción múltiple |
| 08 | Creación rápida |
| 09 | Retiro y reincorporación |
| 10 | Restricción de eliminación |
| 11 | Independencia entre categorías |
| 12 | Consulta histórica |
| 13 | Adaptación de EQUIPOS en ancho reducido |

El administrador aprobó el CHECK integral. Algunas comprobaciones se
confirmaron sin evidencia visual individual; las integraciones complementan
la validación de restricciones, estados y transacciones.


### 18.16. Verificación de HU-010

`007_zonas.sql` incorpora dos tablas InnoDB, `utf8mb4_unicode_ci`:

| Tabla | Columnas y restricciones |
|---|---|
| `zonas` | `id` INT PK autoincremental; `categoria_id` INT FK; `nombre` VARCHAR(100); `fecha_creacion`, `fecha_actualizacion` TIMESTAMP; UNIQUE (`categoria_id`, `nombre`); UNIQUE (`id`, `categoria_id`) |
| `asignaciones_zonas` | `equipo_id`, `categoria_id`, `zona_id` INT obligatorios; PK (`equipo_id`, `categoria_id`); FK (`equipo_id`, `categoria_id`) a `inscripciones_equipos`; FK (`zona_id`, `categoria_id`) a `zonas`; índices (`zona_id`, `categoria_id`) y (`categoria_id`); fechas TIMESTAMP de creación y actualización |

Las claves foráneas son restrictivas en eliminación y actualización. La relación compuesta impide asignar una inscripción a una zona ajena a su categoría. La PK impide pertenecer a dos zonas en el mismo contexto. Los estados administrativos se validan en los servicios, no mediante las claves foráneas.

| Control | Resultado |
|---|---|
| Regresión estándar previa al versionado | 1092 detectadas, 1085 aprobadas, 7 omitidas intencionalmente, 0 fallidas; la nueva integración aún no estaba incorporada |
| Integraciones aisladas | 8/8 aprobadas en ejecución secuencial (21618,5931 ms) |
| Total acumulado | **1093/1093** (1085 unitarias y 8 integraciones) |
| Incremento respecto de v0.7.0 | 343 pruebas (342 unitarias: 334 nuevas de zonas y 8 de protección de inscripciones; 1 integración) |
| CHECK funcional | 15/15 aprobados por el administrador |
| Migración 007 | Aplicada en principal y aislada; 7/7 desde cero |
| Idempotencia aislada | 7 registradas, 0 pendientes |
| ESLint frontend | Sin errores ni advertencias reportados |
| Build Vite previo al versionado | Exitoso, 1,09 s tras corrección de dependencias; advertencia de chunk superior a 500 kB |
| Auditoría frontend | 0 vulnerabilidades detectadas tras `npm audit fix` sin `--force` |
| Auditoría backend | Pendiente de verificación final de HU-010 |
| Evidencias | 12 nuevas, 65 a 76; 76 acumuladas |
| Versionado | Paquetes y configuraciones actualizados a 0.8.0 según avance del cierre; verificación conjunta pendiente |
| Git | Pendiente de commit y push |

La integración de zonas contempla 36 controles internos, que no se suman al número de pruebas. Una primera ejecución conjunta de integraciones falló en autenticación por falta de `PORT=3001`; la repetición completa con el puerto correcto aprobó las ocho. El CHECK incluye confirmaciones del administrador además de capturas. No se acredita una prueba en teléfono físico, carga, concurrencia distribuida ni restauración efectiva del respaldo. La compilación posterior al versionado queda pendiente de la revisión final.

Las reglas de partidos, clasificaciones, copas y disciplina se conservan como requisitos de etapas posteriores; no se declaran implementadas por HU-010.


### 18.17. Verificación de HU-011 — Jornadas y fixture

La jornada pertenece a una categoría; la numeración es independiente de otras categorías, admite huecos y no requiere fechas, horarios o cancha. Se admite zona única, zonas desiguales, jornadas exclusivamente interzonales, equipos libres, enfrentamientos repetidos en jornadas distintas y carga progresiva durante la competición. No hay generación automática ni límite deportivo fijo de jornadas (el identificador y número se limitan al rango INT positivo).

| Entidad | Claves y restricciones |
|---|---|
| `jornadas` | `id` PK; `categoria_id` FK; `numero` INT positivo; UNIQUE (`categoria_id`, `numero`) y (`id`, `categoria_id`) |
| `partidos` | `id` PK; `categoria_id`, `jornada_id`; FK (`jornada_id`, `categoria_id`) a jornadas; UNIQUE (`id`, `categoria_id`, `jornada_id`); estado NO_INICIADO, EN_JUEGO o FINALIZADO |
| `participaciones_partidos` | PK (`partido_id`, `condicion`); UNIQUE (`categoria_id`, `jornada_id`, `equipo_id`); FK compuesta al partido, inscripción y zona de la categoría; condición LOCAL o VISITANTE |

Todas las tablas incluyen fechas de creación y actualización, usan InnoDB y claves foráneas restrictivas. El servicio crea exactamente dos participaciones distintas por partido; los registros de zona conservan la referencia de la participación, no un nombre congelado. Un encuentro es ZONAL cuando ambas zonas coinciden e INTERZONAL cuando difieren.

#### Reglas operativas

- Un equipo juega como máximo un partido por jornada y categoría. No se enfrenta consigo mismo. Para altas y cambios efectivos se exige inscripción vigente y asignación de zona dentro del contexto.
- Un equipo retirado conserva sus partidos y no participa en altas nuevas. Un equipo globalmente archivado con inscripción vigente conserva su elegibilidad si cumple las demás condiciones.
- La eliminación de una inscripción o zona referenciada queda protegida. Por decisión conservadora de HU-011, no se traslada ni desasigna un equipo con partidos registrados en esa categoría. El tratamiento de sus futuros encuentros tras un retiro se definirá en la gestión de resultados.
- Solo se modifican y eliminan encuentros NO_INICIADO. Se permite renumerar jornadas sin encuentros iniciados o finalizados; solo se eliminan jornadas vacías. Para cambiar de jornada un partido pendiente, eliminar y recrear.
- Las categorías históricas permiten consulta y no escrituras. La independencia entre categorías se comprueba tanto en servicios como en claves compuestas.
- La carga Excel respeta todas estas restricciones, no sustituye partidos existentes y crea jornadas faltantes únicamente al confirmar. No crea inscripciones, zonas o equipos.

HU-011 no incorpora calendarios, horarios, resultados, goles, expulsiones, puntos, W.O., tablas, clasificación a copas ni disciplina. Los estados EN_JUEGO y FINALIZADO se contemplan para proteger registros; su gestión deportiva se implementará en HU-013. Los requisitos deportivos de las siguientes etapas conservan su vigencia.

| Control de HU-011 | Resultado |
|---|---|
| Backend — regresión estándar final del bloque 10 | 1408 detectadas, 1399 aprobadas, 9 omitidas por configuración, 0 fallidas (2873,6483 ms) |
| Frontend — `fixtureExcel.test.js` | 66/66 aprobadas (166,1992 ms) |
| Integración nueva de fixture | 1/1 aprobada en `altosistemahu004test`, puerto 3001 (2551,1655 ms) |
| Integraciones anteriores | 8 aprobadas en HU-010; no se repitieron conjuntamente en HU-011 |
| Total histórico de pruebas únicas | 1474 (1465 unitarias y 9 integraciones); 1466 aprobadas durante HU-011 en ejecuciones separadas |
| Incremento respecto de HU-010 | 381: 314 unitarias backend, 66 unitarias frontend, 1 integración |
| Migración 008 | Aplicada en principal y aislada; instalación limpia 8/8 e idempotencia verificadas |
| ESLint frontend | Sin errores ni advertencias |
| Auditorías npm | 0 vulnerabilidades detectadas en ambos proyectos al momento de ejecución |
| Builds Vite | 3,21 s; repetición posterior al ajuste CSS: 3,09 s; DT-001 no bloqueante |
| Arranques locales | Backend 3000, MySQL y sesiones ONLINE; frontend 5173 operativo |
| CHECK funcional | 18/18, por capturas y confirmaciones del administrador |
| Evidencias | 6 nuevas, 77 a 82; 82 acumuladas |
| Limpieza | Administrador confirma eliminación de todo el contexto de prueba; no se dispone de consulta SQL posterior |
| Versionado | Paquetes, lockfiles y constantes actualizados a 0.9.0 por el administrador |
| Git | Pendiente de commit y push de HU-011 |

Los recuentos no incluyen los controles internos ni las repeticiones de una misma prueba.
La última compilación y los arranques verificados precedieron al versionado final.
No se acredita restauración efectiva del respaldo, prueba en teléfono físico, auditoría formal de accesibilidad ni prueba de carga.
DT-001 permanece abierta: chunk de producción superior a 500 kB; se recomienda división de código antes del despliegue, sin ocultar la advertencia.

---

**ALTO-SISTEMA**

Sistema integral de gestión deportiva.
