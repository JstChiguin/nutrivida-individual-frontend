import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Nutricionistas from '../src/components/paginas/Nutricionistas.jsx';
import Servicios from '../src/components/paginas/Servicios.jsx';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { renderizarEn } from './ayudas.jsx';

vi.mock('../src/servicios/clinicoApi.js', () => ({
  clinicoApi: { listarServicios: vi.fn(), listarNutricionistas: vi.fn() },
}));

function crearServicios(cantidad) {
  return {
    contenido: Array.from({ length: cantidad }, (_, indice) => ({
      id: `s${indice}`,
      nombre: `Servicio ficticio ${indice}`,
      descripcion: `Descripción ficticia ${indice}`,
      categoria: ['Consulta', 'Control', 'Deportiva', 'Clínica', 'Otra categoría'][indice % 5],
      duracionMinutos: 30,
      precioReferencial: 20000 + indice * 1000,
    })),
  };
}

describe('Servicios con el diseño unificado', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  it('presenta el encabezado institucional con un único título principal y su descripción', async () => {
    clinicoApi.listarServicios.mockResolvedValue(crearServicios(2));
    renderizarEn(<Servicios />);

    expect(screen.getByRole('heading', { level: 1, name: 'Nuestros servicios' })).toBeTruthy();
    expect(screen.getByText(/Prestaciones de la clínica con sus valores referenciales/)).toBeTruthy();
    await screen.findByText('Servicio ficticio 0');
  });

  it.each([1, 4, 9])('admite un catálogo de %i prestaciones sin asumir cuatro registros', async (cantidad) => {
    clinicoApi.listarServicios.mockResolvedValue(crearServicios(cantidad));
    renderizarEn(<Servicios />);

    await screen.findByText('Servicio ficticio 0');

    expect(screen.getAllByRole('article')).toHaveLength(cantidad);
    expect(screen.getAllByRole('link', { name: 'Reservar' })).toHaveLength(cantidad);
  });

  it('cada tarjeta conserva nombre, categoría, descripción, duración, precio y el enlace de reserva', async () => {
    clinicoApi.listarServicios.mockResolvedValue(crearServicios(3));
    renderizarEn(<Servicios />);
    await screen.findByText('Servicio ficticio 1');

    const tarjeta = screen.getByRole('heading', { name: 'Servicio ficticio 1' }).closest('article');
    expect(within(tarjeta).getByText('Control')).toBeTruthy();
    expect(within(tarjeta).getByText('Descripción ficticia 1')).toBeTruthy();
    expect(within(tarjeta).getByText('30 minutos')).toBeTruthy();
    expect(within(tarjeta).getByText('$21.000')).toBeTruthy();
    expect(within(tarjeta).getByRole('link', { name: 'Reservar' }).getAttribute('href')).toBe('/mis-citas/nueva?servicioId=s1');
  });

  it('diferencia el icono según la categoría y usa uno por defecto para categorías nuevas', async () => {
    clinicoApi.listarServicios.mockResolvedValue(crearServicios(5));
    renderizarEn(<Servicios />);
    await screen.findByText('Servicio ficticio 0');

    const iconos = screen.getAllByRole('article').map((tarjeta) => tarjeta.querySelector('.servicio-icono svg').innerHTML);
    expect(new Set(iconos).size).toBe(5);
  });

  it('los filtros por categoría se generan desde los datos y marcan el activo con aria-pressed', async () => {
    clinicoApi.listarServicios.mockResolvedValue(crearServicios(5));
    renderizarEn(<Servicios />);
    await screen.findByText('Servicio ficticio 0');

    expect(screen.getByRole('button', { name: 'Todos' }).getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(screen.getByRole('button', { name: 'Otra categoría' }));

    expect(screen.getByRole('button', { name: 'Otra categoría' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });
});

describe('Nutricionistas con el diseño unificado', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  function profesionales(cantidad, extra = {}) {
    return {
      contenido: Array.from({ length: cantidad }, (_, indice) => ({
        id: `n${indice}`,
        nombreCompleto: `Profesional Ficticio ${indice}`,
        especialidades: [`Especialidad A${indice}`, `Especialidad B${indice}`],
        fotoUrl: `img/profesional-${indice}.png`,
        ...extra,
      })),
    };
  }

  it('presenta el encabezado institucional con un único título principal', async () => {
    clinicoApi.listarNutricionistas.mockResolvedValue(profesionales(1));
    renderizarEn(<Nutricionistas />);

    expect(screen.getByRole('heading', { level: 1, name: 'Nuestros nutricionistas' })).toBeTruthy();
    await screen.findByText('Profesional Ficticio 0');
  });

  it.each([1, 4, 7])('admite %i profesionales registrados sin asumir cuatro', async (cantidad) => {
    clinicoApi.listarNutricionistas.mockResolvedValue(profesionales(cantidad));
    renderizarEn(<Nutricionistas />);

    await screen.findByText('Profesional Ficticio 0');

    expect(screen.getAllByRole('article')).toHaveLength(cantidad);
    expect(screen.getAllByRole('link', { name: 'Reservar' })).toHaveLength(cantidad);
  });

  it('muestra cada especialidad por separado y conserva el enlace de reserva', async () => {
    clinicoApi.listarNutricionistas.mockResolvedValue(profesionales(2));
    renderizarEn(<Nutricionistas />);
    await screen.findByText('Profesional Ficticio 1');

    const tarjeta = screen.getByRole('heading', { name: 'Profesional Ficticio 1' }).closest('article');
    expect(within(tarjeta).getByText('Especialidad A1')).toBeTruthy();
    expect(within(tarjeta).getByText('Especialidad B1')).toBeTruthy();
    expect(within(tarjeta).getByRole('link', { name: 'Reservar' }).getAttribute('href')).toBe('/mis-citas/nueva?nutricionistaId=n1');
  });

  it('sirve la variante WebP de las fotos locales y conserva el PNG original como respaldo', async () => {
    clinicoApi.listarNutricionistas.mockResolvedValue(profesionales(1));
    const { container } = renderizarEn(<Nutricionistas />);
    await screen.findByText('Profesional Ficticio 0');

    expect(container.querySelector('source').getAttribute('srcset')).toBe('/img/profesional-0.webp');
    const imagen = screen.getByRole('img', { name: 'Nutricionista Profesional Ficticio 0' });
    expect(imagen.getAttribute('src')).toBe('/img/profesional-0.png');
    expect(imagen.getAttribute('width')).toBe(imagen.getAttribute('height'));
    expect(imagen.getAttribute('loading')).toBe('lazy');
  });

  it('si la variante WebP no existe vuelve al PNG original en lugar de dejar la imagen rota', async () => {
    clinicoApi.listarNutricionistas.mockResolvedValue(profesionales(1));
    const { container } = renderizarEn(<Nutricionistas />);
    await screen.findByText('Profesional Ficticio 0');

    fireEvent.error(screen.getByRole('img', { name: 'Nutricionista Profesional Ficticio 0' }));

    expect(container.querySelector('source')).toBeNull();
    expect(screen.getByRole('img', { name: 'Nutricionista Profesional Ficticio 0' }).getAttribute('src')).toBe('/img/profesional-0.png');
  });

  it('no genera variante WebP para imágenes remotas ni para formatos distintos de PNG', async () => {
    clinicoApi.listarNutricionistas.mockResolvedValue({
      contenido: [
        { id: 'r1', nombreCompleto: 'Remota Ficticia', especialidades: ['A'], fotoUrl: 'https://ejemplo.test/foto.png' },
        { id: 'r2', nombreCompleto: 'Jpg Ficticia', especialidades: ['B'], fotoUrl: 'img/foto.jpg' },
      ],
    });
    const { container } = renderizarEn(<Nutricionistas />);
    await screen.findByText('Remota Ficticia');

    expect(container.querySelectorAll('source')).toHaveLength(0);
    expect(screen.getByRole('img', { name: 'Nutricionista Remota Ficticia' }).getAttribute('src')).toBe('https://ejemplo.test/foto.png');
    expect(screen.getByRole('img', { name: 'Nutricionista Jpg Ficticia' }).getAttribute('src')).toBe('/img/foto.jpg');
  });

  it('sin foto muestra la inicial como recurso visual y sin especialidades lo informa', async () => {
    clinicoApi.listarNutricionistas.mockResolvedValue({
      contenido: [{ id: 'x1', nombreCompleto: 'Sin Foto Ficticia', especialidades: [], fotoUrl: null }],
    });
    const { container } = renderizarEn(<Nutricionistas />);
    await screen.findByText('Sin Foto Ficticia');

    expect(container.querySelector('.perfil-foto-inicial').textContent).toBe('S');
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('Especialidad no informada')).toBeTruthy();
  });
});
