# AntraxCraft App v0.42.0

## Antes de publicar cualquier cambio

Corre `python3 herramientas/version.py`. Escribe en `sw.js` la huella de cada archivo; si no se corre, los celulares que ya tienen la app no reciben el cambio.

## Novedades de la 0.42.0

- **Motor 3D propio** (`voxel.js`, WebGL sin bibliotecas): bloques, personajes, letreros, luz y niebla, con texturas de 16 × 16 dibujadas aquí. `juegos3d.js` y `juegos3d.css` ponen la pantalla, la música y los menús que comparten los tres juegos. La calidad baja sola si el celular va lento. Sin WebGL el juego avisa en lugar de fallar.
- **La Torre de Antrax** (tycoon nuevo): reglas en `torre_motor.js` (sin pantalla, se prueba en Node), bloques y personajes en `torre_arte.js` y pantalla en `torre.js`. 12 negocios, 36 trabajadores, 54 planos, misiones, Hora feliz, elevador con visitantes, cinco sucesos, cinco mundos, estrellas, ocho talentos y ganancias sin jugar. Se guarda en `antrax.torre`.
- **Carrera de Antrax** rehecha: seis mundos, agacharse, saltar y espada, cinco enemigos, tres jefes, poderes, ocho mejoras, ocho personajes y misiones en serie. Las monedas que ya se tenían se pueden gastar. Reglas en `corredor_motor.js`.
- **Pesca de Antrax** rehecha: 24 especies con dibujo de píxeles (`pesca_peces.js`), seis lugares, seis cañas, tres carnadas, pelea con el pez, cofres, encargos, álbum y acuario que da monedas.
- 5 trofeos y 5 logros nuevos: 85 trofeos y 50 logros. Las cifras nuevas (`pisosTorre`, `visitasTorre`, `mundosTorre`, `genteTorre`, `felizTorre`, `jefesCorredor`) tienen su tope en `LIMITES` del servicio, que se publica ANTES que la app.
- Portadas de estos tres juegos: fotos del propio juego en `img/portada-*.webp`. Se quitó el saludo de Año Nuevo.

## Novedades de la 0.41.2

- **El navegador empieza en antraxcraft.com** (`pintarOficial` en `navegador.js`), con su propio diseño y sin cuenta. El sitio no permite marcos (`X-Frame-Options: DENY`), así que el servicio la trae por `POST /web` (solo esas direcciones, sin programas, con estilos y letras incluidos) y se muestra en un cuadro sin permisos. Por eso el mapa interactivo no abre aquí: su botón lleva a la sección del mundo.
- El cartel de estado de la página se llena con el dato que la app ya consultó. La última copia queda en el celular. Hay que publicar el servicio antes que la app.

## Novedades de la 0.41.0

- **El Montacargas**: juego nuevo de reflejos y sustos. En cada parada llega una persona, un impostor, alguien perseguido o nadie, y solo hay un botón: cerrar la reja. Cuatro archivos: reglas (`montacargas_motor.js`, sin pantalla, se prueba en Node), dibujo por píxel con luces (`montacargas_arte.js`), sonido generado con Web Audio (`montacargas_audio.js`) y pantalla (`montacargas.js`). Todo es propio: sin imágenes ni audios descargados.
- Tres niveles de susto (todas las edades, sustos leves, más terror), tres volúmenes y luces que parpadean opcionales. Respeta «reducir movimiento».
- Diez pisos de minerales (`ZONAS` en `montacargas_arte.js`), dos paradas cada uno: cuarzo, diamante, redstone, amatista, oro, lapislázuli, hierro, cobre, carbón y esmeralda, con vetas, vagonetas y montones dibujados aquí.
- 16 tipos de impostor con álbum, modo sin fin, 5 trofeos y 2 logros. Los topes de sus cifras (`viajesMonta`, `salvadosMonta`, `albumMonta`, `perfectoMonta`, `pisosMonta`) van en `LIMITES` del servicio.

## Novedades de la 0.40.0

