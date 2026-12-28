import { describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import Blog from '../src/paginas/Blog.jsx';
import ArticuloBlog from '../src/paginas/ArticuloBlog.jsx';
import Nosotros from '../src/paginas/Nosotros.jsx';
import paquete from '../package.json';
import { ARTICULOS_BLOG, VIDEO_EDUCATIVO } from '../src/datos/contenidoBlog.js';
import { renderizarEn } from './ayudas.jsx';

function RutasBlog() {
  return (
    <Routes>
      <Route path="/blog" element={<Blog />} />
      <Route path="/blog/:slug" element={<ArticuloBlog />} />
    </Routes>
  );
}

describe('Blog y video educativo', () => {
  it('lista al menos dos artículos con enlace a su detalle', () => {
    renderizarEn(<RutasBlog />, '/blog');

    expect(ARTICULOS_BLOG.length).toBeGreaterThanOrEqual(2);
    ARTICULOS_BLOG.forEach((articulo) => {
      expect(screen.getByRole('heading', { name: articulo.titulo })).toBeTruthy();
    });
    expect(screen.getAllByRole('link', { name: 'Leer artículo' })[0].getAttribute('href')).toBe(`/blog/${ARTICULOS_BLOG[0].slug}`);
  });

  it('no carga el reproductor externo hasta que la persona lo solicita y ofrece el enlace a YouTube', () => {
    renderizarEn(<RutasBlog />, '/blog');

    expect(document.querySelector('iframe')).toBeNull();
    expect(screen.getByRole('button', { name: /Reproducir video/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ver en YouTube' }).getAttribute('rel')).toContain('noopener');
  });

  it('incorpora el video sin cookies de seguimiento cuando el anfitrión es accesible', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ type: 'opaque' })));
    renderizarEn(<RutasBlog />, '/blog');

    await userEvent.click(screen.getByRole('button', { name: /Reproducir video/ }));

    const video = await screen.findByTitle(/Guías Alimentarias para Chile/);
    expect(video.tagName).toBe('IFRAME');
    expect(video.getAttribute('src')).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\//);
    vi.unstubAllGlobals();
  });

  it('si la red bloquea el reproductor muestra un aviso claro y el enlace externo en lugar de un recuadro vacío', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('certificado no confiable'))));
    renderizarEn(<RutasBlog />, '/blog');

    await userEvent.click(screen.getByRole('button', { name: /Reproducir video/ }));

    expect(await screen.findByText(/No fue posible cargar el reproductor/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Abrir el video en YouTube' }).getAttribute('href')).toBe(VIDEO_EDUCATIVO.enlace);
    expect(document.querySelector('iframe')).toBeNull();
    vi.unstubAllGlobals();
  });

  it('muestra el detalle de un artículo con encabezado, fecha y texto completo', () => {
    renderizarEn(<RutasBlog />, `/blog/${ARTICULOS_BLOG[1].slug}`);

    const articulo = screen.getByRole('article');
    expect(within(articulo).getByRole('heading', { level: 1, name: ARTICULOS_BLOG[1].titulo })).toBeTruthy();
    expect(articulo.querySelector('time').getAttribute('datetime')).toBe(ARTICULOS_BLOG[1].fecha);
    expect(within(articulo).getAllByText(/./, { selector: 'p' }).length).toBeGreaterThan(3);
    expect(screen.getByRole('link', { name: '← Volver al blog' }).getAttribute('href')).toBe('/blog');
  });

  it('un artículo inexistente muestra la página de error en lugar de contenido', () => {
    renderizarEn(<RutasBlog />, '/blog/no-existe');

    expect(screen.queryByRole('article')).toBeNull();
  });
});

