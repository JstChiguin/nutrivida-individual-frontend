import { useRef, useState } from 'react';

export function useAccionProtegida(manejador) {
  const [procesando, setProcesando] = useState(false);
  const enCurso = useRef(false);

  const protegida = async (...argumentos) => {
    if (enCurso.current) {
      return undefined;
    }
    enCurso.current = true;
    setProcesando(true);
    try {
      return await manejador(...argumentos);
    } finally {
      enCurso.current = false;
      setProcesando(false);
    }
  };

  return [protegida, procesando];
}