- **La app abre desde el celular**: los archivos se guardan una vez y solo se bajan los que cambian (`sw.js`). Al abrir se piden las noticias y poco más: unos 12 KB en lugar de 794 KB. Con wifi se guardan también los fondos sin usar; ajuste «Uso de datos». Logos e íconos de instalación más ligeros.
- **Defensa de la Taberna**: los jefes de las rondas 10, 20 y 30 aguantan menos y quitan 2 vidas menos (`fuerzaJefe` en `defensa_motor.js`). Los jefes finales de las rondas 15, 25 y 35 siguen igual.
- **Gemas de Antrax**: los movimientos suben de 8 a 34 a lo largo de los 60 niveles, con metas y telarañas ajustadas simulando partidas. Los movimientos que sobran estallan juntos.
- **Iconos nuevos** para los 13 juegos, cada uno con su dibujo (`iconos_juegos.js`).

## Novedades de la 0.39.0

- **Buzón de premios** (`buzon.js`): trofeos, racha, misiones, liga y sorteos caen solos ahí. Se recoge en el servidor con `/canjear` o con el celular del juego. Ya no hay códigos.
- **Trofeos y logros desde cero**: 75 trofeos y 43 logros en `trofeos.json`; premios de la racha, liga y sorteos en `premios_app.json`. El servicio lee los dos archivos en línea.
- Accesos directos a los juegos en el inicio y Cartas dentro de Juegos.
- **Todos empiezan de cero**: `EPOCA` en `util.js` quita una sola vez el progreso guardado en el celular. El servicio ignora el progreso que mande una app con otra `EPOCA`.
- Necesita el servicio 0.39 y el mod de canje 2.0.0. Se publica en este orden: servicio, app, mod.

## Corrección de la 0.38.1

- Caldero de Antrax: al volver a la app, los dibujos guardados podían quedar en blanco y las piezas no se veían. Ahora se revisan y se rehacen.

## Novedades de la 0.38.0

- **Caldero de Antrax**: caen cosas de Minecraft y dos iguales se juntan en la siguiente. Reglas y física en `caldero_motor.js` (sin pantalla, se prueba en Node), dibujos propios y pantalla en `caldero.js`. Récord y partida a medias en la clave `caldero`; no usa el worker.
- Antraxheim: en la comida, tocar una ya elegida la quitaba sin avisar y bajaban las barras. Ahora se ve el plato con lo de la última vez, solo se quita desde ahí, y el botón de salir siempre dice qué falta.

## Corrección de la 0.37.1

- Antraxheim: con armas de cerca no se alcanzaba a la chispa errante, que además atoraba a los de atrás. Ahora el jugador corre hasta el enemigo (`CARRERA` en `norte_motor.js`), pega y vuelve.

## Novedades de la 0.37.0

- **Estilo Minecraft**, opcional: cinco temas que cambian de un toque fondo, íconos, reloj, letra y ventanas. Cada pieza se puede elegir por separado en Ajustes.
- `cubos_arte.js` tiene los dibujos de 16x16 de los íconos, `cubos.js` las opciones y los relojes, y `cubos.css` el aspecto. Todo depende de `data-letra`, `data-marco` y la clase `.mc`: sin elegirlo, nada cambia.
- Arte y letra son propios: no se usan texturas ni tipografías de Minecraft. Los fondos se dibujan con `herramientas/paisajes.js` y la letra con `herramientas/letra.py`.

## Novedades de la 0.36.0

- **Antraxheim**, minijuego de supervivencia: comidas, mapa del día, refugio, noches por oleadas y dos guardianes. Las reglas están en `norte_motor.js` (sin pantalla, se pueden probar en Node), los dibujos en `norte_arte.js` y las pantallas en `norte.js` y `norte.css`.
- La partida se guarda solo en el celular, en la clave `norte`. No usa el worker ni da premios todavía.
- La 0.35 quedó reservada para otra función que aún no se publica.

## Novedades de la 0.34.0

- **Batalla de cartas nueva** (`duelo.js`, `cartas.css`): mesa a pantalla completa que anima cada jugada, avisa qué pasará antes de atacar, muestra cuánto daño te pueden hacer, resume el turno del rival y guarda el historial. Hay tutorial y opciones.
- **Reglas 2** en `motor_cartas.js`: poder de base según el elemento del mazo, equipo, terrenos, trampas y ventaja de elemento de +2. Las partidas y repeticiones con las reglas 1 siguen igual (`S.ver`).
- **30 cartas de apoyo** (180 en total): 12 equipos, 12 terrenos y 6 trampas. `arte_cartas.js` dibuja las 180 cartas.
- La partida contra la IA se guarda en el celular y se puede seguir después. Álbum y mazos con búsqueda, orden y filtros.
- **Avisos descartables** (`bloqueo.js`): con la X, deslizando a un lado o con «Borrar todo». Se recuperan en Ajustes.
- Ajustes: volumen de los juegos y opciones de las cartas.
- Requiere el `worker.js` nuevo. **Publica primero el worker.** No cambia `schema.sql` ni el mod. Si cambias el catálogo o el motor, usa `worker/sincronizar_cartas.mjs` del repositorio de servicios.

