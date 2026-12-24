# Diseño del juego (documento vivo)

Leyenda: ✅ decidido por Mariana · ❓ falta decidir · 💡 propuesta de Claude

## Historia
- ✅ Apocalipsis zombie en la universidad.
- ✅ Jugadores: **Mariana** (cabello largo) y **Camilo** (cabello corto), son
  pareja. Ambos: cabello café con ondas, piel clara. Mariana diseña todos los
  sprites y escenarios desde cero.
- ✅ Mariana, "de la nada", llevaba armas (espadas y pistolas) en la maleta:
  por eso empiezan armados.
- ✅ **Soto**, un amigo: aparece de vez en cuando y se involucra en algo que
  necesitan encontrar. Tiene frases propias (por ejemplo, a veces dice
  "holaaaaaa").
- ✅ Los personajes hablan con **cuadros de texto** (diálogos).
- ✅ Villanos ya decididos: **Teacher** (profesora de inglés), **Marlon**,
  la **abuela** (apartamento). Los profesores se basan en profesores reales.
- ✅ En la carretera (5) y el río (8) no hay jefe: el reto es arrollar
  zombies / la corriente y los peces.
- ❓ Faltan más villanos (profesores y no profesores) y el **villano mayor**
  (nivel 9). Se deciden de a poco, antes de cada nivel.
- ✅ Final bonito con corazones.

## Armas
- ✅ Hay **espadas** (cuerpo a cuerpo) y **pistolas**.
- ✅ Las armas mejoran a medida que avanzan los niveles.
- ✅ La **munición se acaba**; se reabastece en el **apartamento** (nivel 6,
  donde está la abuela). Ese es el motivo para ir hasta allá.
- ✅ Más avance = más zombies.
- 💡 Matar zombies se hace con armas (se quita el "pisar para vencer" del
  Paso 3).

## Vida y vidas
- ✅ Cada jugador tiene su **barra de vida** visible en pantalla.
- ✅ Curación con **botiquines o una planta mágica** (algo divertido), no
  ilimitada. Un jugador puede curarse a sí mismo o curar al otro.
- ✅ **Sin "caído" ni revivir:** si la vida de un jugador llega a **0**
  (golpe de zombi, caída desde muy alto, etc.) **muere** y se pierde una
  vida. Por eso deben curarse a tiempo, mientras aún tienen vida; el otro
  jugador también puede curarlo antes de que llegue a 0.
- ✅ **Daño por caída:** caer desde muy alto quita vida.
- ✅ **3 vidas COMPARTIDAS** entre los dos.
- ✅ Dificultad alta, a propósito.
- ✅ Perder **una vida**: se reinicia el **nivel**.
- ✅ Perder **las 3 vidas**: se reinicia **todo el juego** (vuelven al
  nivel 1).

## Cámara y niveles verticales
- ✅ El mapa **avanza con los personajes** (la cámara los sigue).
- ✅ No solo horizontal: dentro de cada nivel se puede **escalar** y subir
  (lianas, escaleras, paredes...) y también **bajar** (por ejemplo, en las
  alcantarillas).

## Niveles y obstáculos
Regla ✅: los zombies solo aparecen donde tiene sentido que haya gente
convertida. En otros lugares, el obstáculo es el entorno u otros enemigos.

| # | Lugar | Obstáculo principal | Objetivo (💡) | Jefe |
|---|-------|---------------------|---------------|------|
| 1 | Salones de clase (edificio de 3 pisos) | Zombies | Salir del edificio: la llave está en el bolsillo del jefe | ✅ jefe: profe de Aplicadas zombi |
| 2 | Pasillos | Zombies | Llegar a las escaleras (subir/bajar pisos) | ❓ |
| 3 | Zona verde | Zombies | Cruzar el campus | ❓ |
| 4 | Alcantarillas | Zombies + ratas / agua (💡); se baja | Encontrar la salida | ❓ |
| 5 | Carretera | ✅ **Arrollar zombies** con el vehículo; uno maneja, otro dispara | Llegar al apartamento | sin jefe |
| 6 | Apartamento | Zombies | ✅ Conseguir **munición**, armas y ropa | ✅ Abuela |
| 7 | Selva | Lianas (se trepa), lluvia ácida (💡 animales) | Cruzar hasta el río | ❓ |
| 8 | Río en balsa | ✅ Corriente y **peces carnívoros** (sin zombies) | Llegar a la casa segura | sin jefe |
| 9 | Casa segura | Villano mayor | Derrotarlo y final con corazones | ❓ |

