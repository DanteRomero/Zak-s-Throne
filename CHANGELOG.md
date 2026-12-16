# Registro de cambios

Cada versión lista sus cambios agrupados por tipo:

- **Feature:** algo nuevo.
- **Change:** algo que ya existía y ahora funciona distinto.
- **Fix:** un error corregido.

Se muestran las últimas 15 versiones; las anteriores están en el historial de git.

## v2.73 — 2026-12-16
* Feature
    - **La tierra de los dioses:** el portal celeste del altar ya se cruza. Del otro lado hay islas que flotan entre las nubes, con cascadas, jardines y una aldea de casitas de techo azul alrededor de una fuente de cristal. Al llegar la primera vez hay una escena corta. Un portal abajo de todo te devuelve al templo.
    - **Ángeles para charlar:** los de la aldea te preguntan de buena fe qué hacés ahí, qué buscás o si necesitás ayuda. Otros trabajan (dan de comer a los caballos alados, riegan, cepillan chansines, tocan el arpa…), y los guardianes, más grandes y con lanza, te reconocen: «Ah… vos sos el que Mera estaba esperando».
    - **Animales fantásticos:** caballos alados, ciervos de cristal, fenicitos, chansines (curiosos: a veces te siguen) y Licons. Se los puede acariciar.
    - **La puerta de los dioses:** arriba de todo, detrás de la gran puerta dorada. Todavía no se abre.
    - **El puesto de Aurelio:** nubes deliciosas (◉ 1500) y plumas de fénix (◉ 8000).
    - **Los Licons pican:** si les tirás un golpe cerca, te tiran un rayo (te saca un poquito de vida y no activa ninguna piedra mágica) y se van volando 5 minutos.
    - **Compañero nuevo, el Chansín:** el marrón del prado se domestica con 10 nubes deliciosas. Da cabezazos con armas de cuerpo a cuerpo y tira cortes de ala con armas de distancia. Cada 30 s, si estás herido, baila 3 s y te cura el 15% de la vida. Al nivel 5 aprende «Ventarrón».
    - **Compañero nuevo, el Licon:** el naranja del risco se domestica con una piedra mágica relámpago y una pluma de fénix. Tira relámpagos con armas de distancia y pega con las garras con armas de cuerpo a cuerpo. Al nivel 5 aprende «Tormenta».
    - **Montar al Licon:** con la tecla M o el botón 🐉 (aparece si salís con él) vas un 45% más rápido y seguís usando tus armas; él no ataca mientras lo montás. Si te bajás o te noquean, esperás 90 s para volver a subir.
    - **Dos corrales nuevos en la planta alta de La guardería:** un prado con nubecitas para el Chansín y un risco con percha para el Licon.
* Change
    - **La historia:** el último paso ahora es cruzar el portal celeste; después queda en «Continuará…» frente a la puerta de los dioses.
    - **README:** tabla con el daño de cada compañero, de menor a mayor.

## v2.72 — 2026-12-12
* Change
    - **Los efectos por suerte de los encantamientos salen menos:** la ola de Fuego y las raíces de Naturaleza pasan del 35% al 10%; el congelamiento de Hielo y la onda eléctrica de Rayo, del 25% al 5%. Los efectos fijos, cada 3 o 5 golpes, siguen igual.

## v2.71 — 2026-12-12
* Change
    - **Arco de Centauro y Tridente del Tritón:** el espíritu del Centauro y la ola con pirañas ahora salen el 5% de las veces (antes, 10%). La Cabeza de Medusa sigue igual.
    - **Frenesí del Centauro:** mientras dura, recibe un 35% menos de daño de todo lo que le pegue.
* Fix
    - **El Tritón y el Centauro ya pueden tirar pegados a una pared o a una columna:** la burbuja y la flecha chocaban apenas salían y desaparecían. Las columnas que están lejos del jefe te siguen tapando.

## v2.70 — 2026-12-12
* Feature
    - **La historia sigue después de Zak:** tres capítulos nuevos. Don Ramón (tiene un **!** arriba) te cuenta que él también lo enfrentó, quiénes son los tres dioses y de dónde salió Zak, y te da un mapa y una gema dorada.
    - **Una puerta escondida en Las Entrañas:** la gema brilla más cuanto más te acercás. Justo debajo del Gólem la mina tiembla y se abre.
    - **El templo sagrado:** una zona nueva llena de luz, agua, cascadas y columnas, con una entrada y tres salas amplias. Las de los costados están cerradas y se abren con las reliquias que sueltan los jefes, que no se gastan.
    - **Tres jefes nuevos: el Tritón, Medusa y el Centauro,** cada uno con sus ataques, sus diálogos la primera vez y su lugar en el bestiario. Vuelven a los 60 minutos.
    - **Tres armas nuevas,** una de cada jefe: Arco de Centauro (Z), Tridente del Tritón (X) y Cabeza de Medusa (V). No se encantan ni se mejoran en El Taller.
    - **El portal a La tierra de los dioses:** se abre en el altar circular del templo. Es celeste y todavía no se puede cruzar.
