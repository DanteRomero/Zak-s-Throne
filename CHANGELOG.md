# Registro de cambios

Cada versión lista sus cambios agrupados por tipo:

- **Feature:** algo nuevo.
- **Change:** algo que ya existía y ahora funciona distinto.
- **Fix:** un error corregido.

Se muestran las últimas 15 versiones; las anteriores están en el historial de git.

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

## v2.47 — 2026-11-30
* Change
    - **La política de privacidad muestra el mail de contacto** (`contactEmail` en `src/config.js`) para pedir el borrado de datos.
    - docs/CLOUD.md trae las plantillas en castellano de los mails de Supabase: confirmar la cuenta y cambiar la contraseña.

## v2.46 — 2026-11-30
* Change
    - **«Boludo» ya se puede usar como apodo:** salió de la lista del filtro, en el juego y en la regla de Supabase (docs/RANKING.md).

## v2.45 — 2026-11-30
* Feature
    - **Borrar la cuenta:** en **Cuenta y nube**, «Borrar mi cuenta» borra la cuenta, sus partidas en la nube y esas partidas del ranking. Las ranuras del dispositivo quedan. Hay que crear la función `delete_account` en Supabase (docs/CLOUD.md).
    - **Política de privacidad** en `privacidad.html`: qué se guarda, dónde y cómo borrarlo. Se enlaza desde **Cuenta y nube**. Muestra el mail de contacto que pongas en `contactEmail` de `src/config.js`.
    - **Filtro de apodos:** el juego no acepta apodos ofensivos, aunque estén disfrazados con números, puntos o letras estiradas. Los que ya estaban en el ranking se muestran como «Jugador». Supabase puede aplicar la misma regla (docs/RANKING.md).
    - **Seguí donde estabas:** en el celular, al minimizar el juego se guarda una copia de emergencia, aparte de las ranuras. Si el sistema cierra el juego, al abrirlo te ofrece seguir.
    - **Sin conexión:** un service worker guarda los archivos del juego, así arranca aunque no haya internet. Con internet, siempre carga la versión más nueva.
    - **Botón «atrás» de Android** en la app instalada: cierra la ventana abierta o pone pausa, en vez de cerrar el juego. En el menú avisa, y el segundo «atrás» sale.
    - **Supabase despierto:** una tarea de GitHub lee el ranking los lunes y jueves para que el proyecto gratuito no se pause por falta de uso.
* Change
    - Al minimizar el juego se corta el sonido, y vuelve al regresar.
    - docs/CLOUD.md explica cómo mandar los mails de la cuenta con un servidor propio (SMTP) gratuito.

## v2.44 — 2026-11-25
* Change
    - **El corral de Monin es un pedacito de selva:** piso de césped y más plantas: cañas de bambú, enredadera en la pared, helechos, flores, hongos y una piedra con musgo, además de la palmera, la liana, el tronco y las bananas.
    - **La alfombra redonda de La guardería** ya no dice «Bienvenidos».

## v2.43 — 2026-11-25
* Feature
    - **Manada de caníbales:** cuantos más hay juntos, más fuerte pegan. Uno solo pega su daño base; cada otro caníbal vivo a menos de 150 píxeles le suma un 25% (dos juntos, ×1,25; tres, ×1,5), hasta el doble. Arriba de la cabeza se ve cuánto.
* Change
    - **Caníbales más resistentes:** un 50% más de vida que un chorro (150 de base y +2,25 por nivel, antes 100 y +1,5) y un poco de armadura.
* Fix
    - **El corral de Monin en La guardería** decía «Libre» y no tenía nada. Ahora tiene su nombre en el cartel y su decoración: una palmera en maceta, una liana para colgarse, un tronco y un racimo de bananas.

## v2.42 — 2026-11-25
* Change
    - **Bosque profundo más grande:** ahora mide 1520 × 720 píxeles, 2,4 veces más que antes. Tiene más caminos, cinco campamentos de caníbales (antes, tres), cinco monos (antes, tres), más árboles con mono y más frutales: seis bananeros, tres mangos y tres cocoteros.
    - **Monin está al fondo del bosque:** en el rincón de arriba a la izquierda, lo más lejos de la entrada.
    - Si guardaste la partida adentro del bosque de antes, al cargarla aparecés en la entrada del nuevo.