(Teacher y Marlon son jefes aún sin nivel asignado.)

## Coleccionables y estadísticas
- ✅ Coleccionables: Mariana los está pensando.
- ✅ Estadísticas al final de cada nivel: le gusta la mayoría de las
  propuestas (💡 tiempo, zombies eliminados, coleccionables, vidas perdidas).
- ✅ Contador de zombies y cofres por nivel. (Checkpoint = inicio del nivel.)

## Preguntas abiertas
1. ✅ (respondida) El **checkpoint es el inicio del nivel**: al perder una
   vida se reinicia desde el principio de ese nivel. No hay checkpoints a
   mitad de nivel.
2. ✅ (respondida) Vida en 0 = muerte inmediata; no hay ventana de tiempo.
   Falta: ¿cuánta vida quita cada tipo de golpe y desde qué altura duele una
   caída? (se ajusta jugando).
3. **Cámara online:** cada jugador ve su propia cámara siguiendo a su
   personaje. ¿Pueden alejarse mucho uno del otro, o la pantalla los limita
   a estar cerca (como Fuego y Agua)? 💡 Recomiendo limitarlo.
4. Más villanos y el villano mayor.
5. Ropa de Mariana y Camilo, y cómo se ve Soto (cuando los dibujes).
6. Soto: ¿en qué niveles aparece y qué hay que encontrar con él?
7. Botiquines: ¿cuántos por nivel? ¿cómo se ve la planta mágica?

## Nivel 1: edificio de la universidad (decidido)

- ✅ **Escenario**: una sola imagen grande del edificio (3 pisos, escaleras en diagonal, ventanales). Original en `arte/nivel1_original.png`; el juego la usa en `public/assets/niveles/nivel1.png` reducida al 60 %.
- ✅ **Cámara**: sigue a los dos personajes; no se ve todo el edificio de una vez.
- ✅ **Escaleras**: se sube y se baja caminando por las escaleras diagonales de la imagen.
- ✅ **Objetivo que evoluciona**:
  1. "Sal del salón"
  2. "Consigue la llave de la salida de emergencia"
  3. "Sobrevive al jefe y escapa al campus"
- ✅ **Jefe**: el profesor de Aplicadas, zombi. Lleva la llave en el bolsillo.
- ❓ Pendiente: cómo se llega al balcón izquierdo del tercer piso, dónde empieza la pelea con el jefe, dónde sale Soto, qué coleccionable hay.

### Nivel 1: flujo y salida (decidido)

- ✅ **La maleta negra** está en el balcón izquierdo del tercer piso. Adentro hay **armas** útiles para vencer a Marlon (así que se empieza con los puños y la maleta da las primeras armas).
- ✅ **La salida** es el pasillo abierto de la planta baja (el que se ve en el centro-derecha), cerrado con una **reja**.
- ✅ **Marlon** está en los pisos de arriba. Hay que vencerlo (junto a los zombis) para llegar a la **sala del tercer piso** que abre la reja.
- ✅ Al abrirse la reja, se baja **rápido** por las escaleras hasta la salida y se pasa al Nivel 2.
- ✅ Los zombis deben morir con **puños, espadas y armas**, no solo saltándoles encima (la pisada se quita después).
- ❓ Cómo se llega a la maleta (balcón izquierdo), cómo es Marlon y dónde/cómo es la pelea.

### Nivel 1: reja y accesos (decidido)

- ✅ **La reja** (persiana) cierra el pasillo de salida de la planta baja. Al "arreglarla" **sube** enrollándose en su caja. Mientras está baja, corta el paso; al subir, los DOS jugadores deben entrar al pasillo para salir al Nivel 2.
- ✅ **Segundo piso**: a la derecha de las escaleras hay una pared invisible (no se puede seguir ni saltarla).
- ✅ **La maleta** (balcón izquierdo, tercer piso) se alcanza **saltando desde el descanso de las escaleras** hacia la izquierda.
- 💡 Provisional: tocar la puerta B-301 abre la reja. Después será al vencer a Marlon / arreglar el mecanismo de la sala.
- Archivos de arte: `arte/nivel1_con_reja_original.png` (tu imagen con reja), `public/assets/niveles/nivel1.png` (fondo sin reja) y `reja.png` (la reja sola).

