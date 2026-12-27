import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Boton } from '../components/ui/Boton.jsx';
import { CampoTexto } from '../components/ui/Campo.jsx';
import { CampoContrasena } from '../components/ui/CampoContrasena.jsx';
import { Mensaje } from '../components/ui/EstadoConsulta.jsx';
import AccesoDemostracion from '../components/paginas/AccesoDemostracion.jsx';
import { DEMOSTRACION_AISLADA, DEMOSTRACION_LOCAL } from '../configuracion/entorno.js';
import { useAutenticacion } from '../hooks/useAutenticacion.js';
import { describirError } from '../servicios/clienteApi.js';
import { validarCorreo } from '../utils/validadores.js';
import { AVISO_RESERVA, esDestinoDeReserva } from '../utils/reserva.js';
import '../estilos/acceso.css';

const RUTA_INICIAL_POR_ROL = {
  PACIENTE: '/mis-citas',
  NUTRICIONISTA: '/agenda',
  ADMINISTRADOR: '/administracion',
};

export default function IniciarSesion() {
  const { iniciarSesion, autenticado, usuario, avisoSesion } = useAutenticacion();
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const [valores, setValores] = useState({ correo: '', contrasena: '' });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (autenticado) {
    const destino = DEMOSTRACION_LOCAL && usuario.rol !== 'PACIENTE' ? null : ubicacion.state?.desde;
    return <Navigate to={destino ?? RUTA_INICIAL_POR_ROL[usuario.rol]} replace />;
  }

  const manejarCambio = (evento) => setValores({ ...valores, [evento.target.name]: evento.target.value });

  const manejarEnvio = async (evento) => {
    evento.preventDefault();
    const nuevosErrores = {
      correo: validarCorreo(valores.correo),
      contrasena: valores.contrasena ? null : 'La contraseña es obligatoria',
    };
    setErrores(nuevosErrores);
    if (nuevosErrores.correo || nuevosErrores.contrasena) {
      return;
    }
    setEnviando(true);
    setErrorGeneral('');
    try {
      const sesion = await iniciarSesion(valores.correo.trim(), valores.contrasena);
      navegar(ubicacion.state?.desde ?? RUTA_INICIAL_POR_ROL[sesion.rol], { replace: true });
    } catch (error) {
      setErrorGeneral(describirError(error));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="acceso-pagina">
      <div className="acceso-tarjeta acceso-tarjeta-sesion">
        <aside className="acceso-panel" aria-hidden="true">
          <img
            className="acceso-panel-foto"
            src="/img/acceso/inicio-sesion-490.webp"
            srcSet="/img/acceso/inicio-sesion-368.webp 368w, /img/acceso/inicio-sesion-490.webp 490w"
            sizes="(min-width: 992px) 440px, 0px"
            alt=""
            width="490"
            height="575"
            loading="lazy"
            decoding="async"
          />
          <div className="acceso-panel-texto-caja">
            <p className="acceso-panel-titulo">Tu bienestar comienza aquí</p>
            <p className="acceso-panel-texto">Gestiona tus citas, tu seguimiento nutricional y tus planes alimentarios.</p>
          </div>
        </aside>
        <div className="acceso-contenido">
          <header className="acceso-cabecera">
            <h1>{DEMOSTRACION_LOCAL ? 'Demostración' : 'Iniciar sesión'}</h1>
            <p>{DEMOSTRACION_LOCAL ? 'Explora NutriVida con datos ficticios.' : 'Ingresa con tu cuenta de NutriVida.'}</p>
          </header>
          {esDestinoDeReserva(ubicacion.state?.desde) && <Mensaje tipo="exito">{AVISO_RESERVA}</Mensaje>}
          <Mensaje>{avisoSesion}</Mensaje>
          {DEMOSTRACION_AISLADA && <AccesoDemostracion />}
          <Mensaje>{errorGeneral}</Mensaje>
          {!DEMOSTRACION_AISLADA && (
          <form onSubmit={manejarEnvio} noValidate>
            <CampoTexto etiqueta="Correo electrónico" id="correo" type="email" autoComplete="email" obligatorio
              value={valores.correo} onChange={manejarCambio} error={errores.correo} />
            <CampoContrasena etiqueta="Contraseña" id="contrasena" autoComplete="current-password" obligatorio
              value={valores.contrasena} onChange={manejarCambio} error={errores.contrasena} />
            <Boton type="submit" className="acceso-boton" cargando={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</Boton>
          </form>
          )}
          {!DEMOSTRACION_AISLADA && (
          <p className="acceso-alternativa">
            ¿Aún no tienes cuenta? <Link to="/registro" state={ubicacion.state}>Regístrate</Link>
          </p>
          )}
        </div>
      </div>
    </div>
  );
}
