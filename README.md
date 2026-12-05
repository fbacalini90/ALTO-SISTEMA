# ⚽ ALTO-SISTEMA

### Sistema integral de gestión deportiva

![Version](https://img.shields.io/badge/Versión-0.9.0-3333FF)
![Estado](https://img.shields.io/badge/Estado-En%20desarrollo-orange)
![Tests](https://img.shields.io/badge/Tests%20acumulados-1474%2F1474-success)
![React](https://img.shields.io/badge/Frontend-React-61DAFB)
![Node.js](https://img.shields.io/badge/Backend-Node.js-339933)
![MySQL](https://img.shields.io/badge/Database-MySQL-4479A1)
![Diseño](https://img.shields.io/badge/Sistema%20de%20Diseño-1.0-3333FF)

---

## 📖 Acerca del proyecto

ALTO-SISTEMA es una aplicación web destinada
a la administración integral de torneos
de fútbol amateur.

Su finalidad es digitalizar la organización
de competiciones deportivas mediante una
plataforma centralizada, modular, segura
y adaptable a diferentes dispositivos.

El sistema contempla la gestión simultánea
de múltiples torneos, ediciones, categorías
y formatos de competición.

El desarrollo responde a necesidades reales
de organización deportiva y aplica principios
de ingeniería de software, seguridad,
mantenibilidad y escalabilidad.

---
## 🆕 Novedades de la v0.9.0

### HU-011 — Gestión de jornadas y fixture

Se inicia la ETAPA 04 con el módulo PARTIDOS. FIXTURE permite
organizar los enfrentamientos de cada categoría de forma manual,
individual o múltiple, con importación Excel opcional. PROGRAMACIÓN
y RESULTADOS quedan preparados para HU-012 y HU-013 respectivamente.

```mermaid
flowchart TD
    T[TORNEO] --> E[EDICIÓN]
    E --> C[CATEGORÍA]
    C --> J[JORNADAS]
    J --> P[PARTIDOS]
    P --> PP[PARTICIPACIONES LOCAL Y VISITANTE]
    C --> I[INSCRIPCIONES]
    C --> Z[ZONAS]
    I --> PP
    Z --> PP
```

### Reglas de gestión

- Jornadas numeradas por categoría, sin cantidad funcional fija;
  número entero positivo dentro del rango INT de MySQL.
- Una jornada puede estar vacía, contener cruces zonales,
  interzonales o ambos. Se admiten equipos libres y números no consecutivos.
- Cada equipo puede disputar como máximo un partido por jornada
  dentro de la categoría; no se admite un enfrentamiento consigo mismo.
- Para nuevas participaciones se requiere inscripción vigente y zona
  asignada. El archivo del catálogo global no invalida una inscripción vigente.
- La carga múltiple es atómica. El fixture puede completarse progresivamente.
- Los cruces pueden repetirse en jornadas distintas.
- Se conserva la identidad del partido al editar sus participantes.
  Para moverlo a otra jornada se elimina y recrea mientras no haya comenzado.
- Solo se eliminan jornadas vacías. No se renumeran jornadas con
  partidos iniciados o finalizados. Solo se modifican o eliminan
  enfrentamientos NO_INICIADO.
- Los partidos conservan las referencias de equipos y zonas. El retiro
  de un equipo no elimina su historial ni sus partidos pendientes.
  La resolución deportiva de estos últimos se abordará posteriormente.
- Se bloquea la eliminación de inscripciones o zonas referenciadas y el
  traslado o desasignación de equipos con partidos en la categoría.
- Contexto histórico: consulta de solo lectura.

### Importación Excel

La plantilla `PLANTILLA_FIXTURE.xlsx` contiene una hoja `FIXTURE`
con los encabezados `JORNADA`, `LOCAL` y `VISITANTE`.
El navegador admite archivos XLSX de hasta 2 MiB y 2000 filas de partidos.
Utiliza `read-excel-file` 9.3.20 y `write-excel-file` 4.1.1.

La previsualización resuelve los nombres por categoría, informa
los errores por fila y distingue jornadas existentes y nuevas.
La confirmación requiere todas las filas válidas y la huella SHA-256
calculada por el servidor. Se vuelve a validar bajo transacción y
bloqueo del contexto. La importación crea las jornadas faltantes y
los partidos en una sola operación, sin reemplazar encuentros ni
crear equipos o zonas. Un conflicto obliga a previsualizar nuevamente.
La huella no sustituye la autenticación ni constituye una firma.

### Interfaz

- Indicadores de jornadas, partidos, pendientes, en juego y finalizados.
- Listado ordenado de jornadas, selección y panel de enfrentamientos.
- Equipos elegibles sin partido, condición local/visitante y zona.
- Formularios individuales y múltiples, diálogos de confirmación.
- Protección de operaciones pendientes, consultas cancelables y recarga
  después de escrituras, sin actualizaciones optimistas.
- Distribución en dos paneles en escritorio y una columna en móvil.

HU-011 no genera fixtures automáticamente ni asigna fechas, horarios,
canchas, resultados, goles, sanciones o tablas de posiciones. Los estados
EN_JUEGO y FINALIZADO se reconocen y protegen; su transición operativa
corresponde a HU-013.

## 📸 Capturas de pantalla — v0.9.0

Se seleccionaron seis evidencias, numeradas 77 a 82. Los datos son
ficticios. Las capturas preceden al cambio de versión interno, por lo
que pueden mostrar v0.8.0. Se conservan los registros históricos.

### 77 — Estado inicial de FIXTURE

![Estado inicial de FIXTURE](docs/capturas/77-partidos-fixture-estado-inicial-v090.png)

Módulo PARTIDOS, pestañas e indicadores sin registros.

### 78 — Creación de jornada

![Creación de jornada](docs/capturas/78-creacion-jornada-v090.png)

JORNADA 1 seleccionada, con controles de gestión y sin partidos.

### 79 — Creación individual interzonal

![Partido interzonal](docs/capturas/79-creacion-partido-interzonal-v090.png)

Cruce individual entre zonas distintas, estado NO INICIADO.

### 80 — Carga múltiple de partidos

![Carga múltiple](docs/capturas/80-carga-multiple-partidos-v090.png)

Dos cruces zonales incorporados en una sola operación. El encuentro
individual anterior se eliminó intencionalmente para distinguir escenarios.

### 81 — Interfaz de importación Excel

![Importación Excel](docs/capturas/81-interfaz-importacion-excel-v090.png)

Descarga de plantilla, selección, previsualización y confirmación.

### 82 — Adaptación responsive

<p align="center">
  <img src="docs/capturas/82-fixture-responsive-movil-v090.png" alt="Fixture responsive móvil" width="45%">
</p>

Emulación de 390 × 844 píxeles tras corregir el corte de palabras
en las pestañas. No representa una prueba en un teléfono físico.

**Evidencias seleccionadas: 6 nuevas, 82 acumuladas previstas.**
Los nombres de los seis archivos deberán coincidir con los enlaces
relativos antes de consolidar la documentación en Git.

---

## 📜 Novedades de la v0.8.0 — Registro histórico

### HU-010 — Gestión de zonas

Se completa la organización deportiva de la ETAPA 03 con la
tercera pestaña del módulo EQUIPOS: ZONAS. La distribución
es independiente para cada categoría y exige un contexto
deportivo completo.

```mermaid
flowchart TD
    T[TORNEO] --> E[EDICIÓN]
    E --> C[CATEGORÍA]
    C --> Z[ZONAS]
    C --> I[INSCRIPCIONES]
    Q[CATÁLOGO GLOBAL DE EQUIPOS] --> I
    I --> A[ASIGNACIÓN OPCIONAL]
    Z --> A
```

### Administración y distribución

- Creación, consulta, edición y eliminación de zonas vacías.
- Nombre obligatorio de hasta 100 caracteres, normalizado a
  Unicode NFC, con espacios normalizados y mayúsculas.
- Unicidad por categoría, insensible a mayúsculas y acentos.
- Cantidad de zonas configurable, sin límite funcional fijo;
  se admite una única zona y cantidades desiguales de equipos.
- Asignación individual o múltiple de equipos inscriptos sin zona.
- Traslado entre zonas y desasignación sin eliminar la inscripción.
- Un equipo puede pertenecer como máximo a una zona por categoría.
- Búsqueda local por nombre de zona o equipo, insensible a acentos.
- Selector múltiple con búsqueda y conservación de la selección.
- Panel de equipos pendientes y paneles independientes por zona.
- Protección de operaciones pendientes y actualización de datos
  después de escrituras y conflictos de concurrencia.

### Reglas deportivas

| Situación | Comportamiento |
|---|---|
| Equipo inscripto sin zona | Disponible para asignación |
| Equipo inscripto con zona | Puede trasladarse o desasignarse |
| Equipo retirado con zona | Conserva su asignación; no puede trasladarse ni desasignarse |
| Reincorporación | Recupera participación vigente en la zona conservada |
| Equipo archivado en catálogo con inscripción vigente | Conserva su inscripción y puede distribuirse |
| Eliminación de inscripción asignada | Bloqueada hasta desasignar o conservarla mediante retiro |
| Eliminación de zona con asignaciones | Bloqueada, incluso si solo contiene retirados |
| Contexto histórico | Consulta de solo lectura |

Las escrituras requieren un torneo ACTIVO, edición PLANIFICADA
o EN_CURSO y categoría ACTIVA. La reincorporación de un retirado
sigue sujeta a las reglas de inscripciones de HU-009.

### Indicadores

| Indicador | Contabilización |
|---|---|
| ZONAS | Total de zonas de la categoría |
| INSCRIPTOS | Inscripciones vigentes |
| ASIGNADOS | Inscriptos vigentes con zona |
| SIN ASIGNAR | Inscriptos vigentes sin zona |
| RETIRADOS CON ZONA | Retirados que conservan asignación |

Los indicadores provienen del backend y no cambian con el filtro
local de búsqueda. Los paneles de zona distinguen inscriptos
vigentes de retirados y muestran el total de asignaciones.

### Integridad y alcance

La migración `007_zonas.sql` incorpora `zonas` y
`asignaciones_zonas`. Las claves compuestas aseguran la
pertenencia a la misma categoría y una única asignación por
inscripción. Las operaciones múltiples son atómicas y las
escrituras utilizan transacciones y bloqueos ordenados.

HU-010 no implementa fixtures, interzonales, jornadas, partidos,
resultados, tablas de posiciones, copas, playoffs ni sorteos
automáticos. Las zonas iniciales no equivalen a las futuras
copas Oro, Plata, Bronce y Cobre. Las restricciones de cambios
de distribución cuando existan partidos o resultados deberán
incorporarse en los incrementos que implementen esas entidades.

## 📸 Capturas de pantalla — v0.8.0

Las doce evidencias numeradas 65 a 76 documentan las
funcionalidades de HU-010. Se utilizan registros demostrativos.
Las capturas se tomaron antes de sincronizar los indicadores
de versión de la aplicación; pueden mostrar el pie v0.6.0.

### 65 — Estado inicial de ZONAS

![Estado inicial de ZONAS](docs/capturas/65-zonas-estado-inicial-v080.png)

Tercera pestaña de EQUIPOS e indicadores sin zonas ni inscripciones.

### 66 — Validación de nombre duplicado

![Validación de nombre duplicado](docs/capturas/66-validacion-zona-duplicada-v080.png)

El formulario rechaza un nombre de zona existente en la categoría.

### 67 — Zonas creadas

![Zonas creadas](docs/capturas/67-zonas-creadas-v080.png)

ZONA A y ZONA B disponibles tras las operaciones de creación, edición y eliminación.

### 68 — Asignación múltiple

![Asignación múltiple](docs/capturas/68-asignacion-multiple-zonas-v080.png)

Selector de equipos con selección acumulada, búsqueda y contador.

### 69 — Distribución de equipos

![Distribución de equipos](docs/capturas/69-distribucion-equipos-zonas-v080.png)

Dos zonas con cantidades desiguales, cinco equipos asignados y uno pendiente.

### 70 — Traslado entre zonas

![Traslado entre zonas](docs/capturas/70-traslado-equipo-zona-v080.png)

Diálogo de confirmación de traslado, con zona de origen y destino.

### 71 — Desasignación de equipo

![Desasignación de equipo](docs/capturas/71-desasignacion-equipo-v080.png)

Confirmación que informa la conservación de la inscripción deportiva.

### 72 — Equipo retirado con zona

![Equipo retirado con zona](docs/capturas/72-equipo-retirado-con-zona-v080.png)

EL FORTÍN conserva ZONA B, aparece como RETIRADO y tiene protegida su asignación.

### 73 — Independencia entre categorías

![Independencia entre categorías](docs/capturas/73-zonas-independencia-categorias-v080.png)

SENIOR dispone de su propia ZONA A, dos asignados y dos pendientes.

### 74 — Protección de inscripción con zona

![Protección de inscripción con zona](docs/capturas/74-proteccion-inscripcion-con-zona-v080.png)

El backend impide eliminar una inscripción que conserva una asignación.

### 75 — Contexto histórico

![Contexto histórico](docs/capturas/75-zonas-contexto-historico-v080.png)

Consulta de SENIOR archivada, con indicadores y operaciones de escritura bloqueadas.

### 76 — Adaptación responsive

<p align="center">
  <img src="docs/capturas/76-zonas-responsive-v080.png" alt="Adaptación responsive" width="45%">
</p>

Distribución en una columna y controles legibles en emulación móvil. No constituye una prueba en un dispositivo físico.

**Evidencias documentales previstas en el repositorio: 12 nuevas, 76 acumuladas.**

---

## 📜 Novedades de la v0.7.0 — Registro histórico

### HU-009 — Equipos e inscripciones deportivas

Se incorpora el módulo EQUIPOS, que separa la identidad
permanente de cada equipo de su participación deportiva
en una categoría de una edición determinada.

```mermaid
flowchart TD
    T[TORNEO] --> E[EDICIÓN]
    E --> C[CATEGORÍA]
    C --> I[INSCRIPCIÓN]
    Q[CATÁLOGO GLOBAL DE EQUIPOS] --> I
```

La misma identidad puede participar en diferentes torneos,
ediciones y categorías sin duplicar el equipo en el catálogo.

### Catálogo global

- Acceso independiente del contexto deportivo seleccionado.
- Creación, consulta, edición, archivo, reactivación y eliminación.
- Nombre obligatorio de hasta 100 caracteres; sin descripción ni logotipo.
- Normalización Unicode NFC, espacios y conversión a mayúsculas.
- Unicidad global, sin distinción de mayúsculas ni acentos.
- Búsqueda parcial, filtros por estado e indicadores independientes.
- Listado alfabético numerado con acciones administrativas.
- Identificador permanente y fechas de creación y actualización.
- Confirmación de operaciones sensibles y mensajes de resultado.

| Estado | Significado |
|---|---|
| ACTIVO | Equipo disponible para nuevas inscripciones |
| ARCHIVADO | Equipo conservado, no disponible para nuevas inscripciones |

El archivo conserva el nombre y las inscripciones existentes.
La reactivación recupera la misma identidad. La eliminación
solo se permite cuando no existen inscripciones asociadas.
El nombre de un equipo archivado continúa reservado.

### Inscripciones deportivas

- Contexto completo de torneo, edición y categoría obligatorio.
- Inscripción individual y múltiple en una única operación atómica.
- Selector de equipos activos disponibles con búsqueda y selección múltiple.
- Selección de todos los resultados visibles y conservación de la selección.
- Creación rápida de un equipo en el catálogo desde el selector,
  con incorporación a la selección sin inscripción automática.
- Unicidad de la combinación equipo-categoría.
- Indicadores de inscripciones totales, inscriptas y retiradas.
- Retiro, reincorporación y eliminación mediante confirmación.
- Consulta de inscripciones históricas en modo de solo lectura.
- Protección de cambios pendientes durante el cambio de contexto.

| Estado | Significado |
|---|---|
| INSCRIPTO | Participación habilitada en la categoría |
| RETIRADO | Inscripción conservada, participación retirada |

La creación de inscripciones exige un equipo activo, un torneo
activo, una edición PLANIFICADA o EN_CURSO y una categoría activa.
Un equipo retirado no vuelve a aparecer como disponible para
una nueva inscripción en esa categoría: debe reincorporarse
mediante su inscripción original, con el equipo global activo.

El catálogo global continúa siendo administrable aunque el
contexto deportivo seleccionado sea histórico. Las operaciones
de escritura de inscripciones requieren un contexto habilitado.

| Operación | Contexto habilitado | Contexto histórico |
|---|---|---|
| Consultar y filtrar inscripciones | Permitida | Permitida |
| Inscribir | Permitida para equipos disponibles | Bloqueada |
| Retirar | Permitida | Bloqueada |
| Reincorporar | Permitida si el equipo está activo | Bloqueada |
| Eliminar sin dependencias | Permitida | Bloqueada |

Archivar un equipo global no elimina ni retira automáticamente
sus inscripciones. El retiro afecta únicamente a la categoría
correspondiente, sin alterar otras participaciones.

### Integridad y concurrencia

La migración `006_equipos.sql` incorpora las tablas `equipos`
e `inscripciones_equipos`, con claves foráneas restrictivas,
restricciones de unicidad e índices para las consultas.

El backend centraliza las validaciones, utiliza consultas
parametrizadas, transacciones y bloqueos de filas en orden
consistente. La inscripción múltiple se confirma en conjunto
o se revierte por completo si alguna operación falla.

La búsqueda insensible a acentos fue corregida durante la
integración mediante `LIKE`, intercalación explícita
`utf8mb4_unicode_ci` y escape de comodines. La prueba original
se repitió satisfactoriamente sin reducir sus exigencias.

### Interfaz y alcance del incremento

EQUIPOS conserva su acceso en el menú lateral y dispone de dos
pestañas: CATÁLOGO GLOBAL e INSCRIPCIONES. La interfaz reutiliza
el Sistema de Diseño v1.0 y presenta un listado compacto,
indicadores, formularios, diálogos y controles adaptables.

La incidencia responsive registrada en HU-008 fue diagnosticada
como una ampliación del viewport visual en el emulador del
navegador. Las mediciones informaron cero píxeles de desbordamiento
horizontal del documento. El administrador confirmó la adaptación
visual de EQUIPOS; no se modificaron los CSS compartidos para
compensar la escala del emulador.

HU-009 no incorpora zonas, listas de buena fe, partidos,
resultados, estadísticas, disciplina ni publicaciones.
No incorpora logotipos de equipos. La integración de las
inscripciones con las futuras entidades deportivas y la conservación
de sus resultados ante retiros son requisitos de módulos posteriores,
no funcionalidades deportivas ya operativas en esta versión.

HU-010 — Gestión de zonas se incorporó posteriormente en v0.8.0.

## 📸 Capturas de pantalla — v0.7.0 (Registro histórico)

Las catorce evidencias corresponden exclusivamente a las
funcionalidades incorporadas en HU-009. Los registros utilizados
son demostrativos y fueron eliminados al finalizar el CHECK integral.

### 51 — Catálogo global vacío

![Catálogo global vacío](docs/capturas/51-catalogo-global-v070.png)

Estado inicial del módulo, pestañas, indicadores en cero, buscador y acciones.

### 52 — Equipos registrados

![Equipos registrados](docs/capturas/52-equipos-registrados-v070.png)

Cinco equipos activos, nombres normalizados, listado alfabético numerado e indicadores actualizados.

### 53 — Validación de duplicados

![Validación de duplicados](docs/capturas/53-validacion-equipo-duplicado-v070.png)

El formulario rechaza un nombre ya registrado y conserva el dato ingresado para corregirlo.

### 54 — Búsqueda de equipos

![Búsqueda de equipos](docs/capturas/54-busqueda-equipos-v070.png)

La búsqueda `galpon` encuentra LOS DEL GALPÓN sin alterar los indicadores globales.

### 55 — Equipos archivados

![Equipos archivados](docs/capturas/55-equipos-archivados-v070.png)

PUNTA Y HACHA archivado, filtro por estado e indicadores actualizados.

### 56 — Reactivación y edición

![Reactivación y edición](docs/capturas/56-reactivacion-equipos-v070.png)

PUNTA Y HACHA vuelve al estado ACTIVO y TAVATA se renombra a TAVATA FC.

### 57 — Eliminación de equipo

![Eliminación de equipo](docs/capturas/57-eliminacion-equipo-v070.png)

Eliminación de UN RATO MÁS, sin inscripciones asociadas; cuatro equipos restantes.

### 58 — Equipos inscriptos

![Equipos inscriptos](docs/capturas/58-inscripcion-equipos-v070.png)

Inscripción múltiple de cuatro equipos en LIBRE HU009, con contexto deportivo e indicadores.

### 59 — Creación rápida de equipo

![Creación rápida de equipo](docs/capturas/59-creacion-rapida-equipo-v070.png)

Formulario de creación rápida de UN RATO MÁS desde INSCRIPCIONES. La inscripción individual fue comprobada, sin incorporar una captura adicional.

### 60 — Retiro de equipo

![Retiro de equipo](docs/capturas/60-retiro-equipo-v070.png)

PUNTA Y HACHA conserva su inscripción en estado RETIRADO, con acción de reincorporación.

### 61 — Restricción de eliminación

![Restricción de eliminación](docs/capturas/61-restriccion-eliminacion-v070.png)

El sistema impide eliminar del catálogo un equipo con inscripciones y ofrece el archivo como alternativa.

### 62 — Inscripciones por categoría

![Inscripciones por categoría](docs/capturas/62-inscripcion-categoria-v070.png)

LA RESAKA y LOS DEL GALPÓN participan también en SENIOR HU009, sin duplicar su identidad global.

### 63 — Inscripciones históricas

![Inscripciones históricas](docs/capturas/63-inscripciones-historicas-v070.png)

Consulta de SENIOR HU009 en contexto histórico, con acciones de escritura deshabilitadas.

### 64 — Adaptación responsive de EQUIPOS

<p align="center">
  <img src="docs/capturas/64-equipos-responsive-v070.png" alt="Adaptación responsive de EQUIPOS" width="45%">
</p>

Distribución del catálogo en ancho reducido, comprobada en el navegador y aprobada por el administrador. No constituye una prueba en un teléfono físico ni acredita una matriz completa de resoluciones.

**Evidencias documentales: 14 nuevas, 64 acumuladas.**

---

## 📜 Novedades de la v0.6.0 — Registro histórico

### HU-008 — Selección del contexto deportivo

Se incorpora un selector global que permite establecer
el contexto deportivo de trabajo dentro de ALTO-SISTEMA.

El administrador puede seleccionar una competición
sin necesidad de cerrar su sesión ni modificar
los registros institucionales existentes.

```mermaid
flowchart TD
    T[TORNEO] --> E[EDICIÓN]
    E --> C[CATEGORÍA]
```

### Funcionalidades incorporadas

- Selección global de torneo, edición y categoría.
- Selección jerárquica y dependiente entre niveles.
- Contextos deportivos parciales y completos.
- Aplicación inmediata de las selecciones.
- Identificación permanente del contexto en escritorio.
- Presentación desplegable en dispositivos móviles.
- Consulta de contextos históricos.
- Persistencia del contexto en la sesión autenticada.
- Recuperación de la selección al recargar el navegador.
- Validación jerárquica en el backend.
- Invalidación y sincronización de selecciones.
- Protección frente a solicitudes concurrentes.
- Independencia de la gestión institucional.

### Jornadas y fixture

- Gestión de jornadas independientes por categoría.
- Carga individual y múltiple de enfrentamientos zonales e interzonales.
- Edición y eliminación de partidos no iniciados.
- Protección de participantes, inscripciones, zonas y jornadas.
- Plantilla Excel, previsualización y confirmación transaccional.
- Indicadores, persistencia, consulta histórica e interfaz responsive.


### Persistencia y ciclo de vida

El contexto deportivo se conserva en la sesión
administrada por el backend y persistida en MySQL.

El inicio de una nueva sesión establece un contexto
vacío. La recarga del navegador conserva la selección
mientras la sesión continúe vigente.

El cierre de sesión elimina el contexto asociado.

La selección no modifica los estados administrativos
ni deportivos de los torneos, ediciones o categorías.

### Integridad del contexto

El backend verifica la existencia y las relaciones
jerárquicas entre los identificadores seleccionados.

La interfaz no constituye la única barrera de validación.

La gestión institucional de torneos, ediciones,
categorías e identidad visual continúa siendo
independiente del contexto deportivo seleccionado.

### Alcance del incremento

HU-008 establece la infraestructura contextual
necesaria para los futuros módulos deportivos.

No incorpora todavía equipos, zonas, inscripciones,
partidos, estadísticas reales ni publicaciones.

No requiere nuevas migraciones estructurales
ni nuevas dependencias directas.

La revisión responsive se trasladó a HU-009.
El diagnóstico posterior identificó la ampliación visual
del emulador como causa del recorte observado, sin necesidad
de modificar los CSS compartidos. La compactación adicional
del selector no fue implementada en HU-009.

## 📸 Capturas de pantalla — v0.6.0

Las siguientes ocho capturas corresponden a la
implementación real de HU-008 y fueron revisadas
durante la consolidación documental complementaria.

Los registros deportivos utilizados son demostrativos
y fueron eliminados al finalizar las comprobaciones.

### 43 — Contexto deportivo vacío

![Contexto deportivo vacío](docs/capturas/43-contexto-vacio-v060.png)

Estado inicial del selector global, sin torneo,
edición ni categoría seleccionados.

El selector de torneo se encuentra habilitado,
mientras que los niveles inferiores permanecen
deshabilitados. El indicador informa SIN CONTEXTO.

### 44 — Selección de torneo

![Selección de torneo](docs/capturas/44-contexto-torneo-v060.png)

Selección del torneo demostrativo Prueba HU008,
en estado ACTIVO.

El selector de edición se habilita y la categoría
permanece deshabilitada. El indicador ámbar informa
CONTEXTO INCOMPLETO.

Se muestra el mensaje de ausencia de ediciones
disponibles.

### 45 — Selección de edición

![Selección de edición](docs/capturas/45-contexto-edicion-v060.png)

Selección de Edición HU008, en estado PLANIFICADA,
dentro del torneo correspondiente.

El selector de categoría se encuentra habilitado.
El indicador continúa informando CONTEXTO INCOMPLETO.

### 46 — Contexto deportivo completo

![Contexto deportivo completo](docs/capturas/46-contexto-completo-v060.png)

Los tres niveles deportivos se encuentran seleccionados:

- Prueba HU008 — ACTIVO.
- Edición HU008 — PLANIFICADA.
- Categoría HU008 — ACTIVA.

El indicador verde informa CONTEXTO COMPLETO.

### 47 — Protección ante cambios de contexto

<p align="center">
  <img src="docs/capturas/47-contexto-protegido-v060.png" alt="Protección ante cambios de contexto deportivo" width="45%">
</p>

El diálogo advierte sobre la existencia de
modificaciones pendientes de guardar.

Identifica el contexto actual y el nuevo contexto
solicitado, permitiendo permanecer o continuar
sin guardar las modificaciones.

La acción destructiva se diferencia mediante
la colorimetría institucional.

### 48 — Protección de módulos deportivos

![Módulo que requiere contexto deportivo](docs/capturas/48-requiere-contexto-v060.png)

El módulo EQUIPOS informa que necesita un contexto
deportivo completo para permitir el acceso.

El botón SELECCIONAR CONTEXTO facilita la selección
de los tres niveles requeridos.

Esta evidencia acredita la protección contextual,
no la implementación operativa del módulo EQUIPOS.

### 49 — Comportamiento responsive y limitación detectada

<p align="center">
  <img src="docs/capturas/49-contexto-responsive-v060.png" alt="Comportamiento responsive y desbordamiento horizontal" width="40%">
</p>

Con el contexto deportivo completo, el módulo
EQUIPOS presenta su pantalla provisional de
implementación pendiente.

La captura evidencia un recorte visual en la cabecera,
el selector global y parte del contenido. El diagnóstico
posterior de HU-009 atribuyó el recorte reproducido a la
escala del viewport visual, con desbordamiento del documento
de 0 px en las mediciones realizadas.

Esta evidencia no constituye una aprobación
de la adaptación responsive.

La resolución exacta no puede acreditarse
a partir del recorte.

La revisión se incorporó a HU-009 por decisión del
administrador. La captura se conserva como evidencia
histórica de la incidencia, no como aprobación responsive.

### 50 — Pruebas automatizadas

![Resultados de pruebas automatizadas v0.6.0](docs/capturas/50-pruebas-v060.png)

Ejecución de `npm test` registrada durante
la consolidación documental complementaria:

- 430 pruebas detectadas.
- 424 pruebas aprobadas.
- 6 integraciones omitidas intencionalmente.
- 0 fallidas.
- 0 canceladas.
- 0 TODO.
- Duración: 1077,1659 ms.

Las seis integraciones fueron aprobadas
previamente mediante ejecuciones separadas.

Resultado acumulado: **430/430 pruebas aprobadas**.

**Evidencias revisadas: 8/8 de v0.6.0, 50 acumuladas.**
---

## 🆕 Novedades de la v0.5.0 - Registro histórico

### HU-007 — Identidad visual de competiciones

Cada torneo, edición y categoría puede personalizar
su identidad visual de manera independiente, sin alterar
el Sistema de Diseño institucional v1.0.

La configuración es opcional y se resuelve dinámicamente
para cada propiedad, desde el nivel más específico hasta
el valor predeterminado.

```mermaid
flowchart TD
    C[CATEGORÍA] --> E[EDICIÓN]
    E --> T[TORNEO]
    T --> P[PREDETERMINADO]
```

Se utiliza el primer valor propio disponible en ese recorrido.
Un cambio en un nivel superior se propaga a sus descendientes
únicamente para las propiedades que no tengan valor propio.

### Paleta cromática

| Propiedad | Campo | Valor predeterminado |
|---|---|---|
| Principal | `color_principal` | `#3333FF` |
| Secundario | `color_secundario` | `#FFFFFF` |
| Acento | `color_acento` | `#F5C542` |
| Fondo | `color_fondo` | `#080808` |
| Texto | `color_texto` | `#F5F5F5` |

- Selector avanzado de tonalidad, saturación y luminosidad.
- Entrada HEX sincronizada y muestras de colores rápidos.
- Captura de color mediante EyeDropper cuando el navegador lo admite.
- Colores sólidos normalizados al formato `#RRGGBB`.
- Indicación de procedencia de cada propiedad.
- Vista previa dinámica y advertencias de contraste no bloqueantes.
- Guardado parcial, descarte y restablecimiento individual.

### Logotipos

- Selección y previsualización antes de guardar.
- Formatos PNG, JPEG y WEBP estáticos.
- Tamaño máximo: 2 MiB (2.097.152 bytes).
- Dimensiones máximas: 4096 × 4096 píxeles.
- Validación de MIME, firma y decodificación en el backend mediante Sharp.
- Conservación de los bytes originales, proporciones y transparencia.
- Persistencia binaria en MySQL, sin directorio de archivos de carga.
- Reemplazo directo y eliminación del logotipo propio.
- Recuperación del logotipo heredado o marcador neutro si no existe ninguno.
- Guardado independiente de la paleta cromática.

### Interfaz y protección de cambios

El botón IDENTIDAD VISUAL se encuentra en las tarjetas de
TORNEOS, EDICIONES y CATEGORÍAS. No constituye un módulo
independiente del menú lateral.

Se utiliza un editor contextual reutilizable con indicación
jerárquica y una tabla de muestra. Esta previsualización es
ilustrativa; no contiene estadísticas reales ni exporta PNG.

La migración a `createBrowserRouter` y `RouterProvider`
permite interceptar la navegación interna con `useBlocker`.
Un diálogo de confirmación protege los cambios no guardados.
La recarga del navegador y el cierre de sesión cuentan con
advertencias específicas. Las operaciones de guardado en curso
bloquean la salida interna y el cierre de sesión.

El restablecimiento completo requiere confirmación y elimina
únicamente la configuración propia del nivel seleccionado.
Los datos deportivos y las identidades propias de otras
entidades permanecen intactos.

Los torneos archivados, ediciones finalizadas y categorías
archivadas permiten editar su identidad visual.

### Alcance del incremento

En v0.5.0 no se incluían logotipos de equipos,
identidades de copas, selección global del contexto
deportivo, estadísticas reales ni exportación
de publicaciones.

La selección global del contexto deportivo fue
incorporada posteriormente mediante HU-008,
en la versión 0.6.0.

Las restantes funcionalidades corresponden
a historias de usuario posteriores.

---

## 📸 Capturas de pantalla — v0.5.0

Las siguientes ocho capturas corresponden a la implementación
real de HU-007 y fueron revisadas durante el cierre técnico.
Los registros deportivos son demostrativos. La tabla de muestra
no representa estadísticas reales ni el diseño definitivo de las
publicaciones exportables.

### 35 — Editor de identidad visual del torneo

![Editor de identidad visual del torneo](docs/capturas/35-identidad-visual-torneo-v050.png)

El torneo PRUEBA dispone de cinco propiedades cromáticas,
selector avanzado, logotipo y vista previa simultánea. La
paleta personalizada no modifica la identidad institucional.

### 36 — Selector cromático avanzado

![Selector cromático avanzado](docs/capturas/36-selector-cromatico-v050.png)

Detalle del área de saturación y luminosidad, tonalidad,
controles de saturación y brillo, entrada HEX, cuentagotas,
colores rápidos y acciones de guardado y descarte. Se observa
el indicador de un color modificado sin guardar.

### 37 — Herencia jerárquica

![Herencia de identidad visual](docs/capturas/37-herencia-identidad-v050.png)

La edición NOCTURNO del torneo PRUEBA utiliza un color
principal propio y conserva los restantes colores heredados
del torneo. El editor identifica la procedencia por propiedad
y actualiza la vista previa según la identidad efectiva.

### 38 — Gestión de logotipos

![Gestión y previsualización de logotipos](docs/capturas/38-logotipo-v050.png)

Comparación del logotipo vigente con una nueva imagen PNG
seleccionada, todavía sin guardar. Se muestran procedencia,
formato, tamaño y acciones de guardado y cancelación.

### 39 — Advertencias de contraste

![Advertencia de contraste cromático](docs/capturas/39-contraste-v050.png)

Ejemplo de contraste insuficiente entre el color secundario
blanco y el principal `#F4F4F4`, con una relación de 1,10:1.
La advertencia es informativa y no impide guardar la paleta.

### 40 — Protección de navegación

![Confirmación de salida con cambios pendientes](docs/capturas/40-proteccion-navegacion-v050.png)

El diálogo institucional advierte sobre modificaciones no
persistidas y permite permanecer en el editor o salir sin guardar.
La navegación interna se intercepta mediante Data Router.

### 41 — Adaptación móvil

<p align="center">
  <img src="docs/capturas/41-movil-identidad-v050.png" alt="Editor de identidad visual en emulación móvil" width="40%">
</p>

Distribución vertical del editor y controles cromáticos adaptados
al ancho disponible. Las pruebas funcionales se realizaron mediante
emulación de 390 × 844 px; la resolución exacta no aparece en este
recorte. No constituye una prueba en un teléfono físico.

### 42 — Pruebas automatizadas

![Resultados de pruebas automatizadas v0.5.0](docs/capturas/42-pruebas-v050.png)

Ejecución de `npm test` registrada para la evidencia:

- 316 pruebas detectadas.
- 311 pruebas aprobadas.
- 5 integraciones omitidas intencionalmente.
- 0 fallidas, 0 canceladas y 0 TODO.
- Duración: 1304,8525 ms.

Las cinco integraciones se aprobaron en ejecuciones separadas.
Resultado acumulado: **316/316 pruebas aprobadas**.

**Evidencias revisadas: 8/8 de v0.5.0, 42 acumuladas.**

---

## 📜 Novedades de la v0.4.0 — Registro histórico

### HU-006 — Gestión de categorías

Se incorpora el tercer nivel de la arquitectura
multitorneo de ALTO-SISTEMA:

```mermaid
flowchart TD
    T[Torneo]
    E1[Edición A]
    E2[Edición B]
    C1[LIBRE]
    C2[SENIOR]
    C3[FEMENINO]
    C4[LIBRE]

    T --> E1
    T --> E2

    E1 --> C1
    E1 --> C2
    E1 --> C3

    E2 --> C4
```

Cada edición puede contener sus propias categorías,
administradas de manera independiente.

No existen categorías predeterminadas ni una
cantidad fija de categorías por competición.

### Funcionalidades incorporadas

- Creación de categorías.
- Consulta individual.
- Listado por edición.
- Edición de nombre y descripción.
- Archivado reversible.
- Reactivación.
- Eliminación definitiva con confirmación.
- Nombre obligatorio de hasta 100 caracteres.
- Descripción opcional de hasta 500 caracteres.
- Unicidad de nombres dentro de cada edición.
- Comparaciones insensibles a mayúsculas y acentos.
- Normalización de espacios y caracteres Unicode.
- Búsqueda por nombre y descripción.
- Filtrado por estado administrativo.
- Indicadores generales independientes de los filtros.
- Identidad de la edición inmutable.
- Registro de fechas de creación y actualización.
- Persistencia en MySQL.
- Protección mediante autenticación.
- Validación del contexto torneo-edición-categoría.

### Estados administrativos

| Estado | Significado |
|---|---|
| ACTIVA | Categoría habilitada administrativamente |
| ARCHIVADA | Categoría conservada, pero desactivada |

Todas las categorías se crean en estado ACTIVA.

El archivado conserva su identidad, descripción
y relación con la edición correspondiente.

La reactivación recupera la categoría existente
sin crear registros nuevos.

Repetir el estado vigente no genera una
modificación innecesaria.

### Restricciones administrativas

| Operación | Torneo activo y edición planificada o en curso | Torneo archivado o edición finalizada |
|---|---|---|
| Consultar | Permitida | Permitida |
| Crear | Permitida | Bloqueada |
| Editar | Permitida | Permitida |
| Archivar | Permitida | Permitida |
| Reactivar | Permitida | Bloqueada |
| Eliminar sin dependencias | Permitida | Permitida |

Los cambios de estado de torneos y ediciones
no modifican automáticamente el estado de
sus categorías.

La reapertura de una edición o la reactivación
de un torneo recupera las operaciones habilitadas,
siempre que se cumplan las demás condiciones.

### Independencia de categorías

El nombre LIBRE puede existir simultáneamente
en diferentes ediciones y torneos.

No puede existir más de una categoría con
el mismo nombre dentro de una edición,
aunque alguna se encuentre archivada.

La eliminación definitiva libera el nombre
para una futura creación.

Una categoría no puede trasladarse a otra
edición mediante una modificación de sus datos.

### Integridad referencial

La migración `004_categorias.sql` establece
una relación restrictiva entre ediciones
y categorías.

No se puede eliminar una edición mientras
posea categorías asociadas.

Las futuras entidades deportivas dependientes
de categorías deberán conservar este principio.

### Búsqueda insensible a mayúsculas y acentos

El repositorio de categorías utiliza consultas
parametrizadas mediante `LIKE` y la intercalación
`utf8mb4_unicode_ci`.

Los caracteres especiales de búsqueda se escapan
para evitar interpretaciones involuntarias
como comodines.

Durante las pruebas de integración se detectó
y corrigió una diferencia en el comportamiento
de búsqueda por descripción mediante `LOCATE()`.

La corrección superó la prueba integral original
sin modificar sus criterios de aceptación.

### Interfaz de categorías

Se incorpora una pantalla administrativa con:

- Identificación del torneo y la edición.
- Navegación jerárquica.
- Indicadores de categorías totales, activas y archivadas.
- Buscador.
- Filtros administrativos.
- Formularios de creación y edición.
- Contadores de caracteres.
- Tarjetas con estados diferenciados.
- Advertencias de contextos restringidos.
- Mensajes de confirmación y error.
- Adaptación responsive.

La pantalla se encuentra disponible mediante
la ruta privada:

`/torneos/:torneoId/ediciones/:edicionId/categorias`

El acceso se realiza desde cada tarjeta
del módulo EDICIONES mediante el botón
GESTIONAR CATEGORÍAS.

Las tarjetas de ediciones incorporan dos
indicadores adicionales:

- CATEGORÍAS.
- ACTIVAS.

Los indicadores se actualizan al regresar
desde el módulo de categorías.

No se incorpora una opción independiente
en el menú lateral.

---

<details>
<summary>📸 Ver las cinco capturas históricas de v0.4.0</summary>

Las siguientes cinco capturas corresponden
a la implementación real de HU-006.

Se priorizan las nuevas funcionalidades,
evitando repetir evidencias de versiones anteriores.

Los registros deportivos utilizados son demostrativos.

### Integración con EDICIONES

![Indicadores de categorías en ediciones](docs/capturas/30-ediciones-categorias-v040.png)

Cada edición muestra la cantidad de categorías
registradas, la cantidad de categorías activas
y el acceso directo a su administración.

### Gestión de categorías

![Listado de categorías](docs/capturas/31-categorias-listado-v040.png)

Visualización simultánea de categorías activas
y archivadas, con indicadores generales,
búsqueda, filtros y acciones administrativas.

### Formulario de categoría

![Formulario de categoría](docs/capturas/32-categorias-formulario-v040.png)

Formulario de creación con nombre obligatorio,
descripción opcional, contadores de caracteres
y advertencia sobre el estado inicial.

### Adaptación móvil

<p align="center">
  <img src="docs/capturas/33-movil-categorias-v040.png" alt="Gestión de categorías móvil" width="45%">
</p>

La interfaz reorganiza sus indicadores y
controles administrativos para pantallas pequeñas.

La validación se realizó mediante emulación
responsive en el navegador.

No constituye una prueba en un dispositivo físico.

### Pruebas automatizadas

![Pruebas automatizadas v0.4.0](docs/capturas/34-pruebas-v040.png)

Regresión final documentada:

- 217 pruebas detectadas.
- 213 pruebas unitarias aprobadas.
- 4 integraciones omitidas intencionalmente.
- 0 pruebas fallidas.
- 0 pruebas canceladas.

Las cuatro integraciones se aprobaron
en ejecuciones separadas.

Resultado acumulado: **217/217 pruebas aprobadas**.

</details>

---

## 📜 Novedades de la v0.3.0 — Registro histórico

### HU-005 — Gestión de ediciones

Cada torneo puede contener múltiples ediciones independientes,
incluso del mismo año y simultáneamente en curso.

Funcionalidades incorporadas:

- Creación, consulta, listado, edición y eliminación de ediciones.
- Nombre libre, con el año integrado en el nombre si corresponde.
- Nombre obligatorio de hasta 100 caracteres, único dentro del torneo.
- Descripción opcional de hasta 500 caracteres.
- Fechas de inicio y finalización opcionales, editables y eliminables.
- Validación de fechas reales y coherencia cronológica.
- Búsqueda por nombre y descripción.
- Filtros por estado e indicadores dinámicos.
- Acceso mediante GESTIONAR EDICIONES desde TORNEOS.
- Indicadores de ediciones totales y en curso en TORNEOS.
- Independencia de registros entre torneos.
- Persistencia en MySQL y protección mediante autenticación.
- Confirmación de cambios de estado y eliminación definitiva.

### Ciclo de vida deportivo

| Estado | Significado | Transición permitida |
|---|---|---|
| PLANIFICADA | Estado inicial | INICIAR → EN_CURSO |
| EN_CURSO | Edición iniciada | FINALIZAR → FINALIZADA |
| FINALIZADA | Edición cerrada | REABRIR → EN_CURSO |

Las fechas son informativas y no producen cambios automáticos
de estado. Repetir el estado vigente no modifica el registro.

Los torneos archivados permiten consultar, editar, finalizar
y eliminar sus ediciones sin dependencias, pero no crear,
iniciar ni reabrir ediciones hasta su reactivación.

La migración 003 incorpora una clave foránea restrictiva:
no se puede eliminar un torneo con ediciones asociadas.

### Interfaz de ediciones

Se conserva el Sistema de Diseño v1.0, con colorimetría azul
para PLANIFICADA, verde para EN_CURSO y gris para FINALIZADA.

La pantalla incorpora indicadores generales, búsqueda, filtros,
formularios y tarjetas adaptables a pantallas pequeñas.

No se agrega una opción al menú lateral: se accede mediante
la ruta privada `/torneos/:torneoId/ediciones`.

<details>
<summary>📸 Ver las doce capturas históricas de v0.3.0</summary>

### Panel principal

![Panel principal v0.3.0](docs/capturas/18-dashboard-v030.png)

El Dashboard muestra la versión 0.3.0 y la disponibilidad
del frontend, backend y base de datos.

### Torneos — Estado vacío

![Torneos — Estado vacío v0.3.0](docs/capturas/19-torneos-vacio-v030.png)

La interfaz refleja la ausencia de torneos registrados
y permite crear una competición.

### Torneos — Indicadores de ediciones

![Torneos — Indicadores de ediciones v0.3.0](docs/capturas/20-indicadores-ediciones-v030.png)

Cada tarjeta incorpora los indicadores de ediciones
totales y en curso, junto con el acceso a su gestión.

### Ediciones — Estado vacío

![Ediciones — Estado vacío v0.3.0](docs/capturas/21-ediciones-vacio-v030.png)

La pantalla identifica el torneo seleccionado e incluye
cuatro indicadores, buscador y filtros por estado.

### Formulario de creación

![Formulario de creación v0.3.0](docs/capturas/22-ediciones-creacion-v030.png)

El nombre es obligatorio; la descripción y ambas fechas
son opcionales. El estado se administra manualmente.

### Edición planificada

![Edición planificada v0.3.0](docs/capturas/23-edicion-planificada-v030.png)

Estado inicial PLANIFICADA, identificado en azul,
con la acción INICIAR disponible.

### Edición en curso

![Edición en curso v0.3.0](docs/capturas/24-edicion-en-curso-v030.png)

Estado EN CURSO, identificado en verde,
con la acción FINALIZAR disponible.

### Edición finalizada

![Edición finalizada v0.3.0](docs/capturas/25-edicion-finalizada-v030.png)

Estado FINALIZADA, identificado en gris,
con la acción REABRIR disponible.

### Ediciones simultáneas

![Ediciones simultáneas v0.3.0](docs/capturas/26-ediciones-simultaneas-v030.png)

Dos ediciones del mismo torneo se encuentran
en curso simultáneamente.

### Restricciones de torneo archivado

![Restricciones de torneo archivado v0.3.0](docs/capturas/27-ediciones-torneo-archivado-v030.png)

El archivado conserva las ediciones existentes.
No se permite crear, iniciar ni reabrir ediciones.

### Adaptación móvil

<p align="center">
  <img src="docs/capturas/28-movil-ediciones-v030.png" alt="Adaptación móvil v0.3.0" width="45%">
</p>

Simulación de 390 × 844 píxeles mediante el navegador.
No constituye una prueba en un dispositivo físico.

### Pruebas automatizadas

![Pruebas automatizadas v0.3.0](docs/capturas/29-pruebas-v030.png)

105 pruebas detectadas, 102 aprobadas,
3 integraciones omitidas intencionalmente y 0 fallos.

Las tres integraciones se aprobaron por separado.

Resultado acumulado: 105/105.

</details>

---

## 📜 Novedades de la v0.2.0 — Registro histórico

### HU-004 — Gestión integral de torneos

Primera implementación de un módulo deportivo
funcional en ALTO-SISTEMA.

Funcionalidades incorporadas:

- Creación de torneos.
- Consulta individual.
- Listado general.
- Edición de nombre y descripción.
- Validación de campos obligatorios.
- Prevención de nombres duplicados.
- Búsqueda por nombre y descripción.
- Filtrado por estado.
- Archivado reversible.
- Reactivación.
- Eliminación definitiva con confirmación.
- Cancelación de eliminación.
- Reutilización de nombres eliminados.
- Indicadores administrativos dinámicos.
- Registro de fechas de creación y actualización.
- Persistencia en MySQL.
- Protección mediante autenticación.

El módulo permite administrar múltiples
torneos independientes.

### Operaciones administrativas

| Operación | Comportamiento |
|---|---|
| CREAR | Registra una nueva competición |
| EDITAR | Modifica sus datos básicos |
| ARCHIVAR | Desactiva el torneo conservando sus datos |
| REACTIVAR | Recupera un torneo archivado |
| ELIMINAR | Borra definitivamente el registro |

La eliminación está disponible para torneos
activos y archivados, siempre que no tengan
entidades dependientes.

Requiere confirmación expresa y no puede
deshacerse desde la aplicación.

Desde v0.3.0, las ediciones asociadas impiden
efectivamente la eliminación de su torneo
mediante una restricción de clave foránea.

### Sistema de Diseño v1.0

Se incorpora una identidad visual compartida
por toda la aplicación.

Características:

- Identidad institucional oscura.
- Azul eléctrico como color principal.
- Tipografía Barlow Condensed.
- Tipografía Inter.
- Iconografía Lucide React.
- Design Tokens centralizados.
- Componentes CSS reutilizables.
- Formularios y botones uniformes.
- Estados visuales semánticos.
- Diseño responsive.
- Indicadores de foco.
- Mecanismos de accesibilidad.
- Compatibilidad con movimiento reducido.

La identidad institucional es independiente
de las identidades visuales de las competiciones,
implementadas desde v0.5.0, y de las futuras
publicaciones deportivas.

<details>
<summary>📸 Ver las once capturas históricas de v0.2.0</summary>

### Panel principal

![Dashboard v0.2.0](docs/capturas/07-dashboard-v020.png)

El Dashboard centraliza los accesos rápidos,
los indicadores administrativos y el estado
de disponibilidad del sistema.

### Acceso privado

<p align="center">
  <img src="docs/capturas/08-login-v020.png" alt="Acceso privado v0.2.0" width="55%">
</p>

Pantalla de autenticación adaptada al
Sistema de Diseño v1.0.

### Gestión de torneos — Estado vacío

![Torneos sin registros](docs/capturas/09-torneos-vacio-v020.png)

El módulo permite comenzar desde una base
sin competiciones registradas.

### Gestión de torneos — Listado

![Listado de torneos](docs/capturas/10-torneos-listado-v020.png)

Visualización simultánea de torneos activos
y archivados, con indicadores dinámicos,
búsqueda, filtros y acciones administrativas.

### Creación de torneos

![Formulario de creación](docs/capturas/11-torneos-creacion-v020.png)

Formulario con validaciones, identificación
de campos obligatorios y contadores de caracteres.

### Edición de torneos

![Formulario de edición](docs/capturas/12-torneos-edicion-v020.png)

Modificación de los datos administrativos
de una competición existente.

### Eliminación definitiva

![Confirmación de eliminación](docs/capturas/13-torneos-eliminacion-v020.png)

La eliminación requiere confirmación explícita
y advierte sobre la irreversibilidad de la operación.

### Adaptación móvil

<p align="center">
  <img src="docs/capturas/14-movil-dashboard-v020.png" alt="Dashboard móvil" width="32%">
  <img src="docs/capturas/15-movil-menu-v020.png" alt="Menú lateral móvil" width="32%">
  <img src="docs/capturas/16-movil-torneos-v020.png" alt="Gestión de torneos móvil" width="32%">
</p>

Simulación responsive de 400 × 645 píxeles
realizada mediante las herramientas del navegador.

### Pruebas automatizadas

![Pruebas automatizadas v0.2.0](docs/capturas/17-pruebas-v020.png)

43 pruebas unitarias aprobadas con cero fallos.

Las dos integraciones se aprobaron por separado.

Resultado acumulado: 45/45.

</details>

<details>
<summary>📸 Ver las seis capturas históricas de v0.1.3</summary>

### Panel principal

![Panel principal v0.1.3](docs/capturas/01-panel-principal.png)

### Acceso privado

![Acceso privado v0.1.3](docs/capturas/02-acceso-privado.png)

### Adaptación móvil

<p align="center">
  <img src="docs/capturas/03-movil-panel.png" alt="Panel móvil v0.1.3" width="45%">
  <img src="docs/capturas/04-movil-menu.png" alt="Menú móvil v0.1.3" width="45%">
</p>

### Arquitectura

![Arquitectura v0.1.3](docs/capturas/05-arquitectura.png)

### Pruebas automatizadas

![Pruebas v0.1.3](docs/capturas/06-pruebas.png)

</details>

---

## 🎯 Objetivos del proyecto

- Administrar múltiples competiciones.
- Organizar ediciones y categorías.
- Personalizar la identidad visual de las competiciones.
- Establecer un contexto deportivo global, persistente y validado.
- Gestionar equipos e inscripciones.
- Organizar zonas de competición por categoría.
- Digitalizar listas de buena fe.
- Registrar acontecimientos deportivos.
- Gestionar jornadas y resultados.
- Automatizar tablas de posiciones.
- Calcular estadísticas deportivas.
- Gestionar copas y fases eliminatorias.
- Administrar sanciones disciplinarias.
- Exportar publicaciones deportivas en PNG.
- Facilitar la operación desde celulares.
- Conservar el historial de las competiciones.

---

## 💻 Stack tecnológico

| Tecnología | Utilización |
|---|---|
| React | Interfaces de usuario |
| Vite | Desarrollo y compilación |
| JavaScript | Lógica de aplicación |
| CSS | Sistema visual |
| Node.js | Entorno de ejecución backend |
| Express | API REST |
| MySQL | Persistencia relacional |
| mysql2 | Comunicación con MySQL |
| bcryptjs | Protección de contraseñas |
| express-session | Gestión de sesiones |
| express-mysql-session | Persistencia de sesiones |
| express-rate-limit | Limitación de solicitudes |
| React Router | Navegación mediante Data Router |
| Sharp | Validación y decodificación de logotipos |
| Lucide React | Iconografía |
| Fontsource | Tipografías locales |
| ESLint | Análisis estático |
| Node.js Test Runner | Pruebas automatizadas |
| read-excel-file | Lectura de plantillas XLSX en el navegador |
| write-excel-file | Generación de plantillas XLSX en el navegador |
| Git | Control de versiones |

---

## 🏗️ Arquitectura

ALTO-SISTEMA utiliza una arquitectura
monolítica modular.

El frontend consume servicios REST del backend.

Las responsabilidades se distribuyen en capas
para separar la presentación, las reglas de
negocio y el acceso a los datos.

```mermaid
flowchart TD
    U[Administrador]
    F[Frontend React]
    SD[Sistema de Diseño]
    A[API REST Express]
    M[Middlewares]
    C[Controllers]
    S[Services]
    R[Repositories]
    D[(MySQL)]

    U --> F
    SD --> F
    F --> A
    A --> M
    M --> C
    C --> S
    S --> R
    R --> D
```

### Arquitectura multitorneo implementada

```mermaid
erDiagram
    TORNEOS ||--o{ EDICIONES : contiene
    EDICIONES ||--o{ CATEGORIAS : contiene
    CATEGORIAS ||--o{ INSCRIPCIONES_EQUIPOS : registra
    EQUIPOS ||--o{ INSCRIPCIONES_EQUIPOS : participa
    CATEGORIAS ||--o{ ZONAS : organiza
    INSCRIPCIONES_EQUIPOS ||--o| ASIGNACIONES_ZONAS : posee
    ZONAS ||--o{ ASIGNACIONES_ZONAS : agrupa

    TORNEOS {
        int id PK
        varchar nombre UK
        varchar descripcion
        enum estado
        timestamp fecha_creacion
        timestamp fecha_actualizacion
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

    CATEGORIAS {
        int id PK
        int edicion_id FK
        varchar nombre
        varchar descripcion
        enum estado
        timestamp fecha_creacion
        timestamp fecha_actualizacion
    }

    EQUIPOS {
        int id PK
        varchar nombre UK
        enum estado
        timestamp fecha_creacion
        timestamp fecha_actualizacion
    }

    INSCRIPCIONES_EQUIPOS {
        int id PK
        int equipo_id FK
        int categoria_id FK
        enum estado
        timestamp fecha_creacion
        timestamp fecha_actualizacion
    }

    ZONAS {
        int id PK
        int categoria_id FK
        varchar nombre
        timestamp fecha_creacion
        timestamp fecha_actualizacion
    }

    ASIGNACIONES_ZONAS {
        int equipo_id PK, FK
        int categoria_id PK, FK
        int zona_id FK
        timestamp fecha_creacion
        timestamp fecha_actualizacion
    }
```

La unicidad de ediciones se establece mediante
la combinación de torneo y nombre.

La unicidad de categorías se establece mediante
la combinación de edición y nombre.

Las relaciones utilizan restricciones referenciales
para evitar eliminaciones accidentales de contextos
con información dependiente.

La unicidad del catálogo de equipos es global. Las inscripciones
utilizan una clave única compuesta por `equipo_id` y `categoria_id`.
Esta relación permite reutilizar un equipo en varias categorías,
conservando una única identidad permanente.

La zona pertenece a una categoría. La asignación referencia
la inscripción mediante `(equipo_id, categoria_id)` y la zona
mediante `(zona_id, categoria_id)`. El diagrama representa
ambas relaciones compuestas; la categoría no se puede cruzar
entre zonas e inscripciones.

### Persistencia de identidad visual

```mermaid
erDiagram
    TORNEOS ||--o| IDENTIDAD_VISUAL_TORNEOS : personaliza
    EDICIONES ||--o| IDENTIDAD_VISUAL_EDICIONES : personaliza
    CATEGORIAS ||--o| IDENTIDAD_VISUAL_CATEGORIAS : personaliza
```

Cada entidad puede disponer de una fila de personalización.
Las claves primarias son también claves foráneas al nivel
correspondiente. Los valores nulos representan ausencia de
personalización y permiten resolver la herencia por propiedad.

La eliminación de una entidad elimina su identidad visual
mediante `ON DELETE CASCADE`. Las restricciones deportivas
entre torneos, ediciones y categorías siguen siendo restrictivas.
La resolución se realiza en el backend mediante transacciones
y bloqueos de contexto, sin duplicar valores heredados.

### Arquitectura del contexto deportivo

```mermaid
flowchart TD
    U[Administrador]
    F[Selector global]
    A[API de contexto]
    S[Servicio de contexto]
    R[Repositorio de contexto]
    D[(Entidades deportivas)]
    P[(Sesión persistente en MySQL)]

    U --> F
    F --> A
    A --> S
    S --> R
    R --> D
    S --> P
```

El contexto deportivo constituye un estado de trabajo
asociado a la sesión autenticada.

Su resolución utiliza las entidades deportivas
existentes y verifica la coherencia de las relaciones
entre torneos, ediciones y categorías.

No constituye una nueva entidad deportiva ni requiere
una tabla adicional en la base de datos.

La persistencia utiliza la infraestructura
de sesiones implementada previamente.

La validación del contexto permanece centralizada
en el backend, independientemente de las restricciones
aplicadas por la interfaz.

El control de concurrencia fue verificado
en una única instancia del backend.

### Arquitectura de equipos e inscripciones

Los servicios de catálogo e inscripciones se mantienen separados.
La categoría determina la edición y el torneo de cada inscripción;
no se duplican estos identificadores en la tabla de participación.

Las escrituras de inscripciones verifican el contexto jerárquico y
su estado administrativo, el equipo y la inscripción correspondiente.
Los bloqueos se coordinan en el orden torneo, edición, categoría,
equipos (por identificador) e inscripción cuando corresponde.

La protección de integridad combina reglas de servicio,
transacciones y restricciones de MySQL.

### Arquitectura de zonas y asignaciones

El backend separa la administración de zonas de la distribución
de equipos. Ambos recursos comparten la ruta contextual de zonas.
Las rutas estáticas de distribución preceden a las rutas
parametrizadas de consulta de zona.

Las escrituras coordinan los bloqueos de torneo, edición,
categoría, equipos, inscripciones, zonas y asignaciones cuando
corresponde, ordenando los identificadores dentro de cada grupo.
Las restricciones de unicidad y claves foráneas complementan
las reglas de servicio.

El frontend utiliza `GestionZonas.jsx` como integrador de la
pestaña, con servicios separados y una consulta de distribución
completa. Reutiliza la protección de cambios del contexto deportivo.

### Arquitectura de jornadas y fixture

Los recursos jornadas, partidos e importación se separan en servicios
y controladores. Jornadas y partidos cuentan con repositorios propios;
la importación reutiliza los servicios y la transacción del fixture.
Las participaciones se almacenan separadas de la entidad partido, con
una clave única por categoría, jornada y equipo. Las claves compuestas
impiden referencias cruzadas entre categorías o jornadas.

Las escrituras bloquean el contexto y los registros involucrados y
validan nuevamente las dependencias. La confirmación de Excel y sus
altas se ejecutan de forma atómica. La interfaz se integra mediante
`GestionFixture.jsx`, reutilizando la protección de contexto de HU-008.


### Principios arquitectónicos

- Separación de responsabilidades.
- Organización modular.
- Configuración centralizada.
- Reglas de negocio independientes.
- Consultas parametrizadas.
- Migraciones versionadas.
- Validaciones del lado del servidor.
- Transacciones para operaciones deportivas.
- Reutilización de componentes.
- Verificación automatizada.
- Documentación permanente.

---

## 📁 Estructura del proyecto

```text
ALTO-SISTEMA/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   │   └── logo.validator.js
│   │   ├── create-admin.js
│   │   ├── migrate.js
│   │   └── server.js
│   ├── tests/
│   ├── package.json
│   └── package-lock.json
│
├── database/
│   └── migrations/
│       ├── 001_usuarios.sql
│       ├── 002_torneos.sql
│       ├── 003_ediciones.sql
│       ├── 004_categorias.sql
│       ├── 005_identidad_visual.sql
│       ├── 006_equipos.sql
│       ├── 007_zonas.sql
│       └── 008_fixture.sql
│
├── docs/
│   ├── capturas/
│   ├── ARQUITECTURA.md
│   ├── DESARROLLO.md
│   ├── MANTENIMIENTO.md
│   ├── MODELO_MULTITORNEO.md
│   └── SISTEMA_DE_DISENO.md
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── SelectorColor.jsx
│   │   │   ├── GestorLogo.jsx
│   │   │   ├── VistaPreviaIdentidad.jsx
│   │   │   ├── CatalogoEquipos.jsx
│   │   │   ├── InscripcionesEquipos.jsx
│   │   │   ├── EquiposIndicadores.jsx
│   │   │   ├── EquiposListado.jsx
│   │   │   ├── EquipoFormulario.jsx
│   │   │   ├── EquipoConfirmacion.jsx
│   │   │   ├── InscripcionSelector.jsx
│   │   │   ├── GestionZonas.jsx
│   │   │   ├── ZonasIndicadores.jsx
│   │   │   ├── ZonaFormulario.jsx
│   │   │   ├── ZonaSelectorEquipos.jsx
│   │   │   ├── ZonaConfirmacion.jsx
│   │   │   ├── ZonasListado.jsx
│   │   │   ├── GestionFixture.jsx
│   │   │   ├── JornadaFormulario.jsx
│   │   │   ├── JornadasListado.jsx
│   │   │   ├── FixtureConfirmacion.jsx
│   │   │   ├── PartidoFormulario.jsx
│   │   │   ├── PartidosListado.jsx
│   │   │   ├── FixtureImportacion.jsx
│   │   │   └── ...
│   │   ├── config/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   ├── Torneos.jsx
│   │   │   ├── Torneos.css
│   │   │   ├── Ediciones.jsx
│   │   │   ├── Ediciones.css
│   │   │   ├── Categorias.jsx
│   │   │   ├── Categorias.css
│   │   │   ├── IdentidadVisual.jsx
│   │   │   ├── IdentidadVisual.css
│   │   │   ├── Equipos.jsx
│   │   │   ├── Equipos.css
│   │   │   ├── Partidos.jsx
│   │   │   ├── Partidos.css
│   │   │   └── ...
│   │   ├── services/
│   │   │   ├── equipo.service.js
│   │   │   ├── inscripcion.service.js
│   │   │   ├── zona.service.js
│   │   │   ├── asignacionZona.service.js
│   │   │   ├── jornada.service.js
│   │   │   ├── partido.service.js
│   │   │   ├── importacionFixture.service.js
│   │   │   └── ...
│   │   ├── styles/
│   │   │   ├── tokens.css
│   │   │   ├── typography.css
│   │   │   └── components.css
│   │   ├── utils/
│   │   │   └── fixtureExcel.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── tests/
│   │   └── fixtureExcel.test.js
│   ├── package.json
│   └── package-lock.json
│
├── .gitignore
└── README.md
```

La estructura representa los principales
componentes del proyecto.

---

## ✅ Funcionalidades implementadas

### Infraestructura

- Integración de frontend, backend y MySQL.
- API REST.
- Verificación de disponibilidad.
- Configuración centralizada.
- Control de versiones.

### Autenticación y seguridad

- Inicio de sesión privado.
- Administrador autenticado.
- Contraseñas protegidas mediante bcrypt.
- Sesiones persistentes en MySQL.
- Cookies HttpOnly y SameSite.
- Protección de recursos privados.
- Limitación de intentos de autenticación.
- Validación del origen de solicitudes.
- Credenciales excluidas del repositorio.

### Interfaz administrativa

- Dashboard.
- Menú lateral.
- Navegación responsive.
- Accesos rápidos.
- Sistema de Diseño v1.0.
- Indicadores de infraestructura.
- Contador real de torneos activos.

### Gestión deportiva

- Gestión integral de torneos.
- Creación, consulta y edición.
- Archivado y reactivación.
- Eliminación definitiva.
- Búsqueda y filtros.
- Indicadores administrativos.
- Gestión integral de ediciones por torneo.
- Fechas opcionales y editables.
- Estados deportivos manuales y reapertura.
- Ediciones simultáneas.
- Indicadores de ediciones por torneo.
- Gestión integral de categorías por edición.
- Categorías independientes y configurables.
- Unicidad de nombres dentro de cada contexto.
- Archivado y reactivación de categorías.
- Indicadores de categorías por edición.
- Restricciones según el contexto administrativo.
- Protección referencial entre torneos, ediciones y categorías.

### Identidad visual de competiciones

- Personalización opcional por torneo, edición y categoría.
- Herencia dinámica e independiente de colores y logotipos.
- Selector cromático avanzado y contraste orientativo.
- Previsualización, persistencia y restablecimiento.
- Protección de modificaciones no guardadas.
- Adaptación responsive del editor.

### Selección del contexto deportivo

- Selector global integrado en la interfaz administrativa.
- Selección jerárquica de torneo, edición y categoría.
- Contextos parciales y completos.
- Aplicación inmediata de cambios.
- Consulta de contextos históricos.
- Persistencia mediante sesión autenticada.
- Recuperación del contexto al recargar el navegador.
- Limpieza del contexto al cerrar sesión.
- Validación de identificadores y relaciones jerárquicas.
- Sincronización e invalidación de selecciones.
- Control de concurrencia.
- Independencia de la administración institucional.
- Presentación diferenciada para escritorio y dispositivos móviles.

### Equipos e inscripciones

- Catálogo global permanente e independiente del contexto.
- Nombres normalizados, únicos y buscables sin distinción de acentos.
- Creación, edición, archivo, reactivación y eliminación protegida.
- Inscripciones por categoría, individuales y múltiples.
- Creación rápida de equipos desde la inscripción.
- Retiro, reincorporación y consulta histórica de solo lectura.
- Indicadores independientes de filtros y búsqueda.
- Integridad referencial, transacciones y protección de cambios.
- Interfaz compacta y adaptable al ancho disponible.

### Zonas y distribución deportiva

- Administración de zonas independientes por categoría.
- Asignación individual y múltiple, traslado y desasignación.
- Conservación de asignaciones de equipos retirados.
- Protección referencial de zonas e inscripciones.
- Indicadores de distribución y búsqueda local.
- Consulta histórica de solo lectura.
- Interfaz adaptable y protección de operaciones pendientes.

### Persistencia

- Pool de conexiones.
- Migraciones SQL.
- Historial de migraciones.
- Verificación mediante checksums.
- Verificación estructural.
- Control de ejecución concurrente.
- Consultas parametrizadas.
- Transacciones y bloqueos de contexto.
- Procedimientos de respaldo y restauración.

### Calidad

- Pruebas unitarias.
- Pruebas de integración.
- Entorno aislado de pruebas.
- Regresión funcional.
- ESLint.
- Compilación de producción.
- Documentación técnica.

---

## 📋 Estado de los módulos

| Módulo | Estado |
|---|---|
| Inicio | Implementado; incluye acceso al contexto deportivo global |
| Torneos | Implementado y verificado; incluye ediciones, categorías e identidad visual |
| Equipos | Implementado y verificado; catálogo global, inscripciones y zonas |
| Listas de buena fe | Pendiente |
| Partidos | FIXTURE implementado y verificado; PROGRAMACIÓN y RESULTADOS pendientes |
| Posiciones | Pendiente |
| Goleadores | Pendiente |
| Valla menos vencida | Pendiente |
| Playoffs | Pendiente |
| Disciplina | Pendiente |
| Publicaciones | Pendiente |
| Historial | Pendiente |
| Configuración | Pendiente |

La navegación de los trece módulos se
encuentra disponible.

Los módulos pendientes presentan una
pantalla provisional identificada.

Ediciones y categorías son niveles internos
del módulo TORNEOS. La identidad visual es una
funcionalidad contextual de los tres niveles.

No constituyen módulos independientes
del menú lateral.

El selector global del contexto deportivo se encuentra
disponible transversalmente en la interfaz autenticada.

No constituye un módulo independiente del menú lateral.

Los futuros módulos deportivos utilizarán esta
infraestructura contextual según sus propias
reglas y requisitos de funcionamiento.

---

## 🗄️ Migraciones de base de datos

| Versión | Archivo | Responsabilidad |
|---|---|---|
| 001 | `001_usuarios.sql` | Usuarios administrativos |
| 002 | `002_torneos.sql` | Registro de competiciones |
| 003 | `003_ediciones.sql` | Ediciones, estados, fechas y relación restrictiva con torneos |
| 004 | `004_categorias.sql` | Categorías, estados administrativos y relación restrictiva con ediciones |
| 005 | `005_identidad_visual.sql` | Personalización cromática y logotipos por nivel |
| 006 | `006_equipos.sql` | Catálogo global, inscripciones y restricciones referenciales |
| 007 | `007_zonas.sql` | Zonas y asignaciones por categoría, unicidad y restricciones referenciales |
| 008 | `008_fixture.sql` | Jornadas, partidos y participaciones por categoría |

### Estado de las migraciones — v0.9.0

| Base de datos | Resultado |
|---|---|
| `alto_sistema` | 8 registradas, 0 pendientes (verificación final) |
| `altosistemahu004test` | 8 aplicadas |
| `altosistemahu011clean` (temporal) | Instalación limpia e idempotencia verificadas; limpieza informada |

Respaldo previo: `alto_sistema_v080_pre_HU011.sql` (19.584 bytes).
La restauración efectiva del respaldo sigue pendiente.
La migración 008 se aplica también sobre las bases existentes.
No deben modificarse migraciones previamente aplicadas.

### Estado de las migraciones — v0.8.0 (Registro histórico)

| Base de datos | Migraciones aplicadas |
|---|---:|
| Base principal `alto_sistema` | 7/7 |
| Base aislada `altosistemahu004test` | 7/7 |
| Base temporal de instalación limpia `altosistemahu010clean` | 7/7 |

La migración 007 se aplicó en ambas instalaciones existentes.
La reejecución en la base aislada informó siete migraciones
registradas y ninguna pendiente. La instalación limpia aplicó
las siete migraciones, incluidas las verificaciones estructurales
de zonas y asignaciones.

Se confirmó mediante `SHOW DATABASES` que la base temporal
ya no existe. No se dispone de la salida de revocación de
sus permisos; debe confirmarse en el cierre técnico.

Se realizó un respaldo previo a HU-010 de la base principal
(`alto_sistema_v070_pre_HU010.sql`); su restauración efectiva
no se ha comprobado.

Las migraciones aplicadas deberán conservarse sin modificaciones
posteriores. HU-008 no introdujo migraciones, HU-009 agregó
la 006 y HU-010 agrega la 007.

### Tabla de categorías

| Campo | Tipo | Restricción |
|---|---|---|
| id | INT | Clave primaria autoincremental |
| edicion_id | INT | Clave foránea obligatoria |
| nombre | VARCHAR(100) | Obligatorio |
| descripcion | VARCHAR(500) | Opcional |
| estado | ENUM | ACTIVA o ARCHIVADA |
| fecha_creacion | TIMESTAMP | Registro automático |
| fecha_actualizacion | TIMESTAMP | Actualización automática |

Restricciones:

- `uq_categorias_edicion_nombre`.
- `idx_categorias_edicion_estado`.
- `fk_categorias_edicion`.

La unicidad combina `edicion_id` y `nombre`.

La clave foránea utiliza `ON DELETE RESTRICT`
y `ON UPDATE RESTRICT`.

Motor de almacenamiento: InnoDB.

Codificación: utf8mb4.

Intercalación: utf8mb4_unicode_ci.

---

## 🗄️ Tablas de identidad visual

- `identidad_visual_torneos` — PK/FK `torneo_id`.
- `identidad_visual_ediciones` — PK/FK `edicion_id`.
- `identidad_visual_categorias` — PK/FK `categoria_id`.

| Campo común | Tipo | Restricción |
|---|---|---|
| Cinco campos `color_*` | CHAR(7) | Nulos o HEX válidos, validados por servicio |
| `logo_datos` | MEDIUMBLOB | Nulo o binario de hasta 2 MiB |
| `logo_mime` | VARCHAR(50) | Nulo o MIME admitido |
| `fecha_creacion` | TIMESTAMP | Registro automático |
| `fecha_actualizacion` | TIMESTAMP | Actualización automática |

Una restricción CHECK exige que los datos y MIME del logo
sean ambos nulos o ambos válidos dentro del límite establecido.
Las tablas utilizan InnoDB y `utf8mb4_unicode_ci`.
Las claves foráneas utilizan `ON DELETE CASCADE` y
`ON UPDATE RESTRICT`.

---

## 🗄️ Tablas de equipos e inscripciones

### `equipos`

| Campo | Tipo | Restricción |
|---|---|---|
| id | INT | Clave primaria autoincremental |
| nombre | VARCHAR(100) | Obligatorio, único globalmente |
| estado | ENUM | ACTIVO o ARCHIVADO; inicial ACTIVO |
| fecha_creacion | TIMESTAMP | Registro automático |
| fecha_actualizacion | TIMESTAMP | Actualización automática |

### `inscripciones_equipos`

| Campo | Tipo | Restricción |
|---|---|---|
| id | INT | Clave primaria autoincremental |
| equipo_id | INT | FK obligatoria a equipos |
| categoria_id | INT | FK obligatoria a categorías |
| estado | ENUM | INSCRIPTO o RETIRADO; inicial INSCRIPTO |
| fecha_creacion | TIMESTAMP | Registro automático |
| fecha_actualizacion | TIMESTAMP | Actualización automática |

La restricción única combina `equipo_id` y `categoria_id`.
Existe un índice por categoría y estado para las consultas deportivas.
Las claves foráneas utilizan `ON DELETE RESTRICT` y
`ON UPDATE RESTRICT`. Las tablas utilizan InnoDB y
`utf8mb4_unicode_ci`.

La eliminación de un equipo o categoría con inscripciones asociadas
queda impedida por la integridad referencial.

---

## 🗄️ Tablas de zonas y asignaciones

### `zonas`

| Campo | Tipo | Restricción |
|---|---|---|
| id | INT | Clave primaria autoincremental |
| categoria_id | INT | FK obligatoria a categorías |
| nombre | VARCHAR(100) | Obligatorio, único por categoría |
| fecha_creacion | TIMESTAMP | Registro automático |
| fecha_actualizacion | TIMESTAMP | Actualización automática |

Claves únicas: `(categoria_id, nombre)` e `(id, categoria_id)`.

### `asignaciones_zonas`

| Campo | Tipo | Restricción |
|---|---|---|
| equipo_id | INT | Parte de PK y FK a inscripción |
| categoria_id | INT | Parte de PK y de ambas FK compuestas |
| zona_id | INT | FK compuesta a zona |
| fecha_creacion | TIMESTAMP | Registro automático |
| fecha_actualizacion | TIMESTAMP | Actualización automática |

La PK `(equipo_id, categoria_id)` impide asignaciones múltiples
de una inscripción. La FK de esa misma combinación referencia
`inscripciones_equipos(equipo_id, categoria_id)`; la otra FK
referencia `zonas(id, categoria_id)` mediante `(zona_id, categoria_id)`.
Existen índices por `(zona_id, categoria_id)` y por `categoria_id`.

Las tablas utilizan InnoDB y `utf8mb4_unicode_ci`. Las claves
foráneas utilizan `ON DELETE RESTRICT` y `ON UPDATE RESTRICT`.
El estado de participación y la habilitación de escrituras
se validan en el servicio.

---

## 🗄️ Tablas del fixture

| Tabla | Responsabilidad y restricciones |
|---|---|
| `jornadas` | `id`, `categoria_id`, `numero`, timestamps; número positivo y único por categoría |
| `partidos` | `id`, `categoria_id`, `jornada_id`, `estado`, timestamps; FK compuesta a jornada de la misma categoría |
| `participaciones_partidos` | `partido_id`, `categoria_id`, `jornada_id`, `equipo_id`, `zona_id`, `condicion`, timestamps; PK partido y condición; UNIQUE categoría, jornada y equipo |

Las tres tablas utilizan InnoDB y `utf8mb4_unicode_ci`.
Las participaciones referencian partido, inscripción y zona mediante
claves compuestas restrictivas. El servicio garantiza dos participantes
por partido en una transacción; esa cardinalidad no se impone únicamente
mediante el esquema SQL. La condición es LOCAL o VISITANTE.


## 🔌 API REST — Torneos

Todos los endpoints deportivos requieren
una sesión autenticada.

| Método | Endpoint | Operación |
|---|---|---|
| GET | `/api/torneos` | Listar torneos |
| GET | `/api/torneos/:id` | Consultar torneo |
| POST | `/api/torneos` | Crear torneo |
| PUT | `/api/torneos/:id` | Actualizar datos |
| PATCH | `/api/torneos/:id/estado` | Cambiar estado |
| DELETE | `/api/torneos/:id` | Eliminar torneo |

### Filtros disponibles

- `busqueda`
- `estado`

### Estados administrativos

- `ACTIVO`
- `ARCHIVADO`

### Validaciones

- Nombre obligatorio.
- Nombre de hasta 100 caracteres.
- Descripción opcional.
- Descripción de hasta 500 caracteres.
- Nombre único.
- Normalización de espacios.
- Validación de identificadores.
- Validación de estados.
- Conservación del nombre de torneos archivados.
- Liberación del nombre de torneos eliminados.

### Eliminación definitiva

| Código HTTP | Resultado |
|---|---|
| 200 | Torneo eliminado correctamente |
| 400 | Identificador inválido |
| 401 | Autenticación requerida |
| 403 | Solicitud no permitida |
| 404 | Torneo inexistente |
| 409 | Eliminación impedida por dependencias |
| 500 | Error interno inesperado |

La eliminación utiliza consultas parametrizadas
y requiere un identificador válido.

La protección contra dependencias contempla
los errores generados por restricciones
de claves foráneas.

La restricción entre torneos y ediciones
fue comprobada en HU-005.

---

## 🔌 API REST — Ediciones

Todas las operaciones requieren autenticación y se limitan
al torneo identificado por `:torneoId`.

| Método | Endpoint | Operación |
|---|---|---|
| GET | `/api/torneos/:torneoId/ediciones` | Listar ediciones e indicadores |
| GET | `/api/torneos/:torneoId/ediciones/:edicionId` | Consultar edición |
| POST | `/api/torneos/:torneoId/ediciones` | Crear edición |
| PUT | `/api/torneos/:torneoId/ediciones/:edicionId` | Actualizar datos |
| PATCH | `/api/torneos/:torneoId/ediciones/:edicionId/estado` | Cambiar estado |
| DELETE | `/api/torneos/:torneoId/ediciones/:edicionId` | Eliminar edición |

Filtros disponibles: `busqueda` y `estado`.

El listado devuelve el torneo, las ediciones, el total de
resultados y los indicadores generales (`total`, `planificadas`,
`en_curso`, `finalizadas`).

Los indicadores no dependen del filtro.

Los campos editables son `nombre`, `descripcion`,
`fecha_inicio` y `fecha_finalizacion`.

Las fechas utilizan el formato `YYYY-MM-DD`
o `null` cuando no se informan.

La edición no puede cambiar de torneo
mediante una actualización.

Desde HU-006, una edición con categorías
asociadas no puede eliminarse.

| Código HTTP | Resultado |
|---|---|
| 200 | Consulta, modificación, cambio de estado o eliminación correctos |
| 201 | Edición creada |
| 400 | Datos, fechas, estado o identificadores inválidos |
| 401 | Autenticación requerida |
| 403 | Solicitud no permitida |
| 404 | Torneo o edición inexistente en el contexto solicitado |
| 409 | Conflicto de nombre, estado, restricciones o dependencias |
| 500 | Error interno inesperado |

---

## 🔌 API REST — Categorías

Todas las operaciones requieren autenticación
y validación del contexto jerárquico.

Ruta base:

`/api/torneos/:torneoId/ediciones/:edicionId/categorias`

| Método | Ruta relativa a la base | Operación |
|---|---|---|
| GET | `/` | Listar categorías e indicadores |
| GET | `/:categoriaId` | Consultar categoría |
| POST | `/` | Crear categoría |
| PUT | `/:categoriaId` | Actualizar datos |
| PATCH | `/:categoriaId/estado` | Cambiar estado |
| DELETE | `/:categoriaId` | Eliminar categoría |

### Creación

```json
{
    "nombre": "LIBRE",
    "descripcion": "Categoría libre"
}
```

El nombre es obligatorio.

La descripción puede omitirse o ser `null`.

El estado inicial es ACTIVA.

### Actualización

Campos editables:

- `nombre`
- `descripcion`

La actualización admite modificaciones parciales.

No se permite modificar el identificador,
la edición asociada ni el estado mediante PUT.

### Cambio de estado

```json
{
    "estado": "ARCHIVADA"
}
```

Estados disponibles:

- `ACTIVA`
- `ARCHIVADA`

### Filtros

- `busqueda`
- `estado`

### Respuesta de listado

Ejemplo ilustrativo:

```json
{
    "torneo": {
        "id": 1,
        "nombre": "NOCTURNO",
        "estado": "ACTIVO"
    },
    "edicion": {
        "id": 1,
        "torneo_id": 1,
        "nombre": "VERANO 2027",
        "estado": "PLANIFICADA"
    },
    "categorias": [],
    "total": 0,
    "indicadores": {
        "total": 0,
        "activas": 0,
        "archivadas": 0
    }
}
```

El campo `total` representa la cantidad
de resultados del listado solicitado.

Los indicadores representan la totalidad
de categorías de la edición, independientemente
de los filtros aplicados.

### Códigos HTTP

| Código HTTP | Resultado |
|---|---|
| 200 | Operación completada correctamente |
| 201 | Categoría creada |
| 400 | Datos, filtros, estado o identificadores inválidos |
| 401 | Autenticación requerida |
| 403 | Solicitud de origen no permitido |
| 404 | Contexto o categoría inexistente |
| 409 | Conflicto de nombre, restricciones o dependencias |
| 500 | Error interno inesperado |

### Componentes del módulo

Backend:

- `categoria.routes.js`
- `categoria.controller.js`
- `categoria.service.js`
- `categoria.repository.js`

Frontend:

- `Categorias.jsx`
- `Categorias.css`

Persistencia:

- `004_categorias.sql`

Pruebas:

- `categoria.service.test.js`
- `categoria.integration.test.js`

---

## 🔌 API REST — Identidad visual

Rutas base privadas:

- `/api/torneos/:torneoId/identidad-visual`
- `/api/torneos/:torneoId/ediciones/:edicionId/identidad-visual`
- `/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId/identidad-visual`

| Método | Ruta relativa | Operación |
|---|---|---|
| GET | `/` | Consultar identidad propia, efectiva y heredada |
| PATCH | `/colores` | Actualizar propiedades cromáticas |
| GET | `/logo` | Obtener el binario del logotipo |
| PUT | `/logo` | Guardar o reemplazar logotipo propio |
| DELETE | `/logo` | Eliminar logotipo propio |
| DELETE | `/` | Restablecer la identidad propia completa |

Ejemplo de actualización parcial:

```json
{
    "color_principal": "#DC2626",
    "color_acento": null
}
```

Un valor `null` elimina la personalización de esa propiedad;
los campos omitidos se conservan. El servicio rechaza campos
no reconocidos y valores HEX inválidos.

La respuesta JSON incluye `identidad` con `nivel`, `contexto`,
`propia`, `efectiva` y `heredada`. Los colores efectivos y
heredados informan `valor` y `origen`. Los descriptores de
logotipo incluyen `origen`, `entidad_id`, `mime` y `bytes`.

GET `/logo` admite `modo=efectivo` (predeterminado),
`modo=propio` y `modo=heredado`. Devuelve bytes con el MIME
correspondiente y encabezados de protección y no-cache.
PUT `/logo` recibe el binario directamente, no JSON ni base64,
con Content-Type PNG, JPEG o WEBP.

| Código HTTP | Resultado |
|---|---|
| 200 | Operación completada |
| 400 | Datos, parámetros o imagen inválidos |
| 401 | Autenticación requerida |
| 403 | Origen no permitido |
| 404 | Contexto o logotipo inexistente |
| 409 | Conflicto de operación |
| 413 | Archivo demasiado grande |
| 415 | Formato o tipo de contenido no admitido |
| 500 | Error interno inesperado |

Componentes del backend: `identidadVisual.routes.js`,
`identidadVisual.controller.js`, `identidadVisual.service.js`,
`identidadVisual.repository.js` y `logo.validator.js`.

Componentes del frontend: `IdentidadVisual.jsx`,
`SelectorColor.jsx`, `GestorLogo.jsx`, `VistaPreviaIdentidad.jsx`,
sus hojas de estilo y `identidadVisual.service.js`.

---

## 🔌 API REST — Contexto deportivo

Ruta base privada:

`/api/contexto`

| Método | Endpoint | Operación |
|---|---|---|
| GET | `/api/contexto` | Consultar el contexto deportivo |
| PUT | `/api/contexto` | Establecer o actualizar el contexto |
| DELETE | `/api/contexto` | Limpiar el contexto seleccionado |

### Principios de funcionamiento

- Autenticación obligatoria.
- Identificadores correspondientes a entidades existentes.
- Validación de la jerarquía torneo-edición-categoría.
- Admisión de contextos parciales y completos.
- Persistencia asociada a la sesión autenticada.
- Independencia entre sesiones.
- Sincronización e invalidación del contexto.
- Protección frente a operaciones concurrentes.

El backend determina la validez de la selección.

La modificación del contexto no altera los registros
de torneos, ediciones o categorías.

El contexto se elimina al finalizar la sesión
y puede limpiarse mediante la operación correspondiente.

### Organización del backend

La funcionalidad conserva la separación
de responsabilidades del proyecto:

- Rutas.
- Controlador.
- Servicio.
- Repositorio.

No requiere nuevas tablas ni migraciones.

---

## 🔌 API REST — Equipos

Ruta base privada: `/api/equipos`.

| Método | Ruta relativa | Operación |
|---|---|---|
| GET | `/` | Listar equipos e indicadores |
| GET | `/:equipoId` | Consultar equipo |
| POST | `/` | Crear equipo |
| PUT | `/:equipoId` | Actualizar nombre |
| PATCH | `/:equipoId/estado` | Archivar o reactivar |
| DELETE | `/:equipoId` | Eliminar equipo sin inscripciones |

Filtros: `busqueda` y `estado`. La búsqueda admite hasta 500 caracteres.
Los indicadores (`total`, `activos`, `archivados`) son globales;
`total` en la respuesta de listado cuenta los resultados filtrados.

Ejemplo de creación y edición:

```json
{
    "nombre": "LA RESAKA"
}
```

Ejemplo de cambio de estado:

```json
{
    "estado": "ARCHIVADO"
}
```

Los estados admitidos son ACTIVO y ARCHIVADO.
El listado devuelve `equipos`, `total` e `indicadores`.
Las consultas individuales devuelven `equipo`; las escrituras
incluyen un mensaje de resultado y, cuando corresponde, el equipo.

## 🔌 API REST — Inscripciones

Ruta base privada:

`/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId/inscripciones`

| Método | Ruta relativa | Operación |
|---|---|---|
| GET | `/` | Listar inscripciones e indicadores |
| GET | `/disponibles` | Listar equipos activos sin inscripción previa en la categoría |
| GET | `/:inscripcionId` | Consultar inscripción |
| POST | `/` | Inscribir uno o varios equipos de forma atómica |
| PATCH | `/:inscripcionId/estado` | Retirar o reincorporar |
| DELETE | `/:inscripcionId` | Eliminar inscripción sin dependencias |

El listado admite `busqueda` y `estado`; los disponibles admiten
`busqueda`. La respuesta identifica `torneo`, `edicion`, `categoria`
y `contexto_habilitado`, junto con `inscripciones`, `total` e
`indicadores` (`total`, `inscriptos`, `retirados`).
La consulta de disponibles devuelve el contexto, `equipos` y `total`.

Ejemplo ilustrativo de inscripción múltiple:

```json
{
    "equipo_ids": [1, 2, 3]
}
```

Para una inscripción individual se envía un arreglo con un solo ID.
Se rechazan arreglos vacíos, identificadores inválidos y duplicados.

Ejemplo de retiro:

```json
{
    "estado": "RETIRADO"
}
```

La reincorporación utiliza el estado INSCRIPTO.
Desde HU-010, la eliminación de una inscripción con zona
asignada devuelve un conflicto HTTP 409.

### Seguridad y respuestas de ambos recursos

Ambos recursos requieren autenticación y validación de las
solicitudes de escritura. La interfaz no sustituye los controles
realizados en el backend.

| Código HTTP | Resultado |
|---|---|
| 200 | Operación completada correctamente |
| 201 | Creación o inscripción completada |
| 400 | Datos, filtros, estados o identificadores inválidos |
| 401 | Autenticación requerida |
| 403 | Origen no permitido |
| 404 | Recurso o contexto inexistente |
| 409 | Duplicidad, restricciones de estado o dependencias |
| 500 | Error interno inesperado |

### Componentes del incremento

Backend: rutas, controladores, servicios y repositorios independientes
para equipos e inscripciones.

Frontend: `Equipos.jsx`, `Equipos.css`, `CatalogoEquipos.jsx`,
`InscripcionesEquipos.jsx`, `EquiposIndicadores.jsx`,
`EquiposListado.jsx`, `EquipoFormulario.jsx`, `EquipoConfirmacion.jsx`,
`InscripcionSelector.jsx`, `equipo.service.js` e `inscripcion.service.js`.

Persistencia: `006_equipos.sql`.

Pruebas: `equipo.service.test.js`, `inscripcion.service.test.js`
y `equipo.integration.test.js`.

---

## 🔌 API REST — Zonas y asignaciones

Ruta base privada:

`/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId/zonas`

| Método | Ruta relativa | Operación |
|---|---|---|
| GET | `/` | Listar zonas e indicadores |
| GET | `/:zonaId` | Consultar zona |
| POST | `/` | Crear zona |
| PUT | `/:zonaId` | Renombrar zona |
| DELETE | `/:zonaId` | Eliminar zona vacía |
| GET | `/distribucion` | Consultar distribución completa |
| GET | `/:zonaId/equipos` | Consultar integrantes de zona |
| POST | `/:zonaId/equipos` | Asignar uno o varios equipos |
| PATCH | `/:zonaId/equipos/:equipoId/traslado` | Trasladar equipo |
| DELETE | `/:zonaId/equipos/:equipoId` | Desasignar equipo |

Creación y edición:

```json
{
    "nombre": "ZONA A"
}
```

Asignación individual o múltiple (identificadores de equipos):

```json
{
    "equipo_ids": [1, 2, 3]
}
```

Traslado:

```json
{
    "zona_destino_id": 2
}
```

No se admiten identificadores duplicados en la selección,
arreglos vacíos ni campos adicionales en los cuerpos de escritura.

La distribución devuelve `torneo`, `edicion`, `categoria`,
`contexto_habilitado`, `zonas`, `distribucion`, `sin_asignar`,
`indicadores` y `total`. La distribución incluye las inscripciones
de la categoría; `sin_asignar` contiene únicamente inscriptos
vigentes sin zona.

Cada registro de distribución identifica la inscripción, el equipo,
la categoría, sus estados, la zona (nula si no está asignado) y las
fechas de asignación y actualización.

Los cinco indicadores son `zonas`, `inscriptos`, `asignados`,
`sin_asignar` y `retirados_asignados`. Las zonas incluyen
`total_asignaciones`, `inscriptos` y `retirados`.

Las consultas individuales de zona devuelven `zona`. Las escrituras
devuelven un mensaje y, cuando corresponde, el registro actualizado.
La asignación múltiple devuelve `asignaciones` y `total`; el traslado
devuelve `asignacion` y la desasignación devuelve `distribucion`.

| Código HTTP | Resultado |
|---|---|
| 200 | Consulta, actualización, traslado o eliminación correctos |
| 201 | Zona creada o equipos asignados |
| 400 | Datos o identificadores inválidos |
| 401 | Autenticación requerida |
| 403 | Origen no permitido |
| 404 | Recurso o contexto inexistente |
| 409 | Duplicidad, restricciones, dependencias o conflictos concurrentes |
| 500 | Error interno inesperado |

Backend: `zona.routes.js`, `zona.controller.js`, `zona.service.js`,
`zona.repository.js` y los cuatro archivos equivalentes
`asignacionZona.*`. Se amplía la protección de `inscripcion.service.js`
y su repositorio.

Frontend: `GestionZonas.jsx`, `ZonasIndicadores.jsx`,
`ZonaFormulario.jsx`, `ZonaSelectorEquipos.jsx`, `ZonaConfirmacion.jsx`,
`ZonasListado.jsx`, `zona.service.js`, `asignacionZona.service.js`
y la integración en `Equipos.jsx` y `Equipos.css`.

Persistencia: `007_zonas.sql`.

Pruebas: `zona.service.test.js`, `asignacionZona.service.test.js`,
`zona.integration.test.js` y pruebas ampliadas de inscripciones.

---

## 🔌 API REST — Jornadas, partidos e importación

Base contextual: `/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId`.
Todas las rutas requieren autenticación y responden sin caché.

| Método | Ruta relativa | Operación |
|---|---|---|
| GET | `/jornadas` | Listado e indicadores de jornadas |
| POST | `/jornadas` | Crear jornada |
| GET | `/jornadas/:jornadaId` | Consultar jornada |
| PUT | `/jornadas/:jornadaId` | Renumerar jornada |
| DELETE | `/jornadas/:jornadaId` | Eliminar jornada vacía |
| GET | `/partidos` | Consultar fixture completo |
| GET | `/jornadas/:jornadaId/partidos` | Partidos y disponibilidad de equipos |
| POST | `/jornadas/:jornadaId/partidos` | Crear partido |
| POST | `/jornadas/:jornadaId/partidos/multiple` | Crear varios partidos |
| GET | `/jornadas/:jornadaId/partidos/:partidoId` | Consultar partido |
| PUT | `/jornadas/:jornadaId/partidos/:partidoId` | Editar partido |
| DELETE | `/jornadas/:jornadaId/partidos/:partidoId` | Eliminar partido no iniciado |
| POST | `/partidos/importacion/previsualizar` | Validar filas sin guardar |
| POST | `/partidos/importacion/confirmar` | Confirmar importación atómica |

Cuerpo de jornada: `{"numero":1}`.
Cuerpo de partido: `{"equipo_local_id":1,"equipo_visitante_id":2}`.
La carga múltiple recibe `{"partidos":[...]}` con los mismos campos.
La previsualización recibe `{"filas":[{"fila":2,"jornada":1,"local":"EQUIPO A","visitante":"EQUIPO B"}]}`;
la confirmación añade `huella` devuelta por la previsualización válida.

Los listados incluyen el contexto y `contexto_habilitado`. La API
valida inscripciones, zonas, disponibilidad y estados del encuentro.
Los errores deportivos se informan con `mensaje` y, cuando corresponde,
`detalle` de importación. Códigos relevantes: 400, 401, 404, 409 y 413.
El límite JSON general permanece en 100 kb y las dos rutas POST de
importación admiten 3 mb.


## 🎨 Sistema de Diseño v1.0

| Elemento | Definición |
|---|---|
| Color institucional | `#3333FF` |
| Fondo | `#080808` |
| Menú lateral | `#111111` |
| Paneles | `#181818` |
| Texto principal | `#F5F5F5` |
| Texto secundario | `#A3A3A3` |
| Títulos | Barlow Condensed |
| Interfaz | Inter |
| Iconografía | Lucide React |
| Altura interactiva mínima | 44 px |
| Radio estándar | 6 px |
| Punto de corte móvil principal | 900 px |

### Colorimetría de estados y acciones

| Estado o acción | Color semántico |
|---|---|
| ACTIVO / ACTIVA | Verde |
| ARCHIVADO / ARCHIVADA / RETIRADO | Gris |
| INSCRIPTO | Verde |
| PLANIFICADA | Azul informativo |
| EN CURSO | Verde |
| FINALIZADA | Gris |
| Crear / Gestionar | Azul institucional |
| Editar | Neutro |
| Archivar / Finalizar / Retirar | Ámbar |
| Reactivar / Iniciar / Reabrir / Reincorporar | Verde |
| Eliminar | Rojo |
| Trasladar | Neutro; confirmación azul |
| Desasignar | Ámbar |
| Partido NO_INICIADO | Neutro |
| Partido EN_JUEGO | Ámbar |
| Partido FINALIZADO | Verde |
| Partido INTERZONAL | Azul informativo |
| Retirado con zona (indicador de ZONAS) | Rojo semántico; asignación protegida |

La definición completa se encuentra en:

[Sistema de Diseño v1.0](docs/SISTEMA_DE_DISENO.md)

---
## 🧪 Resultados de pruebas — v0.9.0

| Ejecución | Detectadas | Aprobadas | Fallidas | Omitidas |
|---|---:|---:|---:|---:|
| Backend estándar (BLOQUE 10) | 1408 | 1399 | 0 | 9 |
| Excel frontend (BLOQUE 10) | 66 | 66 | 0 | 0 |
| Integración aislada de fixture (BLOQUE 08) | 1 | 1 | 0 | 0 |
| Integraciones anteriores, aprobadas en v0.8.0 | 8 | 8 | 0 | 0 |

Las nuevas pruebas son 380 unitarias (91 de jornadas, 100 de
partidos, 87 de importación, 66 de Excel, 10 de inscripciones,
9 de zonas y 17 de asignaciones) y una integración de fixture.
Total acumulado histórico: **1474 pruebas distintas aprobadas**
(1093 anteriores + 381 nuevas). En HU-011 se aprobaron 1466
pruebas distintas; las ocho integraciones anteriores no se
reejecutaron en este incremento. No se afirma una ejecución
conjunta de las 1474 pruebas.

Regresión estándar: 2873,6483 ms; Excel: 166,1992 ms;
integración aislada nueva: 2551,1655 ms.
La integración verifica aislamiento de base y sesión, autenticación,
operaciones deportivas, atomicidad, concurrencia, estados protegidos,
contexto histórico y limpieza de los registros propios.

### CHECK funcional de HU-011

| Control | Funcionalidad | Resultado |
|---:|---|---|
| 01 | Acceso a PARTIDOS | Aprobado |
| 02 | Creación de jornada | Aprobado |
| 03 | Protección de número duplicado | Aprobado |
| 04 | Renumeración | Aprobado |
| 05 | Eliminación de jornada vacía | Aprobado |
| 06 | Preparación de equipos y zonas | Aprobado |
| 07 | Carga individual interzonal | Aprobado |
| 08 | Carga múltiple zonal | Aprobado |
| 09 | Edición de partido y localía | Aprobado |
| 10 | Eliminación y liberación de equipos | Aprobado |
| 11 | Descarga y apertura de plantilla | Aprobado |
| 12 | Previsualización de Excel | Aprobado |
| 13 | Confirmación de importación | Aprobado |
| 14 | Persistencia tras recarga | Aprobado |
| 15 | Adaptación responsive | Aprobado |
| 16 | Navegación de pestañas | Aprobado |
| 17 | Independencia entre categorías | Aprobado |
| 18 | Consulta histórica | Aprobado |

**18/18 controles aprobados** mediante capturas y confirmación
del administrador. Se corrigió el corte de palabras de las pestañas
móviles y se verificó nuevamente en emulación 390 × 844.
No se acredita una matriz exhaustiva ni dispositivos físicos.

### Verificaciones técnicas

| Control | Resultado |
|---|---|
| ESLint | Limpio |
| Build | 3,21 s; build posterior al ajuste CSS: 3,09 s |
| Auditorías npm | 0 vulnerabilidades detectadas en backend y frontend |
| Migraciones | 8 registradas, 0 pendientes en la base principal |
| Arranque backend y Vite | Satisfactorio antes del versionado |
| Limpieza del contexto demostrativo | Confirmada por el administrador; sin conteo SQL posterior |
| Versionado | Paquetes y constantes de backend/frontend actualizados a 0.9.0 según confirmación del administrador |
| Publicación | Documentación y Git pendientes |

DT-001 continúa abierta como deuda no bloqueante por chunks
superiores a 500 kB. La compilación final resultó satisfactoria.
Queda pendiente comprobar el arranque con la versión interna 0.9.0.

---

## 🧪 Resultados de pruebas — v0.8.0 (Registro histórico)

### Pruebas automatizadas

| Indicador | Resultado |
|---|---:|
| Pruebas acumuladas de v0.7.0 | 750 |
| Nuevas pruebas unitarias de protección de inscripciones | 8 |
| Nuevas pruebas unitarias de zonas y asignaciones | 334 |
| Nueva prueba de integración de HU-010 | 1 |
| Pruebas unitarias aprobadas | 1085 |
| Integraciones aprobadas por separado | 8 |
| Fallos en las últimas ejecuciones satisfactorias | 0 |
| **Total acumulado aprobado** | **1093/1093** |

La regresión estándar anterior a la incorporación de la nueva
integración detectó 1092 pruebas: 1085 aprobadas, siete omitidas
intencionalmente, cero fallidas, en 2553,0241 ms.

La nueva integración se aprobó por separado, en 5341,1638 ms.
Después se ejecutaron conjuntamente las ocho integraciones:
ocho aprobadas, cero fallidas y cero omitidas, en 21618,5931 ms.

La suma acumulada contabiliza cada prueba una sola vez.
No representa una ejecución única de las 1093 pruebas.
La integración de HU-010 comprende 36 etapas, incluyendo
autenticación, aislamiento, restricciones, concurrencia,
atomicidad, persistencia y limpieza.

Durante el desarrollo se corrigió una prueba unitaria que
reutilizaba un nombre de zona y se repitió la suite original.
La primera regresión conjunta de integraciones falló en
autenticación por utilizar el puerto 3000 en lugar del 3001;
la corrección del entorno permitió aprobar las ocho sin
modificar la prueba.

### CHECK funcional de HU-010

| Control | Funcionalidad | Resultado |
|---:|---|---|
| 01 | Acceso y contexto deportivo | Aprobado |
| 02 | Creación de zonas | Aprobado |
| 03 | Nombres duplicados | Aprobado |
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

Resultado: **15/15 controles aprobados**, mediante pruebas
automatizadas, evidencias visuales y confirmación del administrador.
No se acredita una matriz completa de resoluciones ni una
prueba en teléfono físico.

### Verificaciones técnicas

| Control | Resultado |
|---|---|
| Pruebas acumuladas | 1093/1093 |
| ESLint | Limpio |
| Compilación Vite posterior a audit fix | Exitosa, 1,09 s |
| Auditoría frontend | 0 vulnerabilidades detectadas |
| Auditoría backend de cierre | Pendiente de verificar |
| Migraciones principal y aislada | 7/7 |
| Idempotencia aislada | 7 registradas, 0 pendientes |
| Instalación limpia | 7/7 |
| Base temporal | Ausencia confirmada; revocación de permisos sin evidencia |
| Evidencias | 12 nuevas, 65 a 76; nombres locales por comprobar |
| CHECK integral | Aprobado |
| Limpieza manual de datos de HU-010 | Ejecutada según confirmación del administrador; sin salida de COMMIT ni contadores finales |
| Versionado | Paquetes actualizados; configuración interna indicada para 0.8.0, verificación de arranque pendiente |
| Consolidación documental y Git | En curso |

La vulnerabilidad baja de `minimatch` detectada durante la auditoría
del frontend se corrigió mediante `npm audit fix` sin `--force`.
La auditoría posterior informó cero vulnerabilidades; ESLint
y la compilación se repitieron satisfactoriamente.

El primer acceso a EQUIPOS no mostraba ZONAS. Tras reiniciar Vite
con `--force` y recargar el navegador, la pestaña apareció sin
cambios de código; la causa exacta no se confirmó.

### DT-001 — Code Splitting del frontend

La compilación de producción emite una advertencia por al menos
un chunk superior a 500 kB minificados. No constituye un error
de compilación ni bloquea HU-010.

Queda pendiente evaluar carga diferida de módulos, división de
paquetes y rendimiento de la carga inicial antes del despliegue
online. No se elevó el umbral de advertencia para ocultarla.

Las pruebas y el build aquí registrados preceden a la actualización
de versión. La validación final de v0.8.0 y la publicación en Git
se completarán durante el cierre del BLOQUE 11.

---

## 🧪 Resultados de pruebas — v0.7.0 (Registro histórico)

### Pruebas automatizadas

| Indicador | Resultado |
|---|---:|
| Pruebas acumuladas de v0.6.0 | 430 |
| Nuevas pruebas unitarias de HU-009 | 319 |
| Nueva prueba de integración de HU-009 | 1 |
| Pruebas de ejecución estándar aprobadas | 743 |
| Integraciones aprobadas por separado | 7 |
| Pruebas fallidas | 0 |
| **Total acumulado aprobado** | **750/750** |

La ejecución estándar `npm test` detectó 750 pruebas,
aprobó 743 y omitió intencionalmente las siete integraciones.
Las siete integraciones se ejecutaron luego de forma secuencial
contra la base aislada: siete aprobadas, cero fallidas,
canceladas u omitidas, en 14265,8106 ms.

Los controles internos de integración y las repeticiones de regresión
no se suman como pruebas adicionales.

La integración de HU-009 contempla 30 controles, incluyendo
validación del entorno aislado, autenticación, catálogo, búsquedas,
inscripciones, restricciones, persistencia, concurrencia y reversión
transaccional. La corrección del repositorio de equipos superó
la prueba integral original. La limpieza de sus registros se confirmó.

### CHECK funcional de HU-009

| Control | Funcionalidad | Resultado |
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
| 11 | Independencia entre categorías | Aprobado |
| 12 | Consulta histórica | Aprobado |
| 13 | Adaptación responsive de EQUIPOS | Aprobado |

Resultado: **13/13 controles aprobados** durante la revisión funcional.
La inscripción individual no tiene captura oficial propia; se documenta
el flujo de creación rápida y el retiro posterior. Las comprobaciones
manuales se limitan al incremento actual; las pruebas automatizadas
incluyen las regresiones de los módulos anteriores.

### Verificaciones técnicas

| Control | Resultado |
|---|---|
| Pruebas automatizadas acumuladas | 750/750 |
| ESLint | 0 errores y 0 advertencias |
| Compilación Vite | Exitosa, 3,19 s |
| Auditoría de dependencias del backend | 0 vulnerabilidades detectadas |
| Auditoría de dependencias del frontend | 0 vulnerabilidades detectadas |
| Migración sobre base principal y aislada | 6/6 en cada base |
| Idempotencia sobre base aislada | 6 registradas, 0 pendientes |
| Instalación desde cero | 6/6 |
| Concurrencia y atomicidad | Integración aprobada |
| Evidencias documentales | 14 nuevas, numeradas 51 a 64 |
| Adaptación responsive | Aprobada en navegador por el administrador |
| Limpieza de datos demostrativos | 16 registros deportivos eliminados |
| Base temporal y permisos | Eliminados y revocados |
| CHECK integral HU-009 | Aprobado el 02/12/2026 |
| Versionado de paquetes backend y frontend | 0.7.0 confirmado |
| Consolidación documental y Git | Completada (`ef9534b`) |

Las auditorías corresponden al momento de su ejecución. Las pruebas
funcionales, la compilación y las integraciones fueron realizadas antes
del cambio de versión de los paquetes. No se acredita un nuevo build
posterior al versionado, una prueba en teléfono físico, una prueba de
carga ni una certificación de concurrencia distribuida.

---

## 🧪 Resultados de pruebas — v0.6.0 (Registro histórico)

### Pruebas automatizadas

| Indicador | Resultado |
|---|---:|
| Pruebas acumuladas de v0.5.0 | 316 |
| Nuevas pruebas de HU-008 | 114 |
| Pruebas de ejecución estándar aprobadas | 424 |
| Integraciones aprobadas por separado | 6 |
| Pruebas fallidas | 0 |
| **Total acumulado aprobado** | **430/430** |

Las integraciones se contabilizan una única vez
dentro del resultado acumulado.

Las repeticiones de regresión y los controles
internos no constituyen pruebas adicionales.

### Validaciones funcionales de HU-008

| Bloque | Resultado |
|---|---|
| Selección jerárquica del contexto | Aprobado |
| Contextos parciales y completos | Aprobado |
| Aplicación inmediata de selecciones | Aprobado |
| Persistencia y recuperación | Aprobado |
| Validación de relaciones jerárquicas | Aprobado |
| Protección y aislamiento de sesiones | Aprobado |
| Sincronización e invalidación | Aprobado |
| Control de concurrencia | Aprobado |
| Gestión institucional independiente | Aprobado |

### Verificaciones técnicas

| Control | Resultado |
|---|---|
| Regresión automatizada acumulada | 430/430 |
| ESLint | Aprobado |
| Compilación de producción | Aprobada |
| Auditoría backend | 0 vulnerabilidades detectadas |
| Auditoría frontend | 0 vulnerabilidades detectadas |
| Migraciones estructurales | 5 existentes, sin nuevas migraciones |
| Nuevas dependencias directas | Ninguna |
| Concurrencia en una instancia del backend | Validada |
| CHECK integral de HU-008 | Aprobado |
| Consolidación del código y Git | Commit `a3e4908` publicado; documentación complementaria incluida en el cierre de HU-009 |

Las auditorías corresponden al momento de su ejecución.

La validación de concurrencia no constituye una
prueba de carga ni una certificación de funcionamiento
en un entorno distribuido con múltiples instancias.

### Revisión responsive trasladada a HU-009

El recorte visual detectado en la emulación móvil motivó una revisión
transversal. HU-009 reprodujo y diagnosticó la incidencia mediante
mediciones del viewport, identificando la ampliación visual del
emulador. No se requirió modificar los CSS compartidos.

HU-008 se encuentra aprobada funcionalmente y su código consolidado.

---

## 🧪 Resultados de pruebas — v0.5.0 (Registro histórico)

### Pruebas automatizadas

| Tipo | Resultado |
|---|---:|
| Unitarias de autenticación | 13/13 |
| Unitarias de torneos | 30/30 |
| Unitarias de ediciones | 59/59 |
| Unitarias de categorías | 111/111 |
| Validación de logotipos | 22/22 |
| Servicio de identidad visual | 76/76 |
| Integración de autenticación | 1/1 |
| Integración de torneos | 1/1 |
| Integración de ediciones | 1/1 |
| Integración de categorías | 1/1 |
| Integración de identidad visual | 1/1 |
| **Total acumulado aprobado** | **316/316** |

Los 316 resultados corresponden a 311 pruebas unitarias
y cinco pruebas integrales ejecutadas por separado.
Los controles internos y las repeticiones no se suman
como pruebas adicionales.

### Regresión final documentada

Ejecución registrada en la captura 42, posterior a la actualización de versión.

| Control | Resultado |
|---|---:|
| Pruebas detectadas | 316 |
| Aprobadas | 311 |
| Omitidas intencionalmente | 5 |
| Fallidas | 0 |
| Canceladas | 0 |
| TODO | 0 |
| Duración | 1304,8525 ms |

Las integraciones de identidad visual, autenticación y los
módulos deportivos anteriores fueron aprobadas en ejecuciones
separadas, sobre el entorno aislado. El tiempo de ejecución
corresponde al entorno local y no mide capacidad de carga.

### Validaciones funcionales de HU-007

| Bloque | Resultado |
|---|---|
| Selector cromático, contraste y persistencia | Aprobado |
| Herencia y personalización de colores en tres niveles | Aprobado |
| Restablecimiento individual y propagación dinámica | Aprobado |
| Descarte y protección de cambios pendientes | Aprobado |
| Menú lateral, historial interno, sesión y recarga | Aprobado |
| Selección, previsualización y persistencia de logotipos | Aprobado |
| Herencia, reemplazo y eliminación de logotipos | Aprobado |
| Rechazo de formatos y tamaños no admitidos | Aprobado |
| Restablecimiento completo de edición y torneo | Aprobado |
| Distribución e interacción móvil emulada (390 × 844) | Aprobado |

Se detectó una regresión visual en EDICIONES asociada a
una copia truncada de CSS, cuya recuperación visual fue
confirmada. También se corrigió la salida por navegación
interna sin confirmación mediante Data Router y un diálogo
modal. Las repruebas de menú lateral, historial, cierre de
sesión y recarga resultaron satisfactorias.

### Verificaciones técnicas

| Control | Resultado |
|---|---|
| Pruebas unitarias | 311/311 |
| Integraciones | 5/5 |
| Migración de instalaciones existentes | Aprobada |
| Instalación desde cero | 5/5 |
| Idempotencia | 5 registradas, 0 pendientes |
| ESLint posterior a corrección de navegación | Sin errores ni advertencias reportados |
| Build posterior a corrección de navegación | Exitoso, 2,44 s |
| Auditoría backend | 0 vulnerabilidades detectadas |
| Auditoría frontend | 0 vulnerabilidades detectadas |
| Sincronización de versión local | 0.5.0 |
| Arranque backend y Dashboard v0.5.0 | Confirmados |
| Build posterior al cambio de versión | No repetido de forma documentada; build anterior aprobado |
| Evidencias oficiales | 8/8 revisadas |
| Limpieza de datos demostrativos | Confirmada por el administrador |
| CHECK integral | Aprobado el 30/11/2026 |

Las auditorías corresponden al momento de su ejecución.
La prueba móvil física, la confirmación visual específica
de WEBP y la restauración efectiva de respaldos siguen
pendientes. WEBP fue validado mediante pruebas del backend.

---

<details>
<summary>Resultados históricos de v0.4.0 — HU-006</summary>

### Pruebas automatizadas

| Tipo | Resultado |
|---|---:|
| Unitarias de autenticación | 13/13 |
| Unitarias de torneos | 30/30 |
| Unitarias de ediciones | 59/59 |
| Unitarias de categorías | 111/111 |
| Integración de autenticación | 1/1 |
| Integración de torneos | 1/1 |
| Integración de ediciones | 1/1 |
| Integración de categorías | 1/1 |
| **Total acumulado aprobado** | **217/217** |

Las pruebas de integración se ejecutaron
por separado de las pruebas unitarias.

Los controles internos de integración y las
repeticiones de regresión no se contabilizan
como pruebas adicionales.

### Regresión final documentada

| Control | Resultado |
|---|---:|
| Pruebas detectadas | 217 |
| Aprobadas | 213 |
| Omitidas intencionalmente | 4 |
| Fallidas | 0 |
| Canceladas | 0 |
| TODO | 0 |
| Duración | 586,1809 ms |

Las cuatro integraciones requieren habilitación
explícita mediante variables de entorno.

Todas fueron ejecutadas y aprobadas durante
el desarrollo de HU-006.

La duración corresponde al entorno local
y no constituye una prueba de carga.

### Pruebas unitarias de HU-006

111 pruebas aprobadas en la primera ejecución.

Grupos de validación:

1. Listado y contexto.
2. Filtros y búsqueda.
3. Identificadores.
4. Consulta individual.
5. Creación.
6. Actualización.
7. Cambios de estado.
8. Eliminación definitiva.
9. Errores de persistencia.
10. Transacciones y bloqueos.
11. Consistencia de indicadores.

Las pruebas utilizan un repositorio simulado
y no modifican la base de datos principal.

### Integración de HU-006

La prueba integral contempla 28 controles:

1. Verificación de base de datos aislada.
2. Disponibilidad del servidor.
3. Protección sin autenticación.
4. Autenticación y aislamiento de sesión.
5. Creación del contexto de prueba.
6. Estado inicial vacío.
7. Control de origen.
8. Validaciones de creación.
9. Creación correcta.
10. Unicidad por edición.
11. Independencia entre contextos.
12. Consulta individual.
13. Validación de identificadores.
14. Aislamiento de operaciones.
15. Edición de categorías.
16. Archivado y reactivación.
17. Filtros y búsqueda.
18. Estados inválidos.
19. Edición en curso.
20. Edición finalizada.
21. Reapertura de edición.
22. Torneo archivado.
23. Reactivación del torneo.
24. Integridad referencial.
25. Persistencia real.
26. Eliminación definitiva.
27. Eliminación de contextos vacíos.
28. Cierre de sesión.

Resultado final: **28/28 controles aprobados**.

Durante la primera ejecución se detectó un
fallo en la búsqueda por descripción con
caracteres acentuados.

Se corrigió el repositorio de categorías
y se repitió la prueba original.

La segunda ejecución fue satisfactoria,
con una duración total de 2723,073 ms.

La limpieza automática de los registros
ficticios se completó correctamente.

### Validaciones funcionales de HU-006

| Control | Funcionalidad |
|---:|---|
| 01 | Integración visual con EDICIONES |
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
las pruebas manuales y confirmados por
el administrador.

La independencia de registros durante
la eliminación se verificó adicionalmente
mediante la prueba de integración.

La validación móvil corresponde a emulación
responsive en el navegador.

### Verificaciones técnicas

| Control | Resultado |
|---|---|
| Pruebas unitarias generales | 213/213 |
| Integraciones generales | 4/4 |
| Controles de integración de categorías | 28/28 |
| Migración sobre base principal | Satisfactoria |
| Migración sobre base de pruebas | Satisfactoria |
| Arranque de backend v0.4.0 | Confirmado |
| Arranque de frontend v0.4.0 | Confirmado |
| Validación funcional | Satisfactoria |
| Capturas oficiales | 5/5 revisadas |
| ESLint final | Aprobado |
| Compilación final de producción | Aprobada |
| Migraciones desde cero | 4/4 |
| Idempotencia de migraciones 001 a 004 | Aprobada |
| CHECK integral | HU-006 aprobada y consolidada |

</details>

---

## 📊 Evolución de la calidad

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

<details>
<summary>Resultados históricos de v0.3.0</summary>

### Pruebas automatizadas

| Tipo | Resultado |
|---|---:|
| Unitarias de autenticación | 13/13 |
| Unitarias de torneos | 30/30 |
| Unitarias de ediciones | 59/59 |
| Integración de autenticación | 1/1 |
| Integración de torneos | 1/1 |
| Integración de ediciones | 1/1 |
| Total acumulado | 105/105 |

Regresión final:

- 105 pruebas detectadas.
- 102 aprobadas.
- 3 integraciones omitidas.
- 0 fallidas.
- 0 canceladas.
- Duración: 671,7839 ms.

### Verificaciones técnicas

- ESLint sin errores informados.
- Compilación de producción exitosa.
- Migración sobre instalación existente.
- Instalación desde cero: 3/3 migraciones.
- Idempotencia: 3 registradas y 0 pendientes.
- Integraciones con MySQL satisfactorias.
- Coherencia de versiones.
- Backend y frontend v0.3.0 operativos.
- Doce capturas oficiales.
- Limpieza de registros demostrativos confirmada.

### Validaciones funcionales

Resultado: 17/17 controles validados.

Se comprobaron las operaciones de ediciones,
fechas opcionales, cambios de estado,
reapertura, indicadores, búsqueda, filtros,
independencia de contextos, restricciones
administrativas e integridad referencial.

La validación responsive se realizó
mediante simulación en el navegador.

</details>

<details>
<summary>Resultados históricos de v0.2.0</summary>

### Pruebas automatizadas

| Tipo | Resultado |
|---|---:|
| Unitarias de autenticación | 13/13 |
| Unitarias de torneos | 30/30 |
| Integración de autenticación | 1/1 |
| Integración de torneos | 1/1 |
| Total acumulado | 45/45 |

### Ejecuciones registradas

| Ejecución | Totales | Aprobadas | Omitidas | Fallidas |
|---|---:|---:|---:|---:|
| Pruebas unitarias | 45 | 43 | 2 | 0 |
| Regresión con autenticación | 45 | 44 | 1 | 0 |
| Integración aislada de torneos | 1 | 1 | 0 | 0 |
| Regresión final para captura | 45 | 43 | 2 | 0 |

### Verificaciones técnicas

- ESLint: 0 errores y 0 advertencias.
- Compilación de producción exitosa.
- Tiempo de compilación final: 3,49 segundos.
- Migraciones registradas: 2.
- Migraciones pendientes: 0.
- Revisión visual inicial: 8/8.
- Validación funcional satisfactoria.
- Limpieza de registros temporales.
- Documentación técnica actualizada.
- Once capturas oficiales.

### Validaciones funcionales

Se comprobaron las operaciones de torneos,
campos obligatorios, duplicados, búsqueda,
filtros, archivado, reactivación, persistencia,
independencia de registros, autenticación,
adaptación responsive y eliminación definitiva.

### Auditoría histórica de dependencias visuales

Durante la instalación de las dependencias
del Sistema de Diseño:

- 153 paquetes auditados.
- 0 vulnerabilidades detectadas.

Este resultado corresponde al momento
en que se realizó la auditoría.

</details>

---

## 🔐 Seguridad y privacidad

ALTO-SISTEMA es una herramienta privada
de administración deportiva.

Las contraseñas, secretos de sesión,
configuraciones privadas y respaldos
no deben incorporarse al repositorio.

Las futuras listas de buena fe incluirán
información personal cuya exposición
deberá mantenerse restringida.

La configuración definitiva de seguridad
para producción será evaluada antes
del despliegue público.

Las pruebas deportivas de integración
utilizan un entorno aislado.

No deben ejecutarse contra la base principal.

Las capturas destinadas al repositorio
deben revisarse para evitar la exposición
de credenciales o información privada.

---

## ⚙️ Instalación local

### Requisitos

- Node.js 24 LTS.
- npm.
- MySQL 8.
- Git.

### 1. Instalar dependencias del backend

Desde la raíz:

```bash
cd backend
npm ci
```

### 2. Preparar la base de datos

```sql
CREATE DATABASE alto_sistema
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

Crear un usuario MySQL con los permisos
necesarios sobre la base correspondiente.

### 3. Configurar el entorno

Crear el archivo privado `backend/.env`:

```env
PORT=3000
HOST=127.0.0.1
FRONTEND_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=3306
DB_USER=TU_USUARIO
DB_PASSWORD=TU_CONTRASENA
DB_NAME=alto_sistema

SESSION_SECRET=TU_SECRETO_ALEATORIO
```

Reemplazar los valores de ejemplo
por una configuración privada propia.

El secreto de sesión deberá ser aleatorio.

Nunca publicar el archivo `.env`.

### 4. Ejecutar las migraciones

```bash
npm run migrate
```

La versión 0.9.0 contempla ocho
migraciones estructurales.

### 5. Crear el administrador inicial

Configurar temporalmente:

- `ADMIN_USER`
- `ADMIN_PASSWORD`

La contraseña deberá contener al menos
12 caracteres y no superar los 72 bytes.

Ejecutar:

```bash
npm run create-admin
```

Retirar las variables temporales después
de completar la creación.

### 6. Iniciar el backend

```bash
npm start
```

Dirección:

http://localhost:3000

### 7. Instalar e iniciar el frontend

Desde otra terminal ubicada en la raíz:

```bash
cd frontend
npm ci
npm run dev
```

Dirección:

http://localhost:5173

---

## 🔍 Ejecución de pruebas

### Backend

Desde la carpeta backend:

```bash
npm test
```

Las pruebas unitarias se ejecutan
de forma predeterminada.

Resultado esperado sin integraciones habilitadas:

- 1408 pruebas totales.
- 1399 aprobadas.
- 9 omitidas intencionalmente.
- 0 fallidas.

La suite frontend de Excel se ejecuta por separado (66 pruebas).
La nueva integración de fixture también se ejecutó por separado.
Las ocho integraciones anteriores conservan su aprobación histórica.

Las integraciones requieren habilitación explícita
y deben ejecutarse contra el entorno aislado
de pruebas, nunca contra la base principal.

### Pruebas unitarias de categorías

```bash
node --test tests/categoria.service.test.js
```

Resultado esperado: 111 pruebas aprobadas.

### Pruebas unitarias de identidad visual

```bash
node --test tests/identidadVisual.service.test.js tests/logo.validator.test.js
```

Resultado esperado: 98 pruebas aprobadas.

### Pruebas unitarias de equipos e inscripciones

```bash
node --test tests/equipo.service.test.js tests/inscripcion.service.test.js
```

Resultado esperado: 327 pruebas aprobadas (319 de HU-009 y ocho nuevas de protección de inscripciones).

### Pruebas unitarias de zonas y asignaciones

```bash
node --test tests/zona.service.test.js tests/asignacionZona.service.test.js
```

Resultado esperado: 334 pruebas aprobadas.

### Integración de autenticación

Variables temporales:

- `ALTO_INTEGRATION_TEST=1`
- `PORT=3001`
- `DB_NAME=altosistemahu004test`
- `ALTO_TEST_USER`
- `ALTO_TEST_PASSWORD`

Requiere el backend aislado operativo
y un administrador de pruebas habilitado.

```bash
node --test tests/auth.integration.test.js
```

### Integración de torneos

Variables temporales:

- `ALTO_TORNEO_INTEGRATION_TEST=1`
- `DB_NAME=altosistemahu004test`
- `ALTO_TEST_USER`
- `ALTO_TEST_PASSWORD`

```bash
node --test tests/torneo.integration.test.js
```

Requiere una base aislada,
migraciones aplicadas, administrador
de pruebas y backend en el puerto 3001.

### Integración de ediciones

Variables temporales:

- `ALTO_EDICION_INTEGRATION_TEST=1`
- `DB_NAME=altosistemahu004test`
- `ALTO_TEST_USER`
- `ALTO_TEST_PASSWORD`

```bash
node --test tests/edicion.integration.test.js
```

Requiere una base aislada con las migraciones
correspondientes, administrador de pruebas
y backend en el puerto 3001.

### Integración de categorías

Variables temporales:

- `ALTO_CATEGORIA_INTEGRATION_TEST=1`
- `DB_NAME=altosistemahu004test`
- `ALTO_TEST_USER=admin_pruebas`
- `ALTO_TEST_PASSWORD`

```bash
node --test tests/categoria.integration.test.js
```

Requiere:

- Base aislada con las migraciones 001 a 004.
- Administrador ficticio de pruebas.
- Backend operativo en el puerto 3001.
- Contraseña ingresada de manera privada.

La prueba verifica el aislamiento de la base
y de la sesión antes de crear registros deportivos.

Los registros se identifican mediante UUID
y se eliminan al finalizar las comprobaciones.

### Integración de identidad visual

Variables temporales:

- `ALTO_IDENTIDAD_VISUAL_INTEGRATION_TEST=1`
- `DB_NAME=altosistemahu004test`
- `PORT=3001`
- `ALTO_TEST_USER=admin_pruebas`
- `ALTO_TEST_PASSWORD`

```bash
node --test tests/identidadVisual.integration.test.js
```

Requiere una base aislada con las cinco migraciones,
un backend en el puerto 3001 y un administrador de pruebas.
Verifica autenticación, contextos, herencia, persistencia,
validación de imágenes, restablecimiento y restricciones.
Los registros ficticios se limpian al finalizar.

### Integración de contexto deportivo

Variables temporales: `ALTO_CONTEXTO_INTEGRATION_TEST=1`,
`DB_NAME=altosistemahu004test`, `PORT=3001`, `ALTO_TEST_USER`
y `ALTO_TEST_PASSWORD`. Requiere el servidor aislado y las
migraciones correspondientes aplicadas.

### Integración de equipos e inscripciones

Variables temporales: `ALTO_EQUIPOS_INTEGRATION_TEST=1`,
`DB_NAME=altosistemahu004test`, `PORT=3001`, `ALTO_TEST_USER`
y `ALTO_TEST_PASSWORD`.

```bash
npm run test:integration:equipos
```

El script verifica explícitamente la habilitación y el nombre de la
base aislada antes de ejecutar `tests/equipo.integration.test.js`.
Requiere las seis migraciones y un administrador de pruebas.
La integración verifica el entorno, la sesión y los datos antes de
realizar operaciones deportivas; los registros de prueba se limpian
al finalizar.

### Integración de zonas y asignaciones

Variables temporales: `ALTO_ZONAS_INTEGRATION_TEST=1`,
`DB_NAME=altosistemahu004test`, `PORT=3001`, `ALTO_TEST_USER`
y `ALTO_TEST_PASSWORD`.

```bash
npm run test:integration:zonas
```

El script exige la habilitación explícita y la base aislada.
Requiere las siete migraciones, un backend aislado en el puerto
3001 y un administrador de pruebas. La integración comprueba
la base y la sesión antes de crear datos con identificadores
únicos y verifica su limpieza al finalizar.

### Integración de jornadas y fixture

Con el servidor aislado en el puerto 3001 y la base
`altosistemahu004test` actualizada a ocho migraciones, habilitar
`ALTO_FIXTURE_INTEGRATION_TEST=1`, `DB_NAME=altosistemahu004test`,
`PORT=3001`, `ALTO_TEST_USER` y `ALTO_TEST_PASSWORD` temporalmente.
Usar el administrador de pruebas, nunca la cuenta de producción.

Desde `backend/`:

```bash
node --test tests/fixture.integration.test.js
```

La prueba verifica la identidad de la base y la sesión antes de
crear registros; realiza su limpieza al finalizar. Retirar las
variables temporales después de ejecutarla.


### Regresión conjunta de integraciones

Con el servidor aislado iniciado en el puerto 3001 y la base
`altosistemahu004test`, habilitar las nueve variables de integración
descritas en esta sección y las credenciales temporales de prueba.
Desde PowerShell, dentro de `backend/`:

```powershell
node --test --test-concurrency=1 (Get-ChildItem tests/*.integration.test.js).FullName
```

Resultado esperado: 9 pruebas, 9 aprobadas, 0 fallidas, 0 omitidas.
Esta regresión conjunta no se ha ejecutado todavía en v0.9.0.
Retirar las credenciales y las variables de habilitación al finalizar.

Las integraciones deportivas no deben ejecutarse
contra la base principal. Configurar `PORT=3001` también
en las ejecuciones de integración de los módulos anteriores.
Retirar las variables temporales y credenciales al finalizar.

Consultar el manual de mantenimiento
antes de habilitar las integraciones.

### Frontend

Desde la carpeta frontend:

```bash
npm run lint
npm run build
node --test tests/fixtureExcel.test.js
```

---

## 📚 Documentación técnica

| Documento | Responsabilidad |
|---|---|
| [Arquitectura](docs/ARQUITECTURA.md) | Organización técnica |
| [Desarrollo](docs/DESARROLLO.md) | Metodología |
| [Mantenimiento](docs/MANTENIMIENTO.md) | Procedimientos operativos |
| [Modelo multitorneo](docs/MODELO_MULTITORNEO.md) | Reglas deportivas |
| [Sistema de Diseño](docs/SISTEMA_DE_DISENO.md) | Estándares visuales |

### Política de evidencias visuales

A partir de v0.4.0, las capturas oficiales
se concentran en las funcionalidades nuevas
de cada incremento.

Se evita repetir pantallas y operaciones
documentadas previamente cuando no presentan
modificaciones relevantes.

Las evidencias históricas se conservan
en el repositorio y se organizan mediante
secciones desplegables.

Las pruebas automatizadas y la documentación
técnica complementan las evidencias visuales.

---

## 🗺️ Hoja de ruta

- [x] ETAPA 00 — Definición y planificación.
- [x] ETAPA 01 — Infraestructura y consolidación.
- [x] ETAPA 02 — Torneos, ediciones, categorías e identidad visual.
  - [x] HU-004 — Gestión integral de torneos.
  - [x] HU-005 — Gestión de ediciones.
  - [x] HU-006 — Gestión de categorías.
  - [x] HU-007 — Identidad visual de competiciones: aprobada el 30/11/2026.
  - [x] HU-008 — Selección del contexto deportivo.
- [x] ETAPA 03 — Equipos y zonas (HU-010 consolidada).
  - [x] HU-009 — Equipos e inscripciones: CHECK integral aprobado el 02/12/2026.
  - [x] HU-010 — Gestión de zonas: CHECK integral aprobado (15/15).
- [ ] ETAPA 04 — Jornadas, fixture y partidos.
  - [x] HU-011 — Jornadas y fixture (CHECK 18/18; cierre documental y Git en curso).
  - [ ] HU-012 — Programación de partidos (v0.10.0).
  - [ ] HU-013 — Resultados y acontecimientos deportivos (v0.11.0).
- [ ] ETAPA 05 — Tablas de posiciones.
- [ ] ETAPA 06 — Goleadores y valla menos vencida.
- [ ] ETAPA 07 — Copas y playoffs.
- [ ] ETAPA 08 — Disciplina.
- [ ] ETAPA 09 — Publicaciones y exportación PNG.
- [ ] ETAPA 10 — Listas de buena fe y control de ingreso.
- [ ] ETAPA 11 — Operación móvil y sincronización.
- [ ] ETAPA 12 — Historial y respaldos.
- [ ] ETAPA 13 — Despliegue online.

---

## 📦 Historial de versiones

| Versión | Incremento | Estado |
|---|---|---|
| v0.1.0 | HU-001 — Infraestructura funcional | Aprobada |
| v0.1.1 | HU-002 — Autenticación | Aprobada |
| v0.1.2 | HU-003 — Interfaz base | Aprobada |
| v0.1.3 | Consolidación arquitectónica | Aprobada |
| v0.2.0 | HU-004 — Gestión integral de torneos y Sistema de Diseño | Aprobada y consolidada |
| v0.3.0 | HU-005 — Gestión de ediciones | Aprobada y consolidada |
| v0.4.0 | HU-006 — Gestión de categorías | Aprobada y consolidada |
| v0.5.0 | HU-007 — Identidad visual de competiciones | Aprobada y consolidada |
| v0.6.0 | HU-008 — Selección del contexto deportivo | Aprobada y código consolidado (`a3e4908`) |
| v0.7.0 | HU-009 — Equipos e inscripciones deportivas | Aprobada y consolidada (`ef9534b`) |
| v0.8.0 | HU-010 — Gestión de zonas | Aprobada y consolidada (`33d211c`) |
| v0.9.0 | HU-011 — Gestión de jornadas y fixture | CHECK aprobado; cierre documental y Git en curso |

---

## 📌 Estado actual

**Versión local: v0.9.0 (en cierre documental y Git)**

**Última versión de código consolidada: v0.8.0 (`33d211c`)**

ALTO-SISTEMA se encuentra en desarrollo activo.

La arquitectura multitorneo cuenta actualmente
con tres niveles deportivos implementados:

```text
TORNEO
  └── EDICIÓN
        └── CATEGORÍA
```

HU-006 completó el tercer nivel jerárquico.

HU-007 incorporó la identidad visual opcional
e independiente de los tres niveles deportivos.

HU-008 incorpora la selección global del contexto
deportivo, su validación y persistencia en sesión.

La infraestructura institucional y contextual establecida
durante la ETAPA 02 constituye la base de los módulos operativos.

HU-009 inicia la ETAPA 03 con el catálogo global de equipos
y su relación de inscripción independiente por categoría.
HU-010 completa funcionalmente la ETAPA 03 mediante la gestión
de zonas y asignaciones por categoría. HU-011 inicia la ETAPA 04
con la gestión de jornadas y fixture. La siguiente historia prevista
es HU-012 — Programación de partidos.

### Balance de validación

| Indicador | Resultado |
|---|---:|
| Backend estándar aprobado | 1399 |
| Excel frontend aprobado | 66 |
| Integración HU-011 aprobada | 1 |
| Integraciones anteriores con aprobación histórica | 8 |
| Pruebas distintas aprobadas en HU-011 | 1466 |
| Total acumulado histórico | 1474/1474 |
| Nuevas pruebas de HU-011 | 381 |
| Migraciones implementadas | 8 |
| Nuevas migraciones de HU-011 | 1 |
| Vulnerabilidades detectadas backend/frontend | 0 / 0 |
| ESLint y compilación | Aprobados; advertencia DT-001 |
| CHECK funcional | 18/18 |
| Capturas nuevas seleccionadas | 6 |
| Capturas acumuladas previstas | 82 |
| Bloqueantes funcionales identificados | Ninguno informado |

### Limitaciones actuales

- Sin despliegue en producción.
- Sin pruebas de carga.
- Sin auditoría formal de accesibilidad.
- Sin pruebas visuales automatizadas.
- Validación móvil física pendiente.
- Optimización tipográfica pendiente.
- Compactación adicional del selector global no implementada; posible mejora futura.
- Validación responsive realizada en navegador, sin matriz exhaustiva de dispositivos. La incidencia de recorte por escala del emulador fue cerrada en HU-009.
- Concurrencia distribuida entre múltiples instancias no verificada.
- Restauración de respaldos deportivos pendiente de verificación.
- Integridad referencial del fixture implementada; dependencias de resultados, acontecimientos y otras entidades futuras pendientes.
- Sin programación, transiciones deportivas de partidos ni resultados operativos.
- Sin generación automática de fixture.
- Regresión conjunta de las nueve integraciones y arranque versionado pendientes de nueva verificación.
- DT-001: Code Splitting pendiente por advertencia de chunks superiores a 500 kB minificados.
- Indicadores de ediciones mediante consultas adicionales por torneo.
- Indicadores de categorías mediante una consulta adicional por tarjeta de edición visible.
- Optimización agregada de indicadores pendiente si el volumen de registros lo requiere.
- Validación visual específica de WEBP en frontend pendiente.
- EyeDropper depende de la compatibilidad del navegador.
- Los indicadores de contraste son orientativos, no una auditoría de accesibilidad.
- Identidad visual de copas pendiente; los logotipos de equipos no forman parte del alcance de HU-009 ni HU-010.
- Módulos deportivos restantes pendientes.
- Generación de publicaciones PNG pendiente.

### Cierre de HU-007

HU-007 fue aprobada explícitamente por el administrador
el 30/11/2026 tras el CHECK integral.

Se confirmaron 316 pruebas acumuladas aprobadas,
cinco migraciones estructurales, ocho nuevas
evidencias visuales y la limpieza de los registros
demostrativos.

HU-007 quedó consolidada mediante el commit
`2752a76`, con publicación satisfactoria
en el repositorio remoto.

### Cierre de HU-008

HU-008 fue aprobada tras completar
el CHECK integral de aceptación.

Se confirmaron la selección jerárquica,
la persistencia del contexto, su validación,
la sincronización y el control de concurrencia.

La regresión acumulada alcanza 430/430 pruebas
aprobadas, sin fallos.

La versión 0.6.0 no incorpora nuevas migraciones
ni nuevas dependencias directas.

Las auditorías de dependencias del backend
y frontend informaron cero vulnerabilidades.

La ETAPA 02 queda funcionalmente finalizada.

El código de HU-008 fue consolidado mediante el commit
`a3e4908` y publicado en el repositorio remoto. La documentación
complementaria de v0.6.0 se integra al cierre de HU-009.

### Cierre de HU-009

El CHECK integral de HU-009 fue aprobado el 02/12/2026.
Se completaron los 13 controles funcionales, las 750 pruebas
acumuladas (743 de ejecución estándar y siete integraciones),
la migración de instalaciones existentes, la instalación limpia,
la idempotencia, el análisis estático y la compilación.
Las dos auditorías npm informaron cero vulnerabilidades.

Se documentan catorce nuevas capturas, numeradas 51 a 64.
La incidencia responsive fue cerrada tras identificar la escala
visual del emulador y confirmar la ausencia de desbordamiento.
No se modificaron los estilos compartidos por este motivo.

La limpieza eliminó siete inscripciones, cinco equipos, dos
categorías, una edición y un torneo de prueba, preservando
usuarios, sesiones, migraciones y estructura. También se eliminó
la base temporal de instalación limpia y se revocaron sus permisos.

Los paquetes del backend y frontend fueron actualizados a 0.7.0.
HU-009 quedó consolidada y publicada mediante el commit
`ef9534b`, incluyendo la documentación complementaria de HU-008.
La configuración interna de versión quedó desactualizada en
0.6.0 y fue detectada durante HU-010.

### Cierre de HU-010

El CHECK integral fue aprobado por el administrador con 15/15
criterios. Las 1093 pruebas acumuladas incluyen 1085 unitarias
y ocho integraciones. Se aplicaron siete migraciones en las
bases existentes y en una instalación limpia.

Se incorporan doce evidencias visuales, numeradas 65 a 76.
La comprobación responsive se realizó mediante emulación.

El administrador informó la ejecución de la limpieza manual
de los registros demostrativos y la ausencia de la base temporal.
No se registró la salida final de la transacción ni la revocación
de permisos. Los paquetes se actualizaron a 0.8.0 y se indicó
sincronizar la configuración interna de backend y frontend.

En el cierre posterior, HU-010 fue consolidada y publicada mediante
el commit `33d211c`. DT-001 sigue registrada como mejora técnica
no bloqueante. Las observaciones anteriores corresponden al momento
de la redacción de aquel registro histórico.

---

### Cierre de HU-011

El 05/12/2026 se completaron los bloques 01 a 11, con el CHECK
funcional 18/18 y las verificaciones técnicas satisfactorias.
Se confirmó la limpieza del contexto demostrativo y se actualizó
la versión de paquetes y constantes internas a 0.9.0.
Se seleccionaron las capturas 77 a 82; no se requieren evidencias
redundantes de cada control. La documentación y Git permanecen en
curso. No se ha comprobado todavía la restauración del respaldo,
la prueba física móvil ni una regresión conjunta de las nueve
integraciones. DT-001 permanece abierta como mejora no bloqueante.

---

## 👨‍💻 Autor

**Francisco Bacalini**

Estudiante de la Tecnicatura en Programación.

Argentina.

Proyecto personal de ingeniería de software
aplicada a la organización deportiva.

---

**ALTO-SISTEMA | Tecnología aplicada al fútbol amateur.**

© 2026 Francisco Bacalini.
