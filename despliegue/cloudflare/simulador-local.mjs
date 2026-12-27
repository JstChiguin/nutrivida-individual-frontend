import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { crearPasarela } from './pasarela.js';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const compilado = join(raiz, 'dist');
const puerto = Number.parseInt(process.env.SIMULADOR_PUERTO ?? '9490', 10);
const origenPublico = process.env.SIMULADOR_ORIGEN_PUBLICO ?? 'https://piloto.pages.dev';
const servicios = ['autenticacion', 'clinico', 'agenda'];
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.json': 'application/json',
};

const destinos = new Map();
const entorno = { SECRETO_PASARELA: process.env.SECRETO_PASARELA };
for (const servicio of servicios) {
  const local = process.env[`SIMULADOR_URL_${servicio.toUpperCase()}`];
  if (!/^http:\/\/localhost:\d+$/.test(local ?? '')) {
    throw new Error('El simulador solo admite servicios en localhost');
  }
  entorno[`URL_${servicio.toUpperCase()}`] = `https://${servicio}.laboratorio.test`;
  destinos.set(`https://${servicio}.laboratorio.test`, local);
}

const solicitarReal = globalThis.fetch;
globalThis.fetch = (direccion, opciones) => {
  const url = new URL(direccion);
  const local = destinos.get(url.origin);
  return solicitarReal(local ? `${local}${url.pathname}${url.search}` : direccion, { ...opciones, duplex: 'half' });
};

const pasarelas = new Map(servicios.map((servicio) => [servicio, crearPasarela(servicio)]));

function cabecerasEstaticas() {
  const bloque = readFileSync(join(raiz, 'public', '_headers'), 'utf8').split(/\r?\n\r?\n/)[0];
  return Object.fromEntries(bloque.split(/\r?\n/).slice(1).map((linea) => {
    const separador = linea.indexOf(':');
    return [linea.slice(0, separador).trim(), linea.slice(separador + 1).trim()];
  }));
}

function responderEstatico(ruta) {
  const candidato = join(compilado, normalize(ruta).replace(/^([/\\])+/, ''));
  const archivo = candidato.startsWith(compilado) && existsSync(candidato) && statSync(candidato).isFile()
    ? candidato : join(compilado, 'index.html');
  return new Response(readFileSync(archivo), {
    headers: { ...cabecerasEstaticas(), 'Content-Type': TIPOS[extname(archivo)] ?? 'application/octet-stream' },
  });
}

async function verificacionSimulada(solicitud) {
  const formulario = new URLSearchParams(await solicitud.text());
  return Response.json({ success: ['token-de-laboratorio', 'XXXX.DUMMY.TOKEN.XXXX'].includes(formulario.get('response')) });
}

createServer(async (entrante, saliente) => {
  try {
    const url = new URL(entrante.url, origenPublico);
    const cabeceras = new Headers();
    for (const [nombre, valor] of Object.entries(entrante.headers)) {
      if (!['host', 'connection', 'content-length'].includes(nombre)) cabeceras.set(nombre, [valor].flat().join(', '));
    }
    if (cabeceras.has('origin') && cabeceras.get('origin') === `http://localhost:${puerto}`) {
      cabeceras.set('origin', origenPublico);
    }
    if (!cabeceras.has('cf-connecting-ip')) cabeceras.set('cf-connecting-ip', entrante.socket.remoteAddress ?? '127.0.0.1');
    const conCuerpo = !['GET', 'HEAD'].includes(entrante.method);
    const solicitud = new Request(url, {
      method: entrante.method, headers: cabeceras,
      body: conCuerpo ? Readable.toWeb(entrante) : undefined, duplex: 'half',
    });
    const servicio = servicios.find((nombre) => url.pathname === `/${nombre}` || url.pathname.startsWith(`/${nombre}/`));
    let respuesta;
    if (url.pathname === '/turnstile-simulado') {
      respuesta = await verificacionSimulada(solicitud);
    } else if (servicio) {
      respuesta = await pasarelas.get(servicio)({ request: solicitud, env: entorno, next: () => responderEstatico(url.pathname) });
    } else {
      respuesta = responderEstatico(url.pathname);
    }
    saliente.statusCode = respuesta.status;
    respuesta.headers.forEach((valor, nombre) => saliente.setHeader(nombre, valor));
    saliente.end(Buffer.from(await respuesta.arrayBuffer()));
  } catch (error) {
    saliente.statusCode = 500;
    saliente.end(error.constructor.name);
  }
}).listen(puerto, () => console.log(`Simulador de la pasarela en http://localhost:${puerto}`));
