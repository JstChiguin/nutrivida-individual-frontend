import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useConsulta } from '../../hooks/useConsulta.js';
import EnlaceReserva from '../citas/EnlaceReserva.jsx';
import { clinicoApi } from '../../servicios/clinicoApi.js';
import { EstadoConsulta } from '../ui/EstadoConsulta.jsx';
import { formatearPrecio } from '../../utils/formatos.js';
import { IconoDeServicio, IconoReloj } from './IconosServicios.jsx';
import '../../estilos/paginaPublica.css';
import '../../estilos/servicios.css';

export default function Servicios() {
  const [busqueda, setBusqueda] = useState('');
  const [filtroActivo, setFiltroActivo] = useState('todos');

  const { datos, cargando, error, recargar } = useConsulta(
    () => clinicoApi.listarServicios({ tamano: 50 })
  );

  const servicios = datos?.contenido ?? [];

  const categorias = [
    ...new Set(servicios.map((servicio) => servicio.categoria).filter(Boolean)),
  ];

  const serviciosFiltrados = servicios.filter((servicio) => {
    const textoBuscado = busqueda.toLowerCase().trim();
    const textoCompleto = `${servicio.nombre} ${servicio.descripcion}`.toLowerCase();

    const coincideBusqueda = textoBuscado === '' || textoCompleto.includes(textoBuscado);
    const coincideFiltro = filtroActivo === 'todos' || servicio.categoria === filtroActivo;

    return coincideBusqueda && coincideFiltro;
  });

  return (
    <section id="servicios" className="publica-pagina">
      <header className="publica-portada">
        <div className="publica-portada-contenido">
          <p className="publica-etiqueta">Atención nutricional</p>
          <h1>Nuestros servicios</h1>
          <p className="publica-bajada">
            Prestaciones de la clínica con sus valores referenciales. Elige la que se ajuste a tu objetivo y reserva tu
            hora.
          </p>
        </div>
      </header>

      <div className="publica-cuerpo">
        <div className="servicios-herramientas">
          <div className="servicios-buscador">
            <label htmlFor="buscar-servicio">Buscar servicio</label>
            <input
              type="text"
              id="buscar-servicio"
              placeholder="Ej: nutrición deportiva"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
            />
          </div>

          <ul className="servicios-filtros" aria-label="Filtrar por categoría">
            {['todos', ...categorias].map((categoria) => (
              <li key={categoria}>
                <button
                  type="button"
                  data-filtro={categoria}
                  aria-pressed={filtroActivo === categoria}
                  onClick={() => setFiltroActivo(categoria)}
                >
                  {categoria === 'todos' ? 'Todos' : categoria}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <EstadoConsulta
          cargando={cargando}
          error={error}
          onReintentar={recargar}
          vacio={serviciosFiltrados.length === 0}
          mensajeVacio="No se encontraron servicios que coincidan con la búsqueda."
          esqueleto="servicios"
          cantidadEsqueleto={4}
        >
          <ul className="publica-rejilla publica-rejilla-servicios">
            {serviciosFiltrados.map((servicio) => (
              <li key={servicio.id}>
                <article className="publica-tarjeta servicio-tarjeta">
                  <span className="servicio-icono"><IconoDeServicio servicio={servicio} /></span>
                  {servicio.categoria && <span className="servicio-categoria">{servicio.categoria}</span>}
                  <h2>{servicio.nombre}</h2>
                  <p className="servicio-descripcion">{servicio.descripcion}</p>
                  {servicio.duracionMinutos && (
                    <ul className="servicio-datos">
                      <li className="servicio-precio">{formatearPrecio(servicio.precioReferencial)}</li>
                      <li className="servicio-duracion"><IconoReloj />{servicio.duracionMinutos} minutos</li>
                    </ul>
                  )}
                  <Link className="servicio-detalle-enlace" to={`/servicios/${servicio.id}`}>
                    Ver detalle<span className="visually-hidden"> de {servicio.nombre}</span>
                  </Link>
                  <EnlaceReserva destino={`/mis-citas/nueva?servicioId=${servicio.id}`} />
                </article>
              </li>
            ))}
          </ul>
        </EstadoConsulta>
      </div>
    </section>
  );
}
