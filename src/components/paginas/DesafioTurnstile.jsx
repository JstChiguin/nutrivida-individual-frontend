import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

const URL_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let promesaScript = null;

function cargarScript() {
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  if (!promesaScript) {
    promesaScript = new Promise((resolver, rechazar) => {
      const elemento = document.createElement('script');
      elemento.src = URL_SCRIPT;
      elemento.async = true;
      elemento.referrerPolicy = 'no-referrer';
      elemento.onload = () => resolver(window.turnstile);
      elemento.onerror = () => {
        promesaScript = null;
        rechazar(new Error('turnstile'));
      };
      document.head.appendChild(elemento);
    });
  }
  return promesaScript;
}

const DesafioTurnstile = forwardRef(function DesafioTurnstile({ claveSitio, alCambiar, alFallar }, referencia) {
  const contenedor = useRef(null);
  const identificador = useRef(null);

  useImperativeHandle(referencia, () => ({
    reiniciar: () => {
      alCambiar('');
      if (window.turnstile && identificador.current !== null) {
        window.turnstile.reset(identificador.current);
      }
    },
  }), [alCambiar]);

  useEffect(() => {
    let cancelado = false;
    cargarScript().then((turnstile) => {
      if (cancelado || !contenedor.current) {
        return;
      }
      identificador.current = turnstile.render(contenedor.current, {
        sitekey: claveSitio,
        language: 'es',
        callback: (token) => alCambiar(token),
        'expired-callback': () => alCambiar(''),
        'error-callback': () => {
          alCambiar('');
          alFallar?.();
        },
      });
    }).catch(() => alFallar?.());
    return () => {
      cancelado = true;
      if (window.turnstile && identificador.current !== null) {
        window.turnstile.remove(identificador.current);
        identificador.current = null;
      }
    };
  }, [claveSitio, alCambiar, alFallar]);

  return <div ref={contenedor} className="acceso-demostracion-desafio" aria-label="Verificación de seguridad" />;
});

export default DesafioTurnstile;
