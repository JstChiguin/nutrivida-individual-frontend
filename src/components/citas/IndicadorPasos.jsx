import '../../estilos/solicitudCita.css';

export default function IndicadorPasos({ pasos }) {
  const actual = pasos.findIndex((paso) => !paso.completo);
  return (
    <ol className="indicador-pasos" aria-label="Progreso de la solicitud">
      {pasos.map((paso, indice) => {
        const estado = paso.completo ? 'completo' : indice === actual ? 'actual' : 'pendiente';
        return (
          <li key={paso.nombre} className={`indicador-paso indicador-paso-${estado}`}
            aria-current={estado === 'actual' ? 'step' : undefined}>
            <span className="indicador-paso-numero" aria-hidden="true">{paso.completo ? '✓' : indice + 1}</span>
            <span className="indicador-paso-nombre">{paso.nombre}</span>
            <span className="visually-hidden">{paso.completo ? ' (completado)' : estado === 'actual' ? ' (paso actual)' : ' (pendiente)'}</span>
          </li>
        );
      })}
    </ol>
  );
}
