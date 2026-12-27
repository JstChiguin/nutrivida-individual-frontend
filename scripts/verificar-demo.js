import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const carpeta = path.resolve('dist-demo');
fs.copyFileSync(path.resolve('demo/_headers'), path.join(carpeta, '_headers'));

const activos = path.join(carpeta, 'assets');
const compilado = fs.readdirSync(activos)
  .filter((nombre) => nombre.endsWith('.js'))
  .map((nombre) => fs.readFileSync(path.join(activos, nombre), 'utf8'))
  .join('\n');

const PROHIBIDOS = ['localhost:808', 'onrender.com', 'neon.tech', 'tile.openstreetmap', 'routing.openstreetmap', 'youtube-nocookie', 'challenges.cloudflare'];
const OBLIGATORIOS = ['Entorno de demostración. Todos los datos y operaciones son ficticios. No ingrese información personal ni clínica real'];

const errores = [
  ...PROHIBIDOS.filter((texto) => compilado.includes(texto)).map((texto) => `La demostración compilada no debe referenciar "${texto}".`),
  ...OBLIGATORIOS.filter((texto) => !compilado.includes(texto)).map((texto) => `Falta el aviso obligatorio "${texto}".`),
];

if (errores.length > 0) {
  errores.forEach((mensaje) => console.error(`Verificación de la demostración: ${mensaje}`));
  process.exit(1);
}

console.log('Verificación de la demostración: sin orígenes externos ni API real, con aviso permanente y cabeceras propias.');
