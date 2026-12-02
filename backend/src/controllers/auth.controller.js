
const { APP_CONFIG } = require('../config/app.config');
const authService = require('../services/auth.service');

const { conBloqueoSesion } = require(
    '../utils/sesion.lock'
);


/* INICIO DE SESION */

async function login(req, res) {

    const { usuario, password } = req.body || {};

    try {

        const administrador = await authService.autenticar(
            usuario,
            password
        );

        return await conBloqueoSesion(

            req.sessionID,

            async () => {

                /* REGENERAR SESION */

                try {

                    await new Promise((resolve, reject) => {

                        req.session.regenerate(error => {

                            if (error) {
                                reject(error);
                                return;
                            }

                            resolve();

                        });

                    });

                } catch (error) {

                    req.session = null;

                    return res.status(500).json({
                        mensaje: 'No se pudo iniciar la sesión.'
                    });

                }


                /* INICIALIZAR NUEVA SESION */

                req.session.usuarioId = administrador.id;

                delete req.session.contextoDeportivo;


                /* PERSISTIR SESION */

                try {

                    await new Promise((resolve, reject) => {

                        req.session.save(error => {

                            if (error) {
                                reject(error);
                                return;
                            }

                            resolve();

                        });

                    });

                } catch (error) {

                    req.session = null;

                    return res.status(500).json({
                        mensaje: 'No se pudo guardar la sesión.'
                    });

                }


                return res.json({
                    mensaje: 'Sesión iniciada correctamente.',
                    usuario: administrador
                });

            }

        );

    } catch (error) {

        if (error instanceof authService.AuthError) {

            return res.status(error.status).json({
                mensaje: error.message
            });

        }

        console.error('Error de login:', error.message);

        return res.status(500).json({
            mensaje: 'Error interno del servidor.'
        });

    }

}


/* CONSULTA DE SESION ACTUAL */

function me(req, res) {

    return res.json({
        autenticado: true,
        usuario: req.usuario
    });

}


/* CIERRE DE SESION */

async function logout(req, res) {

    try {

        return await conBloqueoSesion(

            req.sessionID,

            async () => {

                await new Promise((resolve, reject) => {

                    req.session.destroy(error => {

                        if (error) {
                            reject(error);
                            return;
                        }

                        resolve();

                    });

                });

                res.clearCookie('alto.sid', {
                    path: '/',
                    httpOnly: true,
                    sameSite: 'lax',
                    secure: APP_CONFIG.entorno === 'production'
                });

                return res.json({
                    mensaje: 'Sesión cerrada correctamente.'
                });

            }

        );

    } catch (error) {

        req.session = null;

        console.error(
            'Error de cierre de sesión:',
            error.message
        );

        return res.status(500).json({
            mensaje: 'No se pudo cerrar la sesión.'
        });

    }

}


/* EXPORTACIONES */

module.exports = {
    login,
    me,
    logout
};
