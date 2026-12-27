export const URLS_SERVICIOS = {
  autenticacion: import.meta.env.VITE_URL_AUTENTICACION ?? 'http://localhost:8081',
  clinico: import.meta.env.VITE_URL_CLINICO ?? 'http://localhost:8082',
  agenda: import.meta.env.VITE_URL_AGENDA ?? 'http://localhost:8083',
};

export const DEMOSTRACION_AISLADA = import.meta.env.VITE_DEMOSTRACION_AISLADA === 'true';

export const DEMOSTRACION_LOCAL = import.meta.env.VITE_DEMOSTRACION_LOCAL === 'true';

export const TURNSTILE_CLAVE_SITIO = import.meta.env.VITE_TURNSTILE_CLAVE_SITIO ?? '';

export const ENTORNO_DEMOSTRATIVO = import.meta.env.VITE_ENTORNO_DEMOSTRATIVO === 'true';

export const PARAMETROS_PREPARACION = {
  esperaConsultaMs: Number(import.meta.env.VITE_PREPARACION_ESPERA_CONSULTA_MS ?? 10000),
  tiempoTotalMs: Number(import.meta.env.VITE_PREPARACION_TIEMPO_TOTAL_MS ?? 360000),
  intervalosMs: [4000, 6000, 10000, 15000],
  vigenciaDisponibleMs: 300000,
};
