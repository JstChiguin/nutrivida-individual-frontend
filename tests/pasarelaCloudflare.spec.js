import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { crearPasarela } from '../despliegue/cloudflare/pasarela.js';

const ENTORNO = { URL_CLINICO: 'https://clinico.ejemplo.test', SECRETO_PASARELA: 'secreto-de-prueba-con-mas-de-32-caracteres' };

function contexto(url, opciones = {}, entorno = ENTORNO) {
  return { request: new Request(url, opciones), env: entorno, next: vi.fn(() => new Response('estatico')) };
}

describe('Pasarela de Cloudflare hacia los servicios', () => {
  const atender = crearPasarela('clinico');

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('{"ok":true}', { status: 200, headers: { 'Set-Cookie': 'a=b; HttpOnly' } }))));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reenvía la ruta sin el prefijo con el secreto y la dirección real del visitante', async () => {
    const solicitud = contexto('https://nutrivida.ejemplo.test/clinico/api/v1/servicios?pagina=2', {
      headers: { 'CF-Connecting-IP': '203.0.113.7', 'X-Forwarded-For': '10.0.0.1', 'X-Nutrivida-Pasarela': 'falso' },
    });

    const respuesta = await atender(solicitud);

    const [direccion, opciones] = fetch.mock.calls[0];
    expect(direccion).toBe('https://clinico.ejemplo.test/api/v1/servicios?pagina=2');
    expect(opciones.headers.get('X-Nutrivida-Pasarela')).toBe(ENTORNO.SECRETO_PASARELA);
    expect(opciones.headers.get('X-Forwarded-For')).toBe('203.0.113.7');
    expect(opciones.headers.get('X-Forwarded-Prefix')).toBe('/clinico');
    expect(respuesta.headers.get('Set-Cookie')).toBe('a=b; HttpOnly');
    expect(respuesta.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('no expone las rutas internas', async () => {
    const respuesta = await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/internos/auditorias'));

    expect(respuesta.status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('bloquea las rutas internas aunque lleguen codificadas, repetidas o con mayúsculas', async () => {
    for (const ruta of ['/api/v1/%69nternos/auditorias', '/api/v1//internos/auditorias', '/api/V1/INTERNOS', '/api%2Fv1%2Finternos%2Fx', '/api/v1/%E0%A4%A']) {
      const respuesta = await atender(contexto(`https://nutrivida.ejemplo.test/clinico${ruta}`));
      expect(respuesta.status).toBe(404);
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it('transforma en un error controlado las páginas de error del proveedor', async () => {
    for (const estado of [429, 502, 503, 504]) {
      fetch.mockImplementation(() => Promise.resolve(new Response('<html>Service Suspended</html>', { status: estado, headers: { 'Content-Type': 'text/html' } })));
      const respuesta = await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/servicios'));
      expect(respuesta.status).toBe(503);
      expect((await respuesta.json()).codigo).toBe('SERVICIO_NO_DISPONIBLE');
    }
  });

  it('conserva los errores propios de la aplicación en formato JSON', async () => {
    fetch.mockImplementation(() => Promise.resolve(new Response('{"codigo":"CAPACIDAD_DEMOSTRACION_AGOTADA"}', { status: 503, headers: { 'Content-Type': 'application/json' } })));

    const respuesta = await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/servicios'));

    expect((await respuesta.json()).codigo).toBe('CAPACIDAD_DEMOSTRACION_AGOTADA');
  });

  it('exige HTTPS al navegador sin extender la política a otros subdominios', async () => {
    const respuesta = await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/servicios'));
    const cabeceras = readFileSync('public/_headers', 'utf8');

    expect(respuesta.headers.get('Strict-Transport-Security')).toBe('max-age=31536000');
    expect(cabeceras).toContain('Strict-Transport-Security: max-age=31536000');
    expect(cabeceras).not.toMatch(/includeSubDomains|preload/i);
  });

  it('deja pasar la página de la aplicación que comparte el nombre del servicio', async () => {
    const solicitud = contexto('https://nutrivida.ejemplo.test/clinico');

    const respuesta = await atender(solicitud);

    expect(solicitud.next).toHaveBeenCalled();
    expect(await respuesta.text()).toBe('estatico');
  });

  it('responde 503 controlado si falta la configuración o el servicio no responde', async () => {
    const sinSecreto = await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/servicios', {}, { URL_CLINICO: ENTORNO.URL_CLINICO }));
    expect(sinSecreto.status).toBe(503);

    const sinHttps = await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/servicios', {}, { ...ENTORNO, URL_CLINICO: 'http://inseguro.test' }));
    expect(sinHttps.status).toBe(503);

    fetch.mockImplementation(() => Promise.reject(new Error('sin conexión')));
    const caido = await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/servicios'));
    expect(caido.status).toBe(503);
    expect(await caido.text()).not.toContain('ejemplo.test');
    const estado = await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/estado'));
    expect(JSON.parse(await estado.text())).toEqual({ estado: 'iniciando' });
  });

  it('conserva el método y el cuerpo de las escrituras sin redirigir automáticamente', async () => {
    await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/pacientes', { method: 'POST', body: '{"a":1}', headers: { 'Content-Type': 'application/json' } }));

    const [, opciones] = fetch.mock.calls[0];
    expect(opciones.method).toBe('POST');
    expect(opciones.redirect).toBe('manual');
    expect(opciones.body).toBeTruthy();
  });
  it('con la demostración pausada responde 503 sin llamar al servicio de origen', async () => {
    const entorno = { ...ENTORNO, DEMOSTRACION_PAUSADA: 'true' };

    const respuesta = await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/servicios', {}, entorno));
    const cuerpo = await respuesta.json();

    expect(respuesta.status).toBe(503);
    expect(cuerpo.codigo).toBe('DEMOSTRACION_PAUSADA');
    expect(respuesta.headers.get('Retry-After')).toBe('3600');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('con la demostración pausada el estado informa pausada y tampoco llama al origen', async () => {
    const entorno = { ...ENTORNO, DEMOSTRACION_PAUSADA: 'TRUE' };

    const respuesta = await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/estado', {}, entorno));

    expect(respuesta.status).toBe(503);
    expect(await respuesta.json()).toEqual({ estado: 'pausada' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('si la pausa no está activada sigue reenviando con normalidad', async () => {
    const entorno = { ...ENTORNO, DEMOSTRACION_PAUSADA: 'false' };

    const respuesta = await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/servicios', {}, entorno));

    expect(respuesta.status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('con la cuota agotada informa cuota_agotada y no llama al origen', async () => {
    const entorno = { ...ENTORNO, DEMOSTRACION_CUOTA_AGOTADA: 'true' };

    const estado = await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/estado', {}, entorno));
    const otra = await atender(contexto('https://nutrivida.ejemplo.test/clinico/api/v1/servicios', {}, entorno));

    expect(estado.status).toBe(503);
    expect(await estado.json()).toEqual({ estado: 'cuota_agotada' });
    expect((await otra.json()).codigo).toBe('CUOTA_AGOTADA');
    expect(fetch).not.toHaveBeenCalled();
  });
});
