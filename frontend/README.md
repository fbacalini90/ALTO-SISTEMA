# ALTO-SISTEMA — Frontend

Interfaz web administrativa del sistema integral de gestión deportiva.

- Versión de ALTO-SISTEMA: **0.5.0**.
- Sistema de Diseño: **1.0**.
- Incremento actual: HU-007 — Identidad visual de competiciones.
- Estado: HU-006 consolidada (`7ef577e`); HU-007 aprobada el 30/11/2026; consolidación Git pendiente.

## 1. Tecnologías

- React y React Router.
- Vite.
- JavaScript y CSS.
- Lucide React.
- Fontsource (Barlow Condensed e Inter).
- ESLint.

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
│   ├── layouts/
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
│   │   └── IdentidadVisual.css
│   ├── components/
│   │   ├── SelectorColor.jsx / SelectorColor.css
│   │   ├── GestorLogo.jsx / GestorLogo.css
│   │   └── VistaPreviaIdentidad.jsx / VistaPreviaIdentidad.css
│   ├── services/
│   │   ├── api.js
│   │   └── identidadVisual.service.js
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

La comunicación HTTP se centraliza en `src/services/api.js`, con inclusión de credenciales de sesión, tratamiento de errores y soporte de cancelación de solicitudes.
Las validaciones de la interfaz no sustituyen los controles de autenticación, origen e integridad del backend.

## 5. Funcionalidades disponibles

| Pantalla | Responsabilidad |
|---|---|
| Acceso privado | Autenticación y acceso administrativo |
| Dashboard | Indicadores y accesos rápidos |
| TORNEOS | Creación, consulta, edición, archivado, reactivación y eliminación |
| EDICIONES | Administración de las ediciones de un torneo |
| CATEGORÍAS | Administración de categorías por edición |
| IDENTIDAD VISUAL | Editor contextual de colores y logotipos |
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

Los torneos archivados permiten consultar, editar, finalizar y eliminar ediciones sin dependencias, pero no crear, iniciar ni reabrir ediciones. Las restricciones definitivas se aplican en el backend.
Las fechas no modifican automáticamente el estado deportivo. Las categorías se incorporaron en HU-006; el selector global de contexto permanece pendiente.

### Gestión de CATEGORÍAS — HU-006

Ruta privada: `/torneos/:torneoId/ediciones/:edicionId/categorias`.
Acceso desde GESTIONAR CATEGORÍAS en EDICIONES. Incluye indicadores
independientes de filtros, búsqueda, creación, edición, archivado,
reactivación y eliminación con confirmación. Nombre único por edición;
no se modifica el contexto padre. Se respetan restricciones deportivas
y se muestran indicadores de categorías y activas en EDICIONES.

### Identidad visual — HU-007

El acceso IDENTIDAD VISUAL se integra en las tarjetas de TORNEOS,
EDICIONES y CATEGORÍAS, sin nueva opción del menú lateral. Las rutas
privadas corresponden a las rutas de la API sin el prefijo `/api`.
`IdentidadVisual.jsx` reutiliza `SelectorColor`, `GestorLogo` y
`VistaPreviaIdentidad`, con hojas CSS propias y un servicio contextual.
El selector incorpora campo de saturación y brillo, control de tono,
HEX sincronizado, muestras rápidas y EyeDropper cuando está disponible.
La alternativa manual permanece disponible. Se muestra el origen de
cada propiedad y una vista previa ilustrativa con tabla de muestra.
El contraste se informa de forma orientativa (4,5:1 para texto/fondo y
secundario/principal, 3:1 para acento/fondo); no bloquea el guardado ni
constituye una auditoría de accesibilidad.

App.jsx utiliza `createBrowserRouter`, `createRoutesFromElements` y
`RouterProvider`, con contexto de sesión y una instancia estable del
router. El editor utiliza `useBlocker` y un diálogo modal para VOLVER,
menú lateral e historial interno. `beforeunload` solicita confirmación
al recargar o cerrar la pestaña según las capacidades del navegador.
El evento cancelable `alto:solicitar-cierre-sesion` se emite antes de
llamar al endpoint de logout. Cancelar conserva el borrador; confirmar
lo descarta al salir. Durante guardado se impide confirmar una salida
interna o cerrar sesión. La advertencia de recarga nativa no garantiza
impedir el cierre del navegador. No se generaliza este bloqueo a otros
módulos que no lo implementen.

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

PNG, JPEG y WEBP estáticos, hasta 2 MiB (2.097.152 bytes) y dimensiones
máximas de 4096 × 4096 px, hasta 16.777.216 píxeles. El backend valida
MIME, firma, metadatos y decodificación completa mediante Sharp; rechaza
animaciones y archivos inválidos. Se conservan los bytes originales,
incluidos los metadatos que pudieran contener. No se promete saneamiento
de metadatos. La interfaz realiza comprobaciones preliminares que no
sustituyen las del servidor. El logo se guarda por separado de los colores.

