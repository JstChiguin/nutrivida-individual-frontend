import { describe, expect, it } from 'vitest';
import paquete from '../package.json';
import bloqueo from '../package-lock.json';
import { VERSION_PROGRAMA } from '../src/configuracion/programa.js';

describe('Versionamiento del programa', () => {
  it('declara una versión semántica de la continuación individual, de la serie 3 o posterior', () => {
    expect(paquete.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(Number(paquete.version.split('.')[0])).toBeGreaterThanOrEqual(3);
  });

  it('mantiene package.json y package-lock.json sincronizados', () => {
    expect(bloqueo.name).toBe(paquete.name);
    expect(bloqueo.version).toBe(paquete.version);
    expect(bloqueo.packages[''].name).toBe(paquete.name);
    expect(bloqueo.packages[''].version).toBe(paquete.version);
  });

  it('la configuración centralizada expone exactamente la versión declarada', () => {
    expect(VERSION_PROGRAMA).toBe(paquete.version);
  });

  it('no altera las versiones de las dependencias declaradas en el bloqueo', () => {
    const declaradas = { ...paquete.dependencies, ...paquete.devDependencies };
    expect(bloqueo.packages[''].dependencies).toEqual(paquete.dependencies);
    expect(bloqueo.packages[''].devDependencies).toEqual(paquete.devDependencies);
    expect(Object.keys(declaradas).length).toBeGreaterThan(0);
  });
});