## Novedades de la 0.33.1

- La Memoria acomoda sus cartas al tamaño de la pantalla (sus estilos chocaban con los del juego de Cartas; ahora usa la clase `.mcarta`).
- Las barras de botones que se deslizan (ranking, tienda, cartas) conservan su posición al elegir una opción.

## Novedades de la 0.33.0

- **Batallas de cartas en vivo**: al aceptar un reto se abre una mesa para los dos y cada quien juega sus cartas por turnos (75 s por turno). El Worker es el árbitro. Tabla nueva `cartas_mesas` (se crea sola).
- **Notificaciones**: cada aviso, dentro y fuera de la app, abre su lugar exacto (mensaje, grupo, batalla, duelo, clan, sorteo o comentario).
- **Defensa de la Taberna**: 6 mapas con meta de rondas y un jefe distinto cada 10 rondas (12 en total), modo infinito, dificultad difícil, 9 torres con dos especialidades y maestría sin límite, 4 poderes, taller con estrellas y partida guardada. Las reglas están en `defensa_motor.js` y el dibujo en `defensa.js`. Se conservan los récords.

## Novedad de la 0.32.0 (seguridad)
- **Trofeos solo con cuenta verificada.** Las rutas públicas `/estado` y `/reclamar` ya no reparten códigos. Se usan `/premios/codigos` y `/premios/reclamar`, con sesión.
- **Puntajes creíbles.** El servicio limita cada cifra por máximo absoluto y por minuto (`LIMITES` en `worker.js`) y mide él mismo el tiempo de juego (tabla `confianza`, se crea sola). Máximo 12 trofeos por jugador cada 24 horas. Lo exagerado aparece en Equipo > Resumen. Si agregas un juego o trofeo nuevo, agrega su cifra a `LIMITES`.
- **Control contra robots** al crear cuentas (Turnstile): se activa con `TURNSTILE_SITIO` y `TURNSTILE_SECRETO` en Cloudflare.
- **Notificaciones**: pasos por navegador si están bloqueadas, errores a la vista y aviso de prueba (`/push/prueba`).
- **Privacidad y contacto** (`legal.js`); `responsable` y `correo` se cambian en `config.js`.
- Publica primero el worker. El mod no cambia.

## Novedad de la 0.31.2
- **Invitar al clan**: el líder invita a sus contactos o a cualquier jugador por su nombre. La persona recibe un aviso y acepta o rechaza en Comunidad > Clan; al aceptar entra aunque el clan no esté abierto. Las invitaciones duran 14 días y se pueden cancelar.
- Las invitaciones y solicitudes de clan suman en la insignia de Comunidad, en la pestaña Clan y en la pantalla de bloqueo.
- Requiere el `worker.js` nuevo (rutas `/clan/invitar` y `/clan/invitacion`). Publica primero el worker: la tabla `clan_invitaciones` se crea sola. Sin cambios en el mod.

## Novedad de la 0.31.1
- **Corregido el congelamiento al escribir** (existía desde la 0.30.0). Con el fondo vivo, `escena.js` quedaba oculta y medía 0 de ancho; al salir el teclado la función `montanas` avanzaba de 0 en 0 y no terminaba nunca. Afectaba a cualquier cuadro de texto y a girar el celular.
- **Navegador nuevo**: ningún sitio se incrusta. El worker trae la página pública y la app la muestra limpia en su lector. Búsqueda en la web, videos (se reproducen dentro), Minecraft Wiki, mods de Modrinth y Wikipedia. Solo se sale de la app desde ⋯ > «Abrir fuera de AntraxCraft», con confirmación.
- Requiere el `worker.js` nuevo (rutas `/nav/leer`, `/nav/buscar`, `/nav/extraer`). Publica primero el worker. Sin cambios en `schema.sql` ni en el mod.
- Opcional y recomendado: secreto `CLAVE_BUSCADOR` en Cloudflare con una clave gratuita de Tavily.

