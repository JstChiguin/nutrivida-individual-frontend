export function crearGeneradorIdentificadores() {
  let secuencia = 0;
  return (prefijo) => {
    secuencia += 1;
    return `${prefijo}-demo-${String(secuencia).padStart(4, '0')}`;
  };
}

export function paginar(elementos, parametros, campo, descendente = false) {
  const pagina = Math.max(Number(parametros.pagina ?? 0) || 0, 0);
  const tamano = Math.min(Math.max(Number(parametros.tamano ?? 20) || 20, 1), 100);
  const sentido = descendente ? -1 : 1;
  const ordenados = [...elementos].sort((a, b) => sentido * String(a[campo] ?? '').localeCompare(String(b[campo] ?? ''), 'es', { numeric: true }));
  return {
    contenido: ordenados.slice(pagina * tamano, (pagina + 1) * tamano),
    pagina,
    tamano,
    totalElementos: ordenados.length,
    totalPaginas: Math.ceil(ordenados.length / tamano),
  };
}

export function contieneTexto(elemento, busqueda, campos) {
  if (!busqueda || !String(busqueda).trim()) {
    return true;
  }
  const buscado = String(busqueda).trim().toLocaleLowerCase('es');
  return campos.some((campo) => [elemento[campo]].flat().some((valor) => String(valor ?? '').toLocaleLowerCase('es').includes(buscado)));
}

export function dentroDelRango(valor, desde, hasta) {
  const fecha = new Date(valor);
  return (!desde || fecha >= new Date(desde)) && (!hasta || fecha < new Date(hasta));
}

export const leerBooleano = (valor, porDefecto) => (valor === undefined ? porDefecto : String(valor) === 'true');