### Ajustes del Nivel 1 (decididos)

- ✅ **La reja** no es una pared: lo cerrado está "hacia el fondo". Se puede caminar por delante siempre. Al abrirse y entrar los dos al pasillo, los personajes **desaparecen** ahí y aparecen en el siguiente nivel.
- ✅ **Descansillo** de las escaleras (2.º → 3.º piso): barandilla baja en su borde izquierdo. No se cae caminando, pero se puede **saltar** para llegar a la maleta.
- ✅ **Zombi** (el único por ahora): el del cono de tráfico. 4 cuadros de caminar, 1 de golpe y 1 de aturdido. Original en `arte/zombi_original.png`.
- ✅ Vista un 20 % más cerca (pantalla de 400x225 en vez de 480x270).

### Villano #1: Marlon (dibujo recibido)

- ✅ Aspecto: profesor zombi con lentes, pelo negro rizado, camisa celeste y pantalón rojo. Lleva una **regla de madera rota**.
- ✅ Cuadros: 4 de caminar (con la regla), 1 de golpe y 1 de aturdido. Original en `arte/marlon_original.png`.
- ✅ Es **grande** (casi el doble de alto que los jugadores) y más lento que un zombi.
- 💡 Ya está en el tercer piso, cerca de la puerta B-301. Por ahora solo patrulla y hace daño al tocarlo; no se le puede vencer hasta tener el combate.
- ❓ Pendiente: cuántos golpes aguanta, sus ataques (el 4.º cuadro lo muestra apuntando con la regla), qué dice.

### Personajes jugables (decidido)

- ✅ Se quedan los dibujos **anteriores** de Camilo y Mariana (caminar de lado). Quietos **siempre de lado**; la pose de frente ya no se usa. La de espalda solo sirve en escaleras verticales.
- 📁 Los dibujos "versión 2" (7 cuadros con daño y corazón) quedaron guardados en `arte/personajes_v2/` por si se quieren usar más adelante.

### Marlon, versión 2 (de lado, decidido)

- ✅ Reemplaza al Marlon anterior. 7 cuadros: quieto con la regla, 4 de caminar, **ataque con la regla** y **golpe** (con sangre). Original en `arte/marlon_v2_original.png`; el anterior quedó en `arte/antiguos/marlon_v1.png`.
- ✅ Se dibuja en píxeles exactos (cada píxel de tu dibujo es un píxel del juego) y se amplía x2, así que es más grande que Camilo y Mariana.
- ✅ Cuando Marlon golpea a alguien muestra el cuadro de ataque medio segundo.
- ❓ Sigue pendiente: cuántos golpes aguanta, qué ataques tiene y qué dice.

### Zombi, versión 2 (de lado, decidido)

- ✅ Reemplaza al zombi anterior. 7 cuadros: quieto, 4 de caminar, **ataque con los brazos extendidos** y **golpe** (con sangre). Original en `arte/zombi_v2_original.png`; el anterior quedó en `arte/antiguos/zombi_v1.png`.
- ✅ Píxeles exactos, ampliado x1.5 (unos 54 px: apenas más alto que Camilo y Mariana por el cono).
- ✅ Todos los zombis muestran el cuadro de ataque medio segundo cuando golpean a alguien.

### Más zombis (decidido)

- ✅ Ahora hay **3 tipos de zombi**, todos con los mismos 7 cuadros: el del cono, la chica de pelo castaño y el del balde en la cabeza. Originales en `arte/zombi_chica_original.png` y `arte/zombi_balde_original.png`.
- ✅ En el Nivel 1: el del cono (planta baja izquierda), la chica (planta baja, bajo las escaleras) y el del balde (segundo piso).
- 💡 El cuadro 6 de estos dos trae un signo de "mareado" sobre la cabeza; se muestra al golpearlos.

### Combate básico (hecho)

