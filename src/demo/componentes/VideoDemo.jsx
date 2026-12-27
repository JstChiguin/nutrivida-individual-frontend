export default function VideoDemo({ video }) {
  return (
    <figure className="video-educativo">
      <div className="ratio ratio-16x9">
        <div className="video-educativo-portada">
          {video.portada && (
            <img className="video-educativo-imagen" src={`/img/blog/${video.portada}-800.webp`} alt="" width="1672" height="941" loading="lazy" decoding="async" />
          )}
          <p className="video-educativo-fuente">{video.fuente}</p>
          <p className="video-educativo-titulo">{video.titulo}</p>
          <p className="video-educativo-nota">La demostración no carga reproductores externos.</p>
        </div>
      </div>
      <figcaption className="small text-secondary mt-2">
        {video.titulo}. Fuente: {video.fuente}. <a href={video.enlace} target="_blank" rel="noopener noreferrer">Ver en YouTube</a>
      </figcaption>
    </figure>
  );
}
