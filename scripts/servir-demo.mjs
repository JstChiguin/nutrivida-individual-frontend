import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import process from 'node:process';

const raiz = path.resolve('dist-demo');
const puerto = Number(process.env.PUERTO_DEMO ?? 4180);
const TIPOS = {
  '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.ico': 'image/x-icon', '.js': 'text/javascript',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp',
};

const bloques = fs.readFileSync(path.join(raiz, '_headers'), 'utf8').trim().split(/\r?\n\s*\r?\n/).map((bloque) => {
  const [patron, ...lineas] = bloque.split(/\r?\n/);
  return { prefijo: patron.replace('*', ''), cabeceras: lineas.map((linea) => linea.trim().split(/:\s(.*)/s).slice(0, 2)) };
});

http.createServer((peticion, respuesta) => {
  const ruta = decodeURIComponent(new URL(peticion.url, 'http://localhost').pathname);
  let archivo = path.join(raiz, ruta);
  if (!archivo.startsWith(raiz) || !fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) {
    archivo = path.join(raiz, 'index.html');
  }
  bloques.filter(({ prefijo }) => ruta.startsWith(prefijo)).forEach(({ cabeceras }) => cabeceras.forEach(([nombre, valor]) => respuesta.setHeader(nombre, valor)));
  respuesta.setHeader('Content-Type', TIPOS[path.extname(archivo)] ?? 'application/octet-stream');
  fs.createReadStream(archivo).pipe(respuesta);
}).listen(puerto, '127.0.0.1');
