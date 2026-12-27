import { EnlaceBoton } from '../ui/Boton.jsx';
import { Link } from 'react-router-dom';
import '../../estilos/citasVacias.css';

function IlustracionAgenda() {
  return (
    <svg className="citas-vacias-ilustracion" viewBox="0 0 220 180" width="220" height="180" role="img"
      aria-label="Ilustración de una agenda con una hoja y una manzana" focusable="false">
      <ellipse cx="110" cy="165" rx="82" ry="9" fill="#dff1e7" />
      <rect x="42" y="28" width="136" height="124" rx="16" fill="#fff" stroke="#17865d" strokeWidth="4" />
      <path d="M42 62h136V44a16 16 0 0 0-16-16H58a16 16 0 0 0-16 16z" fill="#17865d" />
      <rect x="72" y="16" width="10" height="26" rx="5" fill="#0f684d" />
      <rect x="138" y="16" width="10" height="26" rx="5" fill="#0f684d" />
      <g fill="#c5ead6">
        <rect x="62" y="76" width="20" height="16" rx="4" />
        <rect x="100" y="76" width="20" height="16" rx="4" />
        <rect x="138" y="76" width="20" height="16" rx="4" />
        <rect x="62" y="102" width="20" height="16" rx="4" />
        <rect x="138" y="102" width="20" height="16" rx="4" />
        <rect x="62" y="128" width="20" height="14" rx="4" />
        <rect x="100" y="128" width="20" height="14" rx="4" />
      </g>
      <rect x="100" y="102" width="20" height="16" rx="4" fill="#ffd9a8" stroke="#f08a24" strokeWidth="2" />
      <path d="M104 111l4 4 7-8" fill="none" stroke="#f08a24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M188 60c-14 0-24 10-24 24 14 0 24-10 24-24z" fill="#48ab83" />
      <path d="M164 84c6-6 12-10 20-14" fill="none" stroke="#0f684d" strokeWidth="2" strokeLinecap="round" />
      <circle cx="30" cy="118" r="14" fill="#ef6f5e" />
      <path d="M30 104c0-6 3-9 7-10" fill="none" stroke="#0f684d" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function EstadoVacioCitas() {
  return (
    <section className="citas-vacias" aria-labelledby="citas-vacias-titulo">
      <IlustracionAgenda />
      <h2 id="citas-vacias-titulo" className="citas-vacias-titulo">¡Comienza tu bienestar hoy!</h2>
      <p className="citas-vacias-texto">
        Todavía no tienes citas agendadas. Da el primer paso hacia una alimentación más saludable con nuestros profesionales
      </p>
      <div className="citas-vacias-acciones">
        <EnlaceBoton to="/mis-citas/nueva" className="citas-vacias-boton">Solicitar mi primera cita</EnlaceBoton>
        <Link to="/servicios" className="citas-vacias-enlace">Conocer los servicios disponibles</Link>
      </div>
    </section>
  );
}
