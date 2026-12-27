import { useEffect, useRef } from 'react';
import { Boton } from '../ui/Boton.jsx';
import { formatearFechaLarga, formatearHora, formatearPrecio } from '../../utils/formatos.js';

export default function RevisionReserva({ datos, enviando, onVolver, onConfirmar }) {
  const titulo = useRef(null);

  useEffect(() => {
    titulo.current?.focus();
  }, []);

  const filas = [
    ['Servicio', datos.servicio?.nombre],
    ['Nutricionista', datos.nombreProfesional],
    ['Fecha', formatearFechaLarga(datos.inicio)],
    ['Hora', formatearHora(datos.inicio)],
    ['Duración', datos.servicio && `${datos.servicio.duracionMinutos} min`],
    ['Valor de la atención', datos.servicio && formatearPrecio(datos.servicio.precioReferencial)],
    ['Motivo de la consulta', datos.motivo],
  ];

  return (
    <section className="revision-reserva" aria-labelledby="revision-titulo">
      <h2 id="revision-titulo" ref={titulo} tabIndex={-1} className="revision-titulo">Revisa tu solicitud</h2>
      <p className="revision-ayuda">Comprueba los datos. La solicitud todavía no se ha enviado.</p>
      <dl className="revision-lista">
        {filas.map(([etiqueta, valor]) => (
          <div key={etiqueta} className="revision-fila">
            <dt>{etiqueta}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      <div className="revision-acciones">
        <Boton variante="contorno" onClick={onVolver} disabled={enviando}>Volver a editar</Boton>
        <Boton cargando={enviando} onClick={onConfirmar}>{enviando ? 'Enviando…' : 'Confirmar solicitud'}</Boton>
      </div>
    </section>
  );
}
