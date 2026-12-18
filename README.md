# Zak's Throne — Crónicas de los Aromos

Una aventura de acción y exploración en pixel art, vista desde arriba. Elegí a uno de siete amigos, preparate en la aldea y salí a explorar la cueva y los Yuyos.

Versión actual: **v2.84**. Los cambios de las últimas 15 versiones están en [CHANGELOG.md](CHANGELOG.md); los anteriores, en el historial de git.

## Jugar

1. Hacé doble clic en `Jugar.bat`, o abrí `index.html` con Chrome o Microsoft Edge.
2. Elegí **Solo** y después **Juego nuevo**, seleccioná un personaje y empezá la aventura. Para jugar con amigos, elegí **Mundo compartido** (ver [Mundos compartidos](#mundos-compartidos)).
3. El arco está en la aldea. Buscá el brillo y acercate para recogerlo.

El juego funciona directamente desde sus archivos: no requiere servidor, instalación, conexión, cuenta ni dependencias. Conservá la carpeta `src` junto a `index.html`.

En **Solo**, **Juego nuevo** empieza una partida independiente sin borrar las tres ranuras. **Cargar juego** solo permite elegir ranuras con una partida válida. **Salir** detiene el juego; si el navegador no permite cerrar una pestaña abierta manualmente, podés cerrarla con su botón habitual.

## Controles

| Acción | Control |
| --- | --- |
| Moverse | WASD o flechas |
| Correr | Mantener Shift mientras te movés |
| Atacar | Espacio o clic en el mundo |
| Rodar y esquivar | Ctrl o clic derecho (hacia donde te movés; quieto, hacia donde mirás) |
| Habilidad activa | Q |
| Recoger / usar el pozo / comprar / hablar con el herrero / bajar y subir / dejar ofrendas en el altar | E |
| Talar o picar | E cerca del árbol o la veta, y quedarse quieto |
| Usar hierba de la bolsa | R |
| Usar el objeto elegido / cambiar de objeto | F / G |
| Bolsa y amuletos | B |
| Pescar (con la caña) | E al lado de una laguna; E otra vez cuando pica |
| Cambiar arma | 1 a 9 (de la 6 a la 9, las de las fechas especiales); Z, X y V, las de los jefes del templo; también sus botones |
| Ficha y mejoras | C |
| Diario de viaje | J |
| Montar o bajarte del Licon (si salís con él) | M; también el botón 🐉 |
| Medallas | L |
| Bestiario | K |
| Pausa y guardado | Esc |
| Sonido | Botón musical de la esquina superior |

La dirección de movimiento orienta al personaje; el ratón permite dirigir ataques a un punto del mundo.

### En el celular

- **Joystick analógico:** apoyá el pulgar en cualquier parte de la mitad izquierda y arrastrá. Inclinarlo poco camina más despacio.
- **Analógico de ataque:** mantené ⚔ y arrastralo para apuntar; al soltarlo se hace el ataque. Mientras apuntás se ve el indicador: con arco y piedra, una línea con el recorrido del tiro hasta donde va a pegar; con puños, el área recta del golpe; con espadas, su abanico. Podés caminar para un lado y atacar para el otro. Sin arrastrar, apunta solo al enemigo más cercano. Volver al centro antes de soltar cancela el golpe.
- **Botones para el pulgar derecho:** ⟲ rueda, ✦ usa la habilidad, E se ilumina cuando hay algo para usar cerca, ❦ usa una hierba, 🎒 usa el objeto elegido de la bolsa, » activa o desactiva la carrera y el botón de arma rota entre las conseguidas. Si salís con el Licon aparece 🐉 para montarlo o bajarte.
- **Arriba:** ficha, bolsa y amuletos (🎒), diario, pausa y ⛶ para pantalla completa, que también intenta fijar la orientación horizontal.
- El teléfono vibra al recibir daño (se desactiva junto con la sacudida de pantalla). Se juega en horizontal o en vertical, aunque en horizontal se ve más mundo. Los botones de la interfaz también permiten acceder a habilidades, armas, ficha, bolsa, diario y pausa.
- **Interfaz y cámara a tu gusto:** en Opciones, «Tamaño de la interfaz» achica o agranda los recuadros de la vida, la ubicación, los botones de arriba, el diario y la barra del jefe (muy chica, chica, normal o grande), y «Zoom de la cámara» aleja la vista para ver más mundo alrededor (cerca, lejos o muy lejos). «Tamaño de menús y tiendas» achica las ventanas, sus letras y dibujos, y los avisos (normal, chico o muy chico). El cuadro de diálogo de las charlas queda siempre igual. Sirven también en la computadora.
- **Avisos:** los carteles que aparecen arriba durante el juego son chicos y se pueden elegir en Opciones, «Avisos durante el juego»: todos, solo los importantes (los rojos, como un rayo o un jefe) o ninguno.

El juego se adapta al tamaño de pantalla; en teléfonos conviene usar orientación horizontal. Los indicadores combinan texto, iconos y color. Las opciones permiten ajustar sonido, efectos visuales y la sacudida de pantalla.

## Mundos compartidos

El inicio tiene dos modos: **Solo**, con las tres ranuras de siempre, y **Mundo compartido**, para jugar con amigos. Un mundo compartido es como un servidor entre amigos; hace falta una cuenta (**Cuenta y nube**).

- **Crear o entrar:** cada cuenta puede estar en **hasta 3 mundos**, y cada mundo tiene **hasta 8 jugadores**. Quien crea un mundo recibe un **código de 6 letras** para pasarles a sus amigos, que entran con **Entrar con un código**. El mundo queda guardado: cualquiera de sus jugadores entra cuando quiere, sin que haga falta el que lo creó.
- **Cada uno con lo suyo:** en cada mundo empezás con un **personaje nuevo**, y no se trae nada de Solo. Tu progreso se guarda **solo**, en la nube de tu cuenta, cada minuto, al volver al inicio y al minimizar el juego. Si se corta internet, queda en el dispositivo y sube la próxima vez que entres.
- **Dónde se ven:** solo en las **zonas seguras** (la aldea, la guardería, el Santuario y la Feria de las Almas), con su nombre en celeste. En las zonas peligrosas cada uno pelea con **sus propios enemigos**: no ves a los demás ni ellos a los tuyos.
- **Chat y gestos:** el botón 💬 abre el **chat del mundo**, que leen todos los conectados del mundo estén donde estén (las malas palabras se tapan con ***). Los **gestos** (saludar, jaja, dale, gracias, ¿pescamos?) aparecen arriba de tu personaje en las zonas seguras.
- **Pescar juntos:** si alguien de tu mundo está pescando cerca tuyo, a los dos les pica **más rápido**.
- **Regalos:** desde **Pausa → Jugadores**, estando en una zona segura, le podés mandar a otro guita, cosas de la bolsa y materiales. Le llega aunque esté peleando o desconectado.
- **Ranking del mundo:** cada mundo tiene su ranking, solo con sus jugadores (nivel, enemigos, jefes, récord contra Zak y medallas). Los personajes de los mundos **no** van al ranking de amigos.
- **El creador** puede cambiarle el nombre al mundo y sacar a alguien: el que sale pierde su personaje de ese mundo y no puede volver a entrar. También puede **borrar el mundo para todos** (con los personajes y el progreso de todos sus jugadores; el código deja de andar): los que estén jugando ahí vuelven al inicio con un aviso. Para eso hay que correr una vez el SQL de [docs/WORLDS.md](docs/WORLDS.md#4-borrar-mundos-v267). Cualquiera puede cambiar su apodo en el mundo o **salir** (se borra su personaje de ese mundo). Si sale el creador, el mundo queda a cargo del que entró primero después.

Hay que preparar Supabase una vez: [docs/WORLDS.md](docs/WORLDS.md).

## Ranking de amigos

Desde el menú principal o la pausa, **Ranking de amigos** muestra nivel, enemigos derrotados y jefes vencidos de cada partida, con pestañas para ordenar por cada uno. La pestaña **Récord Zak** muestra a quienes vencieron a Zak, del más rápido al más lento: cuenta el tiempo de la pelea, desde que termina su presentación hasta vaciarle la última vida, y guarda el mejor de cada partida. **Revancha Zak** hace lo mismo con la revancha contra Zak furioso, **Medallas** ordena por la cantidad de medallas y **Desafío** muestra quién cumplió el desafío de la semana, del primero al último. El apodo se elige al seleccionar el personaje y es de esa partida: empezar otra con otro apodo no le cambia el nombre a las demás. Se cambia desde la pausa, en **Nombre en el ranking**. Los apodos ofensivos no se aceptan: el juego los rechaza y, si alguno ya estaba en el ranking, lo muestra como «Jugador».

Sin configuración, el ranking muestra las partidas de cada dispositivo. Para compartirlo entre todos los dispositivos, seguí [docs/RANKING.md](docs/RANKING.md): se conecta un proyecto gratuito de Supabase pegando dos valores en `src/config.js`.

## Guardar y recuperar partidas

Hay **tres ranuras de guardado manual** accesibles desde la pausa. Con una cuenta (**Cuenta y nube**, en el menú o la pausa), se sincronizan solas entre tus dispositivos; prepararlo lleva unos minutos ([docs/CLOUD.md](docs/CLOUD.md)). Cada una muestra el personaje y el progreso de esa partida. Al comenzar una aventura nueva las ranuras existentes quedan intactas. Desde **Cuenta y nube** también se puede **borrar la cuenta**, con sus partidas en la nube y en el ranking. Qué datos se guardan y cómo borrarlos está en la [política de privacidad](privacidad.html).

En el celular, si minimizás el juego y el sistema lo cierra, al volver a abrirlo te ofrece **seguir donde estabas**. Esa copia no ocupa ninguna ranura: guardá la partida para no perderla. Una vez abierto, el juego anda sin conexión (el ranking y la nube esperan a que vuelva).

Los guardados se conservan en el almacenamiento local del navegador usado para jugar. Sin cuenta, para trasladarlos a otro navegador o equipo, usá **Exportar** y **Importar**: se descarga o carga un archivo JSON de respaldo. Conservá una copia antes de borrar los datos del navegador.

## El mundo

- **Palihue City:** zona completamente segura, con casas, árboles, flores, vecinos y animales que caminan y tienen colisión (ver **Vecinos y animales**). Los enemigos no pueden entrar. El pozo del medio de la plaza, adentro de una gran fuente con techo de tejas, chorros y macetas, permite recuperar vida, y el puesto de **El Almacén** vende provisiones. Acá se encuentra el arco.
- **Cueva:** zona oscura habitada por chorros y perros callejeros. La piedra se encuentra en su interior. En el fondo noroeste, sentado en su trono junto a la bajada, **El Capo del Eco** no deja pasar a nadie.
- **Yuyos:** pastos altos, serpientes y ratas. Acá se encuentra la espada y Paco recibe su bonificación de Campesino. En el rincón noreste anida **La Yarará Madre**. La valla del límite con la aldea llega hasta arriba de todo: al nido se llega por el camino de los yuyos.
- **Cueva Profunda (Nvl 2):** se baja por la escalera del fondo noroeste de la Cueva del Eco; **hace falta una antorcha y haber vencido al Capo**. Está a oscuras: ves lo que alumbra la antorcha. Hay murciélagos, arañas, hierro y oro, y **no crecen hierbas medicinales**. En su extremo sureste baja otra escalera, custodiada por **El Chupasangre**.
- **Las Entrañas (Nvl 3):** pocos gusanos de tierra, enterrados hasta que te acercás, las únicas vetas de diamante y **El Gólem Minero**.
- **El templo sagrado:** debajo de Las Entrañas, detrás de una puerta de piedra escondida (ver **El templo sagrado**). Está lleno de luz y de agua cristalina. Tiene la entrada y tres salas amplias: la de las aguas en el medio, la de las estatuas a la derecha y la del altar circular a la izquierda.
- **Altar del gobernante:** un cementerio al oeste de la aldea; se entra por el portón al final de la calle principal. Lo pueblan esqueletos con escudo y esqueletos arqueros. **Cerbero** custodia el altar de ofrendas.
- **Dimensión de Zak:** el portal del altar lleva acá. Para volver, el **portal verde** del Santuario (dice «A CASA») te deja en la plaza de Palihue City; también se sale venciendo o perdiendo contra Zak. Las ofrendas se gastan una sola vez: **el portal queda prendido para siempre** y lo podés volver a cruzar, salvo mientras **Cerbero** esté vivo (se ve rojo y no deja pasar). Tiene cinco partes, con el mismo estilo oscuro y violeta del trono:
  - **Santuario** (zona segura): el portal verde de salida y una gran fuente de agua violeta, con un cristal que flota arriba, que, como el pozo de la aldea, devuelve la vida y la energía y apaga las quemaduras, y además te llena botellas de **agua bendita** hasta tener 2. Ahí vaga **Ánima**, un alma que tiene un pedido.
  - **Pueblo Mágico** (al norte): carpas, fogatas, magos y armaduras vivientes. **Pisar una fogata quema**: 2 de vida por segundo durante 5 s, ignorando la armadura (rodar no te salva). Con **agua bendita** (E cerca) la apagás durante 45 s; si un mago anda cerca, la vuelve a prender cuatro veces más rápido. Las **carpas** se revisan con E (cada una, cada 5 minutos): guita, agua bendita, vendas, petardos, cristal arcano, un elixir… o un **mimic** (15%). Al fondo, el **Rey Mago** custodia la **puerta del trono**, que se abre con su **Llave del trono** (se gasta al usarla).
  - **Feria de las Almas** (zona segura, al este del Santuario): vecinos de la dimensión, una mesa de truco eterna y el **Mercader del Vacío**.
  - **Biblioteca del Rey Mago** (al norte de la Feria): estantes sueltos, atriles, **libros voladores** y **duendes ilusionistas**.
  - **Patio de las Gárgolas** (al norte de la Biblioteca, y con un paso al Pueblo Mágico): **gárgolas** que parecen estatuas, **sombras de Zak** y las únicas vetas de **cristal arcano**.
  - **Runas en el piso** (Pueblo Mágico, Biblioteca y Patio): se prenden 2 s de cada 6. Pisar una **prendida** explota y te saca el 15% de la vida (rodando la esquivás). Pisar una **apagada** te da **+15% de daño durante 8 s**. Después de pisarla, cada runa descansa 12 s.
- **Trono de Zak:** sala gótica de ladrillo negro, siempre de noche pero bien visible. Se llega solo por la puerta del Pueblo Mágico. No hay enemigos: solo **Zak** y su trono.
- **Bosque profundo:** se entra por el **sendero del borde este de Los Yuyos**, al final del camino de abajo (hay un cartel y un arco de ramas). Es un monte grande y cerrado (1520 × 720 píxeles), lleno de árboles y de un verde oscuro: de día y de noche se ve bien solo cerca tuyo, y también le llega el clima. Adentro hay:
  - **Monos** en algunos árboles. No se les puede pegar. Si pasás al lado de su árbol, avisan (un **!** arriba del mono y un círculo rojo donde estás) y medio segundo después te saltan encima: si seguís ahí, te sacan el **8% de la vida** (como mínimo 6). Moverte a tiempo o rodar lo esquiva. Después huyen a otro árbol y descansan 7 s.
  - **Caníbales** con lanza, en **cinco campamentos** con su fogata (grupos de 2 y de 3). Ver **Enemigos**.
  - **Árboles frutales:** bananeros, mangos y cocoteros. Con **E** juntás 2 bananas, 1 mango o 1 coco; el árbol vuelve a dar a los **2 minutos**.
  - **Un mono para domesticar**, al **fondo** del bosque: lo más lejos de la entrada, en el rincón de arriba a la izquierda. Ver **Compañeros**.

Las bajadas custodiadas no se abren mientras su jefe esté vivo; si reaparece mientras estás abajo, subir siempre se puede. Los enemigos vuelven a aparecer después de **35 segundos**; el Capo y la Yarará, después de **3 minutos**; el Chupasangre, de 4; el Gólem, de 5; Cerbero, de 10; y los tres jefes del templo sagrado, de 60.

Al quedar noqueado volvés a la aldea. Si te vence un chorro aparece «Uhh... este gil me sacó guita»… y es literal: un chorro o el Capo se llevan el **30%** de tus monedas. Cualquier otra derrota cuesta el **10%**. Si Zak te ejecuta, perdés toda la guita, los materiales y las ofrendas (ver [El Trono de Zak](#el-trono-de-zak)).

### Vecinos y animales

En Palihue City viven 17 vecinos, cada uno con su ropa, y 14 animales: 3 caballos, 5 gallinas, 3 gatos y 3 perros. Acercate y apretá **E** (en el celular, el botón **E**) para hablar o hacer una mimada; cada uno va diciendo sus frases por turno. Con **E**, **Espacio**, **Enter** o tocando la pantalla seguís la charla. Mientras dura, el mundo se queda quieto y el reloj no corre.

- **El Gaucho:** toma mate sentado en un tronco, al costado de la calle que va a Los Yuyos, con Malacara, su caballo.
- **Caballos:** Zaino y Moro pastan en el corral que está al sur de esa calle. Tiene una entrada del lado del camino.
- **Gallinas:** dan vueltas al lado de El Almacén y de La Querencia. Si jugás con Pepe, te tratan distinto.
- **Los que más ayudan:** Clara, Beto, Tito, Mirta y Sor Inés tiran consejos que sirven de verdad.

### Día, tarde y noche

El día completo dura **24 minutos reales** (cada hora del juego es un minuto) y el reloj de la pantalla indica en qué parte estás:

- **Día:** de 07:00 a 14:00.
- **Tarde:** de 14:00 a 19:00, con una luz dorada que crece hasta el atardecer.
- **Noche:** de 19:00 a 07:00. Es oscura de verdad: se ve bien alrededor tuyo, y más allá alumbran los faroles y las ventanas de las casas. Adentro de La guardería no se nota. El cementerio y la Cueva del Eco quedan tan oscuros como la aldea, y al cruzar de una zona a otra la luz cambia de a poco. Faroles al costado de los caminos alumbran la aldea y el cementerio.

**Luna roja:** cada noche hay un **5%** de que salga, y dura hasta que amanece. Durante esa noche, todos los enemigos, jefes incluidos (también los de la dimensión de Zak), tienen los **ojos rojos brillantes**, **50%** más de vida y de fuerza, **2** más de armadura y se mueven un **25%** más rápido (los comunes también atacan más seguido). A cambio dan **el doble de experiencia y de monedas**.

En la **dimensión de Zak** siempre es de noche. La luna roja no se ve allá, pero **llega igual**: con luna roja afuera, el portal del altar sigue violeta pero con un **contorno rojo oscuro y rayos rojos** que salen de él, la dimensión se tiñe de rojo y sus enemigos y jefes (el Rey Mago y Zak incluidos) se ponen más fuertes, con los ojos rojos. El reloj sigue corriendo afuera, así que al volver puede ser otra hora.

## Combate

- **Rodar (Ctrl o clic derecho):** una voltereta rápida hacia donde te movés (quieto, hacia donde mirás) que gasta 20% de energía. Mientras dura (0,3 s) ningún golpe ni proyectil te hace daño; el veneno que ya tenés sigue actuando. Rodar también te saca de encima una rata prendida. No se puede rodar agotado.
- **Contragolpe:** si un enemigo te pega mientras rodás, además de esquivarlo le devolvés un golpe al instante que hace **2,5 veces** el daño de tu arma (el escudo de los esqueletos no lo para). A los enemigos comunes también los empuja; a los jefes, no. Tu personaje brilla dorado. Hay dos medallas: **Devolución** (100 contragolpes) y **Te la devuelvo** (10 contragolpes a Zak en una misma pelea). Sale **una vez por rodada** y solo contra el que te atacó, si está al alcance de tu arma (más un poco): contra flechas o bolas de fuego que vienen de lejos, solo esquivás. Lo que no viene de un enemigo (rayos, runas, fuego) no se contragolpea.
- **Combos:** cada golpe que conecta suma al combo si no dejás pasar mucho tiempo. El **cuarto golpe seguido es crítico** e inflige ×1,75. El HUD muestra el combo y avisa con ✦ cuando el próximo golpe es crítico.
- Los golpes producen chispas, la cámara se sacude con críticos y daño fuerte, y la pantalla destella al recibir daño.

### Clima: lluvia, tormenta y niebla

El clima cubre **toda la superficie a la vez**: la aldea, Los Yuyos y el cementerio. Las cuevas y la dimensión de Zak quedan bajo techo. Cada tanto cambia, y el reloj del HUD dice qué hay. La tormenta y la niebla, que complican, salen menos que la lluvia.

- **🌧 Lluvia:** se oscurece el cielo y caen gotas. Los peces pican **más rápido**. Mientras dura se forman **charcos**, que salpican cuando los pisás, y el pasto brilla mojado. Cuando para, todo se seca en unos segundos.
- **⛈ Tormenta eléctrica:** llueve más fuerte y caen **rayos**. Antes de cada uno aparece en el piso una **marca amarilla que titila**: salí de ahí o rodá. Si te pega, te saca **un tercio de la vida**, sin importar la armadura, y te deja **paralizado 2,5 s**. En la aldea (zona segura) los rayos caen lejos y no lastiman. **En Los Yuyos**, además, donde cae un rayo se **prende fuego el pasto** durante unos segundos: si lo pisás, te quemás.
- **❄ En Navidad y Año Nuevo no llueve: nieva.** En vez de lluvia hay nevada (sin charcos), y la tormenta trae rayos igual, pero con nieve.
- **🌫 Niebla:** solo se ve cerca tuyo; más allá, todo es blanco grisáceo. **En el cementerio**, de vez en cuando un **esqueleto sale de la tierra pegado a vos**, con un susto en la pantalla. No hay más de tres a la vez.

## Guita, hierbas y El Almacén

Los enemigos sueltan monedas al caer: ratas 1–2, perros 2–4, serpientes 2–5, chorros 5–9 y jefes 40–60, más un extra según su nivel. Se recogen solas al pasar cerca y desaparecen a los 30 segundos.

Las hierbas medicinales ahora van a una **bolsa de 5**. R usa una: cura **25 de vida o el 20% de la vida máxima**, lo que sea mayor, y quita el veneno. Si la bolsa está llena y estás herido, la hierba se come en el momento. Las hierbas del campo vuelven a crecer a los **90 segundos**.

Cada objetivo del diario también da guita, una sola vez. Se reclama en el diario (J), y el botón del diario muestra ◉ cuando hay algo para cobrar. Si cumpliste objetivos antes de que existieran las recompensas, igual las podés reclamar.

| Objetivo | Guita |
| --- | ---: |
| Arco, Cueva del Eco, piedras, Los Yuyos | 5 cada uno |
| Espada, primera compra en El Almacén | 10 cada uno |
| Primera herramienta del herrero | 15 |
| Bestiario (los cuatro enemigos de la superficie) | 20 |
| Nivel 5 | 25 |
| Llegar a la Cueva Profunda | 30 |
| Derrotar al Capo o a la Yarará | 40 cada uno |
| Llegar a Las Entrañas | 50 |
| Derrotar al Chupasangre | 60 |
| Dejar las cinco ofrendas en el altar | 60 |
| Derrotar al Rey Mago | 150 |
| Derrotar al Gólem Minero | 80 |
| Forjar la Espada Elemental | 100 |
| Derrotar a Cerbero | 100 |
| Vencer a Zak | 300 |

El puesto de El Almacén está al oeste de la plaza (E para comprar):

| Artículo | Precio | Efecto |
| --- | ---: | --- |
| Hierba medicinal | 10 | Una hierba para la bolsa |
| Mate cebado | 6 | Energía al máximo y +10% de movimiento durante 30 s |
| Afilar y tensar | 30, 60, 90… | +10% de daño con todas las armas, hasta 5 veces |
| Clase con Beto | 60, 100, 140… | +1 punto de mejora |

El Almacén también **compra las ofrendas** de los jefes, una por vez:

| Ofrenda | La suelta | Te pagan |
| --- | --- | ---: |
| 🦷 Colmillo Tóxico | La Yarará Madre | 500 |
| 💍 Anillo de la mafia | El Capo del Eco | 1000 |
| 🩸 Garra Sangrienta | El Chupasangre | 1000 |
| 🔮 Piedra Elemental | El Gólem Minero | 2000 |
| 👁 Ojo del alma | Cerbero | 2000 |
| 🌀 Esfera mágica | El Rey Mago | 3000 |

La Esfera mágica no va al altar: es un trofeo que solo sirve para vender. El Rey Mago también suelta siempre una **🗝 Llave del trono**.

## Ficha, bolsa y diario

- **Ficha (C):** tiene dos páginas. En **Tu personaje** está su retrato en un recuadro, el nivel y la experiencia, las estadísticas con los puntos para mejorar, cómo peleás ahora (vida, poder de golpe, armadura, velocidad…) y su habilidad, ventaja y desventaja. En **Tu compañero** está el retrato del que elijas, su nivel, sus números (daño por golpe, cada cuánto pega y saca su especial, cuánto le duran los efectos), su especial, su habilidad del nivel 5 y un campo para **cambiarle el nombre**. Los que todavía no tenés se ven como silueta, con la pista de cómo se consiguen.
- **Bolsa (B):** todo lo que llevás encima menos la guita: objetos para usar, amuletos, armas con su nivel, armadura y herramientas, hierbas, materiales y **reliquias** (llaves del trono y ofrendas de los jefes).
- **Diario (J):** arriba, tus enemigos y jefes vencidos y tu récord contra Zak. Debajo, la **historia**: el capítulo en el que estás y lo que tenés que hacer ahora (tocala para ver todos los capítulos). Después, tres bloques: **Medallero**, **Bestiario** y **Misiones** (los pedidos de los vecinos, en curso y cumplidos; el bloque avisa cuando hay alguno listo para entregar). Abajo, el desafío semanal y los objetivos del diario, con su guita para reclamar.

## Bolsa, consumibles y amuletos

Los consumibles van a la **bolsa** (B, o 🎒): hasta **10 de cada uno**. **F** usa el objeto elegido y **G** cambia cuál; en el celular, el botón 🎒 de la derecha usa el elegido. Desde la bolsa también podés usarlos o elegirlos.

| Objeto | Dónde | Precio | Efecto |
| --- | --- | ---: | --- |
| 💧 Agua bendita | El Almacén, la fuente del Santuario y las carpas | 15 | Apaga la quemadura y te hace inmune al fuego 10 s. También apaga fogatas |
| 🩹 Vendas | El Almacén y las carpas | 12 | Cortan el desangrado y curan 10 de vida |
| 🧉 Mate con yuyos | El Gaucho | 20 | Energía al máximo y cura el 40% de tu vida de a poco, en 10 s |
| 🌭 Choripán | El Almacén | 25 | +20% de fuerza durante 45 s |
| 🍷 Vino de la abuela | El Almacén | 20 | +3 de armadura, pero −10% de movimiento, durante 40 s |
| 🍌 Banana | Bananeros del Bosque profundo y El Almacén | 30 | Cura el 15% de tu vida y te llena la energía |
| 🥭 Mango | Mangos del Bosque profundo | — | Cura el 20% de tu vida y +15% de daño durante 20 s |
| 🥥 Coco | Cocoteros del Bosque profundo | — | Cura el 20% de tu vida y +3 de armadura durante 30 s (se suma al vino de la abuela) |
| 🧨 Petardo | El herrero (2 de carbón + 15) y las carpas | — | Se tira hacia adelante y a los 0,7 s explota: aturde 1,5 s a los enemigos cercanos (a los jefes, no) y les saca un poco de vida |
| 📜 Pergamino de regreso | El Almacén | 80 | Te lleva a la plaza. No anda en la dimensión de Zak |
| ⚗ Elixir del vacío | El Mercader del Vacío y las carpas | 150 | Vida y energía al máximo, y te saca todos los males |

**Amuletos.** Se ponen y se sacan desde la bolsa. Empezás con **un engarce**; el Mercader del Vacío vende el segundo.

| Amuleto | Efecto | Cómo se consigue |
| --- | --- | --- |
| 🏅 Medallita de la Virgen | Si pasás 5 s sin recibir daño, recuperás 1 de vida por segundo | El pedido de Sor Inés |
| 🐴 Herradura de Zaino | +8% de movimiento | Mimar a los caballos de la aldea 10 veces |
| 🐍 Diente de la Yarará | Inmune al veneno | El herrero: 3 Colmillos Tóxicos, 5 de oro y ◉ 100 |
| 💰 Anillo del Capo | +25% de monedas de los enemigos | El Mercader del Vacío: 2 Anillos de la mafia, 6 cristales arcanos y ◉ 300 |
| 🧿 Ojo de Cerbero | Ves en la oscuridad de las cuevas profundas y podés bajar sin antorcha | El Mercader del Vacío: 1 Ojo del alma, 8 cristales arcanos y ◉ 500 |
| 🎲 Dado cargado | Todo lo que es cuestión de suerte pasa un 10% más seguido, lo bueno y lo malo | Don Anselmo, el vendedor ambulante: ◉ 4000 |

**🎲 Dado cargado.** Suma **10 puntos** a cada probabilidad del juego, sea buena o mala: lo que salía el 5% de las veces pasa a salir el 15%. Toca la luna roja, el dorado, los huevos de la Yarará y los escombros del Gólem, los bocados de la serpiente, el vendedor ambulante, la lluvia, la tormenta y la niebla, los rayos que caen justo donde estás, los mimics, las carpas vacías y los premios raros de las carpas, la revancha del truco, los bloqueos de los enemigos, el veneno de serpientes y arañas y los rayos de Zak que caen encima tuyo. Lo que nunca pasa sigue sin pasar.

### Pesca

**Don Chiche**, en la Laguna de las Libélulas, vende una **caña de pescar** (◉ 30) y te compra lo que saques. Con la caña, E al lado de cualquiera de las tres lagunas de la aldea tira la línea. Quedate quieto: a los pocos segundos **pica** (sale «¡PICA!» sobre el corcho) y tenés 1,3 s para apretar E otra vez. Si te movés, rodás o atacás, levantás la línea.

| Pescado | Probabilidad | Efecto | Don Chiche paga |
| --- | ---: | --- | ---: |
| 🐟 Mojarra | 40% | Cura 15 de vida | 4 |
| 🐟 Pejerrey | 35% | Cura 30 de vida | 10 |
| 🐡 Bagre | 20% | Cura 60 de vida y quita el veneno | 20 |
| 🐠 **Dorado** | **5%** | Te cura **todo**: vida y energía al máximo y sin ningún mal (veneno, desangrado, quemadura, lentitud, aturdimiento, congelamiento, agotamiento). Además, **3 s sin recibir daño** y **5 s de energía infinita** (correr y rodar no gastan) | 300 |

### Pedidos de los vecinos

Algunos vecinos tienen un pedido: después de hablar con ellos (E) se abre su menú para aceptarlo. Los enemigos cuentan **desde que lo aceptás**; las entregas se llevan lo que piden. El bloque **Misiones** del diario muestra los pedidos en curso y los cumplidos.

| Vecino | Pedido | Recompensa |
| --- | --- | --- |
| Sor Inés | Derrotar 8 esqueletos (con escudo o arqueros) | 🏅 Medallita de la Virgen |
| Cabo Funes | Derrotar 10 chorros | ◉ 150 y 3 petardos |
| Tito | Traer 20 de madera | ◉ 90 y 3 choripanes |
| Clara | Traer 5 hierbas medicinales | ◉ 50 y 2 aguas benditas |
| El Gaucho | Traer 15 de carbón | ◉ 60 y 3 mates con yuyos |
| Don Chiche | Traer 3 pejerreyes | ◉ 80 y un bagre |
| Doña Rosa | Traer 2 bagres | ◉ 60 y 3 vinos de la abuela |
| Ánima (Santuario) | Derrotar 6 sombras de Zak | ◉ 300 y 4 cristales arcanos |
| La Bruja Pocha (Feria) | Traer 4 cristales arcanos | ◉ 150 y 2 elixires |
| Merlín de Quilmes (Feria) | Derrotar 12 libros voladores | ◉ 350 y 3 petardos |

### El Mercader del Vacío

Atiende su puesto en la Feria de las Almas (E en el puesto o hablándole). Vende **⚗ Elixir del vacío** (◉ 150), **✨ Polvo de estrellas** (+1 punto de mejora: ◉ 500, y cada uno sale ◉ 250 más), el **◈ Segundo engarce** para amuletos (◉ 4000) y arma el **Anillo del Capo** y el **Ojo de Cerbero** con ofrendas y cristal arcano. En la Feria también viven la Bruja Pocha, Merlín de Quilmes, Tía Eulalia la vidente, Ramiro el gnomo, Ernesto (un alma en pena) y Truco y Retruco, dos almas que juegan al truco desde hace trescientos años.

### El vendedor ambulante

**Don Anselmo** anda de acá para allá. Cada tanto aparece en alguna **zona peligrosa** (Los Yuyos, el cementerio o alguna cueva; nunca en las aldeas), se queda unos minutos y se va. Cuando llega, corre la voz: un aviso dice en qué zona anda. Si llega a la zona donde estás, o entrás a la zona donde está él, se escuchan sus **campanitas** 🔔.

Siempre tiene tres cosas fijas: **curación completa**, **sacarte los males** y el **🎲 Dado cargado**. Además muestra **tres cosas raras** que **cambia cada 70 segundos** mientras está (tres tandas por visita, y ninguna repite lo de la anterior); su menú dice cuánto falta para la próxima tanda, y si estás en su zona te avisa cuando saca cosas nuevas. Lo raro sale de un surtido grande: ofrendas de jefe, Piedras Elementales, diamantes, un Dorado, amuletos… Todo **carísimo**. Comprarle cualquier cosa da una medalla.

### Truco en la Feria

Las dos almas de la mesa de la Feria de las Almas, **Truco** y **Retruco**, juegan **a 15** (sin flor) con envido, real envido, falta envido, truco, retruco, vale cuatro y al mazo. Hablales y elegí cuánto apostar (◉ 50, 100, 250, 500 o 1000): la apuesta queda sobre la mesa y, si ganás, te llevás **el doble**. Si te levantás a la mitad del partido, la perdés.

La mesa es de paño verde, los tantos se anotan con fósforos de a cinco y el alma se toma un segundo para pensar cada jugada: cuando canta, te lo dice en un globito.

Si el alma pierde, hay un **30%** de que te pida la **revancha**: si gana ella, te saca **el doble** de lo apostado; si ganás vos, te da **un objeto al azar** del juego (un consumible, un pescado o un amuleto que no tengas). Para aceptarla tenés que poder cubrir el doble.

## Fechas especiales

En algunas épocas del año Palihue City festeja. La fecha sale del reloj de tu compu o tu celular: no hay que hacer nada. Lo que juntás y lo que cambiás en las tiendas **queda en tu partida aunque la fecha termine**: lo que sobra se guarda para el año que viene.

### Navidad y Año Nuevo (del 1 de diciembre al 15 de enero)

- **El arbolito** en la plaza, con luces, estrella y regalos al pie. Nieve en el piso, copos que caen, nieve y luces de colores en los techos, coronas en las puertas y bastones de caramelo por las calles.
- **Los vecinos** se ponen gorro navideño y hablan de las fiestas. Nico, Juli, Facu, Rulo, Lola y los chicos **te tiran bolas de nieve** cuando pasás cerca: no hacen daño.
- **Cuatro chicos** corren por la aldea con **estrellitas** (las que no explotan). No hay fuegos artificiales ni se escuchan: «No tiramos fuegos artificiales porque hacen mal a los animales».
- **Regalos 🎁** perdidos por todo el mapa: hay **hasta cinco a la vez** y, cuando agarrás uno (pasando por encima), aparece otro en un lugar al azar.
- **Papá Noel**, en la plaza, te los cambia por cosas que solo se consiguen en esta fecha.

| Lo que cambia Papá Noel | Regalos | Qué hace |
| --- | ---: | --- |
| 🍞 Pan dulce | 6 | Cura el 50% de tu vida de a poco, en 10 s |
| 🍾 Sidra | 8 | Atacás un 20% más rápido durante 30 s |
| 🥜 Garrapiñada | 6 | Energía al máximo y +10% de daño durante 30 s |
| 🔔 Cascabel de Rodolfo | 50 | Amuleto: +10% de movimiento; su nariz roja alumbra un poco las cuevas oscuras |
| 🎅 Traje de Papá Noel | 90 | Armadura: 11 de armadura y +10% de movimiento |
| ❄ Lanzanieves | 100 | Arma a distancia (tecla 6): bolas de nieve que frenan a la mitad 2,5 s |
| ❄ Yeti (mascota) | 120 | Copito: pega cada 0,8 s y cada 15 s sopla aliento helado: congela a los enemigos de alrededor 3 s (a los jefes, 1,5 s). Al nivel 5, **Ventisca**: frena a todos los de alrededor |

- **En la dimensión de Zak no se festeja.** Sus vecinos solo se acuerdan, con nostalgia, de cómo era la Navidad. El único que se anima es un **fantasmita rebelde** con gorro navideño, escondido en un rincón de la Feria de las Almas: te pide que nadie lo vea, porque si lo reportan al jefe lo cuelgan. El 25 de diciembre te desea feliz Navidad, y el 1 de enero, feliz Año Nuevo.

### Pascuas (todo marzo)

- **Moáis** por todo el mapa. Si les hablás, tu personaje les pregunta «¿Quieres chiclón?». Muy de vez en cuando hay uno **especial**: cambia cada **3 horas del juego** y te da **◉ 1000 o un huevo de Pascua** (mitad y mitad), una sola vez por tanda.
- **Los vecinos** andan con **orejas de conejo** y **canasta con huevos**, y hablan de Pascuas. Los chicos caminan por todos lados buscando huevos.
- **Huevos de Pascua 🥚** escondidos por todo el mapa (seis a la vez): de cerca se ven; de lejos, apenas brillan cada tanto. Cuando agarrás uno, se esconde otro en otro lado.
- **El Conejo de Pascua**, en la plaza, te los cambia. Es caro de entrada, y lo más fuerte cuesta más.

| Lo que cambia el Conejo | Huevos | Qué hace |
| --- | ---: | --- |
| 🍫 Huevo de chocolate | 12 | Cura el 30% de tu vida y te llena la energía |
| 🐰 Conejito de chocolate | 16 | +25% de movimiento durante 30 s |
| 🥯 Rosca de Pascua | 20 | +4 de armadura durante 45 s (se suma al vino de la abuela) |
| 🐾 Pata de conejo | 80 | Amuleto: +5% de suerte solo para lo bueno (el dorado, la viborita y el Golemsín, los moáis especiales) y un 5% de que un regalo, huevo o dulce valga doble |
| 🐇 Botas de conejo | 120 | Armadura: 10 de armadura; rodás más lejos y la rodada gasta un 30% menos de energía |
| 🐇 Conejito (mascota) | 150 | Pompón: pega rapidísimo y cada 20 s te contagia el salto (+15% de movimiento 4 s). Al nivel 5, **Patada de conejo**: empuja a los de alrededor y aturde 2 s a los comunes (a los jefes solo los empuja) |
| 🔨 Martillo de chocolate | 180 | Arma (tecla 7): fuerza ×4 en abanico, lento, aturde 0,8 s a los enemigos comunes |

- **En la dimensión de Zak tampoco se festeja:** sus vecinos extrañan las Pascuas, y el fantasmita rebelde se escondió con unas orejas de conejo de papel.

### Halloween (todo octubre)

- La aldea se pone **siniestra**: el cielo se tiñe de violeta, cruzan murciélagos, hay telarañas en los techos, calabazas en las puertas y **esqueletos de cartón** parados, sentados y tirados. Uno de ellos, si le hablás, te dice: «Sh... no me delates, aquí hay dulces que puedo robar».
- **Los vecinos están disfrazados** (de bruja, vampiro, fantasma, calabaza, momia, esqueleto, diablo, gato…) y hablan de Halloween. **Los chicos van de puerta en puerta**: «¡Dulce o truco!».
- **Cada enemigo que cae suelta un dulce 🍬**, y **los jefes, un alma 👻**.
- **La Parca**, en el centro de la aldea: «Esto no es un disfraz...». Te cambia dulces y almas, y te da **encargos**: derrotar una cantidad de enemigos (10 esqueletos, 15 chorros, 10 arañas, 6 caníbales y 8 sombras o gárgolas, de a uno, y vuelven a empezar) a cambio de guita.

| Lo que cambia la Parca | Cuesta | Qué hace |
| --- | ---: | --- |
| 🍎 Manzana acaramelada | 🍬 50 | Cura el 35% de tu vida |
| 🍭 Caramelo ácido | 🍬 60 | +20% de fuerza durante 40 s (se suma al choripán) |
| 🧪 Poción de calabaza | 🍬 80 | Durante 6 s los enemigos comunes no te ven ni te pueden pegar (los jefes, sí) |
| 💀 Túnica de la Parca | 🍬 800 + 👻 6 | Armadura: 11 de armadura y un 10% de que un golpe te atraviese sin daño |
| 🎃 Calabacín (mascota) | 🍬 1000 + 👻 8 | Una calabaza que flota: cada 18 s prende fuego a un enemigo. Al nivel 5, **Calabazas de fuego**: prende a todos los que pelean cerca |
| ☠ Guadaña de la Parca | 🍬 1200 + 👻 10 | Arma (tecla 8): fuerza ×4 en un abanico largo; te devuelve el 3% del daño como vida |
| 💀 Báculo de necromancia | 🍬 1600 + 👻 12 | Arma a distancia (tecla 9): rayos de hueso; **cada 5 minutos**, en plena pelea, levanta **3 esqueletos** que pelean a tu lado 30 s. La barra de armas muestra cuánto falta |

- **Esta fecha sí se festeja en la dimensión de Zak**: hay calabazas, sus vecinos se disfrazan y saludan con «¡Amargo y retruco!». Como allá no hay dulces, sus enemigos no sueltan ninguno; los jefes sí sueltan su alma.

### Medallas y trajes de las fechas

El primer cambio en cada tienda da su medalla, y cada medalla desbloquea dos trajes de la apariencia: **Jo, jo, jo** (Papá Noel) da el **Duende navideño** y **Mamá Noel**; **Chiclón para todos** (el Conejo), el **Conejo** y la **Coneja de Pascua**; **Trato con la Parca**, la **Cabeza de calabaza** y la **Catrina**.

Las armaduras especiales se ponen y se sacan en la bolsa (B): mientras tenés una puesta, reemplaza a la del Taller. Las mascotas de las fechas esperan en la **planta alta de La guardería**.

## Compañeros

Hay siete bichos para domesticar (dos de ellos en La tierra de los dioses), y tres mascotas más que se consiguen en las fechas especiales (ver **Fechas especiales**). Te acompaña uno por vez: te sigue a todos lados (también a las cuevas y a la dimensión de Zak), ataca a los enemigos cercanos y los enemigos no lo ven ni le pueden pegar. Al domesticarlo le ponés un nombre, que después podés cambiar desde la ficha (C, página «Tu compañero») o la guardería. El que llega último sale con vos y el que llevabas se queda en **La guardería**.

Su daño es una parte chica del de tu golpe con el arma que tenés en la mano: ayudan un poco, entre un 8 y un 36% de lo que pegás vos. Lo que más ayuda son sus efectos. El Chansín y el Licon pelean distinto según tu arma: **de cerca** con las de cuerpo a cuerpo (puños, espadas, tridente, martillo, guadaña, Cabeza de Medusa) y **de lejos** con las de distancia (arco, piedra, Lanzanieves, báculo, Arco de Centauro).

Así pegan, de menor a mayor daño por golpe (el porcentaje es del daño de tu golpe; sube un 1,5% por nivel del compañero):

| Compañero | Daño por golpe | Cada | Daño por segundo |
| --- | ---: | ---: | ---: |
| 🦇 Murciélago | 8% | 0,8 s | 10% |
| 🐇 Conejito | 10% | 0,75 s | 13,3% |
| 🐕 Perro | 10,5% | 1 s | 10,5% |
| 🐒 Monin | 11% | 0,9 s | 12,2% |
| ❄ Yeti | 11% | 0,8 s | 13,75% |
| 🐍 Serpiente | 14% | 1,2 s | 11,7% |
| 🎃 Calabacín | 14% | 1,2 s | 11,7% |
| 🐑 Chansín · Cabezazo (cuerpo a cuerpo) | 15% | 1,2 s | 12,5% |
| 🐑 Chansín · Corte ala (distancia, hasta 170) | 20% | 1,6 s | 12,5% |
| 🪨 Golemsín (distancia, hasta 210) | 26% | 2 s | 13% |
| 🐉 Licon · Corte profundo (cuerpo a cuerpo) | 26% | 2,1 s | 12,4% |
| 🐉 Licon · Relámpago (distancia, hasta 230) | 36% | 2,6 s | 13,8% |

| Compañero | Cómo se consigue | Qué hace |
| --- | --- | --- |
| 🐕 **Perro** | En la puerta de La guardería hay un perro sentado con el plato vacío. Comprá **comida para perro** en El Almacén (◉ 15) y dásela con E **5 veces**, esperando **2 minutos** entre plato y plato. Con el quinto se acerca corriendo y te llena la cara de lengüetazos. | Muerde, y cada **22 s** inmoviliza al enemigo **3 s** (a los jefes, 1,5 s; a Zak, nada). Si lo agarra en medio de un ataque, se lo corta. |
| 🦇 **Murciélago** | En la Cueva Profunda, en la esquina de arriba a la derecha (arriba del Chupasangre), cuelga un murcielaguito. Con la vida llena, dale de tu sangre **3 veces**: cada vez te deja con **1 de vida**. Si no tenés la vida llena, solo te dice «Un murciélago chiquito... el pobre parece tener hambre». | Muerde rápido pero despacito, y cada **15 s** deja al enemigo **desangrándose 5 s**: cada segundo le saca lo mismo que una mordida (la armadura lo frena). |
| 🐍 **Serpiente** | Al caer la Yarará Madre, hay un **5%** de que uno de sus huevos se rompa (con escena del cascarón). Agarrá la viborita con E y **llevala en brazos** a la aldea: mientras tanto no podés atacar, y si te noquean vuelve sola al nido. **Doña Herminia**, la señora de vestido verde de La guardería, te la cría en **10 minutos** por **◉ 2000**; si no te alcanza, se los pagás cuando la vas a buscar, y hasta entonces no te la devuelve. Vuelve grande, de tu tamaño. | Pega cuerpo a cuerpo. Cada **15 s** envenena al enemigo **5 s**, y en cada golpe hay un **4%** de que se coma de un bocado a un enemigo que no sea jefe: tarda **3 s** en tragarlo. |
| 🪨 **Golemsín** | Al caer el Gólem Minero en Las Entrañas (no el que invoca Zak), hay un **5%** de que entre los escombros aparezca uno chiquito. Te tira una piedra cada **2 s** que saca **5 de vida** sin importar la armadura. Acercate y dale, de a poco o todo junto: **2 de piedra, 2 de hierro, 2 de oro, 2 de diamante y 2 Piedras Elementales**. | Tira piedras de lejos. Cada **20 s**, en plena pelea, te protege **3 s de todo daño** (también de los jefes). Mientras te acompaña, juntás **+1 de cada material** al talar o picar, y **+1 Piedra Elemental** cada vez que levantás una. |
| 🐒 **Monin** | Al fondo del Bosque profundo (arriba a la izquierda, lo más lejos de la entrada) hay un mono sentado, con una banana en la mano. Dale **10 bananas** con E (podés dárselas de a varias, en distintas visitas) y después **2 vendas** para el brazo raspado. | Pega más que el perro y menos que la serpiente. Cada **20 s**, si estás peleando y te falta más del 15% de la vida, se acerca y **te da de comer una fruta de tu bolsa** (la que más cura): te cura lo que cura esa fruta y te hace su efecto. Si no tenés frutas, no hace nada. |
| 🐑 **Chansín** | En el prado de los chansines, en **La tierra de los dioses**, hay uno marrón entre los blancos y rosados. Dale **10 nubes deliciosas** con E (las vende Aurelio en la aldea del cielo a **◉ 1500** cada una; podés dárselas de a varias). | Juguetón y curioso. **Cabezazo** con armas de cuerpo a cuerpo y **Corte ala** con armas de distancia (llega lejos, menos que las piedras del Golemsín). **Danza curación:** cada **30 s**, si estás herido, baila **3 s** y te cura el **15% de la vida**. |
| 🐉 **Licon** | En el risco de los Licons, en **La tierra de los dioses**, el único naranja (los demás son azules). Dale una **piedra mágica relámpago** y una **pluma de fénix** (Aurelio la vende a **◉ 8000**). | Grandote y magnífico. **Relámpago** por la boca con armas de distancia (pega más que el Golemsín y tarda más) y **Corte profundo** con las garras con armas de cuerpo a cuerpo (como el Golemsín, un poco más seguido que el relámpago). **Te podés subir a él** con M o el botón 🐉: vas un **45% más rápido** y seguís usando tus armas, pero él no ataca. Si te bajás o te noquean, esperás **90 s** para volver a subir. |

Mientras un enemigo no recibe golpes (el **Refuerzo** del Gólem, el salto de Cerbero, cuando se levanta con otra vida, la Tormenta de Zak…), tampoco le hace nada ningún efecto: ni inmovilizar, ni desangrar, ni envenenar, ni asustar. El compañero se guarda el especial para cuando se pueda. Lo mismo pasa con la danza de Tena.

**La guardería** queda al noreste de la plaza, sobre la calle que sube al norte. Se entra por la puerta con E. Tiene **dos pisos**: en el corral libre de abajo hay una escalera a la **planta alta**, con seis corrales más (el del Yeti, con nieve e iglú; el del Conejito, con pasto y zanahorias; el de Calabacín, con hojas secas y velas; el del **Chansín**, un prado con nubecitas y flores del cielo; el del **Licon**, un risco de piedra con su percha y un cristal; y uno libre). Abajo hay **seis corrales** separados por vallas, cada uno con su cartel y la tranquera abierta, y un pasillo con alfombra:

- 🦇 **Murciélago:** un rincón oscuro con toldo y estalactitas de tela, la percha, frutas y agua.
- 🐕 **Perro:** cucha, camita, plato de comida, agua, hueso y pelota.
- 🐍 **Serpiente:** arena, piedra, tronco, lámpara de calor, cactus y la piel que cambió.
- 🪨 **Golemsín:** piedritas, una montaña de mineral, la zorra de mina, cristales y un yunque.
- 🐒 **Monin:** un pedacito de selva con piso de césped: palmera en maceta, cañas de bambú, una liana para colgarse, enredadera en la pared, helechos, flores, hongos, una piedra con musgo, un tronco y un racimo de bananas.
- Un corral **libre**, con fardos de pasto.

Los compañeros que no llevás esperan cada uno en su corral: entrá, acercate y apretá E para salir con él (el que llevabas se queda), cambiarle el nombre o dejar al tuyo y seguir solo. **Doña Herminia** atiende detrás del mostrador, en el rincón, y cada tanto sale a recorrer los corrales. Si tocás la **campanita** del mostrador, vuelve a atenderte. Adentro es zona segura, no llueve y la luz es siempre tibia; por las ventanas se ve si es de día o de noche.

### Niveles de los compañeros

Los compañeros **suben de nivel** (hasta el **10**) con los enemigos que vencés mientras te acompañan: si le pegaron, se llevan toda la experiencia de ese enemigo; si no, una parte. Están para ayudar un poco, no para pelear por vos: **el daño casi no crece** (+1,5% por nivel, +13,5% al 10). Lo que mejora son sus **efectos**: cada nivel duran un 4% más y salen un 3% más seguido.

La experiencia que necesitan **depende de tu nivel**: con un personaje de nivel 1, pasar del nivel *n* al siguiente pide 400 × *n*; por cada nivel tuyo pide un **6% más** (a tu nivel 90, unas 6,3 veces más). Es lo mismo que crece la experiencia que dan los enemigos comunes, así que a cualquier altura hacen falta más o menos los mismos enemigos.

Al **nivel 5** aprenden una habilidad, que no hace daño (o casi):

| Compañero | Habilidad | Qué hace |
| --- | --- | --- |
| 🐕 Perro | **Aullido** | Los enemigos comunes de alrededor se asustan: huyen y no atacan durante 3 s. A los jefes no les hace nada. |
| 🦇 Murciélago | **Sangre compartida** | Lo que desangra te cura: cada segundo del desangrado te devuelve un 30% del daño que hizo, hasta un **2% de tu vida máxima**. |
| 🐍 Serpiente | **Abrazo** | Se enrosca a un enemigo y lo deja quieto 2,5 s (a los jefes, 1 s; a Zak, nada). |
| 🪨 Golemsín | **Avalancha** | Caen piedras alrededor de un enemigo: los de ahí quedan aturdidos 1,5 s (los jefes, 0,6 s; Zak, nada). Pegan poquito. |
| 🐑 Chansín | **Ventarrón** | Bate las alas con todo: empuja a los enemigos comunes de alrededor y los deja aturdidos 1 s. |
| 🐉 Licon | **Tormenta** | Caen relámpagos sobre hasta 3 enemigos: los aturde 1,2 s (los jefes, 0,5 s; Zak, nada) y pegan poquito. No la usa mientras lo montás. |
| 🐒 Monin | **Distracción** | Llama a los enemigos comunes de alrededor: durante 4 s todos van a pegarle a él, y él los esquiva saltando. Mientras tanto no te atacan. A los jefes no les hace nada. |

Al **nivel 10** brillan con unos destellos dorados, dan una medalla y ya no se hacen más fuertes. Siguen subiendo hasta el **nivel 30**, solo para desbloquear **colores de pelaje**: uno cada dos niveles (Azabache al 12, Nieve, Ceniza, Dorado, Rubí, Celeste, Lavanda, Menta, Rosa y Arcoíris al 30). Se eligen en la ficha del compañero y solo cambian el pelaje. En la guardería, **Doña Herminia entrena** a los que esperan ahí: cada entrenamiento les da medio nivel y cuesta ◉ 150 por su nivel. Al que llevás con vos lo entrenás peleando. El nivel se ve en la ficha (C, página «Tu compañero») y en la guardería.

## Medallas

Cada logro tiene su **medalla**, con un dibujo que lo cuenta: una noche roja para la luna roja, un gólem roto para el Gólem Minero, una corona partida para la revancha contra Zak, un perro que te lame, y así. Hay 49. Se ven con **L** o desde el diario (J). Las que te faltan muestran **solo el nombre**: cómo se consiguen es un secreto, así que hay que probar cosas. Cuando ganás una, sube sobre tu cabeza.

Las partidas de antes reciben solas, al cargarlas, las medallas que ya les correspondían (los jefes vencidos, el nivel, la Espada Elemental…). La cantidad de medallas tiene su propia pestaña en el ranking.

## Desafío semanal

Cada semana (de lunes a domingo) hay un **desafío**, el mismo para todos los amigos: derrotar 500 enemigos, 15 jefes, 150 esqueletos, pescar 60 peces, juntar 400 materiales, ganar 10 partidos de truco… Están pensados para llevar **más de un día**. Se ven en el diario (J), con el progreso y cuánto falta para que cambie.

Al cumplirlo cobrás **◉ 2500 y 4000 de experiencia**. **El primero de todos** en cumplirlo, según el ranking online, cobra **x1,5**. La pestaña **Desafío** del ranking muestra quién lo cumplió esta semana y cuándo, del primero al último. Cada partida lleva su propio progreso, y el lunes arranca de cero.

## Bestiario

El **bestiario** (tecla **K** o desde el diario) tiene una página por cada enemigo y jefe: una **mini historia**, sus **estadísticas de base** (nivel 1) y las **de ahora**, que crecen con tu nivel. Mientras no lo venciste, la página muestra solo su **silueta**, con toda la información vacía. Las partidas de antes ya tienen completas las páginas de lo que vencieron.

En el borde de cada página hay una **luna roja**: tocala para ver su **forma de la noche sangrienta**, con los ojos rojos, las estadísticas de la luna roja y la misma historia, que empieza diciendo a quién se parece y termina contando que es más salvaje y fuerte. Esa página se completa recién cuando lo vencés **durante una luna roja**.

## Materiales, herramientas y El Taller

Al sur de la aldea, junto a **El Taller**, atiende **El Herrero**: E en su mesa de trabajo abre su taller. Él te recibe con un «Acá todo con verdes, pa.». Fabrica herramientas y mejora armas a cambio de materiales y guita.

**Recolección.** Acercate a un árbol o a una veta, tocá E y quedate quieto: aparece una barra de progreso. Moverte, atacar, rodar o recibir un golpe interrumpe el trabajo. Las vetas son piedras grandes que se hacen añicos al terminar.

| Material | Dónde | Herramienta mínima | Botín | Vuelve a aparecer |
| --- | --- | --- | ---: | ---: |
| Madera | Cualquier árbol (queda el tocón) | Cualquier hacha | 2 | 1 min |
| Piedra | Cueva del Eco (gris rocosa) | Pico de madera | 2 | 3 min |
| Carbón | Cueva del Eco (gris con manchas negras) | Pico de madera | 2 | 3 min |
| Hierro | Cueva Profunda (gris metálica) | Pico de piedra | 2 | 5 min |
| Oro | Cueva Profunda (amarilla, hay menos) | Pico de hierro | 2 | 7 min |
| Diamante | Las Entrañas (pedazos celestes, muy pocas) | Pico de oro | 2 | 10 min |
| Cristal arcano | Patio de las Gárgolas (violeta, brilla) | Pico de diamante | 2 | 10 min |

Hay 8 vetas de piedra, 6 de carbón, 9 de hierro, 5 de oro, 4 de diamante y 5 de cristal arcano. El herrero también hace **petardos** y talla el **Diente de la Yarará** (ver [Bolsa, consumibles y amuletos](#bolsa-consumibles-y-amuletos)). Cada nivel de herramienta trabaja más rápido que el anterior: madera ×1, piedra ×1,3, hierro ×1,6, oro ×1,95 y diamante ×2,4.

**Herramientas.** Cada pico y cada hacha requiere el nivel anterior. Las hachas solo aceleran la tala. Mientras talás o picás guardás el arma y se ve la herramienta, con la cabeza del color de su material (madera, piedra, hierro, oro o diamante); en cada golpe saltan astillas o pedacitos del mineral que estás picando.

| Herramienta | Pico | Hacha |
| --- | --- | --- |
| Madera | 10 madera + 30 de guita | 30 de guita |
| Piedra | 10 piedra + 45 | 5 piedra + 45 |
| Hierro | 10 hierro + 60 | 5 hierro + 60 |
| Oro | 10 oro + 75 | 5 oro + 75 |
| Diamante | 10 diamante + 90 | 5 diamante + 90 |

La **antorcha** cuesta 1 de madera y 3 de carbón. Se fabrica una sola vez y habilita las bajadas.

**Mejoras de armas.** Puños, arco, espada y piedra se mejoran por separado, siempre de a un nivel y solo si ya tenés el arma. Cada nivel suma **20% de daño** a esa arma (nivel 6: ×2). Se combina con «Afilar y tensar» de El Almacén.

| Nivel | Costo |
| --- | --- |
| 2 | 15 madera + 30 de guita |
| 3 | 15 piedra + 45 |
| 4 | 15 hierro + 60 |
| 5 | 15 oro + 75 |
| 6 | 15 diamante + 90 |

**Espada Elemental.** Se forja con **5 Piedras Elementales, 10 de diamante, 15 de oro, 20 de hierro, 25 de piedra y 10 de madera**. Multiplica la fuerza por **4,5**, contra ×3 de la espada al nivel 6, y no se mejora. Se equipa con la tecla 5.

Los materiales, las herramientas, las mejoras, las ofrendas y las vetas recién picadas se guardan con la partida. La bolsa (B) muestra tus materiales, herramientas y ofrendas.

## Jefes

Escalan con tu nivel como el resto de los enemigos, no retroceden con los golpes, no se pueden encantar y el Baile del 7-0 solo los frena 2,5 s. La primera victoria contra cada uno otorga **un punto de mejora** de trofeo, y cada vez que caen sueltan su ofrenda. Si te noquean, recuperan toda su vida (y todas sus vidas). La barra de vida del jefe muestra sus vidas y avisa qué ataque viene.

| Jefe | Dónde | Vida | Fuerza | Velocidad | Resistencia |
| --- | --- | ---: | ---: | ---: | ---: |
| El Capo del Eco | Junto a la bajada al Nvl 2 | 676 | 12 | 22 | 35 |
| La Yarará Madre | Rincón noreste de Los Yuyos | 624 | 10 | 28 | 20 |
| El Chupasangre | Junto a la bajada al Nvl 3 | 1170 | 15 | 35 | 40 |
| El Gólem Minero | Las Entrañas | 546 por vida (×1; ×1,15; ×1,3; ×1,5) | 22 | 10 | 65 |
| Cerbero | Altar del gobernante | 2080 | 20 | 62 | 50 |
| El Rey Mago | Pueblo Mágico, frente a la puerta del trono | 3380 | 30 | 55 | 55 |
| Zak | Trono de Zak | 22000 por vida (+440 por nivel, y la vida extra desde el nivel 8), 3 vidas | — | 22 | 85 |

Son los valores en nivel 1; todos crecen con tu nivel. Hacen el **71%** de su fuerza como daño (los enemigos comunes, el 75%) y tienen un **30% más de vida** que la base de su ficha (los enemigos comunes, un 45% más). Zak es la excepción: se queda con el **10% más de vida** y el **68%** de daño. La tabla ya incluye ese extra. Desde el nivel 8 ganan **4%** de vida extra por nivel, como el resto. Entre el aviso y el golpe hay tiempo de reaccionar: entre 0,6 y 1 s para embestidas, saltos y golpes al piso, y menos de medio segundo para los golpes cortos. Caminan un **25% más lento** que lo que indica su velocidad, pero hacen todo a un **ritmo 20% mayor**: preparan, atacan, se mueven y recargan sus ataques antes (los tiempos de aviso de esta sección ya son más cortos en la práctica).

- **El Capo del Eco:** marca una línea roja y embiste: 160% de su fuerza y frena 1,5 s. *Lluvia de cuchillos*: se planta sin perseguirte ni huir y durante 5 s tira 3 cuchillos por segundo, cada uno hacia donde estés en ese momento (200% de su fuerza). Atraviesan cualquier estructura, llegan a toda la cueva y no salen de ella. **Si te dan 5 en una misma lluvia, te noquea.** Se esquivan rodando, y aturdirlo o salir de la zona la corta.
- **La Yarará Madre:** te persigue. Colazo en anillo alrededor suyo (marca un círculo rosado: rodá o alejate). Antes de escupir el abanico de veneno retrocede un poco y marca tres líneas (50% de envenenar; 15% contra Fede).
- **El Chupasangre:** *Embestida sangrienta* (línea roja; si te alcanza te agarra 1,7 s, te chupa la sangre tres veces y se cura 4% de su vida por mordida), *Manotazo* (dos golpes rápidos de corto alcance) e *Invocación* (se aleja y llama a cinco murciélagos).
- **El Gólem Minero:** cuatro vidas, de piedra, hierro, oro y diamante; cada una tiene más vida y fuerza y se rearma con una animación del material. *Terremoto*: cuatro golpes al piso, cada uno avisado con un anillo naranja 0,9 s antes, con mucho daño en área. *Piedrazo*: aturde 3 s. *Refuerzo*: invencible 5 s cada 15 s, y al instante al bajar del 30% de vida (una vez por vida).
- **El Rey Mago:** casi siempre se **teletransporta** lejos tuyo antes de atacar (mientras se esfuma no se le puede pegar). *Bolas de fuego*: cinco en estrella, 130% de su fuerza, y queman. *Zona de curación*: un círculo verde donde se cura 150 de vida por segundo durante 10 s y que te lastima si entrás; **pegale para cortarla**. *Invocación*: cinco armaduras vivientes. *Sobrecarga*: se queda quieto 8 s, sin teletransportarse y sin protección, mientras un círculo marca el área (1,5 veces el terremoto del Gólem): es el momento de pegarle cuerpo a cuerpo. Después explota en hielo, 250% de su fuerza, y si te alcanza te **congela 5 s**: no podés moverte, atacar, rodar ni usar tu habilidad, y los enemigos te pueden seguir pegando. Se esquiva saliendo del círculo o rodando. *Láser reloj*: cuatro rayos de 420 píxeles que giran como aspas durante 5 s, primero despacio y al final un poco más rápido (menos de la mitad de rápido que antes). Se ven aunque el mago quede fuera de la pantalla, y más allá de donde llegan no pegan. Terminan en una **onda expansiva de alcance infinito** que solo se esquiva **rodando** justo cuando te llega (180% de su fuerza). Suelta la Esfera mágica y la Llave del trono.
- **Cerbero:** *Mordida* que desangra (5 de vida por segundo durante 5 s, ignora la armadura). *Jugueteo*: salta, sigue tu posición y aterriza en el círculo rojo; si te alcanza vas a la mitad de velocidad 5 s. Mientras está en el aire no se le puede pegar. *Escarbar*: si en 3 s no le pegás, se cura entero.

### El Trono de Zak

En el altar del cementerio se deja **una ofrenda de cada jefe** (E). Si tenés varias del mismo tipo, toma una sola; las que dejás quedan guardadas aunque te vayas. Mientras Cerbero esté vivo, el altar está cerrado. Con las cinco, una escena muestra cómo las ofrendas suben, giran, chocan entre rayos y abren un **portal violeta**: tocalo para entrar a la dimensión de Zak. Al entrar, Zak te recibe con una escena («¿Y vos quién sos?»…) y recién después empieza la pelea. Cada visita gasta un juego completo de ofrendas.

Sin armadura, cualquier golpe de Zak se lleva el **52%** de tu vida máxima: dos golpes alcanzan. Contra él la armadura no resta puntos: cada punto baja **1,6** ese porcentaje (nunca menos del 20%), y el vino de la abuela también cuenta. Los bumeranes y el Terremoto morado bajan en la misma proporción. El rayo de la Tormenta de agonía sigue matando de un toque.

| Armadura | Golpe de Zak | Caés con el… |
| --- | ---: | ---: |
| Sin armadura | 52% | 2.º golpe |
| 🪵 Madera (2) | 48,8% | 3.º |
| ⛓ Hierro (4) | 45,6% | 3.º |
| 🟨 Oro (6) | 42,4% | 3.º |
| 💎 Diamante (9) | 37,6% | 3.º |
| 🔮 Piedra elemental (13) | 31,2% | 4.º |
| 🔮 Elemental + vino (16) | 26,4% | 4.º |

- **Espadazo:** tres golpes hacia adelante en un abanico de 60°.
- **Bumeranes de energía:** si estás lejos, levanta la espada, golpea el piso y lanza tres bumeranes violetas en abanico (marca tres líneas). Atraviesan paredes, van unos 300 píxeles y vuelven a su mano; pueden pegarte a la ida y a la vuelta. Cada uno se lleva el 31% de tu vida máxima.
- **Invocación:** dos esqueletos con espada y escudo y dos arqueros.
- **Invocación mayor:** trae a uno de los cinco jefes al azar, con el mismo nivel que tiene ese jefe en tu partida. Mientras siga en pie, Zak se sienta en el trono y se cura 3 por segundo (con el Gólem, hasta que pierda sus cuatro vidas). La repite entre 40 y 80 segundos después de que cae el invocado.
- **Tormenta de agonía:** durante 10 s caen rayos violetas alrededor tuyo; cada uno se marca antes de caer y **mata de un toque**. Mientras dura, **solo la piedra** le hace daño.
- **En su tercera vida** suma la **Ira del gobernante** (20 s en los que solo ves a tu alrededor, mientras sigue atacando) y el **Terremoto morado**: todo el mapa tiembla menos un círculo claro; si no estás adentro cuando clava la espada, perdés mucha vida.

**Escenas.** Durante las escenas no te podés mover ni atacar, los enemigos se quedan quietos y la cámara mira a Zak (o al altar). **E**, **Espacio**, **Enter** o tocar la pantalla completa el texto o pasa al siguiente diálogo.

Al vencerlo, Zak no muere: vuelve al trono, dice «Dejémoslo acá y volvé a tu dimensión, mortal.», golpea dos veces el piso y abre un portal a la aldea. **Tenés 40 segundos para cruzarlo.** Si no, dice «¿Sabés lo que le pasa al que no sigue mis órdenes? Muere...» y, en una escena, cierra el portal, se levanta del trono y te ejecuta: perdés toda la guita, los materiales y las ofrendas; las armas y herramientas se quedan. El mensaje de la derrota es «Eso por querer hacerle el poronga...».

**Revancha: Zak furioso.** Una vez que lo venciste, cada vez que abrís la puerta del trono elegís entre la pelea de siempre y la **revancha**: Zak viene furioso, con **50% más de vida**, hace todo **un 30% más rápido** y suelta más guita. El tiempo de la revancha no pisa tu Récord Zak: va a su propio ranking, **Revancha Zak**.

### El templo sagrado

Se llega después de vencer a Zak. **Don Ramón**, en la plaza de la aldea, te cuenta de los tres dioses y te da un **mapa** y una **gema dorada** (quedan en la bolsa). En Las Entrañas la gema brilla más cuanto más cerca estás: justo debajo del Gólem la mina tiembla y se abre la puerta.

| Jefe | Dónde | Vida | Fuerza | Velocidad | Suelta (la primera vez) |
| --- | --- | ---: | ---: | ---: | --- |
| El Tritón | La sala de las aguas | 11700 | 32 | 82 | Tridente del Tritón y Escama real, que abre la puerta derecha |
| Medusa | La sala de las estatuas | 13260 | 32 | 62 | Cabeza de Medusa y Cascabel de Medusa, que abre la puerta izquierda |
| El Centauro | La sala del altar | 19500 | 36 | 64 | Arco de Centauro y Pezuña de Centauro, que abre el portal |

Vuelven a los **60 minutos**. Los diálogos y lo que sueltan son solo de la primera vez. Las reliquias no se gastan: quedan en la bolsa.

- **El Tritón:** al entrar levanta paredes de agua y no se puede salir hasta terminar la pelea; si te noquea, recupera toda la vida. Cada **15 segundos** cambia entre pelear de lejos y de cerca. *Bala burbuja*: seguida y sin aviso. *Oleada*: una ola con pirañas que te muerden 5 s. *Colazo*: en abanico, empuja. *Estocada*: una línea hacia adelante, tarda en salir, pega fuerte y desangra 5 s. *Escudo de agua*: 3 s sin recibir daño. *Inundación*: 8 s en los que vos vas casi a la mitad de velocidad y él más rápido.
- **Medusa:** aparece cuando llegás al medio de la sala. *Arañazo*: dos zarpazos hacia adelante. *Colazo*: daña bastante y empuja. *Abrazo*: te aprieta y te lastima hasta que te soltás tocando atacar **12 veces** (o a los 7 s). *Mirada firme*: primero se aleja y después tira un rayo en un abanico ancho que te **petrifica 5 s**; petrificado recibís la mitad del daño, y no te abraza hasta un rato después. Se esquiva rodando. Cuando cae, el personaje le corta la cabeza.
- **El Centauro:** *Flechazo*: envenena 2 s; otra flecha vuelve a empezar la cuenta, sin acumularse. *Embestida*: se prepara 1 s, pega fuerte y aturde. *Patada*: de cerca, muy seguida, empuja. *Frenesí*: 9 s con un 25% más de daño, recibiendo un **35% menos** y todo mucho más rápido.

Con la Pezuña, el **altar circular** abre un portal celeste a **La tierra de los dioses**. Se cruza con E o pisándolo.

### La tierra de los dioses

Islas que flotan entre las nubes, con cascadas que caen al vacío. Es siempre de día y casi todo es zona segura.

- **La aldea del cielo** (el medio): la plaza con una fuente de mármol y oro de tres pisos, con el gran cristal violeta arriba, y una veintena de casitas de techo azul desparramadas por toda la isla, entre árboles, glicinas y jardines. Los **ángeles** te reciben de buena fe: te preguntan qué hacés ahí, qué buscás, si estás perdido o si necesitás ayuda. **Aurelio** atiende el puesto: nubes deliciosas (◉ 1500) y plumas de fénix (◉ 8000). Más abajo, los jardines con la fuente del ángel de mármol que levanta un cántaro, con cisnes, y el portal de vuelta al templo.
- **Ángeles que trabajan:** Miguelina les da de comer a los caballos alados, Tobías riega, Dalia cepilla chansines, Elías estudia a los Licons, Nerea toca el arpa y Sebastián barre.
- **Animales fantásticos:** caballos alados, ciervos de cristal, fenicitos de fuego, chansines y Licons. Se los acaricia y nada más. Cuando están quietos hacen lo suyo: pastan, picotean, estiran las alas, se encabritan, saltan o se echan a dormir un rato; si los acariciás, se despiertan y ponen cara de contentos.
- **Guardianes:** ángeles más grandes, con armadura dorada y lanza, en la puerta, en el muelle y en los puentes. También son buenos, y te reconocen: «Ah… vos sos el que Mera estaba esperando».
- **La puerta de los dioses** (arriba de todo): detrás están los dioses. Todavía no se abre.
- **El prado de los chansines** (a la izquierda, cruzando el puente): son mansos y curiosos, y a veces te siguen un rato. El marrón se domestica (ver **Compañeros**).
- **El risco de los Licons** (a la derecha): son pacíficos, pero si les tirás un golpe cerca te tiran un **rayo** (te saca un poquito de vida y no cuenta para las piedras mágicas) y se van volando. Vuelven a los **5 minutos**. Es la única parte que no es zona segura. El naranja se domestica (ver **Compañeros**).

## La historia

La aventura sigue una historia en nueve capítulos, desde que caés en Palihue City hasta el portal a La tierra de los dioses. El recuadro del diario, a la derecha de la pantalla, dice en qué capítulo estás y qué hacer ahora; el diario (J) tiene la historia completa. Los capítulos que todavía no empezaste se ven como «???».

| Capítulo | Lo que hay que hacer |
| --- | --- |
| 1 · El comienzo | Juntar el arco, las piedras y la espada; descubrir la Cueva del Eco y Los Yuyos |
| 2 · Los que mandan | Llegar al nivel 5 y vencer al Capo y a la Yarará |
| 3 · Bajo tierra | Bajar a la Cueva Profunda y a Las Entrañas; vencer al Chupasangre y al Gólem |
| 4 · El guardián del altar | Vencer a Cerbero y dejar las cinco ofrendas |
| 5 · La dimensión de Zak | Vencer al Rey Mago |
| 6 · El trono | Vencer a Zak y cruzar su portal |
| 7 · Los tres dioses | Hablar con Don Ramón y encontrar la puerta escondida con la gema |
| 8 · El templo sagrado | Vencer al Tritón, a Medusa y al Centauro |
| 9 · La tierra de los dioses | Abrir el portal celeste en el altar circular y cruzarlo |

Al cruzar el portal de Zak por primera vez caés en la aldea y no en tu casa: Zak se ríe y te dice que esta es tu nueva dimensión. Ahí la historia sigue con Don Ramón, que tiene un **!** sobre la cabeza. Al llegar a La tierra de los dioses queda en «Continuará…»; todo lo demás se sigue jugando. Terminar un capítulo también cuenta los anteriores, aunque te hayas salteado algún paso. Los objetivos del diario que no son de la historia (la primera compra, el herrero, el bestiario, la Espada Elemental) siguen en el diario con su guita.

Las partidas guardadas arrancan en el capítulo que les toca. Quien ya había vencido a Zak ve el final la próxima vez que cruce su portal.

## La llegada

Cada partida nueva empieza con una escena: estás en tu pieza jugando a la compu, la pantalla se apaga y una voz desconocida te invita a su juego. Tocás «Jugar», un portal violeta te chupa y caés en la plaza de Palihue City. Ahí **Don Ramón** te muestra las zonas de la dimensión inicial (la aldea, Los Yuyos, el Bosque profundo, las tres cuevas y el Altar del gobernante), con sus enemigos y sus jefes. Tu personaje aparece con la apariencia que elegiste.

Con **E**, **Espacio**, **Enter** o tocando la pantalla se adelanta; **Esc** o el botón **Saltear** la cortan. Se apaga en **Opciones y controles → Escena de llegada en las partidas nuevas**. Las partidas cargadas no la muestran.

## Apariencia

Al elegir el personaje, **✂ Apariencia** cambia cómo se ve sin tocar sus estadísticas ni su habilidad. También se cambia en plena partida desde la pausa; queda en la partida al guardarla.

- **Conjuntos:** 48 conjuntos de ropa (24 masculinos y 24 femeninos), que cualquier personaje puede usar, y 6 trajes de las fechas especiales.
- **Los vistosos se desbloquean con medallas** de la partida. La ropa de todos los días es libre (Abrigo de aventurero, Caperuza roja, los dos Exploradores, Gabardina, Cazadora de cuero, Campera azul, Saco oscuro, Buzo rojo, Rebelde pelirroja, Camisa y tiradores, Uniforme escolar, Traje violeta y Vestido negro). Cada par masculino y femenino pide la misma medalla: Caballero/Caballera de plata, *Anteojos rotos* (el Capo); Médico/Médica de la peste, *Colmillo partido* (la Yarará); Armadura carmesí, *Estaca de madera* (el Chupasangre); Bárbaro/Cazadora de las pieles, *Montaña rota* (el Gólem); Templario/Sacerdotisa, *Tres huesos* (Cerbero); Hechicero encapuchado/Bruja violeta, *Sombrero caído* (el Rey Mago); Armadura del abismo, *El trono tiembla* (Zak); Paladín/Paladina dorada, *Corona partida* (Zak furioso); Ronin/Sacerdotisa del santuario, *Filo elemental*; Mago/Maga azul, *Primer hechizo*; Encapuchado blanco/Doncella de hielo, *Corazón de escarcha*; Sacerdote/Ángel, *Elegido del cielo*; Espectro, *Se me heló la sangre*; Asesino/Asesina de la bufanda, *Devolución*; Ninja/Kunoichi, *Te la devuelvo*; Druida/Dríade, *Familia numerosa*; Brujo del sombrero/Hechicera violeta, *Truco y retruco*. Los bloqueados se ven con candado y el nombre de la medalla. Si ya tenías puesto uno bloqueado, lo seguís usando hasta que lo cambies. En una partida nueva solo está la ropa libre.
- **Cabeza y ropa por separado:** la cabeza de un conjunto con la ropa de otro, o con la cabeza o la ropa original del personaje.
- **Enterizos:** tres conjuntos no se separan porque son de una sola pieza: los dos Espectros (calavera y humo en vez de piernas) y el Hechicero encapuchado. Si cambiás una parte de un enterizo, la otra pasa a ser del mismo conjunto.
- Los conjuntos se dibujan con el mismo cuerpo que los personajes: caminan, atacan y ruedan igual, y las túnicas, polleras, capas, alas y bufandas se mueven al caminar.
- Con un conjunto puesto no se ve la armadura de El Taller, pero sigue protegiendo igual.

Cada conjunto está descripto en `src/outfits.js` (pelo, lo que lleva en la cabeza, colores y capas de ropa) y se dibuja en `src/render.js`. Están inspirados en `tools/outfits-sheet.png`, que queda como referencia de los colores.

## Personajes

| Personaje | Vida | Fuerza | Velocidad | Resistencia | Inteligencia |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gero | 105 | 5 | 15 | 15 | 5 |
| Paco | 100 | 6 | 15 | 20 | 10 |
| Fede | 90 | 4 | 30 | 5 | 15 |
| Pepe | 100 | 6 | 15 | 15 | 15 |
| Tena | 100 | 2 | 20 | 5 | 5 |
| Dante | 110 | 8 | 5 | 20 | 15 |
| Mer | 85 | 5 | 30 | 20 | 10 |

- **Gero — Fé Judía:** recupera 5 de vida por segundo y gana 25 de velocidad durante 5 segundos. Si con el bono supera 100 de velocidad, salta a la banda Extraordinaria. Las ratas lo ignoran hasta que las golpea. Su experiencia parte de ×0,75.
- **Paco — Afecto animal:** encanta animales cercanos durante 10 segundos; se apartan y le dan 2 de fuerza por animal. En los Yuyos sus estadísticas aumentan 15%. La resistencia le rinde 10% menos para correr.
- **Fede — Último aliento, pasiva:** con 30% de vida o menos gana 15% de velocidad y resistencia. Las serpientes tienen solo 15% de probabilidad de envenenarlo. La resistencia le rinde 20% menos para correr.
- **Pepe — DeboraMundos, pasiva:** derrotar un enemigo recupera 5 de vida y da 15% de velocidad por 3 segundos. Gana 50% más de experiencia. Los perros le hacen 10% más de daño y lo ralentizan 20%.
- **Tena — Baile del 7-0:** aturde a los enemigos cercanos durante 7 segundos. Las ratas huyen de él. Con tres o más perseguidores pierde 10% de todas las estadísticas salvo vida.
- **Dante — Tobi:** golpea el suelo tres veces con un enorme bastón de carne; cada onda les pega a los enemigos cercanos el doble de su golpe normal (crece con la fuerza, el arma y su nivel) e ignora la armadura. Gana 1 de fuerza automática por nivel además del punto a elección. Se mueve 10% más lento.
- **Mer — Madre tierra:** invoca 3 espíritus del bosque durante 7 segundos. La siguen y les pegan 2 veces por segundo a los enemigos que estén a 150 píxeles o menos de ella, con el 150% de su daño (el de su arma, contando armadura del enemigo y bloqueos). Cada espíritu toma un enemigo distinto mientras alcancen. Son inmortales: los enemigos no los ven ni los pueden atacar. Las serpientes la ignoran hasta que ella o sus espíritus las golpean. Las quemaduras le hacen 50% más de daño.

**Nombre y apariencia:** la lista de habilidades nombra a Pepe y la descripción física nombra a Martín. Para mantener los seis personajes, Pepe usa el disfraz de pollo atribuido a Martín.

Las habilidades activas tienen enfriamiento: Gero **25 s**, Paco **30 s**, Tena **26 s**, Dante **28 s** y Mer **45 s**. Las habilidades de Fede y Pepe se activan automáticamente al cumplir su condición. Las bonificaciones temporales se calculan sobre los valores base: no se acumulan de forma permanente.

## Estadísticas y progresión

**Ninguna estadística del personaje tiene tope**: vida, fuerza, velocidad, resistencia, inteligencia y nivel pueden crecer sin límite. La velocidad rinde cada vez menos pasado 100 y la resistencia deja de alargar la carrera en 80 (ver sus tablas).

**Veteranía.** Desde el nivel 8, los enemigos ganan vida y fuerza extra por nivel; tu personaje crece al mismo ritmo para que el juego nunca se vuelva imposible:

- Tu **daño** se multiplica por `1 + 0,04 × (nivel − 8)`, lo mismo que la vida extra de los enemigos.
- Tu **vida máxima** se multiplica por `1 + 0,005 × (nivel − 8)`, lo mismo que su fuerza extra.

En nivel 20 pegás ×1,48 y tenés ×1,06 de vida; en nivel 40, ×2,28 y ×1,16. La ficha (C) muestra tu veteranía.

**Poder de golpe.** La fuerza cuenta entera hasta 10; después rinde cada vez menos: `10 + 4 × (√(fuerza − 6) − 2)`. Con 20 de fuerza pegás como con 17; con 50, como con 28,5; con 100, como con 40,8. Todas las armas parten del poder de golpe. La ficha (C) lo muestra.

Cada nivel cuesta más que el anterior: `(100 + 50·n + 5·n²)` XP, con `n = nivel − 1`, y desde el nivel 50 además ×1,03 por nivel. El nivel 2 requiere **100 XP**, el 3 **155**, el 10 **955**, el 50 **14 555** y el 100 unas **237 000**. La experiencia sobrante se conserva, incluso si una recompensa permite subir varios niveles.

Los enemigos comunes suman un 6% de su experiencia base por nivel; los jefes, un 12%, y su base es mucho mayor (Capo 650, Yarará 600, Chupasangre 1100, Gólem 1500, Cerbero 2000, Zak 8000).

Cada nivel concede **2 de vida máxima** y **un punto de mejora**. Un punto suma 1 a fuerza, velocidad, resistencia o inteligencia, o 5 a vida. Dante gana además 1 de fuerza automático; si elige fuerza también, obtiene 2 en total.

La inteligencia aporta un escalón cada 10 puntos:

`multiplicador = 1 + 0,20 × floor(inteligencia / 10)`

Gero reemplaza la base 1 por 0,75. Pepe multiplica el resultado completo por 1,5. Por ejemplo, con 15 de inteligencia, un personaje común recibe ×1,20 y Pepe ×1,80.

### Velocidad

| Velocidad efectiva | Tiempo entre golpes | Movimiento base |
| --- | ---: | --- |
| Menor que 15 | 3 s | Lento |
| 15 a menos de 30 | 2 s | Moderado |
| 30 a menos de 60 | 1 s | Normal |
| 60 a 100 | 0,5 s | Rápido |
| Más de 100 | `0,25 + 25 / velocidad` s (200: 0,375 s) | Veloz: `178 − 3000 / velocidad` px/s (200: 163) |
| Más de 100, durante Fé Judía | 0,25 s | Extraordinario |

Las bandas establecen pasos base de 72, 92, 118 y 148 píxeles por segundo. Pasado 100, cada punto sigue sumando pero cada vez menos: el golpe se acerca a 0,25 s y el paso a 178 sin llegar nunca. La banda extraordinaria de Gero llega directo a **178 píxeles por segundo** y 0,25 s. Los cambios porcentuales temporales afectan directamente al movimiento para que se sientan incluso dentro de una banda; el intervalo de ataque sigue la banda de velocidad efectiva.

Correr aumenta el movimiento **25%**. Tras dejar de correr durante **2 segundos**, la energía comienza a recuperarse. Agotarla por completo bloquea la carrera por **10 segundos**, mientras la barra vuelve a llenarse.

### Resistencia

La resistencia es **solo la energía**: cuánto podés correr antes de agotarte. Ya no protege de los golpes; eso lo hace la [armadura](#armaduras).

| Resistencia efectiva | Carrera hasta agotarse |
| --- | ---: |
| Menor que 15 | 3 s |
| 15 a menos de 30 | 5 s |
| 30 a menos de 60 | 7 s |
| 60 a menos de 80 | 10 s |
| 80 o más | 12 s |

Paco corre el **90%** de lo que marca su banda; Fede, el **80%**.

### Armaduras

La armadura resta su valor a cada golpe, con un mínimo de **1 de daño por golpe**. El veneno, el desangrado y las quemaduras la ignoran. Contra Zak funciona distinto: baja la parte de tu vida que se lleva cada golpe (ver **El Trono de Zak**). Se fabrican en El Taller, **en orden**: cada una necesita la anterior y protege más.

| Armadura | Armadura | Costo |
| --- | ---: | --- |
| 🪵 Madera | 2 | 20 madera + 40 de guita |
| ⛓ Hierro | 4 | 20 hierro + 5 madera + 80 |
| 🟨 Oro | 6 | 20 oro + 5 hierro + 120 |
| 💎 Diamante | 9 | 20 diamante + 5 oro + 160 |
| 🔮 Piedra elemental | 13 | 3 Piedras Elementales + 10 diamante + 10 oro + 250 |
| 🎅 Traje de Papá Noel | 11 | 90 regalos (Navidad); +10% de movimiento |
| 🐇 Botas de conejo | 10 | 120 huevos (Pascuas); rodás más lejos y gastás menos |
| 💀 Túnica de la Parca | 11 | 800 dulces + 6 almas (Halloween); 10% de que un golpe te atraviese |

Las tres de las fechas se ponen y se sacan en la bolsa; mientras tenés una puesta, reemplaza a la del Taller.

La que tenés puesta se ve en el personaje: hombreras y cinturón del color del material. El vino de la abuela suma 3 más mientras dura. Los enemigos no cambian: su armadura sigue saliendo de su resistencia.

## Enemigos

Casi todos comparten un radio de detección de **195 píxeles**. Tienen **el mismo nivel que tu personaje** y no corren ni gastan energía. Su vida final es un **45% más** que la de esta tabla. Desde el nivel 8, además, cada nivel les suma **4% de vida y 0,5% de fuerza** (`vida × (1 + 0,04 × (nivel − 8))`, `fuerza × (1 + 0,005 × (nivel − 8))`). El daño de los enemigos comunes es el **75%** de su fuerza final; el de los jefes, el **71%** (Zak, el **68%**). Así el final del juego sigue siendo exigente. La vida de los enemigos no tiene tope; fuerza, velocidad y resistencia sí (100 antes del extra).

| Enemigo | Vida | Fuerza | Velocidad | Resistencia | Aumento por nivel: V / F / Vel / R |
| --- | ---: | ---: | ---: | ---: | --- |
| Chorro | 100 | 5 | 15 | 10 | +1,5 / +0,5 / +1 / +1 |
| Perro | 60 | 3 | 30 | 20 | +0,75 / +0,25 / +1,5 / +1 |
| Serpiente | 35 | 5 | 25 | 5 | +0,5 / +1 / +1 / +0,25 |
| Rata | 10 | 1 | 40 | 0 | +0,25 / +0,4 / +1 / +0,25 |
| Murciélago | 40 | 6 | 45 | 15 | +1,5 / +0,5 / +1 / +0,5 |
| Araña | 35 | 6 | 26 | 35 | +0,5 / +0,4 / +0,5 / +1 |
| Gusano de tierra | 100 | 10 | 18 | 62 | +4 / +0,75 / +0,5 / +1 |
| Esqueleto con escudo | 100 | 18 | 8 | 35 | +1,5 / +1 / +0,2 / +1 |
| Esqueleto arquero | 1 | 18 | 30 | 0 | +0 / +1 / +0,5 / +0 |
| Mago | 90 | 18 | 14 | 20 | +2,5 / +1 / +0,3 / +0,8 |
| Armadura viviente | 420 | 30 | 5 | 75 | +12 / +1,4 / +0,1 / +1 |
| Libro volador | 32 | 14 | 40 | 5 | +1 / +0,8 / +0,5 / +0,3 |
| Duende ilusionista | 110 | 20 | 32 | 20 | +2 / +1 / +0,5 / +0,8 |
| Gárgola | 300 | 28 | 26 | 70 | +8 / +1,2 / +0,3 / +1 |
| Sombra de Zak | 160 | 24 | 30 | 30 | +3 / +1 / +0,4 / +0,8 |
| Mimic | 240 | 30 | 22 | 55 | +6 / +1,2 / +0,3 / +1 |
| Caníbal | 150 | 8 | 20 | 22 | +2,25 / +0,9 / +0,8 / +1 |

- Los **chorros** atacan con cuchillo y no retroceden al recibir golpes.
- Los **perros** reducen el movimiento un 15% durante 4 segundos; contra Pepe, un 20%.
- Las **serpientes** tienen 40% de probabilidad de envenenar, salvo el 15% contra Fede. El veneno causa 2 de daño por segundo durante 5 segundos; aumenta 1 por nivel de serpiente. Una nueva aplicación reinicia los 5 segundos.
- Las **ratas** se prenden del cuerpo por 3 segundos y luego saltan hacia atrás antes de intentar prenderse otra vez. Prendidas muerden al 60% de su fuerza y como mucho una vez cada 0,9 s.
- Los **murciélagos** (Cueva Profunda) vuelan en zigzag y muerden rápido.
- Las **arañas** (Cueva Profunda) tienen 15% de probabilidad de envenenar como las serpientes (5% contra Fede). Su caparazón absorbe 4 de daño por golpe.
- Los **gusanos de tierra** (Las Entrañas) esperan enterrados, salen cuando te acercás a unos 120 píxeles y absorben 6 de daño por golpe. Reaparecen a los 90 segundos. Para pelear cómodo en los niveles profundos conviene llevar armas mejoradas.
- Los **esqueletos con escudo** (cementerio) son lentos, pegan fuerte y tienen 15% de probabilidad de bloquear cada golpe.
- Los **esqueletos arqueros** (cementerio) te ven desde 260 píxeles, disparan flechas cada 1,7 s y caminan un **30% más lento** que su velocidad. Recién se alejan cuando estás a menos de **110 píxeles**; entre 110 y 230 se mueven de costado. Sus flechas pegan un **75% más** que su fuerza (también por encima del tope de 100). Se rompen de un golpe.
- Los **magos** (Pueblo Mágico) se quedan quietos **2 s conjurando** (un anillo naranja se va llenando) y tiran una **bola de fuego** que pega un 50% más que su fuerza y **quema**. Caminan algo lento y siempre buscan distancia.
- Las **armaduras vivientes** (Pueblo Mágico) tienen mucha vida y armadura, caminan muy despacio y tardan en pegar: levantan la espada 1,1 s (círculo rojo) y **giran**, golpeando todo a su alrededor con el 150% de su fuerza.
- Los **libros voladores** (Biblioteca) andan de a cuatro: te rodean volando y se tiran en picada a picarte. Tienen poca vida.
- Los **duendes ilusionistas** (Biblioteca) se dividen en tres y saltan de costado cuando te acercás. Dos son **copias** idénticas: pegan la mitad, se deshacen de un golpe y no dan nada. Las copias desaparecen con el duende real, y cada 14 s se vuelve a dividir.
- Las **gárgolas** (Patio) parecen estatuas: mientras son de piedra no les entra ningún golpe. Se despiertan si pasás a menos de 90 píxeles o si les pegás; vuelan, apuntan 0,6 s (línea roja) y se tiran en picada con el 140% de su fuerza. Si te alejás, vuelven a su pedestal y se hacen piedra otra vez, con la vida llena.
- Las **sombras de Zak** (Patio) atraviesan las paredes y **copian tu último ataque** con 0,55 s de demora: si pegás cuerpo a cuerpo, te devuelven un zarpazo; si tirás con arco o piedra, te tiran un proyectil de sombra. Si no atacás, igual cada tanto te tantean.
- Los **mimics** salen de algunas carpas del Pueblo Mágico. Son lentos, muerden fuerte (130% de su fuerza), te frenan 2 s y sueltan buena guita.
- Los **caníbales** (Bosque profundo) tienen un **50% más de vida** que un chorro, algo de armadura y pegan más. Andan **de a 2 o 3**: cuando uno te ve, avisa al resto de su grupo. **Manada:** cuantos más hay juntos, más fuerte pegan. Uno solo pega su daño base; cada otro caníbal vivo a menos de 150 píxeles le suma un **25%** (dos juntos, ×1,25; tres, ×1,5), hasta el **doble**. Arriba de su cabeza se ve cuánto (X1,25, X1,5…). Se quedan a la distancia de la lanza, **apuntan medio segundo** (una línea roja y un **!**) y la clavan hasta unos 56 píxeles adelante, con el **125%** de su fuerza. Rodar lo esquiva y sirve para el contragolpe. Con menos del **15% de vida**, un **35%** de las veces salen corriendo durante 6 s (se les ven gotitas de sudor). **Si un caníbal te noquea**, un **10%** de las veces te roba una cosa que llevás encima: un arma (menos los puños), la armadura puesta, un amuleto puesto o **una sola unidad** de un consumible o de las hierbas. Nunca te roba al compañero. El aviso de la derrota dice qué se llevó. Lo tiene **ese grupo**: si volvés y los vencés a todos, te lo devuelven tal cual (el arma con su nivel).

Los ataques empujan a perros, serpientes y ratas; las ratas prendidas deben terminar su agarre. Los aumentos propios de vida de cada enemigo se aplican según la tabla, sin sumarles los 2 de vida automáticos del jugador. El daño de veneno también respeta el límite de fuerza de 100.

## Armas

| Arma | Dónde | Funcionamiento |
| --- | --- | --- |
| Puños | Desde el comienzo | Daño igual a fuerza, corto alcance; golpea en un área recta |
| Espada | Yuyos | Fuerza ×1,5, mismo alcance que los puños; golpea en abanico |
| Arco | Aldea | Proyectil de largo alcance; necesita 0,7 s de carga y respeta el intervalo de ataque |
| Piedra | Cueva | Proyectil con la mitad del alcance del arco; caminar 2 s recarga la munición. Es lo único que lastima a Zak durante la Tormenta de agonía |
| Espada Elemental | El Taller | Fuerza ×4,5, el mayor alcance cuerpo a cuerpo; golpea en abanico; se forja con 5 Piedras Elementales y materiales |
| ❄ Lanzanieves | Papá Noel (Navidad) | A distancia, fuerza ×1,1; frena a la mitad 2,5 s |
| 🔨 Martillo de chocolate | El Conejo de Pascua | Fuerza ×4 en abanico, lento; aturde 0,8 s a los enemigos comunes |
| 🏹 Arco de Centauro | El Centauro | A distancia, fuerza ×3,4; cada flecha envenena 2 s, cada 3 tiros salen dos flechas y 5% de las veces aparece el espíritu del Centauro 5 s: embiste, aturde y patea |
| 🔱 Tridente del Tritón | El Tritón | Fuerza ×8,5 en un área recta larga, un 75% más lento; cada 3 golpes desangra 2 s y 5% de las veces suelta una ola en abanico que empuja y deja pirañas 5 s |
| 🐍 Cabeza de Medusa | Medusa | Mantené atacar: un rayo en abanico que pega 8 veces por segundo. Después de 5 s seguidos frena a la mitad durante 3 s, y cada 10 s seguidos tiene un 10% de petrificar 5 s (petrificados también reciben daño) |
| ☠ Guadaña de la Parca | La Parca (Halloween) | Fuerza ×4 en un abanico largo; devuelve el 3% del daño como vida |
| 💀 Báculo de necromancia | La Parca (Halloween) | A distancia, fuerza ×1,5; cada 5 minutos levanta 3 esqueletos que pelean 30 s |

Las armas de las fechas especiales y las tres de los jefes del templo sagrado no tienen niveles ni se encantan, y se ven en la barra solo cuando las tenés.

Se interpretó «aumenta el daño en un ×0,5» como **50% adicional**, por lo que la espada multiplica por **1,5**.

### Encantamientos

Se encantan en la **mesa mágica**, arriba a la derecha de la Biblioteca del Rey Mago: el arco, la espada, la piedra y la Espada Elemental. Los puños, las armaduras y las armas de los jefes del templo, no. Cada arma lleva hasta **dos** encantamientos distintos.

| | Primer encantamiento | Segundo encantamiento |
| --- | --- | --- |
| Pide | El arma al nivel máximo (la Espada Elemental no tiene niveles) | Que ya tenga uno |
| Cuesta | ◉ 10.000 y la piedra del encantamiento | ◉ 15.000, la piedra y una runa de combinación |
| Tarda | 5 minutos | 7 minutos |

Mientras el arma está en la mesa no la podés usar. El tiempo es real: corre aunque cierres el juego. La mesa encanta un arma por vez.

| Encantamiento | Piedra | Cada golpes | Con suerte | Pasiva (con el arma en la mano) |
| --- | --- | --- | --- | --- |
| 🔥 Fuego | 🔴 Volcánica | 3: quema 2 s, daño cada 0,5 s | 10%: una ola de fuego que va lejos hacia adelante y quema | +15% de fuerza |
| ❄ Hielo | 🔵 Ártica | 3: −50% de movimiento 2 s | 5%: congela 3 s (jefes, 1 s) | +15% de resistencia y +2 de armadura |
| 🌿 Naturaleza | 🟢 Musgosa | 3: te devuelve un poco de vida | 10%: raíces que envenenan 3 s | +15% de vida máxima |
| ⚡ Rayo | 🟡 Relámpago | 5: les cae un rayo | 5%: onda eléctrica alrededor tuyo que daña, empuja lejos y deja quietos 0,8 s (jefes incluidos) | +15% de velocidad |

El efecto de cada golpe les llega a todos los enemigos de ese golpe. La ola de fuego y la onda eléctrica alcanzan a todos los que tocan. La suerte se tira en cada golpe que conecta.

**Piedras mágicas.** La **apagada** sale un 10% de las veces al picar cristal arcano en el Patio de las Gárgolas. Se prende **volcánica** (60%) cuando te pega una bola de fuego del Rey Mago, **ártica** (60%) cuando te congela, y **relámpago** siempre que te cae un rayo. La **musgosa** la suelta un caníbal el 3% de las veces.

**Baltasar, el hechicero**, está frente a una carpa de la Feria de las Almas. Saca un encantamiento por ◉ 2.500 en 5 minutos (uno por vez), vende la **runa de combinación** a ◉ 4.000 y despierta una piedra apagada: hay que bajar 10 magos y pagarle ◉ 10.000. Sale fuego, hielo o naturaleza, al azar; la de rayo no la despierta.

## Desarrollo y pruebas

Implementado con **HTML, CSS y JavaScript**, sin paquetes externos. El mundo se dibuja en Canvas 2D con gráficos pixel art creados por código; no requiere imágenes, tipografías ni sonidos descargados.

- `src/data.js`: personajes, enemigos, jefes, artículos del almacén y reglas puras de estadísticas, experiencia y mejoras.
- `src/world.js`: mapa, biomas, objetos y colisiones.
- `src/npcs.js`: vecinos y animales: dónde andan, cómo se ven y qué dicen.
- `src/pixel.js`: herramientas de pixel art: dibujo sin suavizado, contornos y destellos de sprites, fuente de píxeles propia, luces con tramado y ruido para el terreno.
- `src/render.js`: sprites, terreno, cámara y efectos visuales.
- `src/game.js`: simulación, movimiento, combate, esquiva, combos, monedas, tienda, jefes y habilidades.
- `src/items.js`: consumibles, amuletos, pedidos de los vecinos, pesca y las tiendas del Gaucho, Don Chiche y el Mercader del Vacío.
- `src/realm.js`: Patio de las Gárgolas, Biblioteca del Rey Mago y Feria de las Almas; sus enemigos, las runas, las carpas y las fogatas.
- `src/bosses.js`: el Chupasangre, el Gólem Minero, Cerbero y Zak; altar de ofrendas, portales e invocaciones.
- `src/weather.js`: el clima (lluvia, tormenta eléctrica y niebla), los rayos, el pasto en llamas y los esqueletos de la niebla.
- `src/companions.js` y `src/companions-art.js`: los compañeros, La guardería y Doña Herminia, y cómo se dibujan.
- `src/companion-levels.js`: los niveles de los compañeros, sus habilidades del nivel 5 y el entrenamiento.
- `src/kennel.js`: adentro de La guardería (corrales, mostrador y recorrido de Doña Herminia), el portal de salida del Santuario y el nido de la Yarará.
- `src/truco.js`: el truco a 15 con las almas de la Feria, las apuestas y las cartas españolas.
- `src/medals.js`: las medallas, sus dibujos y cuándo se ganan.
- `src/wanderer.js`: el vendedor ambulante, cuándo y dónde aparece y qué vende.
- `src/weekly.js`: el desafío semanal y su premio.
- `src/bestiary.js`: las historias del bestiario y qué enemigos venciste.
- `src/counter.js`: el contragolpe al rodar justo cuando te pegan.
- `src/forest.js`: el Bosque profundo, sus monos y caníbales, las frutas y Monin.
- `src/enchant.js`: los encantamientos de armas, las piedras mágicas, la mesa mágica y Baltasar.
- `src/events.js`: las fechas especiales (Navidad y Año Nuevo, Pascuas y Halloween): el calendario, los regalos, huevos, dulces y almas, las tiendas, los encargos de la Parca, los moáis, los diálogos, las armas, armaduras y mascotas de cada fecha, y la planta alta de La guardería.
- `src/events-art.js`: los dibujos de las fechas especiales: arbolito, nieve, disfraces, moáis, el fantasmita rebelde, las mascotas y las armas.
- `src/temple.js`: el templo sagrado (mapa, puertas, reliquias, portal), la charla de Don Ramón y las escenas.
- `src/temple-bosses.js`: el Tritón, Medusa y el Centauro: sus ataques y lo que sueltan.
- `src/temple-weapons.js`: el Arco de Centauro, el Tridente del Tritón y la Cabeza de Medusa.
- `src/temple-art.js` y `src/temple-sprites.js`: los dibujos del templo y de las escenas, y los de los jefes y las armas.
- `src/sky.js`: La tierra de los dioses: las islas, los ángeles y los animales, el puesto de Aurelio, el portal celeste y la manada de Licons.
- `src/sky-pets.js`: el Chansín y el Licon: cómo pelean según el arma, la danza curación y la montura.
- `src/sky-art.js`: los dibujos de La tierra de los dioses (el fondo en su propio lienzo, el castillo, los objetos y los ángeles).
- `src/fountains.js`: las fuentes grandes del medio de las zonas: el pozo de la plaza, la del Santuario y las dos del cielo.
- `src/pet-coats.js`: los colores de pelaje de los compañeros: cuáles hay, en qué nivel se desbloquean y cómo se pintan.
- `src/sky-beasts.js`: los animales del cielo (caballos alados, ciervos, fénix, Chansín y Licon) y las alas de plumas de los ángeles, con lo que hace cada animal cuando está quieto.
- `src/ui-sky.js`: el botón para montar al Licon.
- `src/ui.js`: menús, HUD, ficha, bolsa, diario y misiones, tienda, ranking, guardados y controles táctiles.
- `src/ui-extras.js`: la mesa de truco, el medallero, la página del compañero en la ficha, la guardería y la puerta del trono.
- `src/ui-codex.js`: el bestiario, el desafío semanal del diario y el vendedor ambulante.
- `src/ui-enchant.js`: las ventanas de la mesa mágica y de Baltasar, y lo de los encantamientos en la bolsa.
- `src/ui-events.js`: las tiendas de Papá Noel, el Conejo de Pascua y la Parca, los encargos de la Parca y lo de las fechas en la bolsa.
- `src/outfits.js`: los conjuntos de apariencia y cómo se combinan.
- `src/ui-looks.js`: la ventana para elegir la apariencia.
- `src/intro.js`: la escena de llegada de las partidas nuevas.
- `src/worlds.js` y `src/ui-worlds.js`: los mundos compartidos (servidor, tiempo real, los demás jugadores en el mapa, chat, regalos) y sus ventanas.
- `src/story.js`: la historia principal (capítulos, la escena final y su lugar en el diario). Para alargarla, se suman capítulos al final de `Z.STORY`.
- `src/ranking.js` y `src/config.js`: ranking local u online (Supabase).
- `src/cloud.js`: cuentas y partidas en la nube (Supabase), y el borrado de la cuenta.
- `sw.js`: el service worker que guarda los archivos del juego para que arranque sin conexión.
- `privacidad.html`: la política de privacidad (la pide Google Play).
- `.github/workflows/supabase-keepalive.yml`: lee el ranking dos veces por semana para que Supabase no pause el proyecto.
- `tests/rules.test.js`: 47 pruebas de reglas y casos límite.

Si ya tenés Node instalado:

```sh
node tests/rules.test.js
```

Abrí `tests/index.html` para ejecutar las 47 pruebas de reglas y las 339 pruebas de integración del motor en el navegador. El resultado detalla cada caso aprobado o fallido.

También se incluyen 200 pruebas de interfaz y de pixel art, 38 del ranking (con un servidor simulado), 44 de controles táctiles (en el celular horizontal y en vertical) , 48 de la nube y 66 de los mundos compartidos (las dos también con un servidor simulado) con Chrome y Python 3, sin librerías adicionales. El verificador abre un perfil temporal aislado; nunca usa tus guardados personales:

```sh
python tests/browser_check.py tests/index.html --script tests/engine.test.js
python tests/browser_check.py index.html --script tests/ui.test.js
python tests/browser_check.py index.html --script tests/ranking.test.js
python tests/browser_check.py index.html --script tests/cloud.test.js
python tests/browser_check.py index.html --script tests/worlds.test.js
python tests/browser_check.py index.html --touch --width 844 --height 390 --script tests/touch.test.js
python tests/browser_check.py index.html --touch --width 400 --height 850 --script tests/touch.test.js
python tests/browser_check.py index.html --screenshot .screenshots/menu.png
```

El verificador está preparado para la ubicación estándar de Chrome en Windows. El juego también funciona en otros sistemas con un navegador moderno.
