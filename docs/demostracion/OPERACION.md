# NutriVida · Ejecución, publicación y reversión

Versión 3.1.0 · Actualizado el 27-12-2026 · by Chiguin

## Ejecutar en local

```bash
npm ci
npm run dev:demo
npm run build:demo
npm run preview:demo
```

La modalidad completa sigue usando `npm run dev` y `npm run build`, con las variables descritas en el README.

## Publicar en Cloudflare Pages

Estado al 27-12-2026: publicada en `https://nutrivida.chiguin.com` (CNAME hacia `nutrivida-demo.pages.dev`).

El proyecto ya existe. Las versiones recientes de wrangler pueden crear un Worker en lugar de un proyecto de Pages; la creación inicial se hizo con `--force`, que no debe usarse en publicaciones posteriores. El Worker creado por error con el mismo nombre se eliminó el 27-12-2026; no tenía dominios, rutas, enlaces ni registros.

La demostración se sube como archivos estáticos. La publicación se hace **desde dentro de `dist-demo/`** para que las funciones de pasarela de `functions/` no se incluyan.

```bash
npm run build:demo
cd dist-demo
npx wrangler pages deploy . --project-name nutrivida-demo --branch preview
npx wrangler pages deploy . --project-name nutrivida-demo --branch main
```

Antes de publicar en `main`, ejecutar las pruebas de navegador contra la vista previa con `URL_DEMO=<dirección> npm run e2e`.

## Revertir

En el panel de Cloudflare: Workers & Pages → `nutrivida-demo` → Deployments → implementación anterior → **Rollback**. La demostración no tiene base de datos, así que revertir los archivos basta.
