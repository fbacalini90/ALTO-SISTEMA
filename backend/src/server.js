const { APP_CONFIG } = require('./config/app.config');

const express = require('express');
const cors = require('cors');

const {
    pool,
    testConnection
} = require('./config/database');

const {
    sessionMiddleware,
    sessionStore
} = require('./config/session');

const { requireAuth } = require('./middlewares/auth');

const authRoutes = require('./routes/auth.routes');
const torneoRoutes = require('./routes/torneo.routes');
const edicionRoutes = require('./routes/edicion.routes');
const categoriaRoutes = require('./routes/categoria.routes');
const identidadVisualRoutes = require('./routes/identidadVisual.routes');
const contextoRoutes = require('./routes/contexto.routes');
const equipoRoutes = require('./routes/equipo.routes');
const inscripcionRoutes = require('./routes/inscripcion.routes');
const zonaRoutes = require('./routes/zona.routes');
const asignacionZonaRoutes = require('./routes/asignacionZona.routes');
const jornadaRoutes = require('./routes/jornada.routes');
const partidoRoutes = require('./routes/partido.routes');

const app = express();

const {
    nombre,
    version,
    servidor
} = APP_CONFIG;


/* ==================================================
   CONFIGURACION GENERAL
   ================================================== */

app.disable('x-powered-by');

app.use(cors({
    origin: servidor.frontendUrl,
    credentials: true
}));


/* ==================================================
   PROCESAMIENTO DE SOLICITUDES JSON
   ================================================== */

const procesadorJsonGeneral = express.json({
    limit: servidor.limiteJson
});

const procesadorJsonImportacion = express.json({
    limit: '3mb'
});

const rutaImportacionFixture =
    /^\/api\/torneos\/[^/]+\/ediciones\/[^/]+\/categorias\/[^/]+\/partidos\/importacion\/(?:previsualizar|confirmar)\/?$/i;

app.use((req, res, next) => {
    const esImportacionFixture =
        req.method === 'POST' &&
        rutaImportacionFixture.test(req.path);

    const procesador = esImportacionFixture

        ? procesadorJsonImportacion

        : procesadorJsonGeneral;

    return procesador(req, res, next);
});


/* ==================================================
   PROTECCION DE SOLICITUDES
   ================================================== */

app.use((req, res, next) => {
    const metodosProtegidos = [
        'POST',
        'PUT',
        'PATCH',
        'DELETE'
    ];

    if (metodosProtegidos.includes(req.method)) {
        const origen = req.get('origin');

        if (origen !== servidor.frontendUrl) {
            return res.status(403).json({
                mensaje: 'Origen de solicitud no autorizado.'
            });
        }
    }

    next();
});


/* ==================================================
   SESIONES PERSISTENTES
   ================================================== */

app.use(sessionMiddleware);


/* ==================================================
   CONTROL DE CACHE
   ================================================== */

app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');

    next();
});


/* ==================================================
   RUTA PUBLICA DEL SERVIDOR
   ================================================== */

app.get('/', (req, res) => {
    res.json({
        sistema: nombre,
        version,
        mensaje: 'Servidor funcionando correctamente'
    });
});


/* ==================================================
   ESTADO DE LA INFRAESTRUCTURA
   ================================================== */

app.get('/api/health', async (req, res) => {
    try {
        await pool.query('SELECT 1');

        res.json({
            sistema: nombre,
            version,
            backend: 'ONLINE',
            database: 'ONLINE'
        });

    } catch (error) {
        console.error(error.message);

        res.status(503).json({
            sistema: nombre,
            version,
            backend: 'ONLINE',
            database: 'OFFLINE'
        });
    }
});


/* ==================================================
   RUTAS DE AUTENTICACION
   ================================================== */

app.use('/api/auth', authRoutes);


/* ==================================================
   MODULO DE CONTEXTO DEPORTIVO
   ================================================== */

app.use('/api/contexto', contextoRoutes);


/* ==================================================
   MODULO DE IDENTIDAD VISUAL
   ================================================== */

app.use(
    '/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId/identidad-visual',
    identidadVisualRoutes
);

app.use(
    '/api/torneos/:torneoId/ediciones/:edicionId/identidad-visual',
    identidadVisualRoutes
);

app.use(
    '/api/torneos/:torneoId/identidad-visual',
    identidadVisualRoutes
);


/* ==================================================
   MODULO DE INSCRIPCIONES DEPORTIVAS
   ================================================== */

