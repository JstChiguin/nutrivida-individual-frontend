import { DEMOSTRACION_LOCAL } from '../../configuracion/entorno.js';
import { Link } from 'react-router-dom';
import { EnlaceBoton } from '../ui/Boton.jsx';
import { useAutenticacion } from '../../hooks/useAutenticacion.js';
import { useAparicionSuave } from '../../hooks/useAparicionSuave.js';
import hero480 from '../../assets/inicio/hero-nutrivida-480.webp';
import hero768 from '../../assets/inicio/hero-nutrivida-768.webp';
import hero1200 from '../../assets/inicio/hero-nutrivida-1200.webp';
import '../../estilos/inicio.css';
import {
  IconoConocerServicios,
  IconoContacto,
  IconoEquipo,
  IconoReserva,
  IconoSeguimiento,
  IconoSeleccionarNutricionista,
  IconoServicios,
} from './IconosInicio.jsx';

const DESTACADOS = ['Atención personalizada', 'Reserva en línea', 'Seguimiento continuo'];

const ACCESOS = [
  {
    ruta: '/servicios',
    titulo: 'Servicios',
    descripcion: 'Revisa las prestaciones nutricionales y sus valores referenciales.',
    Icono: IconoServicios,
  },
  {
    ruta: '/nutricionistas',
    titulo: 'Nutricionistas',
    descripcion: 'Conoce las especialidades del equipo y elige con quién atenderte.',
    Icono: IconoEquipo,
  },
  {
    ruta: '/contacto',
    titulo: 'Contacto',
    descripcion: 'Envía tus dudas o consulta cómo llegar a la clínica.',
    Icono: IconoContacto,
  },
];

const PREGUNTAS = [
  {
    pregunta: '¿Cómo puedo solicitar una cita?',
    respuesta: 'Revisa los servicios y el equipo profesional. Para enviar una solicitud de cita necesitas iniciar sesión como paciente.',
  },
  {
    pregunta: '¿Puedo ver los servicios antes de registrarme?',
    respuesta: 'Sí. El catálogo y los perfiles públicos de los nutricionistas pueden consultarse sin iniciar sesión.',
  },
  {
    pregunta: '¿Dónde reviso mis citas y mi seguimiento?',
    respuesta: 'Después de iniciar sesión como paciente, encontrarás las opciones Mis citas, Seguimiento y Mi plan en el menú.',
  },
];

function CabeceraSeccion({ id, etiqueta, titulo, descripcion }) {
  return (
    <header className="inicio-cabecera-seccion">
      <p className="inicio-etiqueta">{etiqueta}</p>
      <h2 id={id}>{titulo}</h2>
      {descripcion && <p className="inicio-descripcion-seccion">{descripcion}</p>}
    </header>
  );
}

