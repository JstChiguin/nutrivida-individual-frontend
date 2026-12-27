import { useCallback, useEffect, useRef, useState } from 'react';
import { PARAMETROS_PREPARACION } from '../configuracion/entorno.js';
import { SERVICIOS_DEL_ENTORNO, consultarEstadoServicio } from '../servicios/estadoServiciosApi.js';

let disponibleHasta = 0;

export function olvidarDisponibilidad() {
  disponibleHasta = 0;
}

function estadosIniciales() {
  return Object.fromEntries(SERVICIOS_DEL_ENTORNO.map((servicio) => [servicio.clave, 'pendiente']));
}

function esperar(milisegundos, senal) {
  return new Promise((resolver) => {
    const temporizador = setTimeout(resolver, milisegundos);
    senal.addEventListener('abort', () => {
      clearTimeout(temporizador);
      resolver();
    }, { once: true });
  });
}

function esperarVisibilidad(senal) {
  if (typeof document === 'undefined' || !document.hidden) {
    return Promise.resolve();
  }
  return new Promise((resolver) => {
    const reanudar = () => {
      if (!document.hidden) {
        document.removeEventListener('visibilitychange', reanudar);
        resolver();
      }
    };
    document.addEventListener('visibilitychange', reanudar);
    senal.addEventListener('abort', () => {
      document.removeEventListener('visibilitychange', reanudar);
      resolver();
    }, { once: true });
  });
}

export function usePreparacionEntorno(activo) {
  const [estados, setEstados] = useState(estadosIniciales);
  const [fase, setFase] = useState(() => (Date.now() < disponibleHasta ? 'listo' : 'comprobando'));
  const [intento, setIntento] = useState(0);
  const [segundos, setSegundos] = useState(0);
  const inicioRef = useRef(0);

  const reintentar = useCallback(() => {
    olvidarDisponibilidad();
    setEstados(estadosIniciales());
    setSegundos(0);
    setFase('comprobando');
    setIntento((valor) => valor + 1);
  }, []);

  useEffect(() => {
    if (!activo || Date.now() < disponibleHasta) {
      return undefined;
    }
    const controlador = new AbortController();
    const senal = controlador.signal;
    const { esperaConsultaMs, tiempoTotalMs, intervalosMs, vigenciaDisponibleMs } = PARAMETROS_PREPARACION;
    inicioRef.current = Date.now();
    let actuales = estadosIniciales();

    const ejecutar = async () => {
      for (let ronda = 0; !senal.aborted; ronda += 1) {
        await esperarVisibilidad(senal);
        const pendientes = SERVICIOS_DEL_ENTORNO.filter((servicio) => actuales[servicio.clave] !== 'disponible');
        const resultados = await Promise.all(
          pendientes.map((servicio) => consultarEstadoServicio(servicio.url, esperaConsultaMs, senal)),
        );
        if (senal.aborted) {
          return;
        }
        actuales = { ...actuales };
        pendientes.forEach((servicio, posicion) => {
          actuales[servicio.clave] = resultados[posicion];
        });
        setEstados(actuales);
        const detenido = Object.values(actuales).find((estado) => estado === 'pausada' || estado === 'cuota_agotada');
        if (detenido) {
          setFase(detenido === 'pausada' ? 'pausada' : 'cuota');
          return;
        }
        if (Object.values(actuales).every((estado) => estado === 'disponible')) {
          disponibleHasta = Date.now() + vigenciaDisponibleMs;
          setFase('listo');
          return;
        }
        const transcurrido = Date.now() - inicioRef.current;
        if (transcurrido >= tiempoTotalMs) {
          setFase('agotado');
          return;
        }
        await esperar(intervalosMs[Math.min(ronda, intervalosMs.length - 1)], senal);
      }
    };
    ejecutar();

    const reloj = setInterval(() => setSegundos(Math.floor((Date.now() - inicioRef.current) / 1000)), 1000);
    return () => {
      controlador.abort();
      clearInterval(reloj);
    };
  }, [activo, intento]);

  return { estados, fase, segundos, reintentar };
}
