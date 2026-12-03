# Registro de cambios

Cada versión lista sus cambios agrupados por tipo:

- **Feature:** algo nuevo.
- **Change:** algo que ya existía y ahora funciona distinto.
- **Fix:** un error corregido.

Se muestran las últimas 15 versiones; las anteriores están en el historial de git.

## v2.62 — 2026-12-03

* Change
  - **Tobi, la habilidad de Dante, crece con él:** cada una de las tres ondas pega el doble de su golpe normal, con la fuerza, el arma y el nivel del arma, y sigue ignorando la armadura. Antes eran 10 fijos aunque subieras de nivel. En el nivel 1 cada onda pega 16; en el nivel 20, con los puntos en fuerza, unos 80 con puños y 120 con espada.

## v2.61 — 2026-12-03

* Fix
  - **En el celular, el recuadro de la mochila quedaba afuera del panel de vida y energía.** En pantalla táctil los botones de hierbas y mochila ya no muestran las letras R y F, que son del teclado, y la línea es un poco más compacta en horizontal. Si igual no entra (muchas monedas o un objeto con número largo), el panel se estira para que todo quede adentro, también en compu.

## v2.60 — 2026-12-03

* Change
  - **Energía con un rayito:** la barra muestra ϟ en vez de la palabra «Energía», también en el celular horizontal. Cuando te quedás sin aliento dice ϟ y los segundos que faltan.
  - **Nombres de los vecinos en blanco con contorno negro**, dibujados arriba de todo: ya no los tapa el personaje y se leen sobre la nieve o el empedrado.
  - El estado de tormenta dice solo «Tormenta» (o «Tormenta de nieve»), sin «cuidado con los rayos».
  - **Botones táctiles más grandes:** correr, arma, hierba y objeto pasan a 44 px en pantalla y E a 46 px. Los vacíos se ven un poco más.
  - **Avisos en el celular más angostos y pegados arriba**, debajo del panel del jugador.
  - **Aviso del ranking sin conexión más claro:** «No hay conexión con el ranking. Tu puntaje quedó guardado en este dispositivo y se sube después.» Además, apenas vuelve internet se publica de nuevo.
  - La voz de la intro habla en rioplatense: «¿Querés divertirte un rato? Jugá a mi juego. Creeme: no vas a poder dejar de jugarlo.»
  - «01 — El comienzo», en la pantalla de inicio, tiene fondo propio y se lee aunque quede sobre un techo.
* Fix
  - **En el celular, el clima y el nombre de la mascota tapaban la línea de las monedas.** Ahora van siempre justo debajo del panel del jugador, mida lo que mida.
  - Las hierbas y el objeto vacíos ya no dejan ver el mapa a través de la línea de las monedas.
  - **Inicio en el celular vertical:** el menú se encimaba con el pie de página y en pantallas chicas «Salir del juego» quedaba fuera. Ahora el título es más chico y todo entra.
  - **Elección de personaje:** en el celular vertical, Apariencia y Empezar van en una sola fila, así la barra de abajo tapa menos. En compu con poca altura, la barra ya no tapa el final del detalle del personaje.

## v2.59 — 2026-12-03

* Feature
  - **Faroles nuevos:** doce más en la aldea y doce en el cementerio, al costado de los caminos. De noche alumbran un poco alrededor.
* Change
  - El cuadro de diálogo de las charlas ya no cambia con el tamaño de los menús. La opción se llama «Tamaño de menús y tiendas».
* Fix
  - **De noche, el cementerio y la Cueva del Eco quedan tan oscuros como la aldea.** Antes se veía mucho más y, al cruzar, toda la pantalla cambiaba de luz de golpe. Ahora la luz de cada zona entra y sale de a poco.

## v2.58 — 2026-12-03

* Feature
  - **Tamaño de menús, tiendas y diálogos:** nueva opción en Opciones (normal, chico o muy chico). Achica las ventanas con sus letras y dibujos, los avisos y el cuadro de diálogo.
  - **Avisos a elección:** «Avisos durante el juego» ahora es todos, solo los importantes o ninguno. Antes los importantes salían aunque los desactivaras.
  - **En Navidad y Año Nuevo nieva en vez de llover:** nevada sin charcos ni gotas, y en el reloj dice «Nevada». La tormenta sigue trayendo rayos, pero con nieve.
