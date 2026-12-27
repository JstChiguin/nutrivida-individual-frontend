export function Spinner({ className = '' }) {
  return <span aria-hidden="true" className={`nv-spinner ${className}`.trim()} />;
}

function Barra({ ancho = '100%', alto = '0.9rem', className = '' }) {
  return <span aria-hidden="true" className={`nv-esqueleto ${className}`.trim()} style={{ width: ancho, height: alto }} />;
}

function TarjetaServicio() {
  return (
    <li>
      <div className="publica-tarjeta p-4 nv-esqueleto-tarjeta">
        <Barra ancho="3rem" alto="3rem" className="mb-3" />
        <Barra ancho="70%" alto="1.4rem" className="mb-3" />
        <Barra className="mb-2" />
        <Barra ancho="85%" className="mb-4" />
        <Barra ancho="45%" className="mb-3" />
        <Barra alto="2.6rem" className="nv-esqueleto-boton" />
      </div>
    </li>
  );
}

function TarjetaProfesional() {
  return (
    <li>
      <div className="publica-tarjeta nv-esqueleto-tarjeta">
        <Barra ancho="100%" alto="14rem" className="nv-esqueleto-imagen" />
        <div className="p-3">
          <Barra ancho="60%" alto="1.2rem" className="mb-2" />
          <Barra ancho="80%" className="mb-3" />
          <Barra alto="2.6rem" className="nv-esqueleto-boton" />
        </div>
      </div>
    </li>
  );
}

function Tabla({ filas = 5 }) {
  return (
    <div className="nv-esqueleto-tabla">
      <Barra alto="1.2rem" className="mb-3" />
      {Array.from({ length: filas }, (_, indice) => (
        <div key={indice} className="nv-esqueleto-fila">
          <Barra ancho="25%" />
          <Barra ancho="35%" />
          <Barra ancho="15%" />
          <Barra ancho="10%" />
        </div>
      ))}
    </div>
  );
}

function Panel() {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm nv-esqueleto-tarjeta">
      <Barra ancho="40%" alto="1.3rem" className="mb-3" />
      <Barra className="mb-2" />
      <Barra ancho="90%" className="mb-2" />
      <Barra ancho="65%" />
    </div>
  );
}

export function EsqueletoCarga({ tipo = 'panel', cantidad }) {
  if (tipo === 'servicios') {
    return (
      <ul className="publica-rejilla publica-rejilla-servicios">
        {Array.from({ length: cantidad ?? 3 }, (_, indice) => <TarjetaServicio key={indice} />)}
      </ul>
    );
  }
  if (tipo === 'nutricionistas') {
    return (
      <ul className="publica-rejilla publica-rejilla-perfiles">
        {Array.from({ length: cantidad ?? 4 }, (_, indice) => <TarjetaProfesional key={indice} />)}
      </ul>
    );
  }
  if (tipo === 'tabla') {
    return <Tabla filas={cantidad} />;
  }
  return <Panel />;
}
