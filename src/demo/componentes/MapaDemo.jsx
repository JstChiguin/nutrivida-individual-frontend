import { UBICACION_CLINICA } from '../../datos/ubicacionClinica.js';
import './demostracion.css';

export default function MapaDemo() {
  return (
    <section id="ubicacion" className="ubicacion-contacto" aria-labelledby="titulo-ubicacion">
      <div className="ubicacion-contacto-info">
        <h2 id="titulo-ubicacion" tabIndex="-1">¿Dónde estamos?</h2>
        <p className="ubicacion-contacto-direccion">{UBICACION_CLINICA.direccion}</p>
        <p className="ubicacion-contacto-aviso">Ubicación de referencia; no corresponde a un inmueble real.</p>
      </div>
      <svg className="mapa-referencial-demo" viewBox="0 0 600 280" role="img" aria-label="Esquema referencial de la ubicación de la clínica">
        <rect width="600" height="280" fill="#e8f1ec" />
        <path d="M0 70H600M0 190H600M120 0V280M330 0V280M480 0V280" stroke="#ffffff" strokeWidth="22" fill="none" />
        <path d="M0 250C150 225 330 265 600 215V280H0Z" fill="#cfe4f2" />
        <circle cx="330" cy="130" r="18" fill="#166534" />
        <path d="M330 121v18M321 130h18" stroke="#ffffff" strokeWidth="5" />
        <text x="358" y="136" fontSize="18" fill="#0b3d2c">Clínica NutriVida (ficticia)</text>
      </svg>
      <p className="small text-secondary mt-2 mb-0">La demostración no carga mapas externos ni solicita tu ubicación.</p>
    </section>
  );
}