* Change
  - Los avisos de arriba son más chicos y tapan menos la pantalla.
  - Las bolas de nieve de los vecinos ya no muestran un cartel.
  - La piedra mágica musgosa la suelta un caníbal el 3% de las veces (antes, el 10%).
* Fix
  - Al comprar o vender en una tienda, la lista se queda donde estabas en vez de volver al principio.

## v2.57 — 2026-12-02

* Change
  - **Las tiendas de las fechas especiales cuestan el doble:** Papá Noel, el Conejo de Pascua y la Parca piden el doble de regalos, huevos, dulces y almas por todo lo que cambian. Por ejemplo, el Yeti sale 120 regalos y el Báculo de necromancia, 1600 dulces y 12 almas.
  - Lo que ya cambiaste se queda en tu partida, y lo que tenés juntado no se toca.

## v2.56 — 2026-12-02

* Feature
  - **Fechas especiales:** el juego festeja según la fecha de la compu o del celular. Lo que juntás y lo que cambiás queda en la partida aunque la fecha termine.
  - **Navidad y Año Nuevo (del 1 de diciembre al 15 de enero):** arbolito en la plaza, nieve, luces y coronas en las casas, bastones de caramelo y gorros navideños en los vecinos, que hablan de las fiestas. Algunos te tiran bolas de nieve que no hacen daño. Cuatro chicos corren con estrellitas y cuentan que los fuegos artificiales hacen mal a los animales: no se tiran ni se escuchan.
  - **Regalos:** hasta cinco a la vez por todo el mapa; cuando agarrás uno, aparece otro en otro lado. Papá Noel, en la plaza, los cambia por pan dulce, sidra, garrapiñada, el Cascabel de Rodolfo (amuleto), el Traje de Papá Noel (armadura), el Lanzanieves (arma que frena) y el Yeti (mascota).
  - **Pascuas (marzo):** moáis por todo el mapa («¿Quieres chiclón?»); muy de vez en cuando uno especial, que cambia cada 3 horas del juego, da ◉ 1000 o un huevo. Vecinos con orejas de conejo y canastas, chicos buscando huevos, y huevos escondidos por todo el mapa: se ven de cerca y, cuando agarrás uno, se esconde otro. El Conejo de Pascua los cambia por huevo y conejito de chocolate, rosca, la Pata de conejo (amuleto), las Botas de conejo (armadura), el Martillo de chocolate (arma) y el Conejito (mascota).
  - **Halloween (octubre):** la aldea siniestra (cielo violeta, murciélagos, telarañas, calabazas y esqueletos de cartón parados, sentados y tirados; uno te pide que no lo delates), vecinos disfrazados y chicos de puerta en puerta con «¡Dulce o truco!». Cada enemigo suelta un dulce y los jefes, un alma.
  - **La Parca**, en la plaza («Esto no es un disfraz...»): da encargos de derrotar enemigos a cambio de guita, y cambia dulces y almas por manzana acaramelada, caramelo ácido, poción de calabaza, la Túnica de la Parca (armadura), la Guadaña (arma que cura), el Báculo de necromancia (arma a distancia que cada 5 minutos levanta 3 esqueletos que pelean con vos) y Calabacín (mascota).
  - **La dimensión de Zak** no festeja Navidad ni Pascuas: sus vecinos se acuerdan con nostalgia, y solo un fantasmita rebelde, escondido en la Feria, se anima a un gorro navideño o a unas orejas de conejo. El 25 de diciembre y el 1 de enero te desea felices fiestas. Halloween sí se festeja allá: disfraces, calabazas y «¡Amargo y retruco!», pero sin dulces.
  - **3 medallas nuevas** por el primer cambio en cada tienda. Cada una desbloquea dos trajes: Duende navideño y Mamá Noel, Conejo y Coneja de Pascua, Cabeza de calabaza y Catrina.
  - **La guardería tiene planta alta:** una escalera en el corral libre sube a seis corrales más, donde esperan el Yeti, el Conejito y Calabacín.
  - Las armas de las fechas van en las teclas 6 a 9 y aparecen en la barra solo cuando las tenés. Las armaduras de las fechas se ponen y se sacan en la bolsa.
