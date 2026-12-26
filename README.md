# AntraxCraft App (v0.3.0)

App web instalable para celular (Android y iPhone): estado del servidor con botón para copiar la IP, guía de instalación, anuncios y novedades, cómo entrar al servidor, reglas, preguntas frecuentes y enlace al Discord.

## Actualizar desde la v0.2.0
Sube estos archivos al repositorio y acepta reemplazar los que ya existen:
`index.html`, `styles.css`, `app.js`, `config.js`, `sw.js` y `README.md`.
Además sube el archivo NUEVO `info.json`.
NO hace falta volver a subir `anuncios.json`, `manifest.webmanifest`, la carpeta `icons`, ni `fondo.jpg` / `logo.png` si ya los pusiste.

## Editar reglas, preguntas frecuentes y pasos para entrar
Edita `info.json` desde GitHub (icono del lápiz) y guarda. Tiene tres partes:
- `entrar`: un texto `intro` y la lista de `pasos`.
- `reglas`: una lista de textos.
- `faq`: una lista de `pregunta` y `respuesta`.
Si borras una parte (o dejas la lista vacía), esa sección deja de mostrarse. Cuida las comillas y las comas, porque un error en el archivo hace que ninguna de las tres secciones aparezca.
IMPORTANTE: las reglas que trae son de ejemplo. Cámbialas por las reales antes de compartir la app.

## Anuncios
Edita `anuncios.json`. Cada anuncio tiene `tipo` (`aviso`, `evento`, `mantenimiento` o `novedad`), `titulo`, `texto` y, opcional, `fecha` con formato AAAA-MM-DD. El primero de la lista aparece arriba.

## Cambiar IP, puerto, Discord o el enlace de descarga del launcher
Edita `config.js`. El botón "Descargar el launcher" apunta a la última versión publicada en GitHub Releases del repositorio del launcher.

## Que se vea igual que el launcher (opcional)
Copia `fondo.jpg` y `logo.png` del launcher a la raíz del repositorio, junto a `index.html`.
