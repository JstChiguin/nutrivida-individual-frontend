import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import Servicios from '../src/components/paginas/Servicios.jsx';
import Blog from '../src/paginas/Blog.jsx';
import ArticuloBlog from '../src/paginas/ArticuloBlog.jsx';
import IniciarSesion from '../src/paginas/IniciarSesion.jsx';
import { ARTICULOS_BLOG, VIDEO_EDUCATIVO } from '../src/datos/contenidoBlog.js';
import { IMAGENES_SERVICIOS, identificadorDeServicio, imagenDeServicio } from '../src/datos/imagenesServicios.js';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { renderizarEn } from './ayudas.jsx';

vi.mock('../src/servicios/clinicoApi.js', () => ({
  clinicoApi: { listarServicios: vi.fn() },
}));

const publico = (ruta) => resolve(import.meta.dirname, '../public', ruta);

const SERVICIOS = {
  contenido: [
    { id: 'a1', nombre: 'Primera consulta nutricional', descripcion: 'Evaluación inicial.', categoria: 'Consulta', duracionMinutos: 60, precioReferencial: 35000 },
    { id: 'a2', nombre: 'Control nutricional', descripcion: 'Seguimiento.', categoria: 'Control', duracionMinutos: 30, precioReferencial: 25000 },
    { id: 'a3', nombre: 'Nutrición deportiva', descripcion: 'Rendimiento.', categoria: 'Deportiva', duracionMinutos: 45, precioReferencial: 40000 },
    { id: 'a4', nombre: 'Enfermedades metabólicas', descripcion: 'Abordaje clínico.', categoria: 'Clínica', duracionMinutos: 45, precioReferencial: 38000 },
    { id: 'a5', nombre: 'Servicio ficticio nuevo', descripcion: 'Sin imagen propia.', categoria: 'Otra', duracionMinutos: 20, precioReferencial: 10000 },
  ],
};

describe('Imágenes de los servicios', () => {
  beforeEach(() => vi.clearAllMocks());

  it('asocia cada imagen mediante un identificador estable derivado del nombre', () => {
    expect(identificadorDeServicio('Nutrición deportiva')).toBe('nutricion-deportiva');
    expect(identificadorDeServicio('  Enfermedades metabólicas ')).toBe('enfermedades-metabolicas');
    expect(imagenDeServicio('Primera consulta nutricional')).toBe('primera-consulta-nutricional');
    expect(imagenDeServicio('Servicio desconocido')).toBeNull();
    expect(imagenDeServicio(undefined)).toBeNull();
  });

  it('cada imagen declarada existe en sus dos resoluciones', () => {
    for (const imagen of Object.values(IMAGENES_SERVICIOS)) {
      expect(existsSync(publico(`img/servicios/${imagen}-256.webp`))).toBe(true);
      expect(existsSync(publico(`img/servicios/${imagen}-400.webp`))).toBe(true);
    }
  });

  it('muestra un icono tridimensional por servicio y conserva datos, precio, duración y reserva', async () => {
    clinicoApi.listarServicios.mockResolvedValue(SERVICIOS);
    renderizarEn(<Servicios />);
    await screen.findByText('Control nutricional');

    const tarjeta = screen.getByRole('heading', { name: 'Control nutricional' }).closest('article');
    const imagen = tarjeta.querySelector('.servicio-icono img');
    expect(imagen.getAttribute('src')).toBe('/img/servicios/control-nutricional-256.webp');
    expect(imagen.getAttribute('srcset')).toMatch(/256w.*400w/);
    expect(imagen.getAttribute('alt')).toBe('');
    expect(within(tarjeta).getByText('$25.000')).toBeTruthy();
    expect(within(tarjeta).getByText('30 minutos')).toBeTruthy();
    expect(within(tarjeta).getByRole('link', { name: 'Reservar' }).getAttribute('href')).toBe('/mis-citas/nueva?servicioId=a2');
    expect(document.querySelectorAll('.servicio-icono img')).toHaveLength(4);
  });

  it('un servicio sin imagen específica usa el icono vectorial de su categoría', async () => {
    clinicoApi.listarServicios.mockResolvedValue(SERVICIOS);
    renderizarEn(<Servicios />);
    await screen.findByText('Servicio ficticio nuevo');

    const tarjeta = screen.getByRole('heading', { name: 'Servicio ficticio nuevo' }).closest('article');
    expect(tarjeta.querySelector('.servicio-icono img')).toBeNull();
    expect(tarjeta.querySelector('.servicio-icono svg')).toBeTruthy();
  });

  it('el buscador y los filtros siguen funcionando con las imágenes', async () => {
    clinicoApi.listarServicios.mockResolvedValue(SERVICIOS);
    renderizarEn(<Servicios />);
    await screen.findByText('Control nutricional');

    await userEvent.type(screen.getByLabelText('Buscar servicio'), 'deportiva');
    expect(screen.getAllByRole('article')).toHaveLength(1);
    await userEvent.clear(screen.getByLabelText('Buscar servicio'));
    await userEvent.click(screen.getByRole('button', { name: 'Clínica' }));
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Enfermedades metabólicas' })).toBeTruthy();
  });
});

