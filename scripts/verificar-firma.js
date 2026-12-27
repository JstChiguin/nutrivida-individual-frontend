import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const FIRMA = 'by Chiguin';
const carpetaDist = path.resolve(process.env.DIST_FIRMA ?? 'dist');
const carpetaActivos = path.join(carpetaDist, 'assets');
const archivos = fs.existsSync(carpetaActivos) ? fs.readdirSync(carpetaActivos) : [];
const errores = [];

const leer = (extension) => archivos
  .filter((nombre) => nombre.endsWith(extension))
  .map((nombre) => fs.readFileSync(path.join(carpetaActivos, nombre), 'utf8'));

const scripts = leer('.js');
const estilos = leer('.css').join('\n');
const apariciones = scripts.reduce((total, contenido) => total + contenido.split(FIRMA).length - 1, 0);

if (apariciones !== 1) {
  errores.push(`La firma "${FIRMA}" debe aparecer exactamente una vez en el código compilado y aparece ${apariciones} veces.`);
}

const regla = estilos.match(/\.firma-programa\{([^}]*)\}/);
if (!regla) {
  errores.push('No se encontró la regla .firma-programa en los estilos compilados.');
} else {
  const declaraciones = regla[1].replace(/\s+/g, '');
  if (!declaraciones.includes('position:fixed')) {
    errores.push('La firma debe tener posición fija.');
  }
  if (!/(^|;)right:[^;]+/.test(declaraciones) || !/(^|;)bottom:[^;]+/.test(declaraciones)) {
    errores.push('La firma debe estar anclada a la esquina inferior derecha (right y bottom).');
  }
  if (/(^|;)(left|top):/.test(declaraciones)) {
    errores.push('La firma no debe anclarse con left ni top.');
  }
  if (/display:none|visibility:hidden|(^|;)opacity:0(;|$)/.test(declaraciones)) {
    errores.push('La firma no debe estar oculta.');
  }
}

if (!/@mediaprint\{[^@]*\.firma-programa\{display:none/.test(estilos.replace(/\s+/g, ''))) {
  errores.push('La firma debe excluirse de la impresión con @media print.');
}

if (errores.length > 0) {
  errores.forEach((mensaje) => console.error(`Verificación de la firma: ${mensaje}`));
  process.exit(1);
}

console.log('Verificación de la firma: correcta (texto, posición fija inferior derecha, visible y excluida de la impresión).');
