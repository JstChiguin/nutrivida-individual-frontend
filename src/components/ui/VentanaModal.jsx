import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import '../../estilos/ventanaModal.css';

const SELECTOR_ENFOCABLES = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const TONOS = ['informacion', 'exito', 'error', 'advertencia'];

export function VentanaModal({
  idTitulo,
  idDescripcion,
  etiqueta,
  alCerrar,
  tono = 'informacion',
  cerrarConEscape = true,
  cerrarAlPulsarFondo = true,
  className = '',
  children,
}) {
  const panel = useRef(null);
  const comportamiento = useRef({ alCerrar, cerrarConEscape });

  useEffect(() => {
    comportamiento.current = { alCerrar, cerrarConEscape };
  }, [alCerrar, cerrarConEscape]);

  useEffect(() => {
    const elementoPrevio = document.activeElement;
    const desbordePrevio = document.body.style.overflow;
    const raiz = document.getElementById('root');
    document.body.style.overflow = 'hidden';
    raiz?.setAttribute('inert', '');

    const enfocables = () => Array.from(panel.current?.querySelectorAll(SELECTOR_ENFOCABLES) ?? []);
    const inicial = panel.current?.querySelector('[data-enfoque-inicial]') ?? enfocables()[0];
    inicial?.focus();

    const manejarTeclado = (evento) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        if (comportamiento.current.cerrarConEscape) {
          comportamiento.current.alCerrar?.();
        }
        return;
      }
      if (evento.key !== 'Tab') {
        return;
      }
      const lista = enfocables();
      if (lista.length === 0) {
        evento.preventDefault();
        return;
      }
      const primero = lista[0];
      const ultimo = lista[lista.length - 1];
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      } else if (!panel.current?.contains(document.activeElement)) {
        evento.preventDefault();
        primero.focus();
      }
    };

    document.addEventListener('keydown', manejarTeclado);
    return () => {
      document.removeEventListener('keydown', manejarTeclado);
      document.body.style.overflow = desbordePrevio;
      raiz?.removeAttribute('inert');
      if (elementoPrevio instanceof HTMLElement && document.contains(elementoPrevio)) {
        elementoPrevio.focus();
      }
    };
  }, []);

  const claseTono = `ventana-modal-${TONOS.includes(tono) ? tono : 'informacion'}`;

  return createPortal(
    <div className="ventana-modal-fondo" onMouseDown={(evento) => {
      if (cerrarAlPulsarFondo && evento.target === evento.currentTarget) {
        alCerrar?.();
      }
    }}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={idTitulo} aria-label={idTitulo ? undefined : etiqueta}
        aria-describedby={idDescripcion} className={`ventana-modal ${claseTono} ${className}`.trim()}>
        {children}
      </div>
    </div>,
    document.body,
  );
}
