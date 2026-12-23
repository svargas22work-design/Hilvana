# Hilvana

Clóset virtual personal: arma atuendos según el día (Google Calendar), el clima y lo que ya usaste. Se instala como app desde el navegador.

https://svargas22work-design.github.io/Hilvana/

## Archivos

- `index.html`: toda la app (estilos, pantallas y lógica, por secciones comentadas).
- `sw.js`: hace que abra sin conexión y se actualice sola.
- `ropa/`: fotos del catálogo sin fondo (webp, 780 px por lado como máximo).
- `fonts/`: Bodoni Moda e Instrument Sans (licencia OFL).
- `fb-lite.js`: Firebase reducido a lo que se usa (sesión y base de datos).
- `herramientas/`: lo que se usa para preparar archivos; la app no lo carga.

## Publicar cambios

Subir el número de versión en los dos lugares, siempre iguales: `APP_V` en `index.html` y `V` en `sw.js`. Si no coinciden, la actualización no se instala.

## Agregar una prenda al catálogo

1. Quitar el fondo verde: `python3 herramientas/recorte.py foto.jpg ropa/50.webp`
2. En `index.html`: una línea en `SEED` (nombre, marca, categoría, foto) y otra en `TAGS` (color, formalidad 1-5, abrigo 0-2, tipo).
3. En `sw.js`: agregar el nombre de la foto a la lista `PRENDAS`.
4. Subir la versión.

## Volver a generar fb-lite.js

```
npm i firebase esbuild
npx esbuild herramientas/fb-lite.entrada.js --bundle --minify --format=iife --target=es2020 --legal-comments=linked --outfile=fb-lite.js
```
