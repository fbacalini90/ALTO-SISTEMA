import {
    createContext,
    useContext,
    useEffect,
    useState
} from 'react';

import {
    createBrowserRouter,
    createRoutesFromElements,
    RouterProvider,
    Route,
    Navigate
} from 'react-router-dom';

import { APP_CONFIG } from './config/app.config';

import {
    MODULOS_SECUNDARIOS
} from './config/modulos.config';

import { api } from './services/api';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Torneos from './pages/Torneos';
import Ediciones from './pages/Ediciones';
import Categorias from './pages/Categorias';
import IdentidadVisual from './pages/IdentidadVisual';
import ModuloPendiente from './pages/ModuloPendiente';

import AppLayout from './layouts/AppLayout';

import './App.css';


/* ==================================================
   REGISTRO DE MÓDULOS IMPLEMENTADOS
   ================================================== */

const COMPONENTES_MODULOS = Object.freeze({
    torneos: Torneos
});


/* ==================================================
   CONTEXTO DE SESIÓN
   ================================================== */

const ContextoSesion = createContext(null);


function LayoutAutenticado() {

    const sesion = useContext(ContextoSesion);

    return (

        <AppLayout
            usuario={sesion.usuario}
            onLogout={sesion.cerrarSesion}
            cerrandoSesion={sesion.cerrandoSesion}
            error={sesion.error}
        />

    );

}


/* ==================================================
   ENRUTADOR DE LA APLICACIÓN
   ================================================== */

const router = createBrowserRouter(

    createRoutesFromElements(

        <Route
            path="/"
            element={<LayoutAutenticado />}
        >

            {/* PANEL PRINCIPAL */}

            <Route
                index
                element={<Dashboard />}
            />


            {/* MÓDULOS DEL SISTEMA */}

            {MODULOS_SECUNDARIOS.map((modulo) => {

                const Componente =
                    COMPONENTES_MODULOS[modulo.id];

                return (

                    <Route
                        key={modulo.id}
                        path={modulo.ruta}
                        element={
                            Componente

                                ? <Componente />

                                : <ModuloPendiente
                                    id={modulo.id}
                                    titulo={modulo.titulo}
                                    descripcion={modulo.descripcion}
                                />
                        }
                    />

                );

            })}


            {/* EDICIONES DE UN TORNEO */}

            <Route
                path="torneos/:torneoId/ediciones"
                element={<Ediciones />}
            />


            {/* CATEGORÍAS DE UNA EDICIÓN */}

            <Route
                path="torneos/:torneoId/ediciones/:edicionId/categorias"
                element={<Categorias />}
            />


            {/* IDENTIDAD VISUAL DE UN TORNEO */}

            <Route
                path="torneos/:torneoId/identidad-visual"
                element={<IdentidadVisual />}
            />


            {/* IDENTIDAD VISUAL DE UNA EDICIÓN */}

            <Route
                path="torneos/:torneoId/ediciones/:edicionId/identidad-visual"
                element={<IdentidadVisual />}
            />


            {/* IDENTIDAD VISUAL DE UNA CATEGORÍA */}

            <Route
                path="torneos/:torneoId/ediciones/:edicionId/categorias/:categoriaId/identidad-visual"
                element={<IdentidadVisual />}
            />


            {/* RUTAS INEXISTENTES */}

            <Route
                path="*"
                element={
                    <Navigate
                        to="/"
                        replace
                    />
                }
            />

        </Route>

    )

);


/* ==================================================
   APLICACIÓN PRINCIPAL
   ================================================== */

function App() {

    const [usuario, setUsuario] = useState(null);

    const [verificando, setVerificando] =
        useState(true);

    const [cerrandoSesion, setCerrandoSesion] =
        useState(false);

    const [error, setError] = useState('');


    /* VERIFICACIÓN DE SESIÓN */

    useEffect(() => {

        const controller = new AbortController();

        async function verificarSesion() {

            try {

                const datos = await api.get(
                    '/auth/me',
                    {
                        signal: controller.signal
                    }
                );

                if (!controller.signal.aborted) {

                    setUsuario(datos.usuario);

                }

            } catch {

                if (!controller.signal.aborted) {

                    setUsuario(null);

                }

            } finally {

                if (!controller.signal.aborted) {

                    setVerificando(false);

                }

            }

        }

        verificarSesion();

        return () => controller.abort();

    }, []);


    /* INICIO DE SESIÓN */

    function iniciarSesion(usuarioAutenticado) {

        setError('');

        setUsuario(usuarioAutenticado);

    }


    /* CIERRE DE SESIÓN */

    async function cerrarSesion() {

        if (cerrandoSesion) {
            return;
        }

        const eventoSalida = new Event(
            'alto:solicitar-cierre-sesion',
            {
                cancelable: true
            }
        );

        if (!window.dispatchEvent(eventoSalida)) {
            return;
        }

        setCerrandoSesion(true);

        setError('');

        try {

            await api.post('/auth/logout');

            setUsuario(null);

        } catch {

            setError(
                'No se pudo cerrar la sesión. Intentá nuevamente.'
            );

        } finally {

            setCerrandoSesion(false);

        }

    }


    /* PANTALLA DE CARGA */

    if (verificando) {

        return (

            <main
                className="app-carga-inicial"
                aria-busy="true"
            >

                <h1>{APP_CONFIG.nombre}</h1>

                <div
                    className="app-carga-estado"
                    role="status"
                >

                    <span
                        className="as-spinner"
                        aria-hidden="true"
                    />

                    <p>Verificando sesión...</p>

                </div>

            </main>

        );

    }


    /* ACCESO PRIVADO */

    if (!usuario) {

        return (

            <Login onLogin={iniciarSesion} />

        );

    }


    /* APLICACIÓN AUTENTICADA */

    return (

        <ContextoSesion.Provider
            value={{
                usuario,
                cerrarSesion,
                cerrandoSesion,
                error
            }}
        >

            <RouterProvider router={router} />

        </ContextoSesion.Provider>

    );

}


export default App;