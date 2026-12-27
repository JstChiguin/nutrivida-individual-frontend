import { Boton } from '../ui/Boton.jsx';
import { formatearFechaHora, formatearHora, formatearPrecio } from '../../utils/formatos.js';
import '../../estilos/solicitudCita.css';

function Icono({ children }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

const ICONOS = {
  servicio: <Icono><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1M9 11h6M9 15h6" /></Icono>,
  profesional: <Icono><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6" /></Icono>,
  fecha: <Icono><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></Icono>,
  hora: <Icono><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Icono>,
  duracion: <Icono><path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9" /></Icono>,
  valor: <Icono><circle cx="12" cy="12" r="8.5" /><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1.1 0-2-.5-2.5-1.5M12 6.5V8M12 16v1.5" /></Icono>,
};

function Fila({ clave, etiqueta, valor, nombreQuitar, onQuitar }) {
  return (
    <li className={`resumen-reserva-fila${valor ? ' resumen-reserva-fila-completa' : ''}`}>
      <span className="resumen-reserva-icono">{ICONOS[clave]}</span>
      <div className="resumen-reserva-texto">
        <span className="resumen-reserva-etiqueta">{etiqueta}</span>
        {valor
          ? <span className="resumen-reserva-valor">{valor}</span>
          : <span className="resumen-reserva-pendiente">Pendiente</span>}
      </div>
      {valor && nombreQuitar && (
        <Boton variante="contorno" className="resumen-reserva-quitar" aria-label={`Quitar ${nombreQuitar}`} onClick={onQuitar}>
          Quitar
        </Boton>
      )}
    </li>
  );
}

export default function ResumenReserva({ servicio, nombreProfesional, inicio, completa, onQuitar }) {
  const fecha = inicio ? formatearFechaHora(inicio).split(', ')[0] : '';
  return (
    <aside className="resumen-reserva" aria-labelledby="resumen-reserva-titulo">
      <h2 id="resumen-reserva-titulo" className="resumen-reserva-titulo">Resumen de tu reserva</h2>
      <ul className="resumen-reserva-lista">
        <Fila clave="servicio" etiqueta="Servicio" valor={servicio?.nombre} nombreQuitar="Servicio"
          onQuitar={() => onQuitar('servicio')} />
        <Fila clave="profesional" etiqueta="Nutricionista" valor={nombreProfesional} nombreQuitar="Nutricionista"
          onQuitar={() => onQuitar('profesional')} />
        <Fila clave="fecha" etiqueta="Fecha" valor={fecha} />
        <Fila clave="hora" etiqueta="Hora" valor={inicio ? formatearHora(inicio) : ''} nombreQuitar="Fecha y hora"
          onQuitar={() => onQuitar('horario')} />
        <Fila clave="duracion" etiqueta="Duración" valor={servicio ? `${servicio.duracionMinutos} min` : ''} />
        <Fila clave="valor" etiqueta="Valor de la atención" valor={servicio ? formatearPrecio(servicio.precioReferencial) : ''} />
      </ul>
      <Boton type="submit" className="resumen-reserva-enviar" disabled={!completa}>Revisar solicitud</Boton>
      {!completa && <p className="resumen-reserva-ayuda">Completa los pasos para revisar y enviar tu solicitud.</p>}
    </aside>
  );
}
