import { Boton } from './Boton.jsx';
import { EsqueletoCarga } from './Esqueleto.jsx';

export function EstadoConsulta({
  cargando,
  error,
  vacio,
  mensajeVacio = 'No hay información para mostrar.',
  contenidoVacio,
  onReintentar,
  esqueleto = 'panel',
  cantidadEsqueleto,
  children,
}) {
  if (cargando) {
    return (
      <div role="status" aria-busy="true" aria-live="polite" className="nv-estado-carga">
        <span className="visually-hidden">Cargando…</span>
        <EsqueletoCarga tipo={esqueleto} cantidad={cantidadEsqueleto} />
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="nv-estado nv-estado-error">
        <p className="mb-3">{error.mensaje}</p>
        {onReintentar && <Boton variante="contorno" onClick={onReintentar}>Reintentar</Boton>}
      </div>
    );
  }
  if (vacio && contenidoVacio) {
    return contenidoVacio;
  }
  if (vacio) {
    return (
      <div role="status" className="nv-estado nv-estado-vacio">
        <p className="mb-0">{mensajeVacio}</p>
      </div>
    );
  }
  return children;
}

export function Mensaje({ tipo = 'error', children }) {
  if (!children) {
    return null;
  }
  const clases = tipo === 'error' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-800';
  return <p role={tipo === 'error' ? 'alert' : 'status'} className={`mb-4 rounded-lg p-3 text-sm ${clases}`}>{children}</p>;
}
