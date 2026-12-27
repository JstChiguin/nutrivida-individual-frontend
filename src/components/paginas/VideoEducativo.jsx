import { useRef, useState } from 'react';
import { Spinner } from '../ui/Esqueleto.jsx';

const ANFITRION_INCRUSTADO = 'https://www.youtube-nocookie.com';
const TIEMPO_LIMITE_SONDEO_MS = 6000;

async function anfitrionAccesible() {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), TIEMPO_LIMITE_SONDEO_MS);
  try {
    await fetch(`${ANFITRION_INCRUSTADO}/favicon.ico`, {
      mode: 'no-cors',
      credentials: 'omit',
      cache: 'no-store',
      signal: controlador.signal,
    });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(temporizador);
  }
}

export default function VideoEducativo({ video }) {
  const [estado, setEstado] = useState('inicial');
  const sondeoActual = useRef(0);

  const reproducir = async () => {
    const sondeo = sondeoActual.current + 1;
    sondeoActual.current = sondeo;
    setEstado('verificando');
    const accesible = await anfitrionAccesible();
    if (sondeoActual.current === sondeo) {
      setEstado(accesible ? 'incrustado' : 'bloqueado');
    }
  };

  const enlaceExterno = (
    <a href={video.enlace} target="_blank" rel="noopener noreferrer">Ver en YouTube</a>
  );

  return (
    <figure className="video-educativo">
      {estado === 'incrustado' ? (
        <div className="ratio ratio-16x9">
          <iframe
            src={`${ANFITRION_INCRUSTADO}/embed/${video.identificador}`}
            title={`${video.titulo} (${video.fuente})`}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="ratio ratio-16x9">
          <div className="video-educativo-portada">
            {video.portada && (
              <img
                className="video-educativo-imagen"
                src={`/img/blog/${video.portada}-800.webp`}
                srcSet={`/img/blog/${video.portada}-480.webp 480w, /img/blog/${video.portada}-800.webp 800w, /img/blog/${video.portada}-1200.webp 1200w`}
                sizes="(max-width: 991px) 92vw, 720px"
                alt=""
                width="1672"
                height="941"
                loading="lazy"
                decoding="async"
                draggable="false"
              />
            )}
            <p className="video-educativo-fuente">{video.fuente}</p>
            <p className="video-educativo-titulo">{video.titulo}</p>
            {estado === 'bloqueado' ? (
              <div role="alert" className="video-educativo-aviso">
                <p className="mb-2">
                  No fue posible cargar el reproductor desde tu conexión. Puede deberse a una restricción de tu red o
                  dispositivo. El video sigue disponible en YouTube.
                </p>
                <a className="boton boton-claro" href={video.enlace} target="_blank" rel="noopener noreferrer">
                  Abrir el video en YouTube
                </a>
                <button type="button" className="boton boton-contorno-claro" onClick={reproducir}>
                  Reintentar
                </button>
              </div>
            ) : (
              <>
                <button type="button" className="boton boton-claro" onClick={reproducir} disabled={estado === 'verificando'}>
                  {estado === 'verificando' && <Spinner />}
                  {estado === 'verificando' ? 'Preparando el video…' : '▶ Reproducir video'}
                </button>
                <p className="video-educativo-nota">
                  El reproductor se carga desde YouTube (modo sin cookies) solo cuando lo solicitas.
                </p>
              </>
            )}
          </div>
        </div>
      )}
      <figcaption className="small text-secondary mt-2">
        {video.notaPortada && estado !== 'incrustado' && <>{video.notaPortada} </>}
        {video.titulo}. Fuente: {video.fuente}. {enlaceExterno}
        {estado === 'incrustado' && ' · Si no se reproduce, ábrelo directamente en YouTube.'}
      </figcaption>
    </figure>
  );
}
