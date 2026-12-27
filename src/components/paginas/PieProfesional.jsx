import { useEffect, useState } from 'react';
import { CORREO_PROFESIONAL, NOMBRE_APLICACION, URL_PORTAFOLIO } from '../../configuracion/programa.js';
import '../../estilos/pieProfesional.css';

const DURACION_DEL_AVISO = 3000;

export default function PieProfesional() {
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    if (!aviso) {
      return undefined;
    }
    const temporizador = setTimeout(() => setAviso(''), DURACION_DEL_AVISO);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  async function copiarCorreo() {
    try {
      await navigator.clipboard.writeText(CORREO_PROFESIONAL);
      setAviso('Correo copiado');
    } catch {
      setAviso('No se pudo copiar el correo');
    }
  }

  return (
    <div className="pie-profesional">
      <p className="pie-profesional-autoria">&copy; {new Date().getFullYear()} · {NOMBRE_APLICACION}</p>
      <div className="pie-profesional-contacto">
        <span>¿Necesitas una aplicación?</span>
        <span className="pie-profesional-correo">
          <a href={`mailto:${CORREO_PROFESIONAL}`}>{CORREO_PROFESIONAL}</a>
          <button type="button" className="pie-profesional-copiar" onClick={copiarCorreo}
            aria-label="Copiar correo" title="Copiar correo">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"
              fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M5 15V6a2 2 0 0 1 2-2h9" />
            </svg>
          </button>
        </span>
        <a href={URL_PORTAFOLIO} target="_blank" rel="noopener noreferrer">
          Ver portafolio<span className="pie-profesional-oculto"> (se abre en una pestaña nueva)</span>
        </a>
        <span className="pie-profesional-aviso" role="status">{aviso}</span>
      </div>
    </div>
  );
}