## Novedad de la 0.31.0
- **Navegador** (`navegador.js`): buscador, lector para Minecraft Wiki y Wikipedia, favoritos, historial por cuenta (solo en el celular, se puede apagar o borrar) y ventana privada. (Rehecho en la 0.31.1.)
- **Comunidad** en tres secciones (`muro.js`): Muro (textos y fotos, me gusta, comentarios, compartir), Clan (meta semanal con premio, chat propio, solicitudes) y Eventos (sorteos y encuestas). Torneo y Duelos están en Juegos.
- **Grupos** de conversación de hasta 30 personas con tus contactos.
- **Buscador** general (`buscador.js`), acceso a tu perfil desde el inicio y botones de cada app siempre arriba a la derecha.
- Inicio más ligero: al deslizar no se recalcula ni se desenfoca nada, y el paisaje se detiene detrás de las apps.
- Requiere el `worker.js` nuevo. Publica primero el worker; las tablas se crean solas.
- Con el mod 1.8.0, el código de `/celular` se pide una sola vez.


## Novedad de la 0.30.0: «Aero de taberna»
- Fondos vivos con WebGL (`fondo.js`): profundidad, faroles, agua y portal, más Aurora, Nether y El vacío. Al abrir una app el paisaje se desenfoca.
- Sistema visual nuevo (`aero.css`, `aero.js`): cristal, iconos con brillo, apertura desde el icono, cambio de apps en 3D, temas de un toque, relojes de bloqueo y sonidos del sistema.
- Inicio de dos páginas y 12 widgets (`widgets.js`). Mantén pulsado para mover, cambiar de tamaño, quitar o añadir.
- Efectos de los juegos (`efectos.js`): portadas, partículas y agua. La Carrera se ve en perspectiva y la Defensa tiene terreno, torres y monstruos nuevos. Las reglas y los récords no cambian.
- Calidad automática: baja sola si el teléfono va lento. También se elige en Ajustes. Respeta «Animaciones» apagado y la preferencia de movimiento reducido del sistema.
- Tipografías Grenze y Figtree incluidas en `fonts/` (licencia OFL).
- No requiere cambios en el worker, la base de datos ni el mod.

## Novedad de la 0.20.0
- **Soporte** es una app propia: cada persona ve sus mensajes, si están en espera y la respuesta completa del equipo. Lleva insignia, aviso dentro de la app, en el celular y en el chat del juego.
- Antes la respuesta solo salía como un aviso cortado que desaparecía. El worker recupera las recientes al actualizarse.
- Requiere el `worker.js` nuevo (agrega solo las columnas a la tabla `soporte`). Publica primero el worker.

## Novedad de la 0.19.2
- «Descargar el launcher» baja directamente el instalador 0.9.0. Para cambiar de versión, edita `descargaLauncher` en `config.js`.

## Novedad de la 0.19.1
- 11 trofeos cambian de premio para que los más difíciles valgan más. Los textos de `trofeos.json` van junto con `config/antraxcanje.json` del servidor.
- Worker: las cuentas del equipo no se recuperan con `/app`, un moderador no puede reemplazar un ban, Contactos funciona con más de 100 personas y al borrar una cuenta también se borra su rol.

## Novedad de la 0.19.0: equipo, panel de staff y sanciones
- Roles: Dueño (los nombres de la variable STAFF de Cloudflare), Administrador y Moderador. Admin y moderadores se nombran desde la app (Staff > Equipo).
- Panel nuevo en la app Staff, con pestañas según el rol: Resumen, Soporte (responder avisa a la persona), Fotos (ver completa, restaurar, ocultar, borrar), Jugadores (ficha, sanciones y limpieza de perfil), Contenido, Equipo y Registro.
- Sanciones: silenciar (puede jugar pero no publicar), suspender y bloquear. La persona ve una franja roja con el motivo y la fecha de fin, y puede escribir a Soporte para apelar.
- Contenido editable desde la app: noticias (con aviso a todos si se quiere), banner en la pantalla de inicio, encuestas, sorteos, reglas y clanes. Sin tocar GitHub.
- Insignia en el avatar y nombre de color para el equipo, y pastilla de rol en el perfil.
- Registro de todo lo que hace el equipo.

