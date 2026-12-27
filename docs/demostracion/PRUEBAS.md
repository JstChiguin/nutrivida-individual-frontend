# NutriVida · Resultados de pruebas

Versión 3.1.0 · Ejecutadas en local el 27-12-2026 (Windows 11, Node 24) · by Chiguin

| Comprobación | Resultado |
|---|---|
| Línea base previa a los cambios | 664 de 664 |
| Unitarias y de integración (Vitest) | 685 de 685 en dos ejecuciones finales |
| Cobertura | sentencias 86,5 %, ramas 80,6 %, funciones 86,2 %, líneas 87,3 % |
| Navegadores (Chromium, Firefox, WebKit) | 31 superadas, 2 omitidas (accesibilidad solo en Chromium) |
| Accesibilidad automática (axe) | sin infracciones graves ni críticas en las vistas analizadas |
| ESLint | sin errores |
| `npm audit` | 0 vulnerabilidades |
| Compilación completa y de demostración | correctas, con verificación de la firma |

## Sobre lo publicado

| Destino | Resultado |
|---|---|
| Vista previa de Cloudflare Pages | 30 superadas, 1 fallida en Firefox, 2 omitidas |
| Producción `nutrivida-demo.pages.dev` | 31 superadas, 2 omitidas |

## Fallas intermitentes

| Falla | Estado | Comprobaciones |
|---|---|---|
| Prueba unitaria de rutas públicas con cobertura (encabezado no encontrado) | Reproducida 1 de 10 veces. Causa probable: la primera carga diferida de la página superaba la espera. Las páginas se cargan antes de la prueba, sin ampliar esperas | 15 de 15 repeticiones y batería completa correctas |
| Barrera de errores en Firefox y WebKit, áreas privadas | **Causa confirmada y corregida en la prueba.** La prueba daba por cargada la página al ver el encabezado de la anterior y navegaba de nuevo, cancelando la descarga diferida (`Unable to preload CSS`, `NS_BINDING_ABORTED`). Ahora exige el encabezado de la página de destino; el código de la aplicación no cambió | Sobre el dominio: antes, 5 fallas en una corrida; después, 45 de 45 repeticiones y batería completa |

## Integración continua

GitHub Actions, 27-12-2026: frontend 685 unitarias y 31 de navegador; backend 422 pruebas, 0 omitidas.

### Pruebas omitidas

| Cantidad | Prueba | Motivo |
|---|---|---|
| 2 | Análisis automático de accesibilidad en Firefox y WebKit | El análisis no depende del motor; se ejecuta en Chromium |
| 3 | `capturas.e2e.js` en los tres navegadores | Genera las imágenes de la documentación y solo corre con `CAPTURAS=1`; no verifica comportamiento |

Al ejecutar solo `demo.e2e.js` se omiten 2; al ejecutar toda la carpeta `e2e/`, como hace la CI, se omiten 5.

## Cierre del 27-12-2026: reconocimiento académico

686 de 686 pruebas unitarias, lint sin errores, ambas compilaciones con verificación de la firma y página «Nosotros» revisada a 360, 768 y 1280 px sin desbordes.

Al publicar ese cambio, la prueba de vistas públicas falló en Firefox con «Image corrupt or truncated». Los archivos publicados estaban íntegros: la prueba pasaba a la ruta siguiente mientras las imágenes seguían descargándose. Ahora espera a que la red quede en reposo. Sobre el dominio: antes, 6 fallas en 24 repeticiones; después, 30 de 30 y batería completa con 31 superadas y 2 omitidas.

## Dominio definitivo

`https://nutrivida.chiguin.com`: 31 superadas y 2 omitidas; certificado TLS válido, redirección de HTTP a HTTPS, cabeceras aplicadas y sin código de analítica inyectado.

No verificado: dispositivos físicos, lectores de pantalla y despliegue del sistema completo.
