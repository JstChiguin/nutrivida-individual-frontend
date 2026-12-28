import { Link } from 'react-router-dom';
import avatarChiguin from '../assets/equipo/chiguin.webp';
import avatarGrupo from '../assets/equipo/grupo-3.webp';
import avatarProfesor from '../assets/equipo/profesor.webp';
import BocetoArquitectura from '../components/paginas/BocetoArquitectura.jsx';
import { INICIO_DESARROLLO_INDIVIDUAL, URL_PROYECTO_ACADEMICO, VERSION_PROGRAMA } from '../configuracion/programa.js';
import '../estilos/nosotrosDesarrollo.css';

const AVATAR_AUTORA = 'Avatar ilustrado de Chiguin Chiang, con fondo morado';
const AVATAR_GRUPO = 'Avatar ilustrado del Grupo 3, equipo académico original';
const AVATAR_PROFESOR = 'Avatar ilustrado del profesor de Desarrollo Fullstack II, con gorra y lentes';

function IconoGitHub() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

const TECNOLOGIAS = [
  { grupo: 'Frontend', elementos: ['React', 'Vite', 'React Router', 'Bootstrap', 'Leaflet y OpenStreetMap'] },
  { grupo: 'Backend', elementos: ['Java 21', 'Spring Boot', 'Spring Security', 'JWT', 'OpenAPI (Swagger)'] },
  { grupo: 'Datos e infraestructura', elementos: ['PostgreSQL', 'Spring Data JPA', 'Hibernate', 'Flyway', 'Docker', 'Nginx'] },
  { grupo: 'Calidad', elementos: ['Vitest', 'Testing Library', 'ESLint', 'JUnit', 'JaCoCo'] },
];

const OBJETIVOS = [
  'Facilitar la reserva de citas nutricionales en línea.',
  'Mantener ordenadas las agendas de los profesionales.',
  'Resguardar la información de las fichas clínicas con acceso según rol.',
  'Acompañar la evolución de cada paciente con mediciones y planes alimentarios.',
];