## Novedad de la 0.18.1
- El marco arcoíris vuelve a ser un anillo redondo de colores que gira.
- Se quitó la IP de toda la app: la tarjeta «Dirección del servidor», el botón «Copiar IP» del widget y el atajo del centro de control.

## Novedad de la 0.18.0: Cartas de Antrax
- 150 cartas coleccionables (114 criaturas y 36 hechizos) de 5 elementos y neutrales: Tierra, Fuego, Agua, Redstone y Ender. Cinco rarezas: común, poco común, rara, épica y legendaria.
- Arte generado por código: cada carta tiene un sprite de pixeles propio, siempre el mismo.
- Sobres de 5 cartas (50 puntos) y cajas de 5 sobres (225 puntos). El servidor abre los sobres; hay garantía de épica cada 12 sobres y de legendaria cada 40.
- Polvo: las copias que sobran se reciclan y con el polvo se fabrican las cartas que faltan.
- 3 mazos de 20 cartas, campaña de 10 rivales contra la IA (el servidor repite cada partida para comprobarla) y duelos de mazos contra tus contactos con repetición.
- Premios: bono diario por ganar a la IA, premio por cada rival nuevo, sobres gratis y puntos por ganar duelos. 9 trofeos nuevos.
- Archivos nuevos: `cartas.js`, `motor_cartas.js` (reglas, compartidas con el Worker) y `cartas.json` (catálogo). El Worker lleva el mismo motor; hay que volver a publicarlo.

App instalable (PWA) del servidor AntraxCraft. Sin compilar nada: son archivos estáticos para GitHub Pages.

## Novedad de la 0.17.0

Misiones semanales y liga, tienda de cosméticos, clanes, duelos y torneo diario, comentarios y reacciones en la galería, chat con emojis y fotos, estado en el perfil, Pesca de Antrax, soporte, panel del staff y guía de mods.

- **Panel del staff:** en el Worker crea la variable `STAFF` (por ejemplo `AdrianAntrax,Otro`), con los nombres de jugador separados por comas. Solo cuentas verificadas con ese nombre ven la aplicación Staff. Desde ahí se publican encuestas y sorteos sin editar archivos, se moderan fotos y se leen los mensajes de soporte.
- **Soporte a Discord (opcional):** crea la variable secreta `DISCORD_WEBHOOK` con la URL de un webhook y cada mensaje de soporte llegará también a tu canal.
- **Reglas:** siguen saliendo de `info.json` (lista `reglas`).
- **Mods y novedades del modpack:** edita `modpack.json`. Formato: `{"novedades":[{"titulo":"","fecha":"","texto":""}],"mods":[{"nombre":"","grupo":"","version":"","descripcion":""}]}`. `grupo` y `version` son opcionales; los mods con el mismo `grupo` salen juntos en una lista plegable. Mientras las listas estén vacías la app muestra un aviso.
- **Mod del servidor 1.5.0:** trae premios por defecto para los 10 trofeos nuevos (pesca y comunidad).

## Novedad de la 0.16.0
**Foto de perfil**: en Perfil → Mi tarjeta de jugador eliges una foto (se recorta cuadrada y se hace muy ligera). La ven tú y quienes te tienen como contacto aceptado: en Contactos, Mensajes, chats, ranking y perfil. Quien no es tu contacto sigue viendo el avatar de pixeles. La app solo descarga las fotos que cambiaron. Requiere el Worker nuevo (tabla `fotos_perfil`, se crea sola).

### También en la 0.16.0
Perfiles de tus contactos: toca la foto o el nombre en Contactos (o «Ver perfil» en el menú ⋯) para ver su tarjeta con las mismas estadísticas que ves en la tuya. En Comunidad hay una pestaña **Jugadores** para buscar a cualquiera y abrir su perfil. Al tocar la foto en un perfil se ve más grande.

