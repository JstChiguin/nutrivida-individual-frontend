import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Comprobante from '../src/components/citas/Comprobante.jsx';

const ruta = (relativa) => path.join(process.cwd(), relativa);

describe('Identidad visual de NutriVida', () => {
  it('declara el favicon propio y no la plantilla de Vite', () => {
    const html = readFileSync(ruta('index.html'), 'utf8');
    expect(html).not.toContain('favicon.svg');
    expect(html).toContain('href="/favicon.ico"');
    expect(html).toContain('rel="apple-touch-icon"');
    for (const tamano of ['16x16', '32x32', '48x48', '192x192', '512x512']) {
      expect(html).toContain(`sizes="${tamano}"`);
    }
  });

  it('incluye todos los archivos de iconos y logos optimizados', () => {
    const archivos = [
      'public/favicon.ico',
      'public/favicon-16.png',
      'public/favicon-32.png',
      'public/favicon-48.png',
      'public/icon-192.png',
      'public/icon-512.png',
      'public/apple-touch-icon.png',
      'public/img/logo-nutrivida-320.webp',
      'public/img/logo-nutrivida-640.webp',
    ];
    for (const archivo of archivos) {
      expect(existsSync(ruta(archivo)), archivo).toBe(true);
    }
    expect(statSync(ruta('public/img/logo-nutrivida-640.webp')).size).toBeLessThan(100 * 1024);
  });

  it('muestra el logo definitivo en el comprobante sin duplicar el nombre', () => {
    const pago = { metodo: 'TARJETA_CREDITO', estado: 'APROBADO', monto: 25000, comprobante: { numero: 'NV-1', emitidoEn: '2026-11-29T12:00:00' } };
    const cita = { nombreServicio: 'Consulta', nombreNutricionista: 'Profesional', inicio: '2026-12-10T10:00:00' };
    render(<MemoryRouter><Comprobante cita={cita} pago={pago} idTitulo="t" /></MemoryRouter>);
    const logo = screen.getByRole('img', { name: 'Logo de NutriVida' });
    expect(logo.getAttribute('src')).toBe('/img/logo-nutrivida-320.webp');
    expect(screen.queryByText('Clínica NutriVida')).toBeNull();
  });

  it('incluye los siete iconos 3D del Inicio en dos resoluciones, livianos', () => {
    const nombres = [
      'servicios-lista-saludable',
      'nutricionistas-profesional',
      'contacto-nutricional',
      'conocer-servicios-libro',
      'seleccionar-nutricionista-perfil',
      'reservar-atencion-calendario',
      'seguimiento-nutricional',
    ];
    for (const nombre of nombres) {
      for (const ancho of [256, 400]) {
        const archivo = `public/img/iconos/${nombre}-${ancho}.webp`;
        expect(existsSync(ruta(archivo)), archivo).toBe(true);
        expect(statSync(ruta(archivo)).size, archivo).toBeLessThan(60 * 1024);
      }
    }
  });
});