* Change
  - **Los conjuntos vistosos de la apariencia se desbloquean con medallas** de la partida; la ropa de todos los días sigue libre. Cada par masculino y femenino pide la misma medalla, y los bloqueados muestran cuál. Si ya tenías puesto uno, lo seguís usando.
  - «Familia numerosa» sigue pidiendo los cinco compañeros de siempre: las mascotas de las fechas no hacen falta.
  - Las partidas guardadas siguen cargando: arrancan sin regalos, huevos, dulces ni almas.
* Fix
  - **Láser reloj del Rey Mago:** al final gira menos de la mitad de rápido que antes. Los rayos miden 420 píxeles y se dibujan aunque el mago quede fuera de la pantalla: ya no pegan rayos que no se ven.

## v2.55 — 2026-12-01

* Feature
  - **Encantamientos de armas:** en la mesa mágica, arriba a la derecha de la Biblioteca del Rey Mago (donde están los libros y los duendes), se encantan el arco, la espada, la piedra y la Espada Elemental. Los puños no, y las armaduras tampoco. Hasta dos encantamientos por arma, y nunca el mismo dos veces.
  - **Primer encantamiento:** el arma al nivel máximo (la Espada Elemental no tiene niveles), ◉ 10.000 y la piedra mágica del encantamiento. La dejás en la mesa y la retirás a los 5 minutos.
  - **Segundo encantamiento:** ◉ 15.000, la piedra y una runa de combinación. Tarda 7 minutos.
  - Mientras el arma está en la mesa no la podés usar: en la barra de armas se ve apagada. El tiempo es real, así que corre aunque cierres el juego. Cuando está lista, te avisa.
  - **🔥 Fuego:** cada 3 golpes prende fuego a los enemigos que golpea, 2 s, con daño cada 0,5 s. 35% de soltar una ola de fuego que va lejos hacia adelante y quema todo lo que toca. Pasiva: +15% de fuerza.
  - **❄ Hielo:** cada 3 golpes ralentiza un 50% a los enemigos que golpea, 2 s. 25% de congelarlos 3 s (a los jefes, 1 s). Pasiva: +15% de resistencia y +2 de armadura.
  - **🌿 Naturaleza:** cada 3 golpes te devuelve un poco de vida de los enemigos que golpea. 35% de que les crezcan raíces que los pinchan y envenenan 3 s. Pasiva: +15% de vida máxima.
  - **⚡ Rayo:** cada 5 golpes les cae un rayo a los enemigos que golpea. 25% de soltar una onda eléctrica que daña y empuja lejos a los de alrededor, con más alcance que la Espada Elemental. Pasiva: +15% de velocidad.
  - Las armas que pegan a varios enemigos les aplican el efecto a todos los de ese golpe. Las pasivas cuentan mientras tengas el arma encantada en la mano.
  - **Piedras mágicas:** la apagada sale un 10% de las veces al picar una veta de cristal arcano en el Patio de las Gárgolas. Se prende volcánica (60%) si te pega una bola de fuego del Rey Mago, ártica (60%) si te congela, y relámpago siempre que te cae un rayo. La musgosa la suelta un caníbal el 10% de las veces. Cada una tiene su animación.
  - **Baltasar, el hechicero:** frente a una carpa de la Feria de las Almas. Saca un encantamiento por ◉ 2.500 en 5 minutos, vende la runa de combinación (◉ 4.000) y despierta una piedra apagada: bajás 10 magos y le pagás ◉ 10.000. Sale fuego, hielo o naturaleza, al azar.
  - **10 medallas nuevas:** una por cada piedra que se prende sola (la del rayo es de oro), otra por la que despierta Baltasar, por el primer encantamiento, por un arma con dos, por todas las armas encantadas, por todas con dos y por sacar un encantamiento.
  - La bolsa muestra las piedras, las runas y qué tiene encantado cada arma.
* Change
  - Las partidas guardadas siguen cargando: arrancan sin piedras ni encantamientos.

## v2.54 — 2026-12-01

