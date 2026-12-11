# Ventrosa · A tu paso

Maqueta 55. Paseo 3D individual o compartido para dos a cuatro personas. Entra en el bar de la Revilla y acércate a la mesa del fondo. Pulsa **J** en ordenador o toca **Jugar al mus**. En una sala, elegid allí **Jugar en mi sala**. Se cubren con bots los huecos en el modo de cuatro. Para el duelo en sala hacen falta dos personas. La mesa local permite jugar contra bots en las dos modalidades. Actualizad juntos la web y el servidor a la V54 antes de entrar en una sala. La mesa de competición se puede configurar a cuatro chicos de 40 tantos. La mesa rápida conserva por defecto un chico. El duelo usa los mismos lances con dos jugadores. `docs/` contiene el juego compilado, `src/` el código y `server/` el servidor de salas.

Usa **M** para ir a la Casa del Maestro y **E** ante la puerta para entrar. **Cielo y hora** ofrece las cuatro estaciones. **Ruta de fotos** abre el archivo y cambia entre la panorámica de 2012, la ortofoto de 1956–1957 y el camino de Viniegra en 2010. Las fotos y sus créditos están incluidos en el paquete.

Elige **Hombre** o **Mujer** al entrar o desde el menú de pausa. La elección se guarda en el navegador. Si vas a jugar en sala, usa el servidor de esta edición para que el personaje y la ropa se vean igual en todos los equipos. Puedes silenciar el ambiente con el botón **Sonido**.

En móvil, usa el joystick para moverte, arrastra sobre la escena para mirar y toca **Acción** para interactuar. Puedes jugar en vertical o en horizontal. **Mapa** abre los destinos y **Opciones** da acceso a los demás controles. Elige **Vista despejada** para pasear con menos botones. Toca **Mostrar botones** para recuperar la interfaz completa. La elección se guarda en el navegador.

La calidad automática ajusta la resolución y las sombras durante el paseo. Con el botón de calidad puedes elegir el modo fluido o la calidad alta.

Los puentes, el frontón y la piscina se pueden visitar desde **M**. La V52 amplía la mesa de mus con reglamentos de 8 y 4 reyes, mesa sin descarte y desglose de cada lance. El río crece tras un rato de lluvia y el sonido se oye cerca de los puentes, la fuente o el reloj.

El desglose de cada mano indica qué cartas ganaban el lance, qué pareja cobró y el motivo. El motor y el servidor comparten las reglas. Ejecuta `npm test` para comprobar los casos de puntuación y de sala.

## Publicar en GitHub Pages

1. Descomprime el ZIP en una carpeta llamada `ventrosa`. En github.com, crea un repositorio público vacío, por ejemplo `ventrosa`, sin marcar README, licencia ni .gitignore.
2. Abre PowerShell en la carpeta descomprimida, donde se ve `package.json`. Con Git instalado, copia estos comandos, cambiando `TU-USUARIO` y, si usaste otro nombre, `ventrosa`. Sigue el inicio de sesión de GitHub si aparece:

   ```powershell
   git init -b main
   git add .
   git commit -m "Ventrosa V55"
   git remote add origin https://github.com/TU-USUARIO/ventrosa.git
   git push -u origin main
   ```

   Si ya subiste la V29, actualiza tu copia del repositorio con los archivos del paquete, conserva tus fotos y su índice en `docs/assets/building-photos/`, y haz un commit y push normales.
3. En **Settings → Pages**, elige **Deploy from a branch**, selecciona `main` y `/docs`, y pulsa **Save**.
4. Abre el enlace que indique GitHub Pages. Si el repositorio se llama `ventrosa`, normalmente será `https://TU-USUARIO.github.io/ventrosa/`.

