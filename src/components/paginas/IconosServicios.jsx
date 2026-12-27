import { imagenDeServicio } from '../../datos/imagenesServicios.js';

function Icono({ children, tamano = 26 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamano}
      height={tamano}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

function IconoConsulta() {
  return (
    <Icono>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3" />
    </Icono>
  );
}

function IconoControl() {
  return (
    <Icono>
      <path d="M4 20V5M4 20h16" />
      <path d="M7.5 15l4-4 3 3 5-6" />
      <path d="M16 8h3.5v3.5" />
    </Icono>
  );
}

function IconoDeportiva() {
  return (
    <Icono>
      <path d="M13 3L5 13.5h6L10 21l9-11.5h-6z" />
    </Icono>
  );
}

function IconoClinica() {
  return (
    <Icono>
      <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />
      <path d="M8 11.5h2l1.2-2 1.6 4 1.2-2H16" />
    </Icono>
  );
}

function IconoHoja() {
  return (
    <Icono>
      <path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14" />
      <path d="M5 19c3-4 6-7 10-9" />
    </Icono>
  );
}

export function IconoReloj() {
  return (
    <Icono tamano={16}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Icono>
  );
}

const ICONOS_POR_CATEGORIA = {
  consulta: IconoConsulta,
  control: IconoControl,
  deportiva: IconoDeportiva,
  clinica: IconoClinica,
};

function normalizar(categoria) {
  return String(categoria ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();
}

export function IconoDeCategoria({ categoria }) {
  const Componente = ICONOS_POR_CATEGORIA[normalizar(categoria)] ?? IconoHoja;
  return <Componente />;
}

export function IconoDeServicio({ servicio }) {
  const imagen = imagenDeServicio(servicio.nombre);
  if (!imagen) {
    return <IconoDeCategoria categoria={servicio.categoria} />;
  }
  return (
    <img
      src={`/img/servicios/${imagen}-256.webp`}
      srcSet={`/img/servicios/${imagen}-256.webp 256w, /img/servicios/${imagen}-400.webp 400w`}
      sizes="(max-width: 575px) 128px, 152px"
      alt=""
      width="256"
      height="256"
      loading="lazy"
      decoding="async"
      draggable="false"
    />
  );
}