describe('Página Nosotros', () => {
  it('presenta a la clínica como ficticia con ubicación ficticia en Valparaíso y conserva misión, visión y objetivos', () => {
    renderizarEn(<Nosotros />, '/nosotros');

    expect(screen.getByRole('heading', { level: 1, name: 'Sobre NutriVida' })).toBeTruthy();
    expect(screen.getAllByText(/ficticia/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Plaza Sotomayor, Valparaíso/)).toBeTruthy();
    expect(screen.getAllByText(/ficticia/).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'La clínica' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Misión' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Visión' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Nuestros objetivos' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Datos y privacidad' })).toBeTruthy();
  });

  it('presenta la sección Detrás de NutriVida con su subtítulo y los tres bloques', () => {
    renderizarEn(<Nosotros />, '/nosotros');

    const seccion = screen.getByRole('heading', { level: 2, name: 'Detrás de NutriVida' }).closest('section');
    expect(within(seccion).getByText('De un proyecto académico a una iniciativa de desarrollo personal')).toBeTruthy();
    ['Nuestros orígenes', 'Desarrollo actual', 'Un proyecto en constante evolución'].forEach((titulo) => {
      expect(within(seccion).getByRole('heading', { level: 3, name: titulo })).toBeTruthy();
    });
    expect(screen.queryByRole('heading', { name: 'Equipo desarrollador' })).toBeNull();
  });

  it('cuenta el origen académico grupal y la decisión de continuar de forma independiente', () => {
    renderizarEn(<Nosotros />, '/nosotros');

    const origenes = screen.getByRole('heading', { name: 'Nuestros orígenes' }).closest('article');
    expect(origenes.textContent).toContain(
      'NutriVida nació como un proyecto académico grupal de la asignatura Desarrollo Fullstack II de Duoc UC, orientado a digitalizar y mejorar la gestión de las atenciones nutricionales. El código de esa etapa es de autoría compartida por el equipo original.',
    );
    expect(origenes.textContent).toContain('decidí continuar su desarrollo de manera independiente');
  });

  it('presenta únicamente a la autora actual con su avatar circular local y sin tarjetas de otras personas', () => {
    renderizarEn(<Nosotros />, '/nosotros');

    const actual = screen.getByRole('heading', { name: 'Desarrollo actual' }).closest('article');
    expect(within(actual).getByText('Chiguin Chiang')).toBeTruthy();
    expect(within(actual).getByText('Desarrolladora Full Stack')).toBeTruthy();
    expect(within(actual).getByText('Estudiante de Ingeniería en Informática.')).toBeTruthy();
    expect(actual.textContent).toContain('Mi objetivo es transformar NutriVida en una aplicación integral, funcional, segura y visualmente atractiva');
    const avatar = within(actual).getByRole('img');
    expect(avatar.getAttribute('alt')).toBe('Avatar ilustrado de Chiguin Chiang, con fondo morado');
    expect(avatar.getAttribute('src')).not.toMatch(/^https?:/);
    expect(avatar.getAttribute('width')).toBe(avatar.getAttribute('height'));
    expect(avatar.className).toContain('nosotros-avatar');
  });

  it('reconoce al equipo académico original por nombre de pila, con su caricatura original y sin enlaces personales', () => {
    renderizarEn(<Nosotros />, '/nosotros');

    const origenes = screen.getByRole('heading', { name: 'Nuestros orígenes' }).closest('article');
    expect(within(origenes).getByText('Grupo 3 — Equipo académico original')).toBeTruthy();
    expect(within(origenes).getByText('Arlette, Victoria y Chiguin.')).toBeTruthy();
    expect(within(origenes).getByRole('img', { name: 'Avatar ilustrado del Grupo 3, equipo académico original' }).getAttribute('src')).toMatch(/grupo-3/);
    expect(origenes.querySelectorAll('a')).toHaveLength(1);
    expect(within(screen.getByRole('heading', { level: 2, name: 'Detrás de NutriVida' }).closest('section')).getAllByRole('img')).toHaveLength(2);
  });

  it('agradece la orientación del profesor con su caricatura original y sin publicar su nombre', () => {
    renderizarEn(<Nosotros />, '/nosotros');

    const seccion = screen.getByRole('heading', { level: 2, name: 'Un profesor que inspira' }).closest('section');
    expect(within(seccion).getByText('Profesor de Desarrollo Fullstack II · Duoc UC')).toBeTruthy();
    expect(seccion.textContent).toContain('Un especial reconocimiento a mi profesor de Desarrollo Fullstack II, por sus admirables conocimientos');
    const caricatura = within(seccion).getByRole('img', { name: 'Avatar ilustrado del profesor de Desarrollo Fullstack II, con gorra y lentes' });
    expect(caricatura.getAttribute('src')).toMatch(/profesor/);
    expect(seccion.querySelector('svg.boceto-arquitectura')).toBeTruthy();
    expect(seccion.innerHTML).not.toMatch(/Ponce/);
    expect(seccion.querySelector('a')).toBeNull();
    expect([...document.querySelectorAll('img')].every((imagen) => !/^https?:/.test(imagen.getAttribute('src')))).toBe(true);
  });

  it('indica la versión y la fecha de inicio del desarrollo individual y explica la transición sin enlaces a repositorios', () => {
    renderizarEn(<Nosotros />, '/nosotros');

    const actual = screen.getByRole('heading', { name: 'Desarrollo actual' }).closest('article');
    expect(within(actual).getByText(`NutriVida v${paquete.version} — Desarrollo individual desde el 27 de noviembre de 2026`)).toBeTruthy();
    expect(actual.textContent).toContain(
      'Esta versión corresponde a mi continuación independiente del proyecto académico original, orientada a completar las funcionalidades pendientes y a mejorar el diseño, la experiencia de usuario, la seguridad y la calidad técnica.',
    );
    const seccion = screen.getByRole('heading', { level: 2, name: 'Detrás de NutriVida' }).closest('section');
    const enlaces = [...seccion.querySelectorAll('a[href]')].map((enlace) => enlace.getAttribute('href'));
    expect(enlaces).toEqual(['https://github.com/JstChiguin/NutriVida_Grupal']);
    expect(seccion.textContent).not.toMatch(/front-nutrivida|back-nutrivida|commit|SHA/i);
  });

  it('enlaza discretamente al proyecto académico original en una pestaña nueva y de forma segura', () => {
    renderizarEn(<Nosotros />, '/nosotros');

    const origenes = screen.getByRole('heading', { name: 'Nuestros orígenes' }).closest('article');
    const enlace = within(origenes).getByRole('link', { name: /Ver proyecto académico original/ });
    expect(enlace.getAttribute('href')).toBe('https://github.com/JstChiguin/NutriVida_Grupal');
    expect(enlace.getAttribute('target')).toBe('_blank');
    expect(enlace.getAttribute('rel')).toBe('noopener noreferrer');
    expect(enlace.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
    expect(within(enlace).getByText('Ver proyecto académico original')).toBeTruthy();
    expect(origenes.querySelectorAll('a')).toHaveLength(1);
  });

  it('no enlaza a los repositorios privados de la continuación individual en ninguna parte de la página', () => {
    renderizarEn(<Nosotros />, '/nosotros');

    const hrefs = [...document.querySelectorAll('a[href]')].map((enlace) => enlace.getAttribute('href'));
    expect(hrefs.filter((href) => /front-nutrivida|back-nutrivida/.test(href))).toEqual([]);
  });

  it('presenta el proyecto como iniciativa personal sin mencionar conflictos y muestra las tecnologías realmente usadas', () => {
    renderizarEn(<Nosotros />, '/nosotros');

    const evolucion = screen.getByRole('heading', { name: 'Un proyecto en constante evolución' }).closest('article');
    expect(evolucion.textContent).toContain('iniciativa personal de aprendizaje y desarrollo, independiente de la entrega académica grupal original');
    expect(within(evolucion).getByRole('heading', { name: 'Tecnologías utilizadas' })).toBeTruthy();
    const tecnologias = within(evolucion).getAllByRole('listitem').map((elemento) => elemento.textContent);
    const dependencias = { ...paquete.dependencies, ...paquete.devDependencies };
    expect(tecnologias).toEqual(expect.arrayContaining(['React', 'Vite', 'React Router', 'Bootstrap', 'Vitest', 'ESLint']));
    expect(dependencias.react && dependencias.vite && dependencias['react-router-dom'] && dependencias.bootstrap && dependencias.vitest && dependencias.eslint).toBeTruthy();
    expect(tecnologias.some((tecnologia) => /Leaflet/.test(tecnologia)) && Boolean(dependencias.leaflet)).toBe(true);
    expect(document.body.textContent).not.toMatch(/conflicto|desacuerdo|pelea|discusi/i);
  });
});

