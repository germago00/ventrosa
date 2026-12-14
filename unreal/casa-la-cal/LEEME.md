# Ventrosa · Casa la Cal en Unreal Engine 5

Demo de escritorio de la plaza de la fuente y el exterior del nº 5. Usa la
disposición de la maqueta web V36 con materiales retocados para piedra, juntas,
asfalto y empedrado. El paseo usa la plantilla Third Person.

## Abrir en Windows

1. Instala **Unreal Engine 5.7** desde Unreal Engine → Biblioteca de Epic
   Games Launcher. Crea un proyecto **Games → Third Person → Blueprint**,
   variante **None**, destino **Desktop**.
2. En **Edit → Plugins**, activa **Python Editor Script Plugin** y
   **Editor Scripting Utilities**. Confirma que **Interchange** esté activo.
   Reinicia el editor si lo solicita.
3. En **Project Settings → Rendering**, confirma que iluminación global
   dinámica y reflejos usan **Lumen**, que **Generate Mesh Distance Fields**
   está activo y que el método de sombras usa **Virtual Shadow Maps**.
4. Abre **File → Execute Python Script** y selecciona **Crear_CasaLaCal.py**
   dentro de la carpeta descomprimida. Espera al mensaje «CasaLaCal creado»
   en **Output Log**. Abre **Content → Ventrosa → CasaLaCal** y pulsa **Play**.
   WASD y ratón para pasear. Conviene esperar a que termine la compilación
   de shaders antes de juzgar la fluidez.

El personaje controlable es el de Third Person. El script intenta importar
dos visitantes de Ventrosa como muestras. Si una importación falla,
el detalle queda en Output Log. Para reintentar un nivel incompleto,
abre otro nivel y borra solo CasaLaCal en Content Browser antes de ejecutar
el script de nuevo. El ZIP contiene el modelo y el importador. La escena no
se ha probado en Unreal y el ZIP no contiene un ejecutable ni un mapa cocinado.

## Comparar el mismo encuadre

En el Outliner, usa **Pilot** sobre **A · Calle Valle** o **B · Casa la Cal 5**.
En el [comparador web V36](https://germago00.github.io/ventrosa/unreal/comparador-v36.html)
usa **Plaza** o **Casa la Cal 5** y cambia a la vista fija B. Mira las sombras bajo
aleros y jambas, la luz indirecta en la plaza y el relieve del empedrado.
Para valorar el salto desde el [juego actual](https://germago00.github.io/ventrosa/),
visita también la plaza de día en esa versión.

Para generar un ejecutable en el otro PC, fija **CasaLaCal** como **Game Default
Map** en **Maps & Modes** y usa **Platforms → Windows → Package Project**.
Consulta la [guía de Epic](https://dev.epicgames.com/documentation/unreal-engine/packaging-your-project).

Las referencias de la plaza y los créditos de datos y modelos están en
**Licencias**. Los nuevos mapas derivan de las texturas procedurales del juego.
La escala y la colocación se conservan de la maqueta V36.
