import { beforeEach, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Encabezado from '../src/components/paginas/Encabezado.jsx';
import { guardarSesionDePrueba, renderizarEn } from './ayudas.jsx';

describe('Encabezado y navegación', () => {
  beforeEach(() => sessionStorage.clear());

  const abrirGrupo = (nombre) => userEvent.click(screen.getByRole('button', { name: nombre }));

  it('muestra los enlaces públicos agrupados y el acceso para visitantes', async () => {
    renderizarEn(<Encabezado />);

    ['Inicio', 'Iniciar sesión', 'Registrarse'].forEach((etiqueta) => {
      expect(screen.getByRole('link', { name: etiqueta })).toBeTruthy();
    });
    await abrirGrupo('Atención');
    ['Servicios', 'Nutricionistas'].forEach((etiqueta) => expect(screen.getByRole('link', { name: etiqueta })).toBeTruthy());
    await abrirGrupo('Conócenos');
    ['Nosotros', 'Blog', 'Contacto'].forEach((etiqueta) => expect(screen.getByRole('link', { name: etiqueta })).toBeTruthy());
    expect(screen.queryByRole('link', { name: 'Servicios' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mi atención' })).toBeNull();
  });

  it('cierra un grupo con Escape, devuelve el foco y también al pulsar fuera', async () => {
    renderizarEn(<Encabezado />);
    const grupo = screen.getByRole('button', { name: 'Atención' });

    await abrirGrupo('Atención');
    expect(grupo.getAttribute('aria-expanded')).toBe('true');
    await userEvent.keyboard('{Escape}');
    expect(grupo.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(grupo);

    await abrirGrupo('Atención');
    await userEvent.click(document.body);
    expect(grupo.getAttribute('aria-expanded')).toBe('false');
  });

  it('muestra las secciones propias del paciente', async () => {
    guardarSesionDePrueba('PACIENTE');
    renderizarEn(<Encabezado />);

    await abrirGrupo('Mi atención');
    ['Mis citas', 'Mis pagos', 'Mi ficha clínica', 'Seguimiento', 'Mi plan'].forEach((etiqueta) => {
      expect(screen.getByRole('link', { name: etiqueta })).toBeTruthy();
    });
    await abrirGrupo('Ana');
    expect(screen.getByRole('link', { name: 'Mi perfil' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Administración' })).toBeNull();
  });

  it('muestra las secciones del nutricionista', () => {
    guardarSesionDePrueba('NUTRICIONISTA');
    renderizarEn(<Encabezado />);

    expect(screen.getByRole('link', { name: 'Agenda' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Pacientes' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Mis citas' })).toBeNull();
  });

  it('muestra las secciones del administrador', () => {
    guardarSesionDePrueba('ADMINISTRADOR');
    renderizarEn(<Encabezado />);

    expect(screen.getByRole('link', { name: 'Administración' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Reportes' })).toBeTruthy();
  });

  it('abre y cierra el menú móvil con el botón de menú', async () => {
    renderizarEn(<Encabezado />);
    const boton = screen.getByRole('button', { name: 'Abrir menú' });

    expect(boton.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(boton);

    expect(screen.getByRole('button', { name: 'Cerrar menú' }).getAttribute('aria-expanded')).toBe('true');
  });
});