El servicio HTTP central añade `getBlob` y `putBlob`; no incluye
BLOB en respuestas JSON ni codifica imágenes en base64. Las URL de
previsualización se liberan al cambiar o desmontar el editor.

## 6. Sistema de Diseño

Se mantiene el Sistema de Diseño v1.0, incorporado durante HU-004:

- Identidad institucional oscura y azul eléctrico `#3333FF`.
- Barlow Condensed para encabezados e Inter para la interfaz.
- Design Tokens centralizados y componentes CSS reutilizables con prefijo `as-`.
- Estados de EDICIONES identificados con texto y color: planificada (azul), en curso (verde) y finalizada (gris).
- Distribución responsive y acciones destructivas diferenciadas.

Los estilos particulares de EDICIONES se encuentran en `src/pages/Ediciones.css`.
La identidad institucional es independiente de las identidades visuales configurables de las competiciones.

## 7. Comandos de desarrollo

Ejecutar desde `frontend`:

| Comando | Responsabilidad |
|---|---|
| `npm ci` | Instalación reproducible de dependencias |
| `npm run dev` | Servidor de desarrollo |
| `npm run lint` | Análisis estático |
| `npm run build` | Compilación de producción en `dist/` |
| `npm run preview` | Vista previa local de la compilación |

No versionar `node_modules/`, `dist/` ni archivos privados de entorno.
La vista previa de Vite no constituye un despliegue de producción.

## 8. Verificaciones históricas de HU-005

- ESLint: ejecución satisfactoria, sin errores informados.
- Compilación de producción: exitosa (2,52 s en el entorno local).
- Validación funcional y responsive: 17/17 controles confirmados durante HU-005, incluyendo comprobaciones integradas con el backend.
- Simulación móvil en navegador: 390 × 844 px, confirmada por el administrador.
- Pruebas automatizadas del backend: 105/105, acumuladas mediante ejecuciones separadas.

Las ejecuciones de lint, build y pruebas automatizadas precedieron al cambio de numeración a 0.3.0. La coherencia de versiones y los reinicios de los servidores principales se verificaron posteriormente. Los resultados del backend no constituyen pruebas automatizadas de la interfaz.

Permanecen pendientes las pruebas automatizadas del frontend, las pruebas visuales automatizadas, la validación en dispositivos físicos y la auditoría formal de accesibilidad. HU-005 fue posteriormente consolidada en `ccfb4d2`. HU-006 fue consolidada en `7ef577e`.

### Verificaciones de HU-006 y HU-007

HU-006: 217/217 pruebas acumuladas de backend, 17 controles funcionales,
adaptación móvil emulada y cierre aprobado. HU-007:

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
| Publicación de v0.5.0 | Pendiente de commit y push |

La ejecución de `npm test` duró 1545,4563 ms. Las cinco integraciones
se aprobaron por separado durante HU-007; el total no cuenta sus
controles internos ni repeticiones como pruebas adicionales.
Las auditorías y duraciones corresponden al entorno y momento de ejecución.

El administrador confirmó el arranque del backend y el Dashboard v0.5.0,
la limpieza de registros demostrativos, las ocho evidencias (42 acumuladas)
y la aprobación integral de HU-007. Quedan la revisión final de Git,
el commit y el push. El build de 2,44 s precedió al cambio de versión;
no se documenta una nueva compilación posterior. La validación
móvil física, la confirmación visual específica de WEBP (validado en
backend), la restauración efectiva del respaldo, las pruebas de carga
y la auditoría formal de accesibilidad no se han acreditado.

El editor no sustituye las publicaciones PNG de ETAPA 10. La protección
contra cambios pendientes se limita al editor de identidad visual.
No existen pruebas visuales automatizadas del frontend documentadas.

## 9. Documentación oficial

- [README principal](../README.md)
- [Arquitectura](../docs/ARQUITECTURA.md)
- [Normas de desarrollo](../docs/DESARROLLO.md)
- [Manual de mantenimiento](../docs/MANTENIMIENTO.md)
- [Modelo multitorneo](../docs/MODELO_MULTITORNEO.md)
- [Sistema de Diseño](../docs/SISTEMA_DE_DISENO.md)

La documentación principal constituye la referencia para las reglas deportivas y operativas. Este README describe exclusivamente el frontend y no modifica las decisiones de negocio aprobadas.

---

**ALTO-SISTEMA | Tecnología aplicada al fútbol amateur.**
