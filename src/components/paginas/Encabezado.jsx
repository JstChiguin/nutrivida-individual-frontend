import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { DEMOSTRACION_AISLADA, DEMOSTRACION_LOCAL } from '../../configuracion/entorno.js';
import { useAutenticacion } from '../../hooks/useAutenticacion.js';
import '../../estilos/encabezado.css';

const GRUPOS_PUBLICOS = [
  { ruta: '/', etiqueta: 'Inicio' },
  {
    etiqueta: 'Atención',
    enlaces: [
      { ruta: '/servicios', etiqueta: 'Servicios' },
      { ruta: '/nutricionistas', etiqueta: 'Nutricionistas' },
    ],
  },
  {
    etiqueta: 'Conócenos',
    enlaces: [
      { ruta: '/nosotros', etiqueta: 'Nosotros' },
      { ruta: '/blog', etiqueta: 'Blog' },
      { ruta: '/contacto', etiqueta: 'Contacto' },
    ],
  },
];

const ENLACES_POR_ROL = {
  PACIENTE: [
    {
      etiqueta: 'Mi atención',
      enlaces: [
        { ruta: '/mis-citas', etiqueta: 'Mis citas' },
        { ruta: '/mis-pagos', etiqueta: 'Mis pagos' },
        { ruta: '/ficha-clinica', etiqueta: 'Mi ficha clínica' },
        { ruta: '/seguimiento', etiqueta: 'Seguimiento' },
        { ruta: '/planes-alimentarios', etiqueta: 'Mi plan' },
      ],
    },
  ],
  NUTRICIONISTA: [
    { ruta: '/agenda', etiqueta: 'Agenda' },
    { ruta: '/pacientes', etiqueta: 'Pacientes' },
  ],
  ADMINISTRADOR: [
    { ruta: '/administracion', etiqueta: 'Administración' },
    { ruta: '/reportes', etiqueta: 'Reportes' },
  ],
};

const claseEnlace = ({ isActive }) => `enlace-navegacion${isActive ? ' enlace-navegacion-activo' : ''}`;

function Enlace({ enlace, alElegir }) {
  return (
    <NavLink to={enlace.ruta} end={enlace.ruta === '/'} className={claseEnlace} onClick={alElegir}>
      {enlace.etiqueta}
    </NavLink>
  );
}