export default function Inicio() {
  const { autenticado, usuario } = useAutenticacion();
  const contenedor = useAparicionSuave();
  const rol = autenticado ? usuario?.rol : null;

  const accesoPrincipal = !autenticado
    ? DEMOSTRACION_LOCAL ? { ruta: '/iniciar-sesion', texto: 'Probar la demostración' } : { ruta: '/registro', texto: 'Crear mi cuenta' }
    : rol === 'PACIENTE'
      ? { ruta: '/mis-citas/nueva', texto: 'Reservar una cita' }
      : rol === 'NUTRICIONISTA'
        ? { ruta: '/agenda', texto: 'Ir a mi agenda' }
        : rol === 'ADMINISTRADOR'
          ? { ruta: '/administracion', texto: 'Ir a administración' }
          : { ruta: '/perfil', texto: 'Ir a mi perfil' };

  const rutaReserva = !autenticado ? '/registro' : rol === 'PACIENTE' ? '/mis-citas/nueva' : '/servicios';
  const rutaSeguimiento = !autenticado
    ? '/iniciar-sesion'
    : rol === 'PACIENTE'
      ? '/seguimiento'
      : rol === 'NUTRICIONISTA'
        ? '/pacientes'
        : '/administracion';

  const pasos = [
    { titulo: 'Conoce nuestros servicios', texto: 'Revisa las prestaciones disponibles.', ruta: '/servicios', Icono: IconoConocerServicios },
    { titulo: 'Selecciona tu nutricionista', texto: 'Elige con quién atenderte.', ruta: '/nutricionistas', Icono: IconoSeleccionarNutricionista },
    { titulo: 'Reserva tu atención', texto: 'Solicita una hora desde tu cuenta.', ruta: rutaReserva, Icono: IconoReserva },
    { titulo: 'Realiza tu seguimiento nutricional', texto: 'Consulta tus controles y planes.', ruta: rutaSeguimiento, Icono: IconoSeguimiento },
  ];

  return (
    <div className="inicio" ref={contenedor}>
      <section id="inicio" className="inicio-hero" aria-labelledby="titulo-inicio">
        <div className="inicio-hero-contenido">
          <div className="inicio-hero-texto">
            <p className="inicio-hero-etiqueta">Clínica nutricional NutriVida</p>
            <h1 id="titulo-inicio">Tu bienestar comienza aquí</h1>
            <p className="inicio-hero-descripcion">
              Atención nutricional personalizada, profesionales especializados y herramientas para acompañarte en cada
              etapa de tu proceso hacia una alimentación más saludable.
            </p>
            <div className="inicio-hero-acciones">
              <EnlaceBoton to={accesoPrincipal.ruta} variante="claro">
                {accesoPrincipal.texto}
              </EnlaceBoton>
              <EnlaceBoton to="/servicios" variante="contornoClaro">
                Ver servicios
              </EnlaceBoton>
            </div>
            <ul className="inicio-hero-destacados">
              {DESTACADOS.map((destacado) => (
                <li key={destacado}>
                  <span aria-hidden="true">✓</span> {destacado}
                </li>
              ))}
            </ul>
          </div>
          <div className="inicio-hero-imagen">
            <img
              src={hero768}
              srcSet={`${hero480} 480w, ${hero768} 768w, ${hero1200} 1200w`}
              sizes="(max-width: 575px) 92vw, (max-width: 991px) 560px, 40vw"
              alt="Mujer sonriente disfrutando una ensalada saludable con palta, tomates y frutas en una cocina luminosa"
              width="1402"
              height="1122"
              decoding="async"
              fetchPriority="high"
            />
          </div>
        </div>
      </section>

      <section className="inicio-seccion" aria-labelledby="titulo-ayuda" data-aparicion>
        <CabeceraSeccion
          id="titulo-ayuda"
          etiqueta="Empieza por aquí"
          titulo="¿Cómo podemos ayudarte?"
          descripcion="Elige a dónde quieres ir."
        />
        <ul className="inicio-accesos">
          {ACCESOS.map(({ ruta, titulo, descripcion, Icono }) => (
            <li key={ruta}>
              <Link to={ruta} className="inicio-acceso">
                <span className="inicio-icono" aria-hidden="true"><Icono /></span>
                <h3>{titulo}</h3>
                <p>{descripcion}</p>
                <span className="inicio-acceso-flecha" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="inicio-seccion inicio-seccion-clara" aria-labelledby="titulo-pasos" data-aparicion>
        <CabeceraSeccion id="titulo-pasos" etiqueta="Cómo funciona" titulo="Tu atención, paso a paso" />
        <ol className="inicio-pasos">
          {pasos.map(({ titulo, texto, ruta, Icono }, indice) => (
            <li key={titulo}>
              <Link to={ruta} className="inicio-paso">
                <span className="inicio-paso-numero" aria-hidden="true">{indice + 1}</span>
                <span className="inicio-paso-icono" aria-hidden="true"><Icono /></span>
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="inicio-seccion inicio-preguntas preguntas-inicio" aria-labelledby="titulo-preguntas" data-aparicion>
        <CabeceraSeccion id="titulo-preguntas" etiqueta="Resolvemos tus dudas" titulo="Preguntas frecuentes" />
        {PREGUNTAS.map(({ pregunta, respuesta }) => (
          <details key={pregunta}>
            <summary>{pregunta}</summary>
            <p>{respuesta}</p>
          </details>
        ))}
      </section>
    </div>
  );
}