describe('Presentación visual del blog', () => {
  it('muestra el encabezado institucional, las categorías y las fechas legibles de cada artículo', () => {
    renderizarEn(<RutasBlog />, '/blog');

    expect(screen.getByRole('heading', { level: 1, name: 'Blog de nutrición' })).toBeTruthy();
    expect(screen.getByText(/No reemplazan una consulta profesional/)).toBeTruthy();
    const tarjetas = screen.getAllByRole('article');
    expect(tarjetas).toHaveLength(ARTICULOS_BLOG.length);
    tarjetas.forEach((tarjeta, indice) => {
      const articulo = ARTICULOS_BLOG[indice];
      expect(within(tarjeta).getByText(articulo.categoria)).toBeTruthy();
      expect(within(tarjeta).getByText(articulo.resumen)).toBeTruthy();
      expect(tarjeta.querySelector('time').getAttribute('datetime')).toBe(articulo.fecha);
      expect(tarjeta.querySelector('time').textContent).not.toBe(articulo.fecha);
    });
  });

  it('ubica el video recomendado junto a su descripción con la fuente institucional', () => {
    renderizarEn(<RutasBlog />, '/blog');

    const seccion = screen.getByRole('heading', { name: 'Video recomendado' }).closest('section');
    expect(within(seccion).getAllByText(new RegExp(VIDEO_EDUCATIVO.fuente)).length).toBeGreaterThan(0);
    expect(within(seccion).getByRole('button', { name: /Reproducir video/ })).toBeTruthy();
    expect(within(seccion).getByRole('link', { name: 'Ver en YouTube' }).getAttribute('href')).toBe(VIDEO_EDUCATIVO.enlace);
  });

  it('el detalle de un artículo tiene encabezado propio, texto completo, aviso y enlace para volver', () => {
    const articulo = ARTICULOS_BLOG[1];
    renderizarEn(<RutasBlog />, `/blog/${articulo.slug}`);

    expect(screen.getByRole('heading', { level: 1, name: articulo.titulo })).toBeTruthy();
    expect(screen.getByText(articulo.resumen)).toBeTruthy();
    expect(screen.getByText('Contenido informativo; no reemplaza una consulta profesional.')).toBeTruthy();
    expect(screen.getByRole('link', { name: '← Volver al blog' }).getAttribute('href')).toBe('/blog');
    expect(screen.queryByRole('button', { name: /Reproducir video/ })).toBeNull();
  });

  it('el artículo que incluye el video lo ofrece bajo demanda', () => {
    const articulo = ARTICULOS_BLOG.find((candidato) => candidato.incluyeVideo);
    renderizarEn(<RutasBlog />, `/blog/${articulo.slug}`);

    expect(screen.getByRole('button', { name: /Reproducir video/ })).toBeTruthy();
    expect(document.querySelector('iframe')).toBeNull();
  });
});