- ✅ **Barra de vida por jugador** (arriba a la derecha). Un zombi le quita 1/5 de la barra y Marlon 3/10. Cuando se vacía la barra de uno, el equipo **pierde una de las 3 vidas** y el nivel reinicia; sin vidas, todo vuelve a empezar.
- ✅ **Puño** con tus dibujos de ataque (`arte/camilo_ataques_original.png`, `arte/mariana_ataques_original.png`: puño, espada y pistola). Camilo golpea con **Shift**, Mariana con **F** (provisional, en un solo teclado).
- ✅ **Zombis: 4 golpes**, con barra de vida sobre ellos, empujón y el cuadro de "herido". Marlon tiene 15 de vida pero los puños no le hacen nada todavía (se necesitan armas).
- 🔜 Espada (3 de daño) y pistola ya tienen dibujo; se activan con la maleta.
- 📝 **Online**: cada jugador usará las **flechas** en SU computador. Por ahora, para probar, están los dos en el mismo teclado.
- 📝 Fondo del nivel: dibujarlo por tramos (misma altura de pisos, solapando los bordes) da más resolución.
- 📝 Final del nivel: serpentinas pequeñas, salto de celebración y pantalla en blanco.

### Fondo del juego (decidido)

- ❌ Convertir el fondo a pixel art **no se ve bien**: el fondo se queda en su estilo ilustrado (como el edificio actual). Se probó con la habitación inferior izquierda (`arte/habitacion_inferior_izquierda_original.png`).
- 📝 Los tramos del mapa se dibujan en ese mismo estilo; la vista mostrará una habitación del tamaño de esa imagen. Pendiente: forma de los tramos (ancha 1493×640 o 16:9).

### Soto (decidido) — dibujo en `arte/soto_original.png`

- ✅ **Soto está en el tercer piso**, en el balcón izquierdo, **con la maleta de las armas**. No empieza con los jugadores.
- ✅ Al empezar, Camilo y Mariana reciben un **mensaje de texto de Soto**: está en el tercer piso. Por eso saben que tienen que subir.
- ✅ Cuando llegan, Soto les da la maleta y les explica que hay que **vencer a Marlon y quitarle la tarjeta** para abrir la reja.
- 🎨 Sus cuadros: quieto, caminar, herido (con marcas rojas) y saludo con pulgar y brillitos.
- ❓ Pendiente: qué hace Soto después de darles la maleta (¿se queda?, ¿lo vuelven a ver?).

## Mapa nuevo del Nivel 1 (hecho con los 9 tramos)

- Los tramos 16 a 24 (`arte/tramos/`) se unieron en una sola imagen: `arte/mapa_nivel1_completo.png` (4200 x 1960). El juego usa una copia a la mitad (`public/assets/niveles/mapa1.png`, 2100 x 980) dibujada a escala 0.5, así que **4 px de la imagen = 1 px del mundo**.
- Orden: planta baja = A-102 | pasillo de la basura | reja A-114 + escaleras del fondo; segundo piso = sala verde | escaleras en U | B-201; tercer piso = balcón de la maleta (A-302) | ventanas | pasillo de B-301.
- Pisos (altura de los pies, sobre la imagen): planta baja 1770, segundo 1052, descansillo 672 (ya casi a la altura del balcón), balcón de la maleta 645, pasillo de B-301 553.
- Escaleras del centro: 2.º piso → descansillo → 3.er piso (↑ abajo de cada tramo, ↓ arriba). Del descansillo se cruza SALTANDO al balcón de la maleta (casi parejos).
- Escaleras del fondo de la planta baja (nuevas, a la derecha): suben hasta un pilar; ahí se cruza al 2.º piso pulsando ↑ (y se vuelve pulsando ↓ en el 2.º piso, cerca de x=3700). **Pendiente de confirmar con Mariana** cómo quiere que lleguen al 2.º piso.
- La reja se mueve sola (sube) y detrás queda un pasillo oscuro provisional.
- Los fondos viejos pasaron a `arte/antiguos/`.

