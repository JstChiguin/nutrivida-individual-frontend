import { useEffect, useRef } from 'react';

export function useAparicionSuave() {
  const contenedor = useRef(null);

  useEffect(() => {
    const raiz = contenedor.current;
    const sinAnimacion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!raiz || sinAnimacion || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const observador = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((entrada) => {
          if (entrada.isIntersecting) {
            entrada.target.classList.add('inicio-visible');
            observador.unobserve(entrada.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    raiz.querySelectorAll('[data-aparicion]').forEach((elemento) => {
      if (elemento.getBoundingClientRect().top < window.innerHeight) {
        return;
      }
      elemento.classList.add('inicio-oculto');
      observador.observe(elemento);
    });
    return () => observador.disconnect();
  }, []);

  return contenedor;
}