export default function Nosotros() {
  return (
    <div className="nosotros">
      <header className="nosotros-portada">
        <div className="container">
          <p className="nosotros-etiqueta">Proyecto académico</p>
          <h1>Sobre NutriVida</h1>
          <p className="nosotros-bajada">
            Una clínica nutricional <strong>ficticia</strong> que reúne en un solo lugar la gestión de citas, agendas,
            fichas clínicas y seguimiento nutricional.
          </p>
        </div>
      </header>

      <div className="container nosotros-cuerpo">
        <section aria-labelledby="titulo-clinica" className="nosotros-bloque">
          <h2 id="titulo-clinica" className="nosotros-titulo">La clínica</h2>
          <div className="row g-4">
            <div className="col-12 col-lg-6">
              <article className="nosotros-tarjeta h-100">
                <h3>Quiénes somos</h3>
                <p>
                  NutriVida es una clínica nutricional <strong>ficticia</strong> creada con fines académicos. Digitaliza la
                  gestión de citas, agendas, fichas clínicas y seguimiento nutricional de pacientes y profesionales.
                </p>
                <p className="mb-0">
                  Su ubicación, Plaza Sotomayor, Valparaíso, es <strong>ficticia</strong> y se usa solo para demostrar el
                  mapa de la página de{' '}
                  <Link to="/contacto">contacto</Link>.
                </p>
              </article>
            </div>
            <div className="col-12 col-md-6 col-lg-3">
              <article className="nosotros-tarjeta nosotros-tarjeta-acento h-100">
                <h3>Misión</h3>
                <p className="mb-0">
                  Acercar la atención nutricional a las personas mediante una plataforma clara, ordenada y segura, que
                  conecte a pacientes y profesionales.
                </p>
              </article>
            </div>
            <div className="col-12 col-md-6 col-lg-3">
              <article className="nosotros-tarjeta nosotros-tarjeta-acento h-100">
                <h3>Visión</h3>
                <p className="mb-0">
                  Ser un modelo de gestión clínica digital que ponga el bienestar y la privacidad del paciente en el
                  centro del servicio.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section aria-labelledby="titulo-objetivos" className="nosotros-bloque">
          <h2 id="titulo-objetivos" className="nosotros-titulo">Nuestros objetivos</h2>
          <ul className="nosotros-objetivos list-unstyled">
            {OBJETIVOS.map((objetivo) => (
              <li key={objetivo} className="nosotros-tarjeta">
                <span aria-hidden="true" className="nosotros-marca">✓</span>
                <span>{objetivo}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="titulo-equipo" className="nosotros-bloque">
          <h2 id="titulo-equipo" className="nosotros-titulo">Detrás de NutriVida</h2>
          <p className="nosotros-introduccion nosotros-subtitulo">
            De un proyecto académico a una iniciativa de desarrollo personal
          </p>
          <div className="nosotros-desarrollo">
            <article className="nosotros-tarjeta" aria-labelledby="titulo-origenes">
              <h3 id="titulo-origenes">Nuestros orígenes</h3>
              <p>
                NutriVida nació como un proyecto académico grupal de la asignatura Desarrollo Fullstack II de Duoc UC,
                orientado a digitalizar y mejorar la gestión de las atenciones nutricionales. El código de esa etapa es de
                autoría compartida por el equipo original.
              </p>
              <p>
                A partir de esa experiencia, decidí continuar su desarrollo de manera independiente para completar las
                funcionalidades pendientes, mejorar su diseño visual y fortalecer su arquitectura, seguridad y experiencia
                de usuario.
              </p>
              <div className="nosotros-reconocimiento">
                <img
                  src={avatarGrupo}
                  alt={AVATAR_GRUPO}
                  width="104"
                  height="104"
                  loading="lazy"
                  decoding="async"
                  className="nosotros-grupo"
                />
                <div>
                  <p className="nosotros-reconocimiento-titulo">Grupo 3 — Equipo académico original</p>
                  <p className="nosotros-reconocimiento-nombres">Arlette, Victoria y Chiguin.</p>
                  <a className="nosotros-enlace-academico" href={URL_PROYECTO_ACADEMICO} target="_blank" rel="noopener noreferrer">
                    <IconoGitHub />
                    <span>Ver proyecto académico original</span>
                    <span className="visually-hidden"> (se abre en una pestaña nueva)</span>
                  </a>
                </div>
              </div>
            </article>

            <article className="nosotros-tarjeta nosotros-tarjeta-acento nosotros-actual" aria-labelledby="titulo-actual">
              <h3 id="titulo-actual">Desarrollo actual</h3>
              <p className="nosotros-version">
                NutriVida v{VERSION_PROGRAMA} — Desarrollo individual desde el {INICIO_DESARROLLO_INDIVIDUAL}
              </p>
              <div className="nosotros-perfil">
                <img
                  src={avatarChiguin}
                  alt={AVATAR_AUTORA}
                  width="144"
                  height="144"
                  loading="lazy"
                  decoding="async"
                  className="nosotros-avatar"
                />
                <div>
                  <p className="nosotros-nombre">Chiguin Chiang</p>
                  <p className="nosotros-rol">Desarrolladora Full Stack</p>
                  <p className="nosotros-estudios">Estudiante de Ingeniería en Informática.</p>
                </div>
              </div>
              <p>
                Mi objetivo es transformar NutriVida en una aplicación integral, funcional, segura y visualmente
                atractiva, aplicando los conocimientos adquiridos durante mi formación y explorando nuevas soluciones
                tecnológicas.
              </p>
              <p className="nosotros-version-detalle">
                Esta versión corresponde a mi continuación independiente del proyecto académico original, orientada a
                completar las funcionalidades pendientes y a mejorar el diseño, la experiencia de usuario, la seguridad y
                la calidad técnica.
              </p>
            </article>

            <article className="nosotros-tarjeta" aria-labelledby="titulo-evolucion">
              <h3 id="titulo-evolucion">Un proyecto en constante evolución</h3>
              <p>
                Esta versión constituye una iniciativa personal de aprendizaje y desarrollo, independiente de la entrega
                académica grupal original.
              </p>
              <h4 className="nosotros-tecnologias-titulo">Tecnologías utilizadas</h4>
              <dl className="nosotros-tecnologias">
                {TECNOLOGIAS.map((categoria) => (
                  <div key={categoria.grupo}>
                    <dt>{categoria.grupo}</dt>
                    <dd>
                      <ul className="list-unstyled">
                        {categoria.elementos.map((elemento) => (
                          <li key={elemento}>{elemento}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          </div>
        </section>

        <section aria-labelledby="titulo-profesor" className="nosotros-bloque">
          <h2 id="titulo-profesor" className="nosotros-titulo">Un profesor que inspira</h2>
          <div className="nosotros-profesor">
            <figure className="nosotros-profesor-figura">
              <img
                src={avatarProfesor}
                alt={AVATAR_PROFESOR}
                width="120"
                height="120"
                loading="lazy"
                decoding="async"
                className="nosotros-profesor-avatar"
              />
              <figcaption>
                <strong>Orientación académica</strong>
                <span>Profesor de Desarrollo Fullstack II · Duoc UC</span>
              </figcaption>
            </figure>
            <div className="nosotros-profesor-texto">
              <p>
                Un especial reconocimiento a mi profesor de Desarrollo Fullstack II, por sus admirables conocimientos,
                capacidades y vocación para enseñar.
              </p>
              <p>
                Admiro especialmente{' '}
                <strong>
                  su manera de explicar conceptos complejos de programación y arquitectura de software mediante dibujos,
                  diagramas y ejemplos realizados en Excalidraw
                </strong>
                , logrando que cada clase sea comprensible, dinámica y entretenida.
              </p>
              <p>
                Su dedicación y particular forma de enseñar me motivan a seguir investigando, desarrollando proyectos y
                adquiriendo nuevos conocimientos.
              </p>
              <p>Gracias por transmitir su pasión por la informática.</p>
              <blockquote className="nosotros-profesor-cita">
                Porque un gran profesor no solo comparte conocimientos, también inspira a querer aprender mucho más.
              </blockquote>
            </div>
            <BocetoArquitectura />
          </div>
        </section>

        <section aria-labelledby="titulo-privacidad" className="nosotros-bloque">
          <h2 id="titulo-privacidad" className="nosotros-titulo">Datos y privacidad</h2>
          <article className="nosotros-tarjeta nosotros-privacidad">
            <p className="mb-0">
              Todos los datos de la aplicación son ficticios. Las páginas públicas nunca muestran información clínica de
              pacientes.
            </p>
          </article>
        </section>
      </div>
    </div>
  );
}
