import {
    createContext,
    useContext,
    useEffect,
    useRef,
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

import {
    api,
    EVENTO_SESION_EXPIRADA,
    renovarGeneracionSesion
} from './services/api';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Torneos from './pages/Torneos';
import Ediciones from './pages/Ediciones';
import Categorias from './pages/Categorias';
import Equipos from './pages/Equipos';
import Partidos from './pages/Partidos';
import IdentidadVisual from './pages/IdentidadVisual';
import ModuloPendiente from './pages/ModuloPendiente';

import AppLayout from './layouts/AppLayout';

import ProveedorContextoDeportivo from './contexts/ProveedorContextoDeportivo';

import DialogoCambioContexto from './components/DialogoCambioContexto';

import RequiereContextoDeportivo from './components/RequiereContextoDeportivo';

import './App.css';


/* ==================================================
   REGISTRO DE MÓDULOS IMPLEMENTADOS
   ================================================== */

const COMPONENTES_MODULOS = Object.freeze({
    torneos: Torneos,
    equipos: Equipos,
    partidos: Partidos
});


/* ==================================================
   CONTEXTO DE SESIÓN
   ================================================== */

const ContextoSesion = createContext(null);



function LayoutAutenticado() {

    const sesion = useContext(ContextoSesion);

    return (

        <ProveedorContextoDeportivo>

            <AppLayout
                usuario={sesion.usuario}
                onLogout={sesion.cerrarSesion}
                cerrandoSesion={sesion.cerrandoSesion}
                error={sesion.error}
            />

            <DialogoCambioContexto />

        </ProveedorContextoDeportivo>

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

                const contenido = Componente

                    ? <Componente />

                    : <ModuloPendiente
                        id={modulo.id}
                        titulo={modulo.titulo}
                        descripcion={modulo.descripcion}
                    />;

                return (

                    <Route
                        key={modulo.id}
                        path={modulo.ruta}
                        element={

                            modulo.requiereContexto

                                ? <RequiereContextoDeportivo
                                    titulo={modulo.titulo}
                                >

                                    {contenido}

                                </RequiereContextoDeportivo>

                                : contenido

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

    const cicloSesionRef = useRef(0);


    /* DETECCION GLOBAL DE SESION EXPIRADA */

    useEffect(() => {

        function gestionarSesionExpirada() {

            cicloSesionRef.current++;

            setUsuario(null);

            setCerrandoSesion(false);

            setError('');

        }

        window.addEventListener(
            EVENTO_SESION_EXPIRADA,
            gestionarSesionExpirada
        );

        return () => {

            window.removeEventListener(
                EVENTO_SESION_EXPIRADA,
                gestionarSesionExpirada
            );

        };

    }, []);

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

        cicloSesionRef.current++;

        renovarGeneracionSesion();

        setError('');

        setCerrandoSesion(false);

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

        const cicloActual = cicloSesionRef.current;

        setCerrandoSesion(true);

        setError('');

        try {

            await api.post('/auth/logout');

            if (
                cicloActual !== cicloSesionRef.current
            ) {
                return;
            }

            renovarGeneracionSesion();

            setUsuario(null);

        } catch {

            if (
                cicloActual === cicloSesionRef.current
            ) {

                setError(
                    'No se pudo cerrar la sesión. Intentá nuevamente.'
                );

            }

        } finally {

            if (
                cicloActual === cicloSesionRef.current
            ) {

                setCerrandoSesion(false);

            }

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