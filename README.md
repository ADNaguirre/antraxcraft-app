# AntraxCraft App (v0.2.0)

App web instalable para celular (Android y iPhone): estado del servidor, guía para instalarla, anuncios y novedades, y enlace al Discord.

## Actualizar desde la v0.1.0
Sube estos archivos al repositorio y acepta reemplazar los que ya existen:
`index.html`, `styles.css`, `app.js`, `config.js`, `sw.js`, `manifest.webmanifest` y `README.md`.
NO hace falta volver a subir `anuncios.json` ni la carpeta `icons` (si editaste los anuncios, se conservan).

## Que se vea igual que el launcher (opcional)
Copia estos dos archivos del launcher a la raíz del repositorio, junto a `index.html`:
- `fondo.jpg`: la imagen de fondo (en el proyecto del launcher: `src/renderer/ui/assets/fondo.jpg`).
- `logo.png`: el logo de AntraxCraft, de preferencia con fondo transparente.
Si no están, la app usa un fondo y un cartel de respaldo. Para que cargue rápido en el celular, conviene que el fondo pese menos de 400 KB (por ejemplo, 1080 px de ancho).

## Cambiar anuncios sin publicar nada nuevo
Edita `anuncios.json` desde GitHub (icono del lápiz) y guarda.
Cada anuncio tiene `tipo` (`aviso`, `evento`, `mantenimiento` o `novedad`), `titulo`, `texto` y, opcional, `fecha` con formato AAAA-MM-DD. El primero de la lista aparece arriba.

## Cambiar IP, puerto o Discord
Edita `config.js`.