describe('Imágenes del blog y del video', () => {
  function Rutas() {
    return (
      <Routes>
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<ArticuloBlog />} />
      </Routes>
    );
  }

  it('cada artículo declara una fotografía existente en tres resoluciones, con texto alternativo y nota de carácter ilustrativo', () => {
    for (const articulo of ARTICULOS_BLOG) {
      expect(articulo.descripcionImagen.length).toBeGreaterThan(20);
      expect(articulo.notaImagen).toMatch(/ilustrativa/i);
      for (const ancho of [480, 800, 1200]) {
        expect(existsSync(publico(`img/blog/${articulo.imagen}-${ancho}.webp`))).toBe(true);
      }
    }
    expect(ARTICULOS_BLOG[0].notaImagen).toMatch(/no es una imagen oficial/i);
  });

  it('el listado presenta una fotografía por tarjeta dentro de una rejilla de artículos', () => {
    renderizarEn(<Rutas />, '/blog');

    const tarjetas = document.querySelectorAll('.articulo-tarjeta');
    expect(tarjetas).toHaveLength(ARTICULOS_BLOG.length);
    tarjetas.forEach((tarjeta, indice) => {
      const foto = tarjeta.querySelector('.articulo-foto img');
      expect(foto.getAttribute('src')).toBe(`/img/blog/${ARTICULOS_BLOG[indice].imagen}-800.webp`);
      expect(foto.getAttribute('srcset')).toMatch(/480w.*800w.*1200w/);
      expect(foto.getAttribute('alt')).toBe(ARTICULOS_BLOG[indice].descripcionImagen);
      expect(tarjeta.querySelector('.articulo-categoria').textContent).toBe(ARTICULOS_BLOG[indice].categoria);
      expect(within(tarjeta).getByText(ARTICULOS_BLOG[indice].notaImagen)).toBeTruthy();
    });
    expect(document.querySelector('.publica-rejilla-articulos')).toBeTruthy();
  });

  it('el detalle de cada artículo muestra su fotografía con su nota y conserva el contenido completo', () => {
    const articulo = ARTICULOS_BLOG[0];
    renderizarEn(<Rutas />, `/blog/${articulo.slug}`);

    const figura = document.querySelector('.articulo-detalle-figura');
    expect(figura.querySelector('img').getAttribute('alt')).toBe(articulo.descripcionImagen);
    expect(within(figura).getByText(articulo.notaImagen)).toBeTruthy();
    articulo.parrafos.forEach((parrafo) => expect(screen.getByText(parrafo)).toBeTruthy());
  });

  it('la portada del video es local, ilustrativa y no se atribuye al Ministerio de Salud', () => {
    renderizarEn(<Rutas />, '/blog');

    const portada = document.querySelector('.video-educativo-imagen');
    expect(portada.getAttribute('src')).toBe(`/img/blog/${VIDEO_EDUCATIVO.portada}-800.webp`);
    expect(portada.getAttribute('src')).not.toMatch(/^https?:/);
    expect(screen.getByText(/Portada ilustrativa de NutriVida/)).toBeTruthy();
    expect(screen.getByText(/No es una imagen del Ministerio de Salud/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ver en YouTube' }).getAttribute('href')).toBe(VIDEO_EDUCATIVO.enlace);
    expect(document.querySelector('iframe')).toBeNull();
    expect(VIDEO_EDUCATIVO.fuente).toBe('Ministerio de Salud de Chile');
  });
});

describe('Imagen de Iniciar sesión', () => {
  it('muestra la fotografía local decorativa sin superar su resolución nativa', () => {
    renderizarEn(<IniciarSesion />);

    const foto = document.querySelector('.acceso-panel-foto');
    expect(foto.getAttribute('src')).toBe('/img/acceso/inicio-sesion-490.webp');
    expect(foto.getAttribute('srcset')).toMatch(/368w.*490w/);
    expect(foto.getAttribute('alt')).toBe('');
    expect(foto.getAttribute('width')).toBe('490');
    expect(existsSync(publico('img/acceso/inicio-sesion-368.webp'))).toBe(true);
    expect(existsSync(publico('img/acceso/inicio-sesion-490.webp'))).toBe(true);
    expect(screen.getByRole('heading', { level: 1, name: 'Iniciar sesión' })).toBeTruthy();
    expect(screen.getByLabelText(/Correo electrónico/)).toBeTruthy();
  });
});
