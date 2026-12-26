# AntraxCraft App (v0.1.0)

App web instalable para celular (Android y iPhone): estado del servidor, anuncios y novedades, y enlace al Discord.

## Publicarla gratis con GitHub Pages
1. En GitHub crea un repositorio PÚBLICO nuevo, por ejemplo `antraxcraft-app`.
2. Sube TODO el contenido de esta carpeta (no la carpeta en sí: `index.html` debe quedar en la raíz del repositorio).
3. En el repositorio: Settings > Pages > Source: "Deploy from a branch" > rama `main` y carpeta `/ (root)` > Save.
4. En uno o dos minutos la app queda en `https://TU-USUARIO.github.io/antraxcraft-app/`.
5. En el celular abre ese enlace y elige "Instalar app" (Android/Chrome) o Compartir > "Agregar a pantalla de inicio" (iPhone/Safari).

## Cambiar anuncios sin publicar nada nuevo
Edita `anuncios.json` desde GitHub (icono del lápiz) y guarda. La app lo lee cada vez que se abre.
Cada anuncio tiene `tipo` (`aviso`, `evento`, `mantenimiento` o `novedad`), `titulo`, `texto` y, opcional, `fecha` con formato AAAA-MM-DD.
El primero de la lista es el que aparece arriba.

## Cambiar IP, puerto o Discord
Edita `config.js`.

## Nota
El estado del servidor lo consulta a servicios públicos (api.mcsrvstat.us y, de respaldo, api.mcstatus.io), porque un celular no puede conectarse directo a Minecraft. Estos servicios pueden tardar hasta un minuto en reflejar un cambio.
