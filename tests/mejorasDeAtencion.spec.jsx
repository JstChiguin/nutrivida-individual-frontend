import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router-dom';
import EnlaceReserva from '../src/components/citas/EnlaceReserva.jsx';
import { DialogoConfirmacion } from '../src/components/ui/DialogoConfirmacion.jsx';
import PiePagina from '../src/components/paginas/PiePagina.jsx';
import DetalleServicio from '../src/components/paginas/DetalleServicio.jsx';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { etiquetasDeMeses } from '../src/utils/formatos.js';
import { periodoRapido, parametrosDePeriodo, PERIODO_SIN_LIMITES } from '../src/utils/periodos.js';
import { esCitaVencida } from '../src/utils/citas.js';
import { crearUsuario, guardarSesionDePrueba, renderizarEn } from './ayudas.jsx';

vi.mock('../src/servicios/clinicoApi.js', () => ({ clinicoApi: { consultarServicio: vi.fn() } }));

function Destino() {
  const { state } = useLocation();
  return <p>Acceso con destino {state?.desde ?? 'ninguno'}</p>;
}

const conRutas = (inicio) => renderizarEn(
  <Routes>
    <Route path="/inicio" element={inicio} />
    <Route path="/registro" element={<Destino />} />
    <Route path="/mis-citas/nueva" element={<p>Formulario de reserva</p>} />
  </Routes>,
  '/inicio',
);

describe('Aviso antes de reservar', () => {
  beforeEach(() => sessionStorage.clear());

  it('conserva la selección al crear la cuenta desde el aviso', async () => {
    conRutas(<EnlaceReserva destino="/mis-citas/nueva?servicioId=s1" />);

    await crearUsuario().click(screen.getByRole('link', { name: 'Reservar' }));
    await crearUsuario().click(within(screen.getByRole('dialog')).getByRole('link', { name: 'Crear cuenta' }));

    expect(screen.getByText('Acceso con destino /mis-citas/nueva?servicioId=s1')).toBeTruthy();
  });

  it('permite seguir mirando sin cambiar de página', async () => {
    conRutas(<EnlaceReserva destino="/mis-citas/nueva" />);

    await crearUsuario().click(screen.getByRole('link', { name: 'Reservar' }));
    await crearUsuario().click(screen.getByRole('button', { name: 'Seguir mirando' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('link', { name: 'Reservar' })).toBeTruthy();
  });

  it('lleva directamente al formulario cuando hay sesión', async () => {
    guardarSesionDePrueba('PACIENTE');
    conRutas(<EnlaceReserva destino="/mis-citas/nueva" />);

    await crearUsuario().click(screen.getByRole('link', { name: 'Reservar' }));

    expect(screen.getByText('Formulario de reserva')).toBeTruthy();
  });
});

describe('Detalle de una prestación', () => {
  it('muestra a quién va dirigida, qué incluye, cómo se desarrolla y la preparación', async () => {
    clinicoApi.consultarServicio.mockResolvedValue({
      id: 's1', nombre: 'Control ficticio', descripcion: 'Seguimiento de prueba.', categoria: 'Control',
      duracionMinutos: 30, precioReferencial: 20000, dirigidoA: 'Personas en seguimiento.',
      incluye: ['Revisión de avances'], desarrollo: 'Conversación inicial.', preparacion: 'Asistir en ayunas ligero.',
    });
    renderizarEn(<Routes><Route path="/servicios/:servicioId" element={<DetalleServicio />} /></Routes>, '/servicios/s1');

    expect(await screen.findByRole('heading', { level: 1, name: 'Control ficticio' })).toBeTruthy();
    ['Personas en seguimiento.', 'Revisión de avances', 'Conversación inicial.', 'Asistir en ayunas ligero.'].forEach((texto) => {
      expect(screen.getByText(texto)).toBeTruthy();
    });
    expect(clinicoApi.consultarServicio).toHaveBeenCalledWith('s1');
  });
});

describe('Confirmación de operaciones destructivas', () => {
  it('enfoca la opción segura y no ejecuta nada al volver', async () => {
    const alConfirmar = vi.fn();
    const alCancelar = vi.fn();
    render(<DialogoConfirmacion titulo="¿Anular?" descripcion="No se puede deshacer." textoConfirmar="Sí, anular"
      alConfirmar={alConfirmar} alCancelar={alCancelar} />);

    expect(document.activeElement.textContent).toBe('Volver sin cambios');
    await crearUsuario().keyboard('{Escape}');

    expect(alCancelar).toHaveBeenCalledTimes(1);
    expect(alConfirmar).not.toHaveBeenCalled();
  });
});

describe('Pie de página', () => {
  it('usa datos ficticios, el año vigente y texto de alto contraste', () => {
    renderizarEn(<PiePagina />);
    const pie = document.querySelector('footer');

    expect(pie.textContent).toContain(`© ${new Date().getFullYear()}`);
    expect(pie.textContent).toContain('contacto@nutrivida.example');
    expect(pie.textContent).not.toMatch(/nutrivida\.cl|469 1113/);
    expect(pie.querySelectorAll('.text-muted, .text-secondary')).toHaveLength(0);
  });
});

describe('Meses, periodos y citas vencidas', () => {
  it('nombra los meses en las etiquetas de los gráficos', () => {
    const etiquetas = etiquetasDeMeses(['2026-01-15', '2026-02-15']);

    expect(etiquetas.join(' ').toLowerCase()).toMatch(/ene.*feb/);
  });

  it('calcula los parámetros de fecha solo cuando hay límites', () => {
    const referencia = '2026-12-17';

    expect(parametrosDePeriodo(PERIODO_SIN_LIMITES)).toEqual({});
    expect(Object.keys(parametrosDePeriodo(periodoRapido('hoy', referencia))).length).toBeGreaterThan(0);
  });

  it('marca como vencida solo una cita pasada que sigue activa', () => {
    const ahora = new Date('2026-12-17T12:00:00Z');

    expect(esCitaVencida({ estado: 'CONFIRMADA', inicio: '2026-12-16T12:00:00Z', fin: '2026-12-16T12:30:00Z' }, ahora)).toBe(true);
    expect(esCitaVencida({ estado: 'REALIZADA', inicio: '2026-12-16T12:00:00Z', fin: '2026-12-16T12:30:00Z' }, ahora)).toBe(false);
    expect(esCitaVencida({ estado: 'CONFIRMADA', inicio: '2026-12-18T12:00:00Z', fin: '2026-12-18T12:30:00Z' }, ahora)).toBe(false);
  });
});
