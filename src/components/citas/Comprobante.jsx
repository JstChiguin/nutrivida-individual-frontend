import { ETIQUETAS_ESTADO_PAGO, ETIQUETAS_METODO_PAGO, formatearFechaHora, formatearPrecio } from '../../utils/formatos.js';

export default function Comprobante({ cita, pago, idTitulo }) {
  const { comprobante } = pago;
  return (
    <article className="comprobante" aria-labelledby={idTitulo}>
      <header className="comprobante-cabecera">
        <img src="/img/logo-nutrivida-320.webp" alt="Logo de NutriVida" width="168" height="56" />
        <p className="comprobante-marca">Clínica nutricional</p>
      </header>
      <h2 id={idTitulo} className="comprobante-titulo">Comprobante de pago</h2>
      <dl className="comprobante-datos">
        <div><dt>N.º de comprobante</dt><dd>{comprobante.numero}</dd></div>
        <div><dt>Emitido</dt><dd>{formatearFechaHora(comprobante.emitidoEn)}</dd></div>
        <div><dt>Prestación</dt><dd>{cita.nombreServicio}</dd></div>
        <div><dt>Profesional</dt><dd>{cita.nombreNutricionista}</dd></div>
        <div><dt>Fecha y hora de la atención</dt><dd>{formatearFechaHora(cita.inicio)}</dd></div>
        <div><dt>Método de pago</dt><dd>{ETIQUETAS_METODO_PAGO[pago.metodo] ?? pago.metodo}</dd></div>
        <div><dt>Estado</dt><dd className="comprobante-estado">{ETIQUETAS_ESTADO_PAGO[pago.estado] ?? pago.estado}</dd></div>
      </dl>
      <p className="comprobante-total"><span>Monto total</span><strong>{formatearPrecio(pago.monto)}</strong></p>
      <p className="comprobante-glosa">Documento ficticio, sin valor tributario. No acredita un pago real.</p>
    </article>
  );
}