## v2.41 — 2026-11-25
* Feature
    - **Bosque profundo:** una zona nueva de la dimensión normal, cerrada, llena de árboles y de un verde oscuro. Se entra por un sendero en el borde este de Los Yuyos, al final del camino de abajo.
    - **Monos:** viven en algunos árboles del bosque y no se les puede pegar. Si pasás al lado, avisan (un «!» y un círculo rojo donde estás) y te saltan encima: si no te movés a tiempo o no rodás, te sacan el 8% de la vida. Después huyen a otro árbol.
    - **Caníbales:** andan de a 2 o 3, con la vida de un chorro y más daño. Apuntan la lanza medio segundo y la clavan a media distancia. Con menos del 15% de vida, un 35% de las veces salen corriendo. Si uno te noquea, un 10% de las veces te roba una cosa que llevás encima (un arma menos los puños, la armadura, un amuleto puesto o una sola unidad de un consumible), nunca al compañero, y el aviso de la derrota dice qué se llevó. Venciendo a todo ese grupo lo recuperás.
    - **Frutas:** 🍌 banana (cura el 15% y llena la energía), 🥭 mango (cura el 20% y +15% de daño 20 s) y 🥥 coco (cura el 20% y +3 de armadura 30 s). Se juntan con E de los árboles del bosque, que vuelven a dar a los 2 minutos. El Almacén vende bananas a ◉ 30.
    - **Monin, el mono:** un compañero nuevo, en el Bosque profundo. Se domestica con 10 bananas y después 2 vendas. Pega más que el perro y menos que la serpiente. Cada 20 s, si peleás herido, te da de comer una fruta de tu bolsa, con su efecto. Al nivel 5 aprende **Distracción**: durante 4 s los enemigos comunes de alrededor van a pegarle a él (los esquiva saltando) y no a vos.
    - **Medalla «Mono con banana»** por domesticar a Monin, y una página del bestiario para el caníbal.
* Change
    - **«Familia numerosa»** ahora pide tener a todos los compañeros. Quien ya la tenía no la pierde.
    - **La guardería:** Monin usa uno de los dos corrales que estaban libres.

## v2.40 — 2026-11-23
* Feature
    - **Tamaño de la interfaz:** en Opciones y controles podés achicar o agrandar los recuadros de la pantalla de juego: la vida, la ubicación, los botones de arriba, el diario, los estados y la barra del jefe. Hay cuatro tamaños: muy chica, chica, normal (la de siempre) y grande. Así en el celular queda más pantalla libre para jugar.
    - **Zoom de la cámara:** en la misma pantalla podés alejar la cámara para ver más mundo alrededor: cerca (la vista de siempre), lejos (un 30% más) y muy lejos (un 60% más). Las dos opciones se guardan y funcionan también en la computadora.
* Change
    - **Interiores más chicos que la vista:** si la cámara muestra más que el lugar donde estás (la guardería o el trono con la cámara alejada, o el celular en vertical), el lugar queda centrado y lo de afuera se tapa, en vez de verse lo que hay del otro lado de la pared.

## v2.39 — 2026-11-18
* Feature
    - **Medallas del contragolpe:** «Devolución» (plata) por hacer 100 contragolpes y «Te la devuelvo» (oro) por hacerle 10 contragolpes a Zak en una misma pelea. La partida guarda cuántos contragolpes hiciste; las de antes arrancan en 0.

## v2.38 — 2026-11-18
* Change
    - **La armadura sirve contra Zak:** antes sus golpes la ignoraban y siempre se llevaban el 52% de tu vida. Ahora cada punto de armadura baja 1,6 ese porcentaje: con la de diamante se lleva el 37,6% y con la de piedra elemental, el 31,2%, así que aguantás tres golpes y caés con el cuarto. El vino de la abuela también cuenta. Los bumeranes y el Terremoto morado bajan en la misma proporción. El rayo de la Tormenta de agonía sigue matando de un toque.
