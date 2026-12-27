import { Link } from 'react-router-dom';
import { ARTICULOS_BLOG, VIDEO_EDUCATIVO } from '../datos/contenidoBlog.js';
import VideoEducativo from '../components/paginas/VideoEducativo.jsx';
import ImagenBlog from '../components/paginas/ImagenBlog.jsx';
import { formatearFecha } from '../utils/formatos.js';
import '../estilos/paginaPublica.css';
import '../estilos/blog.css';

export default function Blog() {
  return (
    <section className="publica-pagina" aria-labelledby="titulo-blog">
      <header className="publica-portada">
        <div className="publica-portada-contenido">
          <p className="publica-etiqueta">Educación alimentaria</p>
          <h1 id="titulo-blog">Blog de nutrición</h1>
          <p className="publica-bajada">
            Artículos informativos de la clínica ficticia NutriVida. No reemplazan una consulta profesional.
          </p>
        </div>
      </header>

      <div className="publica-cuerpo">
        <ul className="publica-rejilla publica-rejilla-articulos">
          {ARTICULOS_BLOG.map((articulo) => (
            <li key={articulo.slug}>
              <article className="publica-tarjeta articulo-tarjeta">
                <div className="articulo-foto">
                  <ImagenBlog
                    nombre={articulo.imagen}
                    alt={articulo.descripcionImagen}
                    sizes="(max-width: 767px) 92vw, (max-width: 1279px) 45vw, 580px"
                  />
                  <span className="articulo-categoria">{articulo.categoria}</span>
                </div>
                <div className="articulo-contenido">
                  <p className="articulo-fecha">
                    <time dateTime={articulo.fecha}>{formatearFecha(articulo.fecha)}</time>
                  </p>
                  <h2>{articulo.titulo}</h2>
                  <p className="articulo-resumen">{articulo.resumen}</p>
                  <p className="articulo-nota">{articulo.notaImagen}</p>
                  <Link to={`/blog/${articulo.slug}`} className="boton boton-contorno">Leer artículo</Link>
                </div>
              </article>
            </li>
          ))}
        </ul>

        <section className="blog-video" aria-labelledby="titulo-video">
          <VideoEducativo video={VIDEO_EDUCATIVO} />
          <div className="blog-video-texto">
            <h2 id="titulo-video">Video recomendado</h2>
            <p>
              {VIDEO_EDUCATIVO.titulo}, publicado por el {VIDEO_EDUCATIVO.fuente}. El reproductor se carga solo cuando
              lo solicitas y no usa cookies de seguimiento.
            </p>
          </div>
        </section>
      </div>
    </section>
  );
}
