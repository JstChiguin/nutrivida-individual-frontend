import { describe, expect, it } from 'vitest';
import { normalizarRut, validarRut, validarRutObligatorio } from '../src/utils/validadores.js';

describe('Normalización del RUT', () => {
  it.each([
    ['12.345.678-5', '12345678-5'],
    ['12345678-5', '12345678-5'],
    ['123456785', '12345678-5'],
    ['  12.345.678-5  ', '12345678-5'],
    ['10000013-k', '10000013-K'],
    ['10.000.013-k', '10000013-K'],
    ['100000 13k', '10000013-K'],
    ['1.234.567-4', '1234567-4'],
  ])('convierte %s en %s', (entrada, esperado) => {
    expect(normalizarRut(entrada)).toBe(esperado);
  });

  it('no inventa un formato cuando el valor no parece un RUT', () => {
    expect(normalizarRut('')).toBe('');
    expect(normalizarRut(null)).toBe('');
    expect(normalizarRut(undefined)).toBe('');
    expect(normalizarRut('abc')).toBe('ABC');
    expect(normalizarRut('12')).toBe('12');
  });
});

describe('RUT obligatorio para registrar pacientes', () => {
  it('exige el RUT: vacío, solo espacios o nulo', () => {
    expect(validarRutObligatorio('')).toBe('El RUT es obligatorio');
    expect(validarRutObligatorio('   ')).toBe('El RUT es obligatorio');
    expect(validarRutObligatorio(null)).toBe('El RUT es obligatorio');
    expect(validarRutObligatorio(undefined)).toBe('El RUT es obligatorio');
  });

  it.each(['12345678-5', '12.345.678-5', '123456785', '10000013-K', '10000013-k', '10.000.013-K', '11111111-1'])(
    'acepta el RUT sintético %s',
    (rut) => {
      expect(validarRutObligatorio(rut)).toBeNull();
    },
  );

  it('rechaza un dígito verificador incorrecto con formatos con y sin puntos', () => {
    expect(validarRutObligatorio('12345678-9')).toBe('El dígito verificador del RUT no es válido');
    expect(validarRutObligatorio('12.345.678-9')).toBe('El dígito verificador del RUT no es válido');
    expect(validarRutObligatorio('123456789')).toBe('El dígito verificador del RUT no es válido');
    expect(validarRutObligatorio('10000013-1')).toBe('El dígito verificador del RUT no es válido');
  });

  it('rechaza formatos que no corresponden a un RUT', () => {
    ['1234-5', 'abcdefgh-1', '12345678-', '123456789012', '12-345-678-5', 'RUT'].forEach((rut) => {
      expect(validarRutObligatorio(rut)).toBe('El RUT debe tener el formato 12345678-5');
    });
  });

  it('la validación opcional existente del perfil no cambia', () => {
    expect(validarRut('')).toBeNull();
    expect(validarRut('123456785')).toBe('El RUT debe tener el formato 12345678-5');
  });
});