## Novedad de la 0.15.0
- **Ranking**: 13 tablas (semana, puntos, trofeos, racha y la mejor marca de cada juego). Toca a un jugador para ver su perfil.
- **Perfil de jugador**: frase, juego favorito, puntos, trofeos, posición, racha y mejores marcas. Se puede ocultar del ranking.
- **Comunidad**: galería de fotos con votos y reportes (hace falta nombre verificado), encuestas y sorteos. Las encuestas y sorteos se escriben en `comunidad.json` (ejemplo abajo).
- **Redes**: botón de Facebook en Servidor, en el celular y en el centro de control.
- **Pantalla de bloqueo** con hora, fecha y avisos; **centro de control** (deslizar desde arriba) con sonido, vibración, animaciones, brillo y accesos rápidos.
- **Personalizar**: color de acento, forma de los íconos, orden y visibilidad de las apps, animación al abrir y cerrar apps.
- **Guía** con buscador. Los juegos viven en una **carpeta** en el inicio.
- **3 juegos nuevos**: Defensa de la Taberna, Carrera de Antrax y Forja de Antrax (sigue produciendo con la app cerrada). 24 trofeos nuevos: 74 en total.
- Avisos nuevos: «un amigo entró al servidor» (apagado por defecto) y «comunidad». En el juego: el celular tiene Ranking, Mi perfil, Comunidad y Redes (mod 1.4.0 y paquete de texturas nuevo).

### Formato de `comunidad.json`
```json
{
  "encuestas": [{ "id": "evento-enero", "pregunta": "¿Qué evento quieres?", "opciones": ["Carrera de barcos", "Construcción"], "cierra": "2027-01-15T20:00:00-06:00" }],
  "sorteos": [{ "id": "sorteo-enero", "titulo": "Rango VIP", "premio": "Rango VIP por un mes", "cierra": "2027-01-20T20:00:00-06:00", "ganadores": 1 }]
}
```
Cada `id` debe ser único y no repetirse nunca. Los ganadores se eligen solos al cierre; el premio se entrega a mano por Discord.

## Novedad de la 0.14.1
Trofeos: selector **Lista / Cuadrícula**. La cuadrícula muestra 3 trofeos por fila (ícono, nombre y progreso); al tocar uno se abre el detalle con el botón de reclamar. Cada grupo muestra cuántos llevas. La vista elegida se recuerda.

## Novedad de la 0.14.0
- **Gemas de Antrax** (estilo tres en línea): 60 niveles con objetivos de puntos, de juntar un color o de romper telarañas; gemas especiales (línea, bomba, arcoíris) y sus combinaciones; cascadas, estrellas por nivel, pistas y barajado automático. Archivo `candy.js`.
- **Trivia de Antrax**: 168 preguntas de Minecraft (opciones, verdadero/falso, cifras y recetas con varias cifras), 3 errores permitidos, tiempo por pregunta, tres rondas de dificultad creciente y modo experto, comodines (50/50, +10 s, saltar) que se ganan con rachas, rangos y progreso por categoría. Archivos `trivia.js` y `trivia_datos.js` (ahí se agregan preguntas nuevas).
- 13 trofeos nuevos (6 de Gemas de Antrax y 7 de Trivia): 50 en total. Mod 1.3.1 trae sus premios por defecto.

## Novedad de la 0.13.0
- **Recompensas**: racha diaria (calendario de 7 días que se repite), premios exclusivos por usar la app (verificar nombre, abrirla como app instalada, activar avisos, tener un contacto) y trofeos de constancia (3, 7, 14, 30, 60 y 100 días). Los premios se recogen en el juego con `/celular` → Recompensas (mod 1.3.0). La racha la guarda el servicio: no se puede falsear desde la app. El día cambia a medianoche de Ciudad de México.
- **Atrapagemas nuevo**: 4 mundos (Pradera, Mina de cristal, Tierra de brasas, Vacío de Antrax), un jefe por mundo que abre el siguiente, combos, patrones de gemas, bonus (imán, escudo, x2, cámara lenta, corazón), peligros propios de cada mundo, 7 mejoras permanentes que se compran con las gemas que ganas, estrellas por mundo y sonido generado en el momento (botón para silenciar).
- 6 trofeos nuevos de Atrapagemas y 6 de Constancia. Nuevos archivos: `recompensas.js`, `atrapagemas.js`, `premios_app.json`. Nuevo arte del celular del juego (pack): hay que actualizar el SHA-1.