* Change
    - La escena final después de vencer a Zak ahora te manda a hablar con Don Ramón.
* Fix
    - **El contragolpe usa el daño del arma que tenés en la mano:** antes siempre pegaba con el de los puños.

## v2.69 — 2026-12-08
* Change
    - **Los faroles iluminan de verdad:** de noche abren un círculo de luz cálida que deja ver el piso, los vecinos y las casas que tienen alrededor, con un borde tramado en pixel art y un leve temblor de llama. Antes solo se veía un destello encima de la oscuridad.
    - También iluminan dentro de la Cueva del Eco.

## v2.68 — 2026-12-08
* Fix
    - **Los regalos de Navidad y los huevos de Pascua ya no aparecen fuera del mapa:** algunos caían arriba del muro del cementerio, donde no se llega. Ahora solo aparecen adentro de las zonas donde se camina, lejos de los bordes.

## v2.67 — 2026-12-07
* Feature
    - **Borrar un mundo compartido:** el creador tiene «Borrar el mundo» en la pantalla del mundo. Pide confirmar y lo borra para todos: los personajes y el progreso de sus jugadores, los regalos sin abrir y su ranking. El código deja de andar. Las partidas de Solo no se tocan.
    - Los que estén jugando en ese mundo vuelven al inicio con un aviso.
* Change
    - Si te sacan de un mundo mientras jugás en él, también volvés al inicio con un aviso.
    - **Supabase:** para borrar mundos hay que correr una vez el SQL de [docs/WORLDS.md](docs/WORLDS.md#4-borrar-mundos-v267). Mientras tanto, el botón avisa que falta prepararlo.

## v2.66 — 2026-12-07
* Fix
    - **Ya no quedás trabado al empezar en Navidad:** Mica, una de los chicos de las estrellitas, aparecía justo en el punto donde arranca la partida (también en los mundos compartidos) y no te dejaba moverte. Los cuatro chicos ahora arrancan y pasean lejos de ese lugar.
    - Si alguna vez quedás encimado con un vecino, podés caminar para salir.

## v2.65 — 2026-12-04
* Feature
    - **Mundos compartidos:** el inicio ahora tiene **Solo** (las tres ranuras de siempre) y **Mundo compartido**. Cada cuenta puede estar en hasta 3 mundos de hasta 8 jugadores. Se crean con un código de 6 letras para pasarles a los amigos, y quedan guardados.
    - **Cada uno con lo suyo:** en cada mundo empezás con un personaje nuevo y tu progreso se guarda solo en la nube de tu cuenta.
    - **Se ven en las zonas seguras** (la aldea, la guardería, el Santuario y la Feria), con su nombre en celeste. En las zonas peligrosas cada uno pelea con sus propios enemigos.
    - **Chat del mundo** (botón 💬) y **gestos** que aparecen arriba del personaje.
    - **Regalos:** guita, cosas de la bolsa y materiales, desde Pausa → Jugadores. Llegan aunque el otro esté desconectado.
    - **Pescar juntos:** con alguien del mundo pescando cerca, pican más rápido.
    - **Ranking de cada mundo**, solo con sus jugadores. Los personajes de los mundos no van al ranking de amigos.
    - El creador puede cambiarle el nombre al mundo y sacar a alguien.
* Change
    - **Juego nuevo** y **Cargar juego** ahora están adentro de **Solo**. Las partidas guardadas siguen igual.
    - La política de privacidad cuenta qué se guarda de los mundos compartidos.

## v2.64 — 2026-12-04
* Feature
    - **Historia principal en seis capítulos:** El comienzo, Los que mandan, Bajo tierra, El guardián del altar, La dimensión de Zak y El trono. Cada uno cuenta por qué vas a donde vas y te marca el próximo paso.
    - **El recuadro del diario en la pantalla** dice el capítulo en el que estás y lo que tenés que hacer ahora.
    - **La historia en el diario (J):** una tarjeta arriba con el capítulo actual. Al tocarla se ven los capítulos terminados, los pasos del actual y los que faltan, ocultos como «???».
    - **Final (por ahora):** la primera vez que cruzás el portal de Zak, caés en la aldea y descubrís que no volviste a casa. Zak se ríe: «¿Creíste que ibas a volver? Esta es tu nueva dimensión. ¡Disfrutala!». Después, la historia queda en «Continuará…» y se sigue jugando como siempre.
* Change
    - Las partidas guardadas arrancan en el capítulo que les toca según lo que ya hicieron. Quien ya había vencido a Zak ve el final la próxima vez que cruce su portal.

## v2.63 — 2026-12-03
* Change
    - **Onda eléctrica (encantamiento de Rayo):** empuja el doble de lejos (120 en vez de 55), y al final de la onda los enemigos quedan quietos 0,8 s.
    - Ahora también empuja y deja quietos a los jefes. Zak sentado en el trono queda aturdido sin moverse del trono, y un jefe con escudo o en un momento invulnerable no se mueve.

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