## Zombis que atacan (versión 1)
- Los personajes miden ahora x2 (antes x1.75) y los zombis x1.75.
- Cada zombi patrulla su zona, pero si ve a un jugador **en su mismo piso a menos de 190 px** (media pantalla) lo persigue (62 px/s; los jugadores corren a 120). No se sale de su piso.
- Hay 11 enemigos al empezar (10 zombis + Marlon) y 4 **oleadas** que aparecen al cruzar una línea (2 en la planta baja, 2 en el segundo piso), con fundido, y salen directo a atacar.
- Pendiente: zombis que salen de puertas, alarma al tomar la maleta, ajustar la dificultad probando a mano.

## Soto y la maleta (versión 1)
- Soto ya está en el juego (`soto.png`, 7 cuadros de 24x47 sacados de `arte/soto_original.png`; versión en píxeles exactos en `arte/soto_nativo.png`). Espera en el balcón de la maleta (3.er piso, izquierda).
- Al empezar el nivel: **mensaje de texto de Soto** (escena importante: el juego se pausa, se avanza con Enter o Espacio). No se repite al reintentar tras perder una vida.
- Al llegar hasta él: **charla** (Soto, Mariana, Camilo), recibe cada uno una **espada** (3 de daño; el HUD muestra el arma), Soto hace el pulgar arriba y **suena la alarma**: destellos rojos y salen 3 zombis en el segundo piso, y 2 más unos segundos después.
- Marlon solo recibe daño con la espada (los puños no le hacen nada).
- Diálogos escritos por mí como borrador: Mariana puede cambiarlos (constantes `DIALOGO_MENSAJE` y `DIALOGO_SOTO` en `src/main.js`).
- Pendiente: la pistola con munición, pistas cortas (burbujas) sin pausa, Soto herido cuando llegan, Marlon (cómo habla), la tarjeta.
- Actualización: el mensaje inicial de Soto ahora se ve como un **celular** en medio de la pantalla (chat con globos que aparecen uno por uno con Enter). La charla con Soto en el balcón sigue con la caja de texto de abajo.
- Actualización 2: el celular ahora usa TU dibujo del Nokia rosa (`arte/telefono_nokia_original.png`, recortado en `public/assets/ui/telefono.png`). La pantallita muestra la hora, señal, "De: Soto", el contador 1/3 y cada mensaje se escribe letra por letra. El primer mensaje es "¡Holaaaaaa!".

## Marlon y la tarjeta (versión 1)
- Marlon (15 de vida) solo recibe daño con la espada: 5 espadazos. Al caer **suelta la tarjeta de acceso** (una tarjetita que brilla); se recoge tocándola.
- Ya no hay "puerta dorada" que abre la reja. Ahora: con la tarjeta, bajar a la planta baja, pararse junto al **lector** (a la derecha de la reja) y pulsar ↑: la tarjeta vuela al lector, el LED se pone verde y la reja sube.
- Arriba a la izquierda hay un texto de **Objetivo** que cambia en cada paso (subir con Soto → vencer a Marlon → recoger la tarjeta → bajar y usar la tarjeta → cruzar la reja).
- Pendiente: cómo habla Marlon (escena/burbuja), la celebración con serpentinas y pantalla blanca al cruzar, la pistola con munición.

## Modos para probar solo/a (se agregan a la dirección del juego)
- `http://localhost:5173/?solo` → juega solo Camilo (flechas), sin Mariana.
- `http://localhost:5173/?prueba` → lo mismo + teclas de ayuda: **1** inicio, **2** junto a la reja, **3** segundo piso izquierda, **4** pie de las escaleras, **5** balcón de Soto, **6** pasillo de B-301; **G** espada; **K** tarjeta; **V** no recibir daño (inmortal).
- Los textos del celular de Soto ahora son HTML sobre el juego (nítidos, no pixelados).

## Final del nivel: el beso (versión 1)
- Cuando los dos están en el pasillo de la reja, **caminan solos el uno hacia el otro** (si estaban lejos) y se dan un beso con los 5 cuadros de `arte/beso_original.png` (procesados en `public/assets/personajes/beso.png`, 5 cuadros de 46x59), con corazones y **serpentinas chiquitas**; después la pantalla se vuelve **blanca** y sale "¡Nivel 1 superado!". En modo `?prueba` la tecla **7** abre la reja y lleva a los jugadores al pasillo para ver el final.
- El texto del celular de Soto se dibuja ahora en un canvas con un pixelado MUY leve (constante `RES = 2` en `crearCelular`).
- El lector de tarjeta ahora queda DETRÁS de los personajes.

