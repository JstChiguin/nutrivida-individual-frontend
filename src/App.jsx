import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import MarcoAplicacion from './components/layout/MarcoAplicacion.jsx';
import RutaProtegida from './rutas/RutaProtegida.jsx';
import RequiereEntorno from './rutas/RequiereEntorno.jsx';
import Inicio from './components/paginas/Inicio.jsx';
import { DEMOSTRACION_LOCAL } from './configuracion/entorno.js';
const Servicios = lazy(() => import('./components/paginas/Servicios.jsx'));
const DetalleServicio = lazy(() => import('./components/paginas/DetalleServicio.jsx'));
const Nutricionistas = lazy(() => import('./components/paginas/Nutricionistas.jsx'));
const Contacto = lazy(() => import('./components/paginas/Contacto.jsx'));
const Blog = lazy(() => import('./paginas/Blog.jsx'));
const ArticuloBlog = lazy(() => import('./paginas/ArticuloBlog.jsx'));
const Nosotros = lazy(() => import('./paginas/Nosotros.jsx'));
const IniciarSesion = lazy(() => import('./paginas/IniciarSesion.jsx'));
const Registro = lazy(() => import('./paginas/Registro.jsx'));
const Perfil = lazy(() => import('./paginas/Perfil.jsx'));
const MisCitas = lazy(() => import('./paginas/MisCitas.jsx'));
const SolicitarCita = lazy(() => import('./paginas/SolicitarCita.jsx'));
const MisPagos = lazy(() => import('./paginas/MisPagos.jsx'));
const Agenda = lazy(() => import('./paginas/Agenda.jsx'));
const PacientesAtendidos = lazy(() => import('./paginas/PacientesAtendidos.jsx'));
const FichaClinica = lazy(() => import('./paginas/FichaClinica.jsx'));
const Seguimiento = lazy(() => import('./paginas/Seguimiento.jsx'));
const PlanesAlimentarios = lazy(() => import('./paginas/PlanesAlimentarios.jsx'));
const Administracion = lazy(() => import('./paginas/Administracion.jsx'));
const Reportes = lazy(() => import('./paginas/Reportes.jsx'));
const NoEncontrada = lazy(() => import('./paginas/PaginasDeError.jsx').then((modulo) => ({ default: modulo.NoEncontrada })));
const SinPermiso = lazy(() => import('./paginas/PaginasDeError.jsx').then((modulo) => ({ default: modulo.SinPermiso })));

export default function App() {
  return (
    <Routes>
      <Route element={<MarcoAplicacion />}>
        <Route index element={<Inicio />} />
        <Route path="blog" element={<Blog />} />
        <Route path="blog/:slug" element={<ArticuloBlog />} />
        <Route path="nosotros" element={<Nosotros />} />
        <Route path="sin-permiso" element={<SinPermiso />} />

        <Route element={<RequiereEntorno />}>
          <Route path="servicios" element={<Servicios />} />
          <Route path="servicios/:servicioId" element={<DetalleServicio />} />
          <Route path="nutricionistas" element={<Nutricionistas />} />
          <Route path="contacto" element={<Contacto />} />
          <Route path="iniciar-sesion" element={<IniciarSesion />} />
          <Route path="registro" element={DEMOSTRACION_LOCAL ? <Navigate to="/iniciar-sesion" replace /> : <Registro />} />

          <Route element={<RutaProtegida />}>
            <Route path="perfil" element={<Perfil />} />
          </Route>

          <Route element={<RutaProtegida roles={['PACIENTE']} />}>
            <Route path="mis-citas" element={<MisCitas />} />
            <Route path="mis-citas/nueva" element={<SolicitarCita />} />
            <Route path="mis-pagos" element={<MisPagos />} />
            <Route path="ficha-clinica" element={<FichaClinica />} />
            <Route path="seguimiento" element={<Seguimiento />} />
            <Route path="planes-alimentarios" element={<PlanesAlimentarios />} />
          </Route>

          <Route element={<RutaProtegida roles={['NUTRICIONISTA']} />}>
            <Route path="agenda" element={<Agenda />} />
            <Route path="pacientes" element={<PacientesAtendidos />} />
            <Route path="pacientes/:pacienteId/ficha-clinica" element={<FichaClinica />} />
            <Route path="pacientes/:pacienteId/seguimiento" element={<Seguimiento />} />
            <Route path="pacientes/:pacienteId/planes-alimentarios" element={<PlanesAlimentarios />} />
          </Route>

          <Route element={<RutaProtegida roles={['ADMINISTRADOR']} />}>
            <Route path="administracion" element={<Administracion />} />
            <Route path="reportes" element={<Reportes />} />
          </Route>
        </Route>

        <Route path="*" element={<NoEncontrada />} />
      </Route>
    </Routes>
  );
}
