# Ventrosa · Casa la Cal en Unreal Engine 5

Demo de escritorio de la plaza de la fuente y el exterior del nº 5. Usa la
disposición de la maqueta web V36 con materiales retocados para piedra, juntas,
asfalto y empedrado. El paseo usa la plantilla Third Person.

## Abrir en Windows

1. Usa **Unreal Engine 5.7** desde Unreal Engine → Biblioteca de Epic
   Games Launcher. Crea un proyecto **Games → Third Person → Blueprint**,
   variante **None**, destino **Desktop**.
2. En **Edit → Plugins**, activa **Python Editor Script Plugin** y
   **Editor Scripting Utilities**. Confirma que **Interchange** e
   **Interchange Import** estén activos.
   Reinicia el editor si lo solicita.
3. En **Project Settings → Rendering**, confirma que iluminación global
   dinámica y reflejos usan **Lumen**, que **Generate Mesh Distance Fields**
   está activo y que el método de sombras usa **Virtual Shadow Maps**.
4. Extrae el ZIP completo en una carpeta fuera del proyecto si lo prefieres.
   Comprueba que `Crear_CasaLaCal.py` y la carpeta `Modelos` estén juntos. Guarda
   los cambios que tengas abiertos en Unreal. Abre **File → Execute Python Script** y selecciona **Crear_CasaLaCal.py**
   en la carpeta descomprimida. Espera a **Ventrosa [4/4]** en **Output Log**.
   Ese mensaje indica el nombre del nivel abierto. Pulsa **Play**.
   WASD y ratón para pasear. Conviene esperar a que termine la compilación
   de shaders antes de juzgar la fluidez.

## Si la versión anterior dejó un nivel vacío

Ejecuta el script del ZIP corregido en el mismo proyecto. Si ya existe
`CasaLaCal`, el importador crea `CasaLaCal_Reparado` y lo abre. Puedes
conservar el nivel anterior. El script comprueba la geometría del GLB antes
de crear el mapa y coloca las mallas como actores, con sus materiales y cotas.
El mensaje final debe indicar 71 mallas visibles.

Si se interrumpe, abre **Window → Output Log** y busca el primer error de
`LogPython` después del último mensaje **Ventrosa [1/4]**, **[2/4]** o **[3/4]**.
Si el mensaje indica que faltan mallas, comprueba los avisos de Interchange y
los ajustes del pipeline de importación: **Import Static Meshes** activo y
**Combine Static Meshes** desactivado.

El personaje controlable es el de Third Person. Los visitantes son muestras
opcionales y se importan después de guardar la plaza. Este paquete contiene el
modelo y el importador. La ejecución en Unreal sigue pendiente de comprobar.

## Comparar el mismo encuadre

En el Outliner, usa **Pilot** sobre **A · Calle Valle** o **B · Casa la Cal 5**.
En el [comparador web V36](https://germago00.github.io/ventrosa/unreal/comparador-v36.html)
usa **Plaza** o **Casa la Cal 5** y cambia a la vista fija B. Mira las sombras bajo
aleros y jambas, la luz indirecta en la plaza y el relieve del empedrado.
Para valorar el salto desde el [juego actual](https://germago00.github.io/ventrosa/),
visita también la plaza de día en esa versión.

Para generar un ejecutable en el otro PC, fija el nivel que indica el script como **Game Default
Map** en **Maps & Modes** y usa **Platforms → Windows → Package Project**.
Consulta la [guía de Epic](https://dev.epicgames.com/documentation/unreal-engine/packaging-your-project).

Las referencias de la plaza y los créditos de datos y modelos están en
**Licencias**. Los nuevos mapas derivan de las texturas procedurales del juego.
La escala y la colocación se conservan de la maqueta V36.