## Cambios que Mariana va a hacer en el mapa (pendientes de recibir)
- La subida al balcón de Soto será una **escalera de incendios / escalera vertical de palo** pegada a la pared del fondo izquierda; Soto la baja luego, y las escaleras actuales van solo hacia Marlon.
- Quizá quitar las barandas negras de los pisos de arriba y dejarlas solo en las escaleras.
- Un fondo nuevo para lo que hay DETRÁS de la reja cuando sube.

## Mapa nuevo de 12 tramos (21 de diciembre) — YA IMPLEMENTADO
- Mariana mandó 12 tramos nuevos (3 filas de 4): planta baja (`tramo_29..32`), segundo piso (`tramo_33..36`) y tercer piso (`tramo_37..40`). Se unieron en un solo mapa de **6020 x 2490 px** (`arte/mapa_nivel1_completo.png`; el del juego, `public/assets/niveles/mapa1.png`, está a la mitad: 3010 x 1245). El mapa anterior quedó en `arte/antiguos/mapa_nivel1_completo_v1.png`.
- Para que encajaran hubo que **ajustar tamaños**: el tramo 34 (las escaleras del segundo al tercer piso) venía ~15 % más chico que el 33, y la fila del tercer piso venía ~13 % más angosta que la del segundo (se estiró a lo ancho para que la escalera de palo y la escalera grande coincidieran a la vez). Se cortó la franja negra de arriba de la planta baja y el techo de la planta baja es ahora la losa del segundo piso (se perdieron las lámparas del techo de abajo).
- **Escaleras nuevas**: la de la planta baja al segundo piso ahora está a la DERECHA y a la vista (ya no hay pilar con ↑/↓ ni flechitas); la del segundo al tercer piso está en el CENTRO y llega al pasillo de B-301. Ya no hay descansillo ni salto al balcón.
- **Escalera de palo** (a la izquierda, pegada a la pared): sube del segundo piso al balcón de Soto (se trepa con ↑ y se baja con ↓). El piso del balcón tiene un HUECO justo ahí (`ESCALERA_MANO` en `src/main.js`).
- **Reja**: ahora el mapa trae ya dibujado lo que hay detrás (patio verde, cartel ICESI, máquina) y la reja es una capa aparte con SOLO los barrotes (`public/assets/niveles/reja2.png`), que sube y deja ver ese fondo. El fondo se obtuvo borrando los barrotes por computador; el cartel ICESI de atrás se rehízo con el del tramo 29.
- Alturas donde pisan los pies (en px de la imagen): planta baja 2325, segundo piso 1642, balcón de Soto 800, tercer piso derecho 733. Zombis, oleadas, alarma, Marlon, Soto, lector y teclas de `?prueba` se recolocaron para este mapa.
- Pendiente / a revisar jugando: que Soto BAJE por la escalera después de hablar (por ahora se queda en el balcón); el lector de tarjeta se dibuja en el pilar a la derecha de la reja; pisos y escaleras son invisibles: con `?debug` en la dirección se ven las líneas (verde = pisos, rojo = escaleras, azul = paredes); algunos empalmes entre tramos se notan un poco (copias dobles muy leves).
- Cómo probar: ver arriba "Modos para probar". Ejemplo: `http://localhost:5173/?prueba` (y `&debug` para ver las líneas).

## Mapa guiado por el mapa general (23 de diciembre)

- La forma del edificio sale de `arte/mapa_general_mariana.webp`; los 12 tramos aportan el detalle encima.
- El juego ahora se dibuja al triple de resolución (se ve lo mismo del mundo, pero más nítido).
- El lector de tarjeta está a la **izquierda** de la reja y la pasa solo: basta acercarse con la tarjeta.
- El mensaje de Soto está partido en 4 mensajes cortos para que quepa en el celular.

## Noticiero de introducción y cambios de juego (23 de diciembre)

- Antes del Nivel 1 hay un noticiero (`src/noticiero.js`): presentador, mapa del brote, París, Egipto, Nueva York, Río, Cali/Icesi y "señal perdida". Enter pasa, Esc salta. En `?prueba` se omite (usar `?prueba&noticiero` para verlo).
- Saltar sobre un zombi ya no lo mata: le quita 0.5 de sus 4 de salud.
- Del tercer piso (Marlon) se baja caminando hacia la escalera.
- Se quitó la baranda doble de la escalera que sube de la planta baja al segundo piso.

