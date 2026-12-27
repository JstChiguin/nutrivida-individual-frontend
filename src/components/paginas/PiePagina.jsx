import PieProfesional from './PieProfesional.jsx';

export default function PiePagina() {
  return (
    <footer className="pie-pagina bg-dark text-white">
      <div className="mx-auto w-full max-w-[64rem] px-4 py-6 sm:px-6 sm:py-8">
        <div className="row g-4 mb-4">
          <div className="col-12 col-md-4 columna-pie-pagina">
            <h2 className="h5 fw-bold text-success mb-3">Clínica NutriVida</h2>
            <p className="pie-pagina-texto small">
              Especialistas en salud nutricional, planes personalizados y seguimiento
              clínico integral en Valparaíso.
            </p>
          </div>

          <div className="col-12 col-md-4 columna-pie-pagina">
            <h2 className="h5 fw-bold text-success mb-3">Horario de Atención</h2>
            <p className="pie-pagina-texto small mb-1">Lunes a Viernes: 07:30 - 19:30 hrs</p>
            <p className="pie-pagina-texto small mb-1">Sábados: 08:30 - 14:30 hrs</p>
            <p className="pie-pagina-texto small mb-0">Domingos y Festivos: Cerrado</p>
          </div>

          <div className="col-12 col-md-4 columna-pie-pagina">
            <h2 className="h5 fw-bold text-success mb-3">Contacto Directo</h2>
            <p className="pie-pagina-texto small mb-1">📍 Plaza Sotomayor, Valparaíso (ficticia)</p>
            <p className="pie-pagina-texto small mb-1">📞 +56 32 000 0000 (ficticio)</p>
            <p className="pie-pagina-texto small mb-0">✉️ contacto@nutrivida.example</p>
          </div>
        </div>

        <p className="pie-pagina-texto small text-center mb-0">
          Todos los derechos reservados. Los datos mostrados en este sitio son ficticios.
        </p>
        <PieProfesional />
      </div>
    </footer>
  );
}
