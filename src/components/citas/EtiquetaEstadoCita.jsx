import { ETIQUETAS_ESTADO_CITA } from '../../utils/formatos.js';
import '../../estilos/citasExistentes.css';

const SIMBOLOS = {
  SOLICITADA: '◔',
  CONFIRMADA: '✓',
  RECHAZADA: '✕',
  CANCELADA: '⊘',
  REALIZADA: '★',
  INASISTENCIA: '!',
};

export default function EtiquetaEstadoCita({ estado }) {
  return (
    <span className={`etiqueta-estado etiqueta-estado-${String(estado).toLowerCase()}`}>
      <span className="etiqueta-estado-simbolo" aria-hidden="true">{SIMBOLOS[estado] ?? '•'}</span>
      <span>{ETIQUETAS_ESTADO_CITA[estado] ?? estado}</span>
    </span>
  );
}