app.use(
    '/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId/inscripciones',
    inscripcionRoutes
);


/* ==================================================
   MODULO DE ASIGNACIONES A ZONAS
   ================================================== */

app.use(
    '/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId/zonas',
    asignacionZonaRoutes
);


/* ==================================================
   MODULO DE ZONAS DEPORTIVAS
   ================================================== */

app.use(
    '/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId/zonas',
    zonaRoutes
);


/* ==================================================
   MODULO DE PARTIDOS DEPORTIVOS
   ================================================== */

app.use(
    [
        '/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId/partidos',
        '/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId/jornadas/:jornadaId/partidos'
    ],
    requireAuth
);

app.use(
    '/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId',
    partidoRoutes
);


/* ==================================================
   MODULO DE JORNADAS DEPORTIVAS
   ================================================== */

app.use(
    '/api/torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId/jornadas',
    requireAuth,
    jornadaRoutes
);


/* ==================================================
   MODULO DE CATEGORIAS
   ================================================== */

app.use(
    '/api/torneos/:torneoId/ediciones/:edicionId/categorias',
    categoriaRoutes
);


/* ==================================================
   MODULO DE EDICIONES
   ================================================== */

app.use(
    '/api/torneos/:torneoId/ediciones',
    edicionRoutes
);


/* ==================================================
   MODULO DE TORNEOS
   ================================================== */

app.use('/api/torneos', torneoRoutes);


/* ==================================================
   MODULO DE EQUIPOS
   ================================================== */

app.use('/api/equipos', equipoRoutes);


/* ==================================================
   RUTA PRIVADA DE PRUEBA
   ================================================== */

app.get('/api/privado', requireAuth, (req, res) => {
    res.json({
        mensaje: 'Acceso autorizado.',
        usuario: req.usuario
    });
});


/* ==================================================
   RUTAS INEXISTENTES
   ================================================== */

app.use((req, res) => {
    res.status(404).json({
        mensaje: 'Ruta no encontrada.'
    });
});


/* ==================================================
   MANEJO GENERAL DE ERRORES
   ================================================== */

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }


    /* SOLICITUD DEMASIADO GRANDE */

    if (error.type === 'entity.too.large') {
        return res.status(413).json({
            mensaje: 'La solicitud supera el tamaño máximo permitido.'
        });
    }


    /* JSON INVALIDO */

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            mensaje: 'El contenido JSON de la solicitud es inválido.'
        });
    }


    /* ERROR INTERNO INESPERADO */

    console.error(error.message);

    return res.status(500).json({
        mensaje: 'Error interno del servidor.'
    });
});


/* ==================================================
   INICIO DEL SERVIDOR
   ================================================== */

async function startServer() {
    try {
        await testConnection();

        await sessionStore.onReady();

        app.listen(
            servidor.puerto,
            servidor.host,
            () => {
                console.log('================================');

                console.log(`${nombre} v${version}`);

                console.log(
                    `Servidor: http://${servidor.host}:${servidor.puerto}`
                );

                console.log(
                    `Entorno: ${APP_CONFIG.entorno}`
                );

                console.log('Base de datos: ONLINE');
                console.log('Sesiones MySQL: ONLINE');
                console.log('Autenticacion: HABILITADA');

                console.log('Modulo de torneos: HABILITADO');
                console.log('Modulo de ediciones: HABILITADO');
                console.log('Modulo de categorias: HABILITADO');
                console.log('Modulo de identidad visual: HABILITADO');
                console.log('Modulo de contexto deportivo: HABILITADO');
                console.log('Modulo de equipos: HABILITADO');
                console.log('Modulo de inscripciones deportivas: HABILITADO');
                console.log('Modulo de zonas deportivas: HABILITADO');
                console.log('Modulo de asignaciones a zonas: HABILITADO');
                console.log('Modulo de jornadas deportivas: HABILITADO');
                console.log('Modulo de partidos deportivos: HABILITADO');
                console.log('Importacion Excel de fixture: HABILITADA');

                console.log(
                    `Limite JSON general: ${servidor.limiteJson}`
                );

                console.log(
                    'Limite JSON importacion de fixture: 3mb'
                );

                console.log('================================');
            }
        );

    } catch (error) {
        console.error('Error al iniciar el servidor:');
        console.error(error.message);

        await pool.end();

        process.exit(1);
    }
}

startServer();