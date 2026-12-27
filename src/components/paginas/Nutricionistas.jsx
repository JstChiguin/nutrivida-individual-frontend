import { useConsulta } from '../../hooks/useConsulta.js';
import { clinicoApi } from '../../servicios/clinicoApi.js';
import EnlaceReserva from '../citas/EnlaceReserva.jsx';
import FotografiaProfesional from '../ui/FotografiaProfesional.jsx';
import { EstadoConsulta } from '../ui/EstadoConsulta.jsx';
import '../../estilos/paginaPublica.css';
import '../../estilos/nutricionistas.css';

export default function Nutricionistas() {
  const { datos, cargando, error, recargar } = useConsulta(
    () => clinicoApi.listarNutricionistas({ tamano: 50 })
  );

  const profesionales = datos?.contenido ?? [];

  return (
    <section id="nutricionistas" className="publica-pagina">
      <header className="publica-portada">
        <div className="publica-portada-contenido">
          <p className="publica-etiqueta">Equipo nutricional</p>
          <h1>Nuestros nutricionistas</h1>
          <p className="publica-bajada">
            Conoce las especialidades del equipo y reserva con quien mejor se ajuste a tu objetivo.
          </p>
        </div>
      </header>

      <div className="publica-cuerpo">
        <EstadoConsulta
          cargando={cargando}
          error={error}
          onReintentar={recargar}
          vacio={profesionales.length === 0}
          mensajeVacio="Aún no hay nutricionistas disponibles."
          esqueleto="nutricionistas"
          cantidadEsqueleto={4}
        >
          <ul className="publica-rejilla publica-rejilla-perfiles">
            {profesionales.map((profesional) => (
              <li key={profesional.id}>
                <article className="publica-tarjeta perfil-tarjeta">
                  <FotografiaProfesional profesional={profesional} />
                  <div className="perfil-contenido">
                    <h2>{profesional.nombreCompleto}</h2>
                    {profesional.especialidades?.length > 0 ? (
                      <ul className="perfil-especialidades">
                        {profesional.especialidades.map((especialidad) => (
                          <li key={especialidad}>{especialidad}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="perfil-sin-especialidad">Especialidad no informada</p>
                    )}
                    {profesional.biografia && <p className="perfil-biografia">{profesional.biografia}</p>}
                    <EnlaceReserva destino={`/mis-citas/nueva?nutricionistaId=${profesional.id}`} />
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </EstadoConsulta>
      </div>
    </section>
  );
}
