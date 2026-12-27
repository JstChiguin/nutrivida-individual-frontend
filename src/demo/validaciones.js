import { ErrorDemo, solicitudInvalida } from './errores.js';

export function validar(reglas) {
  const detalles = reglas.filter(([, valido]) => !valido).map(([campo, , mensaje]) => `${campo}: ${mensaje}`);
  if (detalles.length > 0) {
    throw new ErrorDemo(400, 'VALIDACION_FALLIDA', 'Los datos enviados no son válidos', detalles);
  }
}

export const texto = (valor, maximo, minimo = 1) => typeof valor === 'string' && valor.trim().length >= minimo && valor.length <= maximo;
export const textoOpcional = (valor, maximo) => valor === undefined || valor === null || (typeof valor === 'string' && valor.length <= maximo);
export const listaDeTextos = (valor, maximo) => Array.isArray(valor) && valor.every((elemento) => texto(elemento, maximo));
export const listaOpcionalDeTextos = (valor, maximo) => valor === undefined || valor === null || listaDeTextos(valor, maximo);
export const telefono = (valor) => !valor || /^\+?\d{8,12}$/.test(valor);
export const correo = (valor) => texto(valor, 120) && /^[^\s@]+@[^\s@]+$/.test(valor.trim());
export const fechaPasada = (valor, ahora) => !valor || new Date(`${valor}T00:00:00Z`) < ahora;
export const numeroEntre = (valor, minimo, maximo) => typeof valor === 'number' && valor >= minimo && valor <= maximo;
export const numeroOpcionalEntre = (valor, minimo, maximo) => valor === undefined || valor === null || numeroEntre(valor, minimo, maximo);

export function instante(valor, mensaje = 'La solicitud tiene un formato incorrecto') {
  const fecha = new Date(valor);
  if (!valor || Number.isNaN(fecha.getTime())) {
    throw solicitudInvalida(mensaje);
  }
  return fecha;
}

export function rutValido(rut) {
  if (!rut || !rut.trim()) {
    return true;
  }
  const normalizado = rut.trim().toUpperCase();
  if (!/^\d{7,8}-[\dK]$/.test(normalizado)) {
    return false;
  }
  const [cuerpo, digito] = normalizado.split('-');
  let suma = 0;
  let multiplicador = 2;
  for (let posicion = cuerpo.length - 1; posicion >= 0; posicion -= 1) {
    suma += Number(cuerpo[posicion]) * multiplicador;
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
  }
  const resto = 11 - (suma % 11);
  const esperado = resto === 11 ? '0' : resto === 10 ? 'K' : String(resto);
  return esperado === digito;
}