## Novedad de la 0.12.2
Enlace de instalación: `https://adnaguirre.github.io/antraxcraft-app/?i=1` abre una pantalla de bienvenida con el botón «Instalar AntraxCraft» (Android), los pasos (iPhone) o, si se abrió dentro de Facebook, Instagram, TikTok o Discord, la indicación de abrirlo en Chrome/Safari con botón para copiar el enlace. No aparece si la app ya está instalada.

## Novedad de la 0.12.1
Los juegos de arcade (Atrapagemas y Filo de diamante) usan todo el alto de la pantalla: el campo crece según el celular.

## Novedad de la 0.12.0
Notificaciones: en Ajustes → Notificaciones se activan avisos en el celular (aunque la app esté cerrada) de mensajes nuevos, solicitudes de contacto, noticias y trofeos cumplidos, y se elige cuáles. Al tocar un aviso se abre la sección correspondiente. En el juego, los mismos avisos salen en el chat con sonido y botón [Abrir]. La guía explica todo.

Requiere el `worker.js` nuevo, programar una tarea (Cron Trigger) en Cloudflare y el mod 1.2.0. Carpeta nueva: `pack/` (texturas del celular del juego, opcional).

## Novedad de la 0.11.1
Tarjeta «Ponla en tu pantalla de inicio» en el inicio del celular: en Android con Chrome trae un botón que instala la app con un toque; en iPhone muestra los 3 pasos. No aparece en computadora, ni si ya abriste la app desde su ícono o ya la instalaste, y «Ahora no» la oculta 7 días. La Guía ahora explica qué hay en la app, cómo crear la cuenta y verificar el nombre, los comandos del juego (tocarlos los copia) y cómo usar el celular del juego. No requiere cambios en el Worker ni en el mod.

## Novedad de la 0.11.0
Verificación del nombre y celular dentro del juego. En Perfil aparece si tu nombre está verificado y un botón "Obtener código para el juego": el código se escribe en Minecraft con `/celular CODIGO` y conecta tu cuenta con el celular del juego. Si alguien registró tu nombre antes que tú (o olvidaste tu contraseña), en el juego escribes `/app`, y en Perfil → "Tengo un código" reclamas tu nombre. Los nombres verificados llevan una palomita verde en las búsquedas y contactos. El progreso de trofeos se sincroniza con el servicio para poder reclamar premios desde el juego.

Requiere el `worker.js` y el mod `antraxcanje` nuevos (ver sus instrucciones).

## Novedad de la 0.10.0
Cuentas, contactos y mensajes. Se crea una cuenta con el nombre de Minecraft y una contraseña (Perfil). En Contactos se busca a otros jugadores y se les manda una solicitud; solo los contactos aceptados pueden escribirse. En Mensajes hay chats de texto con aviso de no leídos. En Ajustes, "Pantalla de inicio" permite ocultar y reordenar los widgets. Hay un widget nuevo de Mensajes.

Requiere actualizar el Worker de Cloudflare con el `worker.js` nuevo (las tablas se crean solas). Archivo nuevo en la app: `social.js`.

## Novedad de la 0.9.0
La app ahora es un celular: pantalla de inicio con widgets (hora y fecha, servidor, trofeos, novedades), aplicaciones (los 4 juegos, Guía, Discord y Ajustes) y un dock con Servidor, Novedades, Juegos y Trofeos. Cada aplicación se abre a pantalla completa y se regresa con la flecha, la píldora de abajo o el botón Atrás del teléfono. Trae el arte de AntraxCraft: logo de la isla en la pantalla de carga y como ícono de la app, rótulo de la taberna en el inicio y 4 fondos de pantalla. En Ajustes se puede elegir fondo o subir una foto propia. En computadora el celular se muestra enmarcado.

Archivos nuevos: carpeta `img/` (logos y fondos). Súbela completa junto con el resto. El ícono de la app (`icons/`) también cambia: si ya la tenías instalada, quita y vuelve a instalar para ver el ícono nuevo.

## Novedad de la 0.8.1
- En Inicio aparece cuántas personas tienen la app abierta en ese momento. Cada app avisa una vez por minuto, solo si está abierta y a la vista, y solo envía un identificador al azar. Necesita el servicio de premios actualizado (`worker.js`).

