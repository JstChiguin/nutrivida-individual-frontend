import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const archivos = (carpeta) => fs.readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
  const ruta = path.join(carpeta, entrada.name);
  return entrada.isDirectory() ? archivos(ruta) : [ruta];
});

describe('Separación entre la modalidad completa y la demostración', () => {
  const fuentes = archivos(path.resolve('src')).filter((ruta) => /\.(js|jsx)$/.test(ruta));
  const esDemo = (ruta) => ruta.includes(`${path.sep}demo${path.sep}`);

  it('ningún módulo de la modalidad completa importa la demostración', () => {
    const infractores = fuentes.filter((ruta) => !esDemo(ruta) && /from '[^']*\/demo\//.test(fs.readFileSync(ruta, 'utf8')));
    expect(infractores).toEqual([]);
  });

  it('la demostración no usa red ni almacenamiento persistente', () => {
    const infractores = fuentes.filter((ruta) => esDemo(ruta) && /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|geolocation\.get/.test(fs.readFileSync(ruta, 'utf8')));
    expect(infractores).toEqual([]);
  });

  it('las cabeceras de la demostración cierran las conexiones salientes', () => {
    const cabeceras = fs.readFileSync(path.resolve('demo/_headers'), 'utf8');
    expect(cabeceras).toContain("connect-src 'none'");
    expect(cabeceras).toContain("frame-ancestors 'none'");
    expect(cabeceras).toContain('Strict-Transport-Security');
  });
});