* Fix
  - En la intro, la palabra «JUGAR» queda centrada dentro del botón violeta de la compu.

## v2.53 — 2026-12-01

* Feature
  - En la intro, al tocar «Jugar» la voz misteriosa se ríe de forma malévola antes de que salga el portal.
* Change
  - Los diálogos de la intro ya no avanzan solos: esperan a que toques E, Espacio, Enter o la pantalla.

## v2.52 — 2026-11-30
* Feature
    - **Escena de llegada:** cada partida nueva empieza en tu pieza, jugando a la compu. La pantalla se apaga y una voz desconocida te invita a su juego; tocás «Jugar», un portal violeta sale de la pantalla y te chupa.
    - **Caés en la plaza de Palihue City** y Don Ramón te muestra las zonas de la dimensión inicial: la aldea, Los Yuyos, el Bosque profundo, la Cueva del Eco, la Cueva Profunda, Las Entrañas y el Altar del gobernante. La cámara va a cada una, con su luz y sus enemigos.
    - Tu personaje aparece con la apariencia que elegiste.
    - Se adelanta con E, Espacio, Enter o tocando la pantalla, y se saltea con Esc o el botón «Saltear». Se apaga en Opciones: «Escena de llegada en las partidas nuevas».
* Change
    - Los consejos del principio salen cuando termina la escena de llegada.

## v2.51 — 2026-11-30
* Change
    - **El registro de cambios muestra solo las últimas 15 versiones.** Las anteriores siguen en el historial de git.

## v2.50 — 2026-11-30
* Fix
    - **Celular en vertical:** los botones de los menús (Personaje, Bolsa, Diario, Pausa y Pantalla completa) tapaban el objeto elegido del panel de vida. Ahora van en columna, a la derecha, debajo del lugar. La barra del jefe y los avisos se corrieron para no quedar debajo de esa columna.
    - **El compañero ya no se te encima:** te sigue un poco más separado (el gólem, que es más ancho, un poco más todavía).
    - **Elegir personaje en el celular:** «Tu nombre en el ranking» quedaba encima de las estadísticas.
* Change
    - En la pausa, si queda un botón solo en el último renglón, ocupa el ancho entero.

## v2.49 — 2026-11-30
* Change
    - **Los conjuntos ahora tienen el estilo del juego:** se dibujan píxel por píxel con el mismo cuerpo, contorno y paleta que los personajes, en vez de usar las imágenes achicadas.
    - **Caminan, atacan y ruedan con animación**, igual que los personajes. Las túnicas y las polleras se mecen al caminar; las capas, las alas y las bufandas flamean.
    - El puño y las herramientas usan los colores de la manga y el guante del conjunto.
    - Las cabezas de la ropa femenina tienen la cara fina, con ojos grandes, como la de Mer.
    - **Casi todo se puede separar:** quedan tres enterizos (los dos Espectros y el Hechicero encapuchado); los otros 45 conjuntos se combinan por cabeza y ropa.
    - Las partidas guardadas con la v2.48 conservan la apariencia elegida.

## v2.48 — 2026-11-30
* Feature
    - **Apariencia:** al elegir el personaje, «✂ Apariencia» cambia cómo se ve sin tocar sus estadísticas ni su habilidad. También se cambia desde la pausa, y queda en la partida al guardarla.
    - **48 conjuntos de ropa**, 24 masculinos y 24 femeninos, para cualquier personaje: caballeros, magos, ninjas, médicos de la peste, armaduras del abismo, paladines, espectros y más.
    - **Cabeza y ropa por separado:** la cabeza de un conjunto con la ropa de otro, o con la cabeza o la ropa original del personaje.
    - **Diez conjuntos enterizos** que no se separan, porque la capucha, el humo o el pelo largo pasan de la cabeza a la ropa.
    - La vista previa muestra al personaje de frente, de costado y de espaldas, y se puede filtrar por ropa masculina o femenina.
* Change
    - El retrato del HUD, de la pausa y de la ficha muestran la apariencia elegida.
    - Con un conjunto puesto no se dibuja la armadura de El Taller; sigue protegiendo igual.
    - Las partidas de antes no tienen apariencia: se ven como siempre.
