import { Link } from 'react-router-dom';

export default function ErrorDePagina() {
  return (
    <section role="alert" className="nv-error-pagina">
      <h1>No pudimos cargar esta página</h1>
      <p>
        Ocurrió un problema al cargar el contenido. El encabezado y el menú siguen disponibles: puedes recargar la
        página o volver al inicio.
      </p>
      <div className="nv-error-pagina-acciones">
        <button type="button" className="boton" onClick={() => window.location.reload()}>Recargar la página</button>
        <Link to="/" className="boton boton-contorno">Ir al inicio</Link>
      </div>
    </section>
  );
}

export function ErrorDeAplicacion() {
  return (
    <section role="alert" className="nv-error-pagina">
      <h1>NutriVida no pudo iniciarse</h1>
      <p>Ocurrió un problema inesperado. Recarga la página para intentarlo nuevamente.</p>
      <div className="nv-error-pagina-acciones">
        <button type="button" className="boton" onClick={() => window.location.reload()}>Recargar la página</button>
      </div>
    </section>
  );
}

export function UbicacionNoDisponible({ direccion }) {
  return (
    <section id="ubicacion" className="ubicacion-contacto" aria-labelledby="titulo-ubicacion">
      <div className="ubicacion-contacto-info">
        <h2 id="titulo-ubicacion" tabIndex="-1">¿Dónde estamos?</h2>
        <p className="ubicacion-contacto-direccion">{direccion}</p>
        <p className="ubicacion-contacto-aviso" role="status">
          El mapa no está disponible en este momento. Puedes usar la dirección indicada o intentar nuevamente más tarde.
        </p>
      </div>
    </section>
  );
}