No hace falta instalar nada para entrar en el enlace. Para desarrollar el código, instala las dependencias con `npm install` y ejecuta `npm run build`. Sube el `docs/game.js` generado junto con los cambios de código. Fuente: [GitHub Docs, origen de publicación](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Fichas y fotografías

Durante el paseo, pulsa **I** o **Edificios**. Puedes elegir una huella en el mapa, buscar por número o dirección, o seleccionar el edificio más cercano y ajustar la selección. Los códigos `VT-…` son identificadores internos del juego. La dirección y la referencia de parcela, cuando están documentadas, se muestran aparte. Los códigos se conservan aunque cambien la fachada, el rótulo o la posición en la lista.

Elige **Fachada principal**, **Esquina / lateral**, **Detalle** o **Cubierta / trasera** antes de añadir JPG, PNG o WebP (hasta 12 MB por foto). Las fotos se guardan en el navegador; pueden desaparecer al limpiar sus datos y no se envían a nadie. Descárgalas con el nombre asignado y conserva una copia. Para reconstruir la fachada, conviene una foto frontal, otra en ángulo y, si puedes, una medida real reconocible como el ancho de una puerta.

Si quieres que todos vean una foto tuya o autorizada, sube el archivo a `docs/assets/building-photos/<número>/` y añade su nombre al array de ese número en `docs/assets/building-photos/index.json`. Ejemplo con una foto propia de Casa la Cal 5:

```json
{
  "VT-922955": ["VT-922955_fachada_01.webp"]
}
```

El archivo de ese ejemplo quedaría en `docs/assets/building-photos/VT-922955/VT-922955_fachada_01.webp`. El catálogo carga las fotos al abrir la ficha; no sustituye automáticamente la fachada 3D. Si solo quieres aportar referencias para modelar, basta con entregar las fotos descargadas con su número. El paquete público no trae las capturas privadas del comparador.

## Arrancar el servidor en Windows

1. Instala [Node.js LTS](https://nodejs.org/en/download/) si aún no lo tienes. Abre PowerShell en la carpeta del juego y ejecuta:

   ```powershell
   npm.cmd ci --omit=dev
   npm.cmd start
   ```

2. Para probar en tu ordenador, abre `http://localhost:8787/` en dos pestañas. Entra al pueblo en ambas. En **Multijugador**, crea una sala en la primera pestaña y usa su código en la segunda. El servidor local ya viene rellenado.
3. Para que entren desde Internet, instala [cloudflared para Windows](https://developers.cloudflare.com/tunnel/downloads/) y en otra terminal ejecuta:

   ```powershell
   cloudflared tunnel --url http://127.0.0.1:8787
   ```

4. Copia la URL HTTPS `https://…trycloudflare.com`. Abre el juego de GitHub Pages, entra al pueblo y, en **Multijugador**, pega la URL del túnel en **Dirección del servidor**. Escribe tu nombre y pulsa **Crear sala**. Usa **Copiar invitación** para enviar el enlace, o comparte URL y código por separado. Tus amigos abren el juego, entran al pueblo y pulsan **Multijugador → Unirse**. Utilizad todos la misma URL del túnel, tú incluido.
5. Deja abiertas las dos terminales mientras jugáis. Puedes borrar una sala saliendo todos o detener el servidor con **Ctrl+C**. Las salas son temporales y el enlace del túnel puede cambiar al reiniciarlo. El túnel de prueba no requiere abrir puertos en el router. [Documentación de Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/).

La sala comparte nombres, posición, orientación, animaciones básicas y el Lada Niva. El resto del mundo, incluida la bicicleta, el clima, los animales, el fuego y el inventario, se simula localmente. El código de sala es para invitar, no una cuenta. El servidor escucha en el puerto 8787; GitHub Pages sigue funcionando en solitario si el servidor está apagado.

## Modo foto

Pulsa **P** para congelar tu vista o **V** para abrir la comparación desde la plaza de la fuente. Elige un lugar, abre una foto propia y compara ambas vistas lado a lado. Puedes arrastrar para girar o afinar altura, posición y ángulo con los controles. **Guardar PNG** exporta la maqueta sin interfaz ni referencia. Las fotos que abras son locales y no se envían al servidor.

## Conducir el Niva

En **Mapa**, elige **Lada Niva · Casa la Cal 5**. Acércate al coche rojo y pulsa **E**. Con **W** avanzas (hasta 61 km/h), con **S** frenas y das marcha atrás, con **A/D** giras y con **E** bajas una vez que has frenado. Mantén **Shift** para usar la reductora en cuestas, bordillos y caminos. La cámara se acorta o cambia de lado si hay un muro y mira hacia atrás en marcha atrás; mantén **X** para hacerlo también en parado. En una sala solo lo puede conducir una persona a la vez. La matrícula indica **R & G**.

## Visitar Casa la Cal 5

En **Mapa**, selecciona **Casa la Cal 5 · entrada**. Pulsa **E** frente a la puerta ancha e introduce la contraseña de la visita. El interior provisional tiene un recibidor, dos escaleras y dos plantas vacías con ventanas hacia la plaza. La contraseña es parte del juego y se verifica en el navegador; no protege material privado. Si más adelante incorporas fotos privadas, guárdalas fuera del paquete público.

La casa junto al Ayuntamiento (`VT-922942`) tiene el arco, las jambas y la carpintería de su entrada retocados sobre la [panorámica de Street View previamente documentada](https://www.google.com/maps/@?api=1&map_action=pano&pano=yMchr_rEYiF4_xOvsDqZaA). El acabado y las proporciones son una interpretación. Las licencias y atribuciones del paseo están en `docs/LICENCIAS.txt`.
