import { Link, useParams } from 'react-router-dom';
import { ARTICULOS_BLOG, VIDEO_EDUCATIVO } from '../datos/contenidoBlog.js';
import ImagenBlog from '../components/paginas/ImagenBlog.jsx';
import VideoEducativo from '../components/paginas/VideoEducativo.jsx';
import { formatearFecha } from '../utils/formatos.js';
import { NoEncontrada } from './PaginasDeError.jsx';
import '../estilos/paginaPublica.css';
import '../estilos/blog.css';

export default function ArticuloBlog() {
  const { slug } = useParams();
  const articulo = ARTICULOS_BLOG.find((candidato) => candidato.slug === slug);

  if (!articulo) {
    return <NoEncontrada />;
  }

  return (
    <article className="publica-pagina" aria-labelledby="titulo-articulo">
      <header className="publica-portada">
        <div className="publica-portada-contenido">
          <p className="publica-etiqueta">
            {articulo.categoria} · <time dateTime={articulo.fecha}>{formatearFecha(articulo.fecha)}</time>
          </p>
          <h1 id="titulo-articulo">{articulo.titulo}</h1>
          <p className="publica-bajada">{articulo.resumen}</p>
        </div>
      </header>

      <div className="articulo-detalle">
        <Link to="/blog" className="articulo-detalle-volver">← Volver al blog</Link>
        <figure className="articulo-detalle-figura">
          <ImagenBlog
            nombre={articulo.imagen}
            alt={articulo.descripcionImagen}
            sizes="(max-width: 767px) 92vw, 768px"
            prioridad
          />
          <figcaption>{articulo.notaImagen}</figcaption>
        </figure>
        <div className="articulo-detalle-cuerpo">
          {articulo.parrafos.map((parrafo) => <p key={parrafo.slice(0, 40)}>{parrafo}</p>)}
        </div>
        <p className="articulo-detalle-aviso">Contenido informativo; no reemplaza una consulta profesional.</p>
        {articulo.incluyeVideo && (
          <div className="articulo-detalle-video">
            <VideoEducativo video={VIDEO_EDUCATIVO} />
          </div>
        )}
      </div>
    </article>
  );
}
