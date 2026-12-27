import { describe, expect, it } from 'vitest';
import Inicio from '../src/components/paginas/Inicio.jsx';
import { renderizarEn } from './ayudas.jsx';

describe('Iconos del Inicio', () => {
  it('muestra siete imágenes decorativas con srcset y dimensiones declaradas', () => {
    const { container } = renderizarEn(<Inicio />);
    const imagenes = [...container.querySelectorAll('.inicio-icono img, .inicio-paso-icono img')];
    expect(imagenes).toHaveLength(7);
    for (const imagen of imagenes) {
      expect(imagen.getAttribute('alt')).toBe('');
      expect(imagen.getAttribute('src')).toMatch(/^\/img\/iconos\/.+-256\.webp$/);
      expect(imagen.getAttribute('srcset')).toMatch(/256w.*400w/);
      expect(imagen.getAttribute('width')).toBe('256');
      expect(imagen.getAttribute('height')).toBe('256');
    }
    expect(container.querySelectorAll('.inicio-icono svg, .inicio-paso-icono svg')).toHaveLength(0);
  });
});
