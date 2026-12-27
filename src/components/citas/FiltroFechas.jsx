import { Boton } from '../ui/Boton.jsx';
import { CampoTexto } from '../ui/Campo.jsx';
import { fechaLocalISO } from '../../utils/formatos.js';
import { PERIODO_SIN_LIMITES, periodoRapido } from '../../utils/periodos.js';

const ATAJOS = [
  ['todas', 'Todas las fechas'],
  ['hoy', 'Hoy'],
  ['semana', 'Próximos 7 días'],
  ['anteriores', 'Anteriores'],
];

export default function FiltroFechas({ periodo, onCambiar, idBase }) {
  const hoy = fechaLocalISO(new Date());
  const activo = ATAJOS.find(([clave]) => {
    const candidato = clave === 'todas' ? PERIODO_SIN_LIMITES : periodoRapido(clave, hoy);
    return candidato.desde === periodo.desde && candidato.hasta === periodo.hasta;
  })?.[0];
  const invertido = Boolean(periodo.desde && periodo.hasta && periodo.desde > periodo.hasta);

  return (
    <fieldset className="filtro-fechas">
      <legend className="visually-hidden">Filtrar por fecha</legend>
      <div className="filtro-fechas-atajos">
        {ATAJOS.map(([clave, etiqueta]) => (
          <Boton key={clave} variante={activo === clave ? 'primario' : 'contorno'} aria-pressed={activo === clave}
            onClick={() => onCambiar(clave === 'todas' ? PERIODO_SIN_LIMITES : periodoRapido(clave, hoy), clave)}>
            {etiqueta}
          </Boton>
        ))}
      </div>
      <div className="filtro-fechas-rango">
        <CampoTexto etiqueta="Desde" id={`${idBase}-desde`} type="date" value={periodo.desde}
          onChange={(evento) => onCambiar({ ...periodo, desde: evento.target.value })} />
        <CampoTexto etiqueta="Hasta" id={`${idBase}-hasta`} type="date" value={periodo.hasta}
          error={invertido ? 'La fecha final es anterior a la inicial' : undefined}
          onChange={(evento) => onCambiar({ ...periodo, hasta: evento.target.value })} />
      </div>
    </fieldset>
  );
}
