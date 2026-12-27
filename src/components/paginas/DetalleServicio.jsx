import { Link, useParams } from 'react-router-dom';
import EnlaceReserva from '../citas/EnlaceReserva.jsx';
import FotografiaProfesional from '../ui/FotografiaProfesional.jsx';
import { EstadoConsulta } from '../ui/EstadoConsulta.jsx';
import Contenedor from '../layout/Contenedor.jsx';
import { Tarjeta } from '../ui/Tarjeta.jsx';
import { useConsulta } from '../../hooks/useConsulta.js';
import { clinicoApi } from '../../servicios/clinicoApi.js';
import { formatearPrecio } from '../../utils/formatos.js';
import { consultarTodasLasPaginas } from '../../utils/paginacion.js';
import '../../estilos/detalleServicio.css';

function Apartado({ titulo, texto }) {
  if (!texto) {
    return null;
  }
  return (
    <Tarjeta titulo={titulo}>
      <p className="mb-0">{texto}</p>
    </Tarjeta>
  );
}

export default function DetalleServicio() {
  const { servicioId } = useParams();
  const servicio = useConsulta(async () => clinicoApi.consultarServicio(servicioId), { servicioId });
  const profesionales = useConsulta(
    async () => consultarTodasLasPaginas(clinicoApi.listarNutricionistas, { servicioId }), { servicioId },
  );
  const datos = servicio.datos;
  const disponible = datos && datos.activo !== false;

  return (
    <Contenedor titulo={datos?.nombre ?? 'Detalle del servicio'} descripcion={datos?.descripcion}>
      <Link className="detalle-volver" to="/servicios">← Volver a servicios</Link>
      <EstadoConsulta cargando={servicio.cargando} error={servicio.error} onReintentar={servicio.recargar}>
        {datos && !disponible && <p role="status">Este servicio no está disponible actualmente.</p>}
        {disponible && (
          <div className="detalle-servicio">
            <dl className="detalle-datos">
              <div><dt>Valor referencial</dt><dd>{formatearPrecio(datos.precioReferencial)}</dd></div>
              <div><dt>Duración</dt><dd>{datos.duracionMinutos} minutos</dd></div>
              {datos.categoria && <div><dt>Categoría</dt><dd>{datos.categoria}</dd></div>}
            </dl>
            <Apartado titulo="¿Para quién es?" texto={datos.dirigidoA} />
            {datos.incluye?.length > 0 && (
              <Tarjeta titulo="¿Qué incluye?">
                <ul className="detalle-lista">
                  {datos.incluye.map((elemento) => <li key={elemento}>{elemento}</li>)}
                </ul>
              </Tarjeta>
            )}
            <Apartado titulo="¿Cómo se desarrolla la atención?" texto={datos.desarrollo} />
            <Apartado titulo="¿Cómo prepararte?" texto={datos.preparacion} />
            <Tarjeta titulo="Profesionales que la ofrecen">
              <EstadoConsulta cargando={profesionales.cargando} error={profesionales.error} onReintentar={profesionales.recargar}
                vacio={profesionales.datos?.length === 0} mensajeVacio="Por ahora no hay profesionales disponibles para este servicio.">
                <ul className="detalle-profesionales">
                  {profesionales.datos?.map((profesional) => (
                    <li key={profesional.id}>
                      <FotografiaProfesional profesional={profesional} decorativa />
                      <div>
                        <p className="detalle-profesional-nombre">{profesional.nombreCompleto}</p>
                        <p className="mb-0">{profesional.especialidades?.join(' · ')}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </EstadoConsulta>
            </Tarjeta>
            <div className="detalle-accion">
              <EnlaceReserva destino={`/mis-citas/nueva?servicioId=${datos.id}`}>Reservar este servicio</EnlaceReserva>
            </div>
          </div>
        )}
      </EstadoConsulta>
    </Contenedor>
  );
}
