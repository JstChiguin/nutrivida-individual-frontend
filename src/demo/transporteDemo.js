import { crearServidorDemo } from './servidor.js';

const ESPERA_SIMULADA_MS = import.meta.env.MODE === 'test' ? 0 : 180;

let servidor = null;

export function reiniciarServidorDemo() {
  servidor = null;
}

export async function enviar(url, opciones = {}) {
  servidor ??= crearServidorDemo();
  const direccion = new URL(url, 'https://demostracion.invalid');
  const autorizacion = opciones.headers?.Authorization ?? '';
  const { estado, cuerpo } = servidor.atender({
    metodo: opciones.method ?? 'GET',
    ruta: direccion.pathname,
    parametros: Object.fromEntries(direccion.searchParams),
    cuerpo: opciones.body ? JSON.parse(opciones.body) : undefined,
    token: autorizacion.replace(/^Bearer /, ''),
  });
  await new Promise((resolver) => setTimeout(resolver, ESPERA_SIMULADA_MS));
  return new Response(cuerpo === null ? null : JSON.stringify(cuerpo), {
    status: estado,
    headers: cuerpo === null ? {} : { 'Content-Type': 'application/json' },
  });
}
