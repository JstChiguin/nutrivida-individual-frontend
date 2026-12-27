import { Tarjeta } from '../ui/Tarjeta.jsx';
import { useConsulta } from '../../hooks/useConsulta.js';
import { clinicoApi } from '../../servicios/clinicoApi.js';
import { formatearFecha } from '../../utils/formatos.js';

export default function ResumenSeguimiento({ pacienteId }) {
  const evolucion = useConsulta(async () => clinicoApi.consultarEvolucionMediciones(pacienteId), { pacienteId });
  const plan = useConsulta(async () => clinicoApi.consultarPlanVigente(pacienteId), { pacienteId });
  const ultima = evolucion.datos?.puntos?.at(-1);
  const vigente = plan.datos;

  return (
    <Tarjeta titulo="Resumen para la atención">
      <dl className="grid gap-3 text-sm md:grid-cols-2">
        <div>
          <dt className="font-semibold">Última medición</dt>
          <dd>
            {evolucion.cargando && 'Cargando…'}
            {!evolucion.cargando && !ultima && 'Sin mediciones disponibles'}
            {ultima && `${formatearFecha(ultima.fecha)} · ${ultima.pesoKg} kg · IMC ${ultima.imc}`}
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Plan alimentario vigente</dt>
          <dd>
            {plan.cargando && 'Cargando…'}
            {!plan.cargando && !vigente && 'Sin plan vigente'}
            {vigente && `Versión ${vigente.numeroVersion}: ${vigente.objetivos?.join(', ')}`}
          </dd>
        </div>
      </dl>
    </Tarjeta>
  );
}