- Antes del mensaje de Soto hay una escena de Camilo y Mariana (rayos de fondo y acercamiento a quien habla). La respuesta de Mariana está en `DIALOGO_INICIO` en `src/main.js`.

## Mapa en alta resolución (23 de diciembre)

- El mapa sale de `arte/tramos_hd/tramo_01..12.webp` (generados a partir de `arte/pedazos/`, 4 columnas x 3 filas).
- La reja se rearmó como una capa aparte (`reja2.png`) para que pueda subir.

## Nivel 2: las alcantarillas (cambio de idea)

- El recorrido en línea recta por el campus se cambió por alcantarillas retro de varios pisos (`src/nivel2.js` y `src/alcantarilla-arte.js`).
- Se entra por una tapa en el campus, se cruzan 3 pisos bajando, y se sale junto al carro en el F.
- Enemigos: zombis, zombis radiactivos (verdes, el doble de vida) y ratas. Peligro: charcos radiactivos.
- Para probarlo: `?prueba&nivel=2` (teclas 1-7 saltan por el recorrido).
- La bajada tiene una reja que se levanta al acercarse; hay bichos de adorno en las paredes y una charla en burbujas en el primer piso.
- Jefa del fondo: una rata gigante (45 de vida, solo la daña la espada). La salida no funciona hasta vencerla.
- Escena final (`src/final-nivel2.js`): salen junto a la camioneta, abren la puerta de atrás y sacan la maleta. Falta el fondo definitivo.

## Nivel 3: la carretera (idea de Mariana, aún sin programar)

- Empieza dentro del carro: Camilo y Mariana hablan (¿y ahora qué hacemos?, ¿a dónde vamos?).
- Vista en primera persona: Mariana maneja y Camilo va al lado.
- Se ve la carretera, los andenes, los edificios y otros carros.
- Ciudad en apocalipsis: edificios con fuego y zombis al fondo; obstáculos en la vía.
- Quien maneja atropella zombis; a los muy grandes les dispara el copiloto con la ametralladora.
- Todo el nivel pasa en la carretera.

### Avance del Nivel 3
- Hecho: charla dentro del carro, carretera en perspectiva, zombis y obstáculos, botones (1 granada, 2 pito, 3 luces), A/D para girar.
- Hecho: efectos de sonido en todo el juego (`src/sonidos.js`, sin archivos de audio; M silencia).
- Falta: zombis grandes y la ametralladora de Camilo; a dónde van y cómo termina el nivel.
- Destino: el apartamento de Camilo (ropa, comida y municiones).
- El camino va por tramos (lista `TRAMOS` en `src/nivel3.js`); Mariana dará los lugares reales.
- Nivel 3 jugable: se elige quién maneja y quién dispara al inicio; zombis gigantes (caen con una ráfaga de 15 balas, ocupan 2 carriles); puente, parques, UAO (ladrillo y rejas negras), semáforos; final entrando al condominio (edificio blanco).

## Nivel 4: el ascensor (hecho)
Pasillo de paredes blancas en la Torre 1, se suben al ascensor, hablan y se besan mientras sube del piso 1 al 7.

## Nivel 5: la abuela zombi (hecho)
Pasillo del piso 7 con balcón. Se ve todo el pasillo de una. Poderes: patadas de cerca, mango rotador (dispara balas y luego queda mareada), apagón (se busca con linterna) y rosario (escudo por delante; si reza se cura). Armas: Desert Eagle (7 balas, recarga lenta). Al final Camilo sale del apartamento con una maleta (municiones y ropa), hablan y se van en tirolesa por la ventana, sobre el parque y la carretera, hasta KFC.

## Adentro del KFC (hecho)
Van a las pantallas de autoservicio. Camilo: "¿Lo de siempre?" Mariana: "Obvio, amore." Camilo: "Mi mamita invita." Piden, caminan a la izquierda y se sientan en una mesa.
Comiendo en la mesa hablan del apocalipsis y del carro dañado; Camilo trae más gaseosa y pregunta por Soto. Termina en "Continuará...".