## Novedad de la 0.8.0
- Memoria de runas pasa a ser **Memoria de Antrax**: 12 niveles, de 4 a 42 cartas, con un número limitado de intentos fallidos (nivel 1: 4 cartas y 6 intentos). Ganas de 1 a 3 estrellas según cuántos fallos uses.
- Siete temáticas de cartas: bloques, herramientas, armas, comida, criaturas, gemas y runas, y personajes. Los últimos niveles las mezclan.
- Trofeos nuevos de memoria (niveles, estrellas y un nivel sin fallos) en lugar de los anteriores.

## Novedad de la 0.7.0
- Nuevo minijuego: Filo de diamante. Corta cabezas de criaturas con tu espada, esquiva la dinamita (3 vidas) y atrapa bonus: vida extra, puntos dobles, horda, sin dinamita y cámara lenta.
- 7 trofeos nuevos con premio: puntos, cabezas cortadas en total y cortes de varias cabezas de un tajo.

## Novedad de la 0.6.1
- Mina de Antrax: ya no se acumula nada con la app cerrada o en segundo plano. Al volver, los mineros reúnen la mitad de lo normal y como máximo 15 minutos.

## Novedad de la 0.6.0
- Pestaña Trofeos: 14 retos de los minijuegos, con barra de progreso y premio.
- Al cumplir un trofeo se reclama un código de 7 caracteres, ligado a tu nombre de Minecraft, que se canjea en el servidor con `/canjear`.
- Los trofeos se editan en `trofeos.json`. Para activar los códigos hay que poner la dirección del servicio en `apiPremios` de `config.js` (ver la guía de premios).

## Novedad de la 0.5.0
- Mina de Antrax rehecha como juego largo: 29 bloques de dureza creciente (de tierra a obsidiana), cada uno con su propio dibujo. Llegar a la obsidiana lleva unas 8 horas de juego o más.
- Recompensas pequeñas: bono al romper cada bloque, premio por descubrir uno nuevo y un cofre sorpresa cada 12 bloques.
- Seis mejoras (pico, ayudante, carreta, taladro, excavadora y veta de suerte) y compra x1, x10 o máximo.
- La mina empieza de cero porque la economía cambió por completo. Los demás juegos conservan sus récords.
- Los datos de dificultad están en `minadatos.js`.

## Novedad de la 0.4.2
- Arreglo de actualizaciones: la app ahora pide siempre lo más nuevo a internet y se recarga sola cuando hay versión nueva. Botón "Actualizar la app" en la Guía para quien se quede con una versión vieja.

## Novedad de la 0.4.1
- Mina de Antrax: siete rocas que evolucionan (Piedra, Carbón, Cobre, Hierro, Oro, Diamante y Obsidiana). Cada una se rompe con daño, da un bono y vale más minerales; las mejores piden pico de cierto nivel (2, 4, 7, 10, 14 y 19). Puedes fijar una roca para seguir picándola.

## Qué trae la 0.4.0
- Diseño nuevo: pueblo nocturno animado de fondo con tres portales, esfera de estado del servidor, barra de pestañas abajo.
- Cuatro pestañas: Inicio, Novedades, Juegos y Guía.
- Tres minijuegos: Mina de Antrax, Memoria de runas y Atrapagemas (récords guardados en el celular).
- Interruptor de animaciones y de vibración en la Guía. Respeta "reducir movimiento" del sistema.

## Cómo subirla a GitHub
En el repositorio `antraxcraft-app`: Add file > Upload files y arrastra los archivos de este zip.
- Archivos nuevos: `util.js`, `escena.js`, `juegos.js`.
- Archivos que se reemplazan: `index.html`, `styles.css`, `app.js`, `sw.js`, `config.js`, `manifest.webmanifest`, `README.md`.
- No subas ni sobrescribas `anuncios.json`, `info.json` ni la carpeta `icons/` si ya los editaste.

Tras publicar, cierra la app por completo y ábrela dos veces para que tome la versión nueva.

## Imágenes

Logos y fondos de pantalla viven en `img/`. Los fondos se eligen en Ajustes; para agregar uno nuevo se añade a la lista `FONDOS` de `app.js` (ideal vertical, 1080×1920, menos de 250 KB en WebP).

## Editar contenido
- `anuncios.json`: avisos y novedades.
- `info.json`: pasos para entrar, reglas y preguntas frecuentes (las reglas incluidas son de ejemplo, cámbialas).
- `config.js`: IP, puerto, Discord y enlace de descarga del launcher.
