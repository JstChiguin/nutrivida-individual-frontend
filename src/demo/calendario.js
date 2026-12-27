export const ZONA_CLINICA = 'America/Santiago';
export const BLOQUE_MINUTOS = 15;
export const PASO_OFERTA_MINUTOS = 30;
export const DIAS_SEMANA = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

const formateador = new Intl.DateTimeFormat('en-US', {
  timeZone: ZONA_CLINICA,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

export function partesLocales(fecha) {
  const partes = Object.fromEntries(formateador.formatToParts(fecha).map(({ type, value }) => [type, value]));
  return {
    fecha: `${partes.year}-${partes.month}-${partes.day}`,
    hora: Number(partes.hour),
    minuto: Number(partes.minute),
    segundo: Number(partes.second),
  };
}

function desfaseMs(fecha) {
  const { fecha: dia, hora, minuto, segundo } = partesLocales(fecha);
  return Date.parse(`${dia}T00:00:00Z`) + ((hora * 60 + minuto) * 60 + segundo) * 1000 - (fecha.getTime() - fecha.getMilliseconds());
}

export function instanteLocal(dia, horaMinuto) {
  const nominal = Date.parse(`${dia}T${horaMinuto}:00Z`);
  const aproximado = new Date(nominal - desfaseMs(new Date(nominal)));
  return new Date(nominal - desfaseMs(aproximado));
}

export function sumarDias(dia, cantidad) {
  const fecha = new Date(`${dia}T00:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + cantidad);
  return fecha.toISOString().slice(0, 10);
}

export const diaDeSemana = (dia) => DIAS_SEMANA[new Date(`${dia}T00:00:00Z`).getUTCDay()];
export const sumarMinutos = (fecha, minutos) => new Date(fecha.getTime() + minutos * 60000);
export const seSuperponen = (inicioA, finA, inicioB, finB) => new Date(inicioA) < new Date(finB) && new Date(finA) > new Date(inicioB);