function Grupo({ etiqueta, rutas, abierto, alAlternar, children }) {
  const { pathname } = useLocation();
  const boton = useRef(null);
  const identificador = `grupo-${etiqueta.normalize('NFD').replace(/[^a-zA-Z]+/g, '-').toLowerCase()}`;
  const activo = rutas.some((ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`));

  const manejarTecla = (evento) => {
    if (evento.key === 'Escape' && abierto) {
      alAlternar(false);
      boton.current?.focus();
    }
  };

  return (
    <li className="grupo-navegacion" onKeyDown={manejarTecla}>
      <button ref={boton} type="button" className={`grupo-navegacion-boton${activo ? ' enlace-navegacion-activo' : ''}`}
        aria-expanded={abierto} aria-controls={identificador} onClick={() => alAlternar(!abierto)}>
        {etiqueta}
        <span aria-hidden="true" className="grupo-navegacion-flecha">▾</span>
      </button>
      <ul id={identificador} className="grupo-navegacion-lista" hidden={!abierto}>
        {children}
      </ul>
    </li>
  );
}

const ROLES_DEMOSTRACION = [
  { rol: 'PACIENTE', etiqueta: 'paciente' },
  { rol: 'NUTRICIONISTA', etiqueta: 'nutricionista' },
  { rol: 'ADMINISTRADOR', etiqueta: 'administrador' },
];

const RUTA_INICIAL_POR_ROL = {
  PACIENTE: '/mis-citas',
  NUTRICIONISTA: '/agenda',
  ADMINISTRADOR: '/administracion',
};

export default function Encabezado() {
  const [abierto, setAbierto] = useState(false);
  const [grupoAbierto, setGrupoAbierto] = useState(null);
  const lista = useRef(null);
  const { usuario, autenticado, cerrarSesion, iniciarSesionDemostracion } = useAutenticacion();
  const navegar = useNavigate();

  const cerrarMenu = () => {
    setAbierto(false);
    setGrupoAbierto(null);
  };

  useEffect(() => {
    const alPulsarFuera = (evento) => {
      if (!lista.current?.contains(evento.target)) {
        setGrupoAbierto(null);
      }
    };
    document.addEventListener('pointerdown', alPulsarFuera);
    return () => document.removeEventListener('pointerdown', alPulsarFuera);
  }, []);

  const elementos = [...GRUPOS_PUBLICOS, ...(usuario ? ENLACES_POR_ROL[usuario.rol] ?? [] : [])];
  const nombreCorto = usuario?.nombreCompleto?.split(' ')[0] ?? 'Mi cuenta';

  const cambiarRol = async (rol) => {
    cerrarMenu();
    try {
      const nuevo = await iniciarSesionDemostracion(rol);
      navegar(RUTA_INICIAL_POR_ROL[nuevo.rol] ?? '/');
    } catch {
      navegar('/iniciar-sesion');
    }
  };

  const salir = async () => {
    cerrarMenu();
    await cerrarSesion();
    navegar('/');
  };

  const propiedadesDeGrupo = (etiqueta) => ({
    etiqueta,
    abierto: grupoAbierto === etiqueta,
    alAlternar: (valor) => setGrupoAbierto(valor ? etiqueta : null),
  });

  return (
    <header className="encabezado-principal sticky-top shadow-sm bg-success">
      <div className="mx-auto w-full max-w-[64rem] px-4 py-2 d-flex flex-wrap justify-content-between align-items-center">
        <Link
          to="/"
          className="logo d-flex align-items-center gap-2 text-white text-decoration-none"
          onClick={cerrarMenu}
        >
          <span className="logo-placa">
            <img
              src="/img/logo-nutrivida-320.webp"
              srcSet="/img/logo-nutrivida-320.webp 320w, /img/logo-nutrivida-640.webp 640w"
              sizes="144px"
              alt="Logo de NutriVida"
              width="144"
              height="48"
            />
          </span>
        </Link>

        <button
          type="button"
          className="btn btn-outline-light d-lg-none d-flex flex-column justify-content-center align-items-center p-2"
          aria-expanded={abierto}
          aria-controls="menu-secciones"
          onClick={() => setAbierto(!abierto)}
        >
          <span className="visually-hidden">
            {abierto ? 'Cerrar menú' : 'Abrir menú'}
          </span>
          <span className="d-flex flex-column gap-1" aria-hidden="true">
            {[1, 2, 3].map((linea) => (
              <span
                key={linea}
                className="d-block"
                style={{
                  width: '20px',
                  height: '2px',
                  backgroundColor: 'currentColor',
                }}
              />
            ))}
          </span>
        </button>

        <nav
          id="menu-secciones"
          aria-label="Secciones"
          className={`navegacion-principal ${
            abierto ? 'd-block w-100 mt-3' : 'd-none d-lg-block'
          }`}
        >
          <ul ref={lista} className="d-flex flex-column flex-lg-row gap-2 gap-lg-3 list-unstyled mb-0 align-items-lg-center">
            {elementos.map((elemento) => (elemento.enlaces ? (
              <Grupo key={elemento.etiqueta} {...propiedadesDeGrupo(elemento.etiqueta)}
                rutas={elemento.enlaces.map((enlace) => enlace.ruta)}>
                {elemento.enlaces.map((enlace) => (
                  <li key={enlace.ruta}><Enlace enlace={enlace} alElegir={cerrarMenu} /></li>
                ))}
              </Grupo>
            ) : (
              <li key={elemento.ruta}><Enlace enlace={elemento} alElegir={cerrarMenu} /></li>
            )))}

            {autenticado && usuario ? (
              <Grupo {...propiedadesDeGrupo(nombreCorto)} rutas={['/perfil']}>
                <li><Enlace enlace={{ ruta: '/perfil', etiqueta: 'Mi perfil' }} alElegir={cerrarMenu} /></li>
                {DEMOSTRACION_AISLADA && ROLES_DEMOSTRACION.filter((opcion) => opcion.rol !== usuario.rol).map((opcion) => (
                  <li key={opcion.rol}>
                    <button type="button" className="enlace-navegacion" onClick={() => cambiarRol(opcion.rol)}>
                      Ver como {opcion.etiqueta}
                    </button>
                  </li>
                ))}
                <li>
                  <button type="button" className="enlace-navegacion grupo-navegacion-salir" onClick={salir}>
                    Cerrar sesión
                  </button>
                </li>
              </Grupo>
            ) : (
              <>
                <li>
                  <Enlace enlace={{ ruta: '/iniciar-sesion', etiqueta: 'Iniciar sesión' }} alElegir={cerrarMenu} />
                </li>
                {!DEMOSTRACION_LOCAL && (<li>
                  <Link
                    to="/registro"
                    className="btn btn-light btn-sm fw-semibold text-success nv-boton-registro"
                    onClick={cerrarMenu}
                  >
                    Registrarse
                  </Link>
                </li>)}
              </>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}