## Nivel 6: rescatar a Soto (idea aprobada, sin programar)
Al final del KFC a Camilo le llega un celular con una selfie de Soto, con zombis atrás: "Holaaaaaaaa chicos, necesito ayuda." (hecho)
Después del mensaje, el celular muestra un mapa con la ubicación de Soto (centro comercial). La Teacher NO va en este nivel; el jefe está por decidir.

## El final del juego (idea de Mariana, 24 de diciembre; sin programar)
Ya no se hacen los niveles 6 a 9 de la tabla. El final es:
1. Llegar donde Soto de una manera diferente (falta decidir cómo).
2. Soto cuenta que es un príncipe millonario encubierto y tiene una casa segura para ellos y sus familias; hay que llegar a un helicóptero.
3. Nivel del helicóptero.
4. Mansión en las montañas: llega la familia y esperan un año en cuarentena a que salga la cura.
5. Epílogo: el presentador del noticiero dice que pasaron dos años de lo ocurrido en ICESI, que hay cura y quién lo causó (¿los de Química?). Se aleja la cámara del televisor: Mariana y Camilo en el sofá, se besan y sale un corazón.
Decidido: llegan donde Soto en un bus del MIO ("nuestro propio Mercedes azul"); Camilo conduce. La charla en KFC ya está hecha.

## Nivel 6: el MIO (parte 1 hecha)
Bus de 3 vagones (dibujos de Mariana). Entran por atrás, avanzan peleando y pasan por detrás de los acordeones. Falta: el conductor zombi, sacarlo, Camilo al volante y la animación desde el cielo hasta Soto. Falta también un detalle que lo haga más interesante y los zombis nuevos que va a dibujar.

## Zombis de Mariana (versión buena, 24 dic)
Hojas de 7 cuadros. La pelirroja, el cajero, el repartidor, el abuelo, el calvo, el de cabeza de triángulo y la de blusa rosada salen en los niveles 1, 2, el carro, la tirolesa y el MIO. Solo en el MIO: la arquera (flechas, se esquivan saltando) y el conductor (al frente, un poco más de vida que los demás; lo sacan y Camilo toma el volante).

## Viaje del MIO (hecho)
Camilo se sienta al volante y se ve desde el cielo cómo el bus recorre la ciudad hasta la casa de Soto (animación, `?nivel=viaje`). Sigue: el diálogo con Soto.

## Llegada donde Soto (hecho)
Se bajan del MIO por la puerta de adelante y caminan hasta Soto, que espera con su moto (`?nivel=llegada`). Sigue: el diálogo con Soto.

## La mansión de Soto (hecho)
Entran detrás de Soto, cruzan el vestíbulo (piscina con fuente, dos escaleras, candelabro), suben a la sala (con la pintura sobre la chimenea) (`?nivel=mansion`). Soto cuenta quién es y lo del helicóptero.

En la sala conversan y, cuando Soto va a contar su secreto, se va la luz. Vuelve con el generador y Soto revela que es el príncipe de Moscovia, multimillonario y encubierto; necesita llegar a un helicóptero al otro lado de la ciudad porque su moto se dañó y sus guardaespaldas ahora son zombies (hecho). Sigue: el camino al helicóptero.

## El río (hecho)
Bajan las escaleras y salen al muelle. Por el agua no hay zombies (no saben nadar), pero hay pirañas carnívoras voladoras. Soto rema en el centro y Camilo y Mariana disparan con el mouse (las pirañas grandes aguantan 2 disparos), hasta el final de la corriente (`?nivel=rio`). Sigue: el helicóptero.

## La torre y el helicóptero (hecho)
Dejan la barca en la playa, caminan por el muelle hasta un edificio de 20 pisos, suben en ascensor (sin zombies) mientras conversan, y en la terraza toman el helicóptero, que vuela hacia las montañas ya de día (`?nivel=torre`). Sigue: el refugio y la familia.

## El final (hecho)
Llegan a la mansión de las montañas (con Toby, Chester y Pancracio), conversan, dos años después el noticiero anuncia la cura, y terminan en el sofá: beso, corazón y FINAL (`?nivel=final`). Falta: las fotos de Toby y Chester.

