(async () => {
  'use strict';
  window.Zak.FORCE_EVENT = null; // Sin fecha especial: las pruebas no dependen del día (las de los eventos lo fijan en engine.test.js).
  window.ZAK_CONFIG = {supabaseUrl: '', supabaseKey: ''}; // Las pruebas nunca publican en el ranking real.
  const g=window.zakGame,results=[];
  const assert=(name,condition)=>{results.push({name,pass:!!condition});if(!condition)throw Error(name);};
  const clickText=text=>{const b=[...document.querySelectorAll('#modal-content button')].find(b=>b.textContent.trim()===text);if(!b)throw Error('No existe botón: '+text);b.click();};
  const close=()=>document.getElementById('close-modal').click();
  const wait=()=>new Promise(resolve=>setTimeout(resolve,40));
  cancelAnimationFrame(g.frame);g.settings.tutorial=false;g.settings.intro=false;
  assert('Menú inicial',g.state==='menu');
  document.getElementById('load-game').click();
  assert('Tres ranuras vacías deshabilitadas',document.querySelectorAll('.save-slot:disabled').length===3);close();
  document.getElementById('new-game').click();
  assert('Siete personajes seleccionables',document.querySelectorAll('.character-card').length===7);
  document.querySelector('[data-character="gero"]').click();document.getElementById('player-name').value='   ';document.getElementById('begin-adventure').click();
  assert('Sin apodo no se puede empezar',g.state!=='playing'&&document.getElementById('player-name').classList.contains('invalid'));
  document.getElementById('player-name').value='Probador';document.getElementById('begin-adventure').click();
  assert('Nueva partida de Gero nivel 1',g.state==='playing'&&g.player.characterId==='gero'&&g.player.level===1);
  const bow=g.world.pickups.find(p=>p.type==='bow');g.player.x=bow.x;g.player.y=bow.y;g.interact();
  assert('Recoger arco actualiza inventario y mapa',g.player.weapons.includes('bow')&&bow.collected&&g.player.weapon==='bow');
  const save=index=>{document.getElementById('pause-button').click();clickText('Guardar partida');document.querySelectorAll('.save-slot')[index-1].click();};
  save(1);assert('Ranura 1 guarda personaje y arma',JSON.parse(localStorage.getItem('zak.throne.save.1')).player.weapons.includes('bow'));close();
  const first=localStorage.getItem('zak.throne.save.1');
  g.newGame('dante');assert('Juego nuevo conserva guardado previo',localStorage.getItem('zak.throne.save.1')===first);save(2);close();
  g.newGame('paco');save(3);close();
  assert('Tres guardados independientes',['gero','dante','paco'].every((id,i)=>JSON.parse(localStorage.getItem('zak.throne.save.'+(i+1))).player.characterId===id));
  save(1);assert('Reemplazo pide confirmación concreta',document.getElementById('modal-title').textContent.includes('Reemplazar la ranura 1'));
  assert('No se sobrescribe antes de confirmar',localStorage.getItem('zak.throne.save.1')===first);clickText('Volver');close();close();
  const doomed=JSON.parse(localStorage.getItem('zak.throne.save.3')).player.runId;
  Zak.Ranking.saveLocal({run_id:doomed,player_id:'probador',name:'Paco',character:'paco',level:3,kills:5,bosses:0});
  document.getElementById('load-game').click();document.querySelector('[aria-label="Borrar la ranura 3"]').click();
  assert('Borrar avisa que sale del ranking',document.getElementById('modal-title').textContent.includes('Borrar la ranura 3')&&document.getElementById('modal-content').textContent.includes('eliminar del ranking'));
  clickText('Volver');assert('Volver no borra',!!localStorage.getItem('zak.throne.save.3'));
  document.querySelector('[aria-label="Borrar la ranura 3"]').click();clickText('Borrar partida');await wait();
  assert('Borrar quita la ranura y su fila del ranking',!localStorage.getItem('zak.throne.save.3')&&!Zak.Ranking.local().some(e=>e.run_id===doomed)&&document.querySelectorAll('.save-slot:disabled').length===1);close();
  document.getElementById('load-game').click();document.querySelectorAll('.save-slot')[0].click();
  assert('Cargar recupera personaje e inventario',g.state==='playing'&&g.player.characterId==='gero'&&g.player.weapons.includes('bow')&&g.currentSlot===1);
  g.player.points=1;document.getElementById('stats-button').click();const strength=g.player.stats.strength;document.querySelector('[aria-label="Mejorar Fuerza"]').click();
  assert('Mejorar atributo consume un punto',g.player.stats.strength===strength+1&&g.player.points===0);
  // v2.26: la ficha muestra solo al personaje: retrato, estadísticas, habilidad, ventaja y desventaja.
  {const sheet=document.getElementById('modal-content'),text=sheet.textContent,c=character=>Zak.CHARACTERS.find(x=>x.id===character);
   assert('La ficha tiene el retrato del personaje en un recuadro',!!sheet.querySelector('.sheet-frame canvas.sheet-portrait'));
   assert('La ficha muestra habilidad, ventaja y desventaja',text.includes(c(g.player.characterId).ability)&&text.includes(c(g.player.characterId).advantage)&&text.includes(c(g.player.characterId).disadvantage));
   assert('La ficha ya no muestra guita, objetos ni reliquias',!/◉|Monedas|Materiales|Ofrendas|Bolsa:|Llaves del trono|Amuletos/.test(text));
   assert('La ficha tiene dos páginas: tu personaje y tu compañero',document.querySelectorAll('.sheet-tab').length===2);}
  close();
  assert('Ya no hay mapa',!document.getElementById('map-button'));
  g.state='playing';document.getElementById('world').dispatchEvent(new KeyboardEvent('keydown',{key:'m',bubbles:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key:'m'}));
  assert('La M no abre nada',document.getElementById('modal-overlay').classList.contains('hidden'));
  document.getElementById('journal-button').click();assert('El diario muestra los objetivos (los enemigos están en el bestiario)',document.querySelectorAll('.journal-task').length===g.quests().length);
  assert('El diario tiene los bloques de medallero, bestiario y misiones',['journal-medals','journal-bestiary','journal-missions'].every(c=>document.querySelector('.journal-blocks .'+c)));close();
  const coins=g.player.coins;assert('Hay recompensas para reclamar',!document.getElementById('journal-badge').classList.contains('hidden')||g.unclaimedRewards().length>0);
  document.getElementById('journal-button').click();const claim=document.querySelector('.quest-claim');claim.click();
  assert('Reclamar en el diario suma guita',g.player.coins>coins&&document.querySelector('.shop-message').textContent.includes('guita'));close();
  g.emit('toast',{message:'Primero'});g.emit('toast',{message:'Segundo'});
  const toasts=document.querySelectorAll('#toast-container .toast');assert('Un aviso nuevo reemplaza al anterior',toasts.length===1&&toasts[0].textContent==='Segundo');
  document.getElementById('toast-container').replaceChildren();g.settings.notices=false;g.emit('toast',{message:'Oculto'});
  assert('Sin avisos no aparecen carteles',!document.querySelector('#toast-container .toast'));g.settings.notices=true;
  const hudWait=()=>new Promise(r=>setTimeout(()=>{g.emit('tick');r();},120));g.settings.tips=false;g.player.x=1062;g.player.y=1462;await hudWait();
  assert('Sin tips no se muestra la tecla para interactuar',!!g.nearbyAction()&&document.getElementById('interaction-hint').classList.contains('hidden'));
  g.settings.tips=true;await hudWait();assert('Con tips vuelve la tecla',!document.getElementById('interaction-hint').classList.contains('hidden'));
  // El reloj del HUD: día, tarde, noche, luna roja y dimensión de Zak.
  const clock=document.getElementById('hud-time'),clockAt=async(minutes,moon=false,place=null)=>{const biome=g.biome;g.player.playTime=minutes*60;g.player.bloodMoon=moon;g.player.moonNight=moon?0:-1;if(place)g.biome=place;await hudWait();const shown=clock.textContent,red=clock.classList.contains('blood-moon'),statuses=document.getElementById('status-effects').textContent;g.biome=biome;return{shown,red,statuses};};
  assert('A la mañana el reloj dice Día',/☀ DÍA · 08:00/.test((await clockAt(0)).shown));
  assert('A las 15:00 dice Tarde',/TARDE · 15:00/.test((await clockAt(7)).shown));
  const plainNight=await clockAt(13);assert('A las 21:00 dice Noche, sin luna roja',/☾ NOCHE · 21:00/.test(plainNight.shown)&&!plainNight.red&&!/Luna roja/.test(plainNight.statuses));
  const redNight=await clockAt(13,true);assert('Con luna roja se ve en rojo y entre los estados',/LUNA ROJA · 21:00/.test(redNight.shown)&&redNight.red&&/Luna roja/.test(redNight.statuses));
  const eternal=await clockAt(1,false,'magic');assert('En la dimensión de Zak siempre es de noche, aunque afuera sea de día',/NOCHE ETERNA/.test(eternal.shown)&&!/☀/.test(eternal.shown));
  const realmMoon=await clockAt(13,true,'throne');assert('Desde la v2.24 la luna roja también llega a la dimensión de Zak',/NOCHE ETERNA · LUNA ROJA/.test(realmMoon.shown)&&realmMoon.red&&/Luna roja/.test(realmMoon.statuses));
  await clockAt(0);
  // Charla con un vecino: el aviso en pantalla, la tecla de verdad y el cuadro de diálogo.
  const press=key=>{for(const type of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(type,{key,bubbles:true}));};
  const gaucho=g.world.npcs.find(n=>n.kind==='gaucho');Object.assign(g.player,{x:gaucho.x,y:gaucho.y+24});g.biome='village';await hudWait();
  assert('Cerca del gaucho, el aviso invita a hablar',document.getElementById('interaction-hint').textContent.includes('Hablar con el gaucho'));
  press('e');g.update(.4);await hudWait();
  assert('La E abre el diálogo y se esconde el HUD',g.cutscene&&g.cutscene.line.text.startsWith('Como me gustaría')&&document.body.classList.contains('cutscene'));
  g.renderer.draw(g,0);press(' ');g.renderer.draw(g,0);
  assert('Con Espacio se completa el texto sin cerrar',!!g.cutscene);
  press('e');await hudWait();
  assert('Otra tecla cierra el diálogo y vuelve el HUD',!g.cutscene&&!document.body.classList.contains('cutscene'));
  localStorage.setItem('zak.throne.save.3','{roto');document.getElementById('load-game').click();
  assert('Ranura dañada no puede cargarse',document.querySelectorAll('.save-slot')[2].disabled);close();close();
  const time=g.time;document.getElementById('pause-button').click();g.update(1);
  assert('Pausa detiene la simulación',g.time===time&&g.state==='paused');close();
  await wait();
  // Pixel art: nada de suavizado, escala entera y letra propia para todos los textos del juego.
  const Px=Zak.Pixel,sheet=document.createElement('canvas');sheet.width=sheet.height=120;const pen=Px.install(sheet.getContext('2d'));
  const onlySolid=()=>{const data=pen.getImageData(0,0,120,120).data;for(let i=3;i<data.length;i+=4)if(data[i]!==0&&data[i]!==255)return false;return true;};
  Px.scale=1.6;Zak.drawCharacter(pen,{x:40,y:70,characterId:'dante',dir:'right'},0,true);Px.scale=1;
  assert('Un sprite escalado no deja píxeles semitransparentes',onlySolid());
  pen.fillStyle='#fff';pen.strokeStyle='#fff';pen.lineWidth=3;pen.setLineDash([5,4]);pen.beginPath();pen.ellipse(70,70,30,18,.4,0,Math.PI*2);pen.stroke();pen.setLineDash([]);pen.beginPath();pen.moveTo(10,10);pen.arc(10,10,25,.2,1.2);pen.closePath();pen.fill();
  assert('Trazos y rellenos curvos salen sin antialiasing',onlySolid());
  {// v2.31: al picar solo se ve el pico, con la cabeza del material de la herramienta, y no el arma.
   const colors=player=>{pen.clearRect(0,0,120,120);Zak.drawCharacter(pen,{x:60,y:80,characterId:'dante',dir:'right',weapon:'sword',...player},0,false);const d=pen.getImageData(0,0,120,120).data,set=new Set();for(let i=0;i<d.length;i+=4)if(d[i+3])set.add('#'+[d[i],d[i+1],d[i+2]].map(v=>v.toString(16).padStart(2,'0')).join(''));return set;};
   const armed=colors({}),gold=colors({gather:{tool:'pickaxe',tick:.2},pickaxe:4}),stone=colors({gather:{tool:'pickaxe',tick:.2},pickaxe:2}),axe=colors({gather:{tool:'axe',tick:.2},axe:5});
   assert('Con la espada en la mano se ve la espada',armed.has('#8faeaf'));
   assert('Picando se guarda la espada',!gold.has('#8faeaf')&&!gold.has('#d9e5cc'));
   assert('El pico de oro es dorado y el de piedra, gris',gold.has('#e5b636')&&!gold.has('#8a8f96')&&stone.has('#8a8f96')&&!stone.has('#e5b636'));
   assert('El hacha de diamante es celeste',axe.has('#6fdcec'));}
  {// v2.32: las partículas de ambiente viven en celdas fijas del mundo: mover la cámara no las mueve.
   const cells=ox=>{const list=[];Zak.Draw.ambientCells(ox,0,640,360,(bx,by)=>list.push(bx+','+by));return list;},a=cells(0),b=cells(64);
   assert('Mover la cámara no corre las celdas de las partículas',a.filter(k=>b.includes(k)).length>=a.length-6&&a.every(k=>Number(k.split(',')[0])%Zak.Draw.AMBIENT_CELL===0));
   // El nido tiene huevos (blancos con manchitas violetas) y las piezas de la guardería se dibujan.
   pen.clearRect(0,0,120,120);Zak.drawExtraObject(pen,{type:'nest',x:30,y:50,w:46,h:18},0);const d=pen.getImageData(0,0,120,120).data,set=new Set();for(let i=0;i<d.length;i+=4)if(d[i+3])set.add('#'+[d[i],d[i+1],d[i+2]].map(v=>v.toString(16).padStart(2,'0')).join(''));
   assert('El nido de la Yarará muestra sus huevos moteados',set.has('#ece3c6')&&set.has('#8a6bb0')&&set.has('#4a3622'));
   assert('Las piezas de la guardería tienen su dibujo',['kwall','kfence','kcounter','kbell','kdoghouse','kbed','kperch','kfruit','kores','kcart','klamp','khay','krug','kstraw','ksand','kgravel','kgrass','kpalm','kswing','kbananas','kbamboo','kivy','kjfern','kjflower','kmush','kmossrock'].every(type=>Zak.drawExtraObject(pen,{type,x:10,y:60,w:30,h:12},0)));}
  const missing=[];
  for(const text of ['abcdefghijklmnñopqrstuvwxyzáéíóúü¿?¡!.,:;-+/()%0123456789','ABCDEFGHIJKLMNÑOPQRSTUVWXYZÁÉÍÓÚÜ«»…$',...g.world.objects.map(o=>o.label||''),...g.world.npcs.map(n=>n.name||''),...Zak.CHARACTERS.map(c=>c.name),...Object.values(Zak.OFFERINGS).map(o=>o.icon),'♪♫☠✦▸▼▲⚒✝≈✓🗝'])
    for(const ch of Array.from(text))if(!Px.hasGlyph(ch))missing.push(ch);
  assert('La fuente de píxeles dibuja todos los textos del juego: '+missing.join(''),missing.length===0);
  assert('La fuente chica también escribe nombres y carteles',[...g.world.objects.map(o=>o.label||''),...g.world.npcs.map(n=>n.name||'')].every(text=>Array.from(text).every(ch=>Px.hasGlyph(ch,6))));
  g.renderer.resize(true);const world=document.getElementById('world'),scale=world.getBoundingClientRect().width*devicePixelRatio/world.width;
  assert('Con lugar suficiente, cada píxel del juego mide un número entero de píxeles reales',Math.abs(scale-Math.round(scale))<.01);
  // v2.19: bolsa, amuletos, pedidos y tiendas de los vecinos.
  if(!document.getElementById('modal-overlay').classList.contains('hidden'))close();
  g.state='playing';g.addItem('water',2);g.addItem('dorado',1);g.player.selectedItem='water';await new Promise(resolve=>setTimeout(resolve,120));g.emit('tick');
  assert('El HUD muestra el objeto elegido',document.getElementById('hud-item').textContent.includes('💧'));
  document.getElementById('bag-button').click();
  assert('La bolsa muestra los objetos y todos los amuletos',document.querySelectorAll('#modal-content .bag-item').length===2+Object.keys(Zak.AMULETS).length);
  {const text=document.getElementById('modal-content').textContent;
   assert('La bolsa muestra armas, equipo, materiales y reliquias',['Armas','Equipo y herramientas','Materiales','Reliquias','Llave del trono'].every(t=>text.includes(t))&&document.querySelectorAll('.bag-tile').length>=Object.keys(Zak.MATERIALS).length+Object.keys(Zak.OFFERINGS).length);
   assert('La bolsa no muestra la guita, los pedidos ni los compañeros',!new RegExp('◉ '+g.player.coins+'(?!\\d)').test(text)&&!/Tu guita|Pedidos en curso|Compañeros|Firulais/.test(text)&&!document.querySelector('#modal-content .bag-coins'));}
  clickText('Usar');assert('Usar desde la bolsa gasta uno y la bolsa sigue abierta',g.itemCount('water')===1&&!document.getElementById('modal-overlay').classList.contains('hidden'));close();
  const tito=g.world.npcs.find(n=>n.name==='Tito');g.emit('npc',{npc:tito});
  assert('Tito cuenta su pedido',(document.querySelector('.request-box')||{}).textContent?.includes('Leña para el horno'));
  clickText('Aceptar el pedido');assert('Aceptar el pedido lo deja en curso',g.requestState('tito')==='active');close();
  g.state='playing';document.getElementById('journal-button').click();document.querySelector('.journal-missions').click();
  assert('El bloque de misiones del diario muestra los pedidos en curso',document.getElementById('modal-title').textContent==='Misiones'&&document.getElementById('modal-content').textContent.includes('Leña para el horno')&&document.getElementById('modal-content').textContent.includes('Para Tito'));
  close();assert('Cerrar las misiones vuelve al diario',/DIARIO DE VIAJE/.test(document.querySelector('.modal-eyebrow').textContent)&&!!document.querySelector('.journal-blocks'));
  {const card=document.querySelector('.journal-story'),st=g.story();
   assert('El diario muestra la historia con el capítulo actual',!!card&&card.textContent.includes(st.current.title)&&card.textContent.includes('CAPÍTULO '+st.current.number));
   card.click();const text=document.getElementById('modal-content').textContent;
   assert('La ventana de la historia muestra los capítulos y oculta los que faltan',document.getElementById('modal-title').textContent==='Historia'&&text.includes('Capítulo 1')&&text.includes('???')&&text.includes(st.next.title));
   close();Zak.UI.updateHud(true);assert('El recuadro del HUD dice el capítulo y el próximo paso',/CAP\. \d/.test(document.getElementById('quest-chapter').textContent)&&document.getElementById('quest-current').textContent===st.next.title);close();}
  const merchant=g.world.npcs.find(n=>n.shop==='merchant');g.player.coins=5000;g.emit('npc',{npc:merchant});
  document.querySelector('#modal-content [aria-label="Conseguir Segundo engarce"]').click();
  assert('El Mercader del Vacío vende el segundo engarce',g.player.amuletSlots===2&&g.player.coins===1000);close();

  // v2.21: medallero, truco con las almas, nombre de los compañeros y la puerta del trono.
  if(!document.getElementById('modal-overlay').classList.contains('hidden'))close();
  g.state='playing';g.awardMedal('capo',true);document.getElementById('world').dispatchEvent(new KeyboardEvent('keydown',{key:'l',bubbles:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key:'l'}));
  assert('L abre el medallero con todas las medallas',document.querySelectorAll('#modal-content .medal-card').length===Zak.MEDALS.length&&document.querySelectorAll('#modal-content .medal-card.locked').length===Zak.MEDALS.length-g.player.medals.length);
  assert('El medallero muestra primero las que ganaste, con su barra',!document.querySelector('#modal-content .medal-card').classList.contains('locked')&&!!document.querySelector('.medal-progress .sheet-xp'));close();
  g.state='playing';document.getElementById('journal-button').click();
  assert('El diario lleva al medallero',[...document.querySelectorAll('#modal-content button')].some(b=>b.textContent.includes('Medallero')));close();
  const soul=g.world.npcs.find(n=>n.id==='truco');g.player.coins=600;g.emit('npc',{npc:soul});
  assert('Las almas ofrecen jugar al truco con apuestas',document.querySelectorAll('#modal-content .truco-bets button').length===Zak.TRUCO.bets.length&&document.querySelector('[aria-label="Apostar 1000 de guita"]').disabled);
  document.querySelector('[aria-label="Apostar 100 de guita"]').click();
  assert('La mesa de truco muestra tus cartas y el tanteador',g.truco&&g.player.coins===500&&document.querySelector('.truco-score')&&document.querySelectorAll('.truco-card').length+g.truco.match.hand.played.player.length===3);
  {const m=g.truco.match;if(!g.trucoGhostTurn()){document.querySelector('.truco-card:not(:disabled)')&&document.querySelector('.truco-card:not(:disabled)').click();}
   const moves=()=>m.log.length+'/'+m.hand.played.ghost.length+'/'+JSON.stringify(m.hand.pending)+'/'+m.hand.finished;const before=moves();const turn=g.trucoGhostTurn();await new Promise(r=>setTimeout(r,300));
   assert('El alma no juega al instante',!turn||moves()===before);
   if(turn){await new Promise(r=>setTimeout(r,1300));assert('El alma juega después de pensarlo',moves()!==before&&document.querySelector('.truco-felt'));}
   assert('Los tantos se anotan con fósforos',document.querySelectorAll('.truco-tally canvas').length===2);}
  close();assert('Levantarse a la mitad pide confirmación',document.getElementById('modal-title').textContent.includes('levantás'));
  clickText('Levantarme');assert('Al levantarte perdés lo apostado',!g.truco&&g.player.coins===500);
  g.state='playing';g.player.pets.bat={name:'Draco'};g.emit('namePet',{pet:'bat'});
  const petInput=document.getElementById('pet-name');assert('Al domesticar se le pone nombre',petInput&&petInput.value==='Draco');
  petInput.value='Batito';clickText('Ponerle el nombre');assert('El nombre queda guardado',g.petName('bat')==='Batito');
  // v2.26: segunda página de la ficha: el compañero, sus números y su nombre.
  g.state='playing';g.player.pet='bat';document.getElementById('stats-button').click();[...document.querySelectorAll('.sheet-tab')][1].click();
  {const text=document.getElementById('modal-content').textContent;
   assert('La página del compañero tiene su retrato, nivel y estadísticas',!!document.querySelector('.sheet-frame.pet canvas')&&text.includes('Batito')&&text.includes('Daño por golpe')&&text.includes('Especial cada')&&text.includes(Zak.PET_SKILLS.bat.name));
   const input=document.getElementById('pet-sheet-name');input.value='Nocturno';clickText('Cambiar nombre');
   assert('Desde la ficha se le cambia el nombre',g.petName('bat')==='Nocturno'&&document.getElementById('pet-sheet-name').value==='Nocturno');
   // v2.80: colores de pelaje que se desbloquean por nivel.
   const coat=id=>document.querySelector('.pet-coat[data-coat="'+id+'"]');
   assert('La ficha muestra los once colores, solo el original desbloqueado',document.querySelectorAll('.pet-coat').length===11&&document.querySelectorAll('.pet-coat.locked').length===10&&coat('base').classList.contains('selected'));
   coat('black').click();assert('Un color bloqueado no se pone',g.petCoat('bat')==='base'&&/nivel 12/.test(document.getElementById('toast-container').textContent));
   g.player.pets.bat.level=14;[...document.querySelectorAll('.pet-chip')].find(b=>b.textContent.includes('Nocturno')).click();coat('snow').click();
   assert('Con nivel, se elige y queda marcado',g.petCoat('bat')==='snow'&&coat('snow').classList.contains('selected')&&document.querySelectorAll('.pet-coat.locked').length===8);
   g.player.pets.bat.level=1;g.player.pets.bat.coat='base';
   const locked=[...document.querySelectorAll('.pet-chip.locked')];locked[0].click();
   assert('Los compañeros que no tenés se ven como silueta, con la pista',/TODAVÍA NO LO TENÉS/.test(document.getElementById('modal-content').textContent)&&!document.getElementById('pet-sheet-name'));}
  close();
  g.state='playing';g.player.throneKeys=1;g.questFlags.defeat_zak=true;g.openThroneDoor();
  assert('Quien venció a Zak elige entre la pelea de siempre y la revancha',[...document.querySelectorAll('#modal-content button')].some(b=>b.textContent.includes('Zak furioso'))&&g.player.throneKeys===1);
  clickText('Todavía no');

  // v2.22: el apodo del ranking es de cada partida.
  if(!document.getElementById('modal-overlay').classList.contains('hidden'))close();
  g.state='playing';g.player.rankName='Primera';const firstRun=JSON.parse(JSON.stringify(g.snapshot()));
  Zak.Ranking.setName('Prueba-mer');g.newGame('mer');g.player.rankName='Prueba-mer';g.restore(firstRun,1);
  assert('Empezar otra partida con otro apodo no le cambia el nombre a la anterior',g.player.rankName==='Primera'&&Zak.Ranking.entryFor(g).name==='Primera');
  delete firstRun.player.rankName;Zak.Ranking.saveLocal({...Zak.Ranking.entryFor(g),name:'Original'});localStorage.setItem('zak.throne.save.3',JSON.stringify(firstRun));
  g.state='menu';document.getElementById('load-game').click();document.querySelectorAll('.save-slot')[2].click();
  assert('Una partida vieja conserva el apodo con el que figuraba en el ranking',g.player.rankName==='Original');
  document.getElementById('pause-button').click();[...document.querySelectorAll('#modal-content button')].find(b=>b.textContent.startsWith('Nombre en el ranking')).click();
  document.getElementById('rank-name').value='Dante';clickText('Guardar el nombre');
  assert('El apodo de la partida se cambia desde la pausa',g.player.rankName==='Dante'&&Zak.Ranking.profile().name==='Prueba-mer');close();

  // v2.24: bestiario, medallas secretas, desafío semanal, vendedor ambulante y clima en el reloj.
  if(!document.getElementById('modal-overlay').classList.contains('hidden'))close();
  g.state='playing';g.player.medals=[];document.getElementById('world').dispatchEvent(new KeyboardEvent('keydown',{key:'l',bubbles:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key:'l'}));
  const scamCard=[...document.querySelectorAll('.medal-card')].find(c=>c.textContent.includes('Me siento estafado'));
  assert('Las medallas que faltan muestran el nombre pero no cómo se consiguen',scamCard&&scamCard.classList.contains('locked')&&!scamCard.textContent.includes('vendedor')&&/secreto/.test(scamCard.textContent));close();
  g.state='playing';g.questFlags={};g.player.bestiary={};g.player.moonKills={};document.getElementById('world').dispatchEvent(new KeyboardEvent('keydown',{key:'k',bubbles:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key:'k'}));
  assert('K abre el bestiario; sin vencerlo, una silueta sin datos',document.querySelector('.bestiary-page.locked')&&document.querySelector('.bestiary-title h3').textContent==='???'&&document.querySelector('.bestiary-story').textContent==='???');
  close();g.questFlags.defeat_rat=true;g.state='playing';Zak.UI.showBestiary(0);
  assert('Al vencerlo, su historia y sus estadísticas',!document.querySelector('.bestiary-page.locked')&&document.querySelector('.bestiary-title h3').textContent===Zak.ENEMY_TYPES.rat.name&&document.querySelectorAll('.bestiary-stats b').length>=10);
  document.querySelector('.bestiary-moon').click();
  assert('La luna roja del borde muestra su forma de noche sangrienta, que todavía falta',document.querySelector('.bestiary-page.moon.locked'));
  g.player.moonKills={rat:1};Zak.UI.showBestiary(0,true);
  assert('Vencido con luna roja: la historia cambia al principio y al final',/^Es parecido a la rata normal/.test(document.querySelector('.bestiary-story').textContent)&&/salvaje y fuerte/.test(document.querySelector('.bestiary-story').textContent));
  document.querySelector('.bestiary-next').click();assert('Se pasa de página',/PÁGINA 2/.test(document.getElementById('modal-content').parentNode.textContent));
  assert('Hay una miniatura por enemigo',document.querySelectorAll('.bestiary-thumb').length===Zak.BESTIARY_ORDER.length);close();
  g.state='playing';document.getElementById('journal-button').click();
  assert('El diario muestra el bestiario y el desafío semanal',[...document.querySelectorAll('#modal-content button')].some(b=>b.textContent.includes('Bestiario'))&&document.querySelector('.weekly-box strong').textContent===g.weeklyChallenge().name);close();
  g.state='playing';document.getElementById('ranking-button').click();await wait();
  assert('El ranking tiene la pestaña del desafío semanal',[...document.querySelectorAll('.rank-tab')].some(b=>b.textContent==='Desafío'));close();
  {let t=0;while(!Zak.wandererAt(t,g.player.runId)&&t<1e6)t+=30;g.player.playTime=t;g.syncWanderer();const n=g.world.npcs.find(m=>m.id==='wanderer');g.state='playing';g.emit('npc',{npc:n});
   assert('El vendedor ambulante vende curas y cosas raras, caras',/Cosas raras/.test(document.getElementById('modal-content').textContent)&&/Curación completa/.test(document.getElementById('modal-content').textContent)&&/me voy/i.test(document.getElementById('modal-content').textContent));close();}
  {let t=240;while(Zak.weatherAt(t+60,g.player.runId).kind!=='storm')t+=240;g.state='playing';g.player.playTime=t+60;g.biome='weeds';g.updateWeather(0);Zak.UI.updateHud&&Zak.UI.updateHud(true);g.emit('tick');await new Promise(r=>setTimeout(r,150));
   assert('El reloj avisa la tormenta',/TORMENTA/.test(document.getElementById('hud-time').textContent));}
  // v2.27: la pausa muestra al personaje y sus botones llevan íconos sin cambiar el texto.
  if(!document.getElementById('modal-overlay').classList.contains('hidden'))close();
  // v2.41: si un caníbal te roba algo al noquearte, el aviso lo dice; la ficha cuenta cómo se consigue a Monin.
  {g.state='playing';const p=g.player,saved={items:p.items,weapons:p.weapons,weapon:p.weapon,equipped:p.equipped,armorTier:p.armorTier,herbs:p.herbs};Object.assign(p,{items:{bandage:2},weapons:['fists'],weapon:'fists',equipped:[],armorTier:0,herbs:0});const rnd=Math.random;Math.random=()=>0;g.knockout('cannibal');Math.random=rnd;
   const text=document.getElementById('modal-content').textContent;assert('El aviso de la derrota dice qué te robaron los caníbales',/te robaron 🩹 1 de vendas/.test(text)&&/Me querían de almuerzo/.test(text));close();
   p.stolen=[];Object.assign(p,saved);g.state='playing';assert('La ficha cuenta cómo se consigue a Monin',/10 bananas y 2 vendas/.test(Zak.PET_HOW.monin));}
  g.state='playing';Zak.UI.showPause();
  assert('La pausa muestra al personaje y botones con íconos',!!document.querySelector('.pause-card canvas')&&document.querySelectorAll('#modal-content .button[data-icon]').length>=5&&[...document.querySelectorAll('#modal-content button')].some(b=>b.textContent==='Guardar partida'));close();
  {// v2.34: el susto del esqueleto en la niebla no traba el juego: dibujar 40 cuadros con el susto y la niebla cambiando es rápido.
   if(!document.getElementById('modal-overlay').classList.contains('hidden'))close();
   const p=g.player,saved={x:p.x,y:p.y,biome:g.biome,fog:g.fog,scare:g.scare};Object.assign(p,{x:-300,y:760});g.biome='altar';g.state='playing';g.renderer.initialized=false;
   const start=performance.now();for(let k=0;k<40;k++){g.scare=1.4-k*.035;g.fog=k/40;g.renderer.draw(g,g.time+k/60);}const took=performance.now()-start;
   Object.assign(p,{x:saved.x,y:saved.y});Object.assign(g,{biome:saved.biome,fog:saved.fog,scare:saved.scare});g.renderer.initialized=false;
   assert('El susto en la niebla no traba el juego ('+Math.round(took)+' ms para 40 cuadros)',took<2500);}
  // Tamaño de la interfaz y zoom de la cámara (Opciones).
  {const p=g.player,saved={x:p.x,y:p.y,biome:g.biome,state:g.state};
   assert('La interfaz y la cámara arrancan como siempre',g.settings.hud==='normal'&&g.settings.view==='normal'&&getComputedStyle(document.querySelector('.player-panel')).zoom==='1');
   g.state='playing';g.renderer.resize(true);const near=g.canvas.width;
   document.getElementById('settings-button').click();
   const hud=document.getElementById('setting-hud'),view=document.getElementById('setting-view');
   assert('Opciones muestra el tamaño de la interfaz y el zoom',hud&&view&&hud.textContent==='NORMAL'&&view.textContent==='CERCA');
   view.click();
   assert('Alejar la cámara muestra más mundo',view.textContent==='LEJOS'&&g.renderer.view===1.3&&g.canvas.width>near);
   const mid=g.canvas.width;view.click();const far=g.canvas.width;
   assert('«Muy lejos» muestra todavía más',view.textContent==='MUY LEJOS'&&far>mid&&far>=near*1.4);
   const z=Zak.KENNEL_ZONE;Object.assign(p,{x:z.x+z.w/2,y:z.y+z.h/2});g.biome='kennel';g.renderer.initialized=false;g.renderer.draw(g,g.time);
   assert('Un interior más angosto que la vista queda centrado',Math.abs(g.camera.x-(z.x-(g.canvas.width-z.w)/2))<=1);
   const corner=g.renderer.ctx.getImageData(2,Math.round(g.canvas.height/2),1,1).data;
   assert('Lo que queda fuera del interior se tapa ('+[...corner].slice(0,3)+')',corner[0]+corner[1]+corner[2]<100);
   Object.assign(p,{x:saved.x,y:saved.y});g.biome=saved.biome;g.renderer.initialized=false;
   view.click();
   assert('Vuelve a la vista de siempre',view.textContent==='CERCA'&&g.canvas.width===near);
   hud.click();
   assert('Agrandar la interfaz agranda los recuadros',hud.textContent==='GRANDE'&&getComputedStyle(document.querySelector('.player-panel')).zoom==='1.15');
   hud.click();
   assert('Achicar la interfaz achica los recuadros y la barra del jefe',hud.textContent==='MUY CHICA'&&getComputedStyle(document.getElementById('boss-bar')).zoom==='0.7'&&getComputedStyle(document.querySelector('.bottom-hud')).zoom==='0.7');
   const stored=JSON.parse(localStorage.getItem('zak.throne.settings.v1')||'{}');
   assert('Las dos opciones se guardan',stored.hud==='tiny'&&stored.view==='normal');
   hud.click();hud.click();Zak.UI.hideModal();g.state=saved.state;
   assert('Y la interfaz vuelve a la normal',g.settings.hud==='normal'&&getComputedStyle(document.querySelector('.player-panel')).zoom==='1');}
  // v2.45: celular y app de Android.
  {const read=path=>{const x=new XMLHttpRequest();x.open('GET',path,false);x.send();return x.responseText;};
   const sw=read('sw.js'),files=[...read('index.html').matchAll(/(?:src|href)="((?:src|icons)\/[^"]+|manifest\.webmanifest)"/g)].map(m=>m[1]);
   assert('El service worker guarda todos los archivos que carga el juego',files.length>25&&files.every(f=>sw.includes("'"+f+"'")));
   const changelog=read('CHANGELOG.md'),versions=(changelog.match(/^## v\d+\.\d+/gm)||[]).length;
   assert('El registro de cambios tiene a lo sumo 15 versiones, la actual arriba ('+versions+')',versions>0&&versions<=15&&changelog.includes('## '+document.querySelector('#menu-footer span:last-child').textContent.trim().split(' ')[0]+' —'));
   assert('Y la política de privacidad, que existe y explica cómo borrar los datos',sw.includes("'privacidad.html'")&&read('privacidad.html').includes('Cómo borrar tus datos'));
   const RESUME='zak.throne.resume.v1',slotKeys=[1,2,3].map(n=>'zak.throne.save.'+n);
   const setHidden=value=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>value});document.dispatchEvent(new Event('visibilitychange'));};
   Zak.UI.hideModal();g.newGame('fede');g.player.rankName='Probador';g.touchMode=true;g.player.coins=4321;
   const slots=slotKeys.map(k=>localStorage.getItem(k));
   setHidden(true);const kept=JSON.parse(localStorage.getItem(RESUME)||'null');
   assert('Al minimizar en el celular guarda una copia de emergencia',kept&&kept.data.player.characterId==='fede'&&kept.data.player.coins===4321);
   assert('Sin tocar ninguna ranura',slotKeys.every((k,i)=>localStorage.getItem(k)===slots[i]));
   setHidden(false);
   assert('Al volver se descarta: la partida sigue en memoria',!localStorage.getItem(RESUME));
   setHidden(true);g.newGame('gero');Zak.UI.offerResume(); // Android cerró la app y se vuelve a abrir.
   assert('Si la app se cerró, al abrirla ofrece seguir',document.getElementById('modal-title').textContent.includes('quedó abierta'));
   clickText('Seguir donde estaba');
   assert('Y sigue donde estaba',g.state==='playing'&&g.player.characterId==='fede'&&g.player.coins===4321&&!localStorage.getItem(RESUME));
   setHidden(false);save(1);clickText('Confirmar');close();setHidden(true);
   assert('Recién guardada no hace falta copia',!localStorage.getItem(RESUME));
   setHidden(false);Zak.UI.hideModal();g.touchMode=false;g.player.coins=7;setHidden(true);
   assert('En la computadora no se hace copia',!localStorage.getItem(RESUME));
   delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));Zak.UI.hideModal();
   localStorage.setItem(RESUME,'{roto');Zak.UI.offerResume();
   assert('Una copia dañada se descarta sin preguntar',!localStorage.getItem(RESUME)&&document.getElementById('modal-overlay').classList.contains('hidden'));
   const back=()=>window.dispatchEvent(new PopStateEvent('popstate',{state:null})),modalOpen=()=>!document.getElementById('modal-overlay').classList.contains('hidden');
   back();assert('En una pestaña común, «atrás» no se ataja',!modalOpen());
   Zak.UI.enableBackGuard();
   assert('En la app, «atrás» queda atajado',history.state&&history.state.zakBack===true);
   back();assert('«Atrás» en plena partida pone pausa',modalOpen()&&document.getElementById('modal-title').textContent==='Un respiro en el camino');
   back();assert('«Atrás» con una ventana abierta la cierra',!modalOpen()&&g.state==='playing');
   document.getElementById('pause-button').click();clickText('Volver al inicio');clickText('Confirmar');
   back();assert('En el menú avisa antes de salir',g.state==='menu'&&!modalOpen()&&document.getElementById('toast-container').textContent.includes('otra vez para salir'));}
  // v2.48: apariencia.
  {assert('Los dibujos de los conjuntos cargan',await Zak.Outfits.ready===true&&Zak.Outfits.loaded());
   const options=()=>[...document.querySelectorAll('.look-option')],pick=id=>document.querySelector('.look-option[data-outfit="'+id+'"]').click();
   const tabTo=label=>[...document.querySelectorAll('.looks-tabs .rank-tab')].find(b=>b.textContent===label).click(),kindTo=label=>[...document.querySelectorAll('.looks-kinds .rank-tab')].find(b=>b.textContent===label).click();
   const summary=()=>document.querySelector('.looks-summary').textContent;
   document.getElementById('new-game').click();document.querySelector('[data-character="paco"]').click();
   assert('Elegir personaje tiene el botón de apariencia',!!document.getElementById('look-button'));
   document.getElementById('look-button').click();
   assert('La ventana muestra el personaje de frente, de costado y de espaldas',document.querySelectorAll('.looks-view').length===3&&summary().includes('original de Paco'));
   const total=Zak.Outfits.list.length,locked=()=>document.querySelectorAll('.look-option.locked').length;
   assert('Conjuntos: la original, los 48 y los 6 de las fechas especiales',total===54&&options().length===total+1&&options()[0].dataset.outfit==='original'&&options()[0].classList.contains('selected'));
   kindTo('Masculinas');assert('Se pueden ver solo los masculinos',options().length===28);kindTo('Femeninas');assert('O solo los femeninos',options().length===28);kindTo('Todas');
   assert('Los enterizos están marcados',document.querySelector('.look-option[data-outfit="espectro"] .look-tag').textContent==='Enterizo');
   // v2.56: los vistosos se desbloquean con medallas. En una partida nueva solo está la ropa de todos los días.
   assert('Una partida nueva tiene 14 conjuntos libres y el resto con candado',locked()===total-14&&document.querySelector('.look-option[data-outfit="caballero"]').classList.contains('locked')&&!document.querySelector('.look-option[data-outfit="detective"]').classList.contains('locked'));
   pick('caballero');assert('Uno bloqueado no se elige y dice qué medalla falta',summary().includes('Anteojos rotos')&&!document.querySelector('.look-option[data-outfit="caballero"]').classList.contains('selected'));
   pick('detective');assert('Elegir un conjunto pone cabeza y ropa',summary()==='Conjunto: Gabardina.'&&document.querySelector('.look-option[data-outfit="detective"]').classList.contains('selected'));
   tabTo('Cabeza');assert('Cabeza: solo las partes que se separan',options().length===Zak.Outfits.parts().length+1&&!document.querySelector('.look-option[data-outfit="espectro"]'));
   pick('campera');assert('La cabeza de uno con la ropa de otro',summary()==='Cabeza: Campera azul · Ropa: Gabardina.');
   tabTo('Ropa');pick('traje');assert('Y la ropa de otro',summary()==='Cabeza: Campera azul · Ropa: Traje violeta.');
   tabTo('Cabeza');pick('original');assert('La cabeza puede ser la original del personaje',summary()==='Cabeza: Original · Ropa: Traje violeta.');
   pick('campera');clickText('Listo');
   assert('Listo cierra la ventana',document.getElementById('modal-overlay').classList.contains('hidden')&&g.state==='characters');
   document.getElementById('player-name').value='Probador';document.getElementById('begin-adventure').click();
   assert('La aventura empieza con esa apariencia y las estadísticas de Paco',g.state==='playing'&&JSON.stringify(g.player.look)==='{"head":"campera","body":"traje"}'&&g.player.characterId==='paco'&&g.player.stats.health===Zak.CHARACTERS.find(c=>c.id==='paco').stats.health);
   const shot=look=>{const cv=document.createElement('canvas');cv.width=40;cv.height=50;const c=cv.getContext('2d');Zak.drawCharacter(c,{x:20,y:46,characterId:'paco',dir:'down',look},0,true);return [...c.getImageData(0,0,40,50).data].join();};
   assert('Con apariencia se dibuja distinto que la original',shot({head:'ronin',body:'traje'})!==shot(null)&&shot({head:'ronin',body:'traje'})!==shot({head:'mago',body:'traje'}));
   let drew=true;try{const c=document.createElement('canvas').getContext('2d');for(const dir of ['down','left','right','up'])for(const look of [{head:'ronin',body:'traje'},{head:null,body:'caballero'},{head:'caballero',body:null},{head:'espectro',body:'espectro'}])Zak.drawCharacter(c,{x:30,y:40,characterId:'mer',dir,look,hitFlash:1,roll:.2,rollX:1,moving:true,walk:3,weapon:'sword'},.3);}catch(e){drew=false;}
   assert('Se dibuja en todas las direcciones, mezclado, rodando y con el destello del golpe',drew);
   save(1);clickText('Confirmar');close();g.newGame('gero');document.getElementById('load-game').click();document.querySelectorAll('.save-slot')[0].click();
   assert('La apariencia queda en la partida guardada',JSON.stringify(g.player.look)==='{"head":"campera","body":"traje"}');
   g.awardMedal('capo',true);document.getElementById('pause-button').click();clickText('Apariencia');
   assert('En la pausa se puede cambiar, empezando por la que tenés',summary()==='Cabeza: Campera azul · Ropa: Traje violeta.');
   assert('Con la medalla del Capo se desbloquea el caballero',!document.querySelector('.look-option[data-outfit="caballero"]').classList.contains('locked')&&document.querySelector('.look-option[data-outfit="caballera"]')&&!document.querySelector('.look-option[data-outfit="caballera"]').classList.contains('locked'));
   pick('original');clickText('Listo');
   assert('Volver a la original desde la pausa',g.player.look===null&&document.getElementById('modal-title').textContent==='Un respiro en el camino'&&document.getElementById('toast-container').textContent.includes('Guardá la partida'));
   Zak.UI.hideModal();}
  // v2.52: la intro de las partidas nuevas.
  {const begin=()=>{Zak.UI.hideModal(false);document.getElementById('new-game').click();document.getElementById('player-name').value='Probador';document.getElementById('begin-adventure').click();};
   g.settings.intro=true;g.settings.tutorial=true;begin();g.player.look={head:'mago',body:'caballero'};
   const s=g.cutscene,T=Zak.INTRO_SCENE,spawn={x:g.player.x,y:g.player.y};
   assert('Una partida nueva empieza con la intro, en la pieza',!!s&&s.id==='intro'&&s.room===true);
   assert('Y el tutorial espera a que termine',document.getElementById('modal-overlay').classList.contains('hidden'));
   let drew=true;try{const cv=document.createElement('canvas');cv.width=640;cv.height=360;const c=cv.getContext('2d');
     for(const t of [1,T.voice+1,T.cursor+.5,T.laugh+.5,T.portal+1,T.suck+.8,T.flash+.3,T.land+.2])Zak.SCENES.intro.stage.call(g,c,{...s,t,room:t<T.flash,arriveAt:t>=T.flash?T.flash:undefined},640,360,t);}catch(e){drew=false;}
   assert('La pieza, la compu, el portal y la llegada se dibujan en cada momento',drew);
   g.advanceCutscene(true);
   assert('Primero habla una voz desconocida, con la voz de Zak',!!g.cutscene.line&&g.cutscene.line.speaker==='???'&&g.cutscene.line.voice==='zak'&&g.cutscene.line.text.includes('Jugá a mi juego'));
   {const t0=g.cutscene.t;g.cutscene.line.at=-99;g.updateCutscene(5);
    assert('El diálogo no avanza solo: espera a que toques E o la pantalla',g.cutscene.t===t0&&g.cutscene.line.text.includes('Jugá a mi juego'));
    g.advanceCutscene();g.updateCutscene(.1);assert('Y al tocar, sigue',g.cutscene.t>t0);}
   const seen=[];for(let k=0;k<60&&g.cutscene;k++){if(g.cutscene.line)g.cutscene.line.at=-99;g.advanceCutscene(true);if(g.cutscene&&g.cutscene.line)seen.push({who:g.cutscene.line.speaker,text:g.cutscene.line.text,zone:g.biome});}
   assert('Al tocar «Jugar», la voz misteriosa se ríe',seen.some(l=>l.who==='???'&&l.text.includes('JA, JA')));
   const said=text=>seen.some(l=>l.text===text),zones=new Set(seen.filter(l=>l.who==='Don Ramón').map(l=>l.zone));
   assert('El jugador piensa que es un anuncio, grita, y pregunta dónde está',seen.some(l=>l.who===Zak.CHARACTERS.find(c=>c.id===g.player.characterId).name&&l.text.includes('anuncio'))&&said('¿Dónde estoy?')&&seen.some(l=>/AAAA/.test(l.text)));
   assert('Don Ramón le contesta y muestra las siete zonas de la dimensión inicial',said('En Palihue City, pa.')&&['village','weeds','forest','cave','cave2','cave3','altar'].every(z=>zones.has(z))&&!['throne','magic','sanctum','gargoyles','library','bazaar'].some(z=>zones.has(z)));
   assert('Y termina con el consejo',seen.some(l=>l.text.startsWith('Te recomiendo quedarte acá')));
   assert('Al terminar quedás en la plaza, con la apariencia elegida (en pausa por los consejos)',!g.cutscene&&g.state==='paused'&&g.biome==='village'&&g.player.x===spawn.x&&g.player.y===spawn.y&&g.player.look.head==='mago');
   assert('Y recién ahí salen los consejos',document.getElementById('modal-title').textContent.includes('pies en la tierra'));
   g.settings.tutorial=false;begin();g.emit('escape');
   assert('Esc saltea la intro',!g.cutscene&&g.state==='playing'&&g.biome==='village'&&document.getElementById('modal-overlay').classList.contains('hidden'));
   begin();document.getElementById('skip-intro').click();
   assert('El botón Saltear también',!g.cutscene&&g.state==='playing');
   g.settings.intro=false;begin();
   assert('Con la opción apagada, la partida empieza directo',!g.cutscene&&g.state==='playing');}
  // v2.55: la mesa mágica, Baltasar y la barra de armas.
  {g.settings.intro=false;g.settings.tutorial=false;g.newGame('dante');if(g.cutscene)g.finishIntro();close();const p=g.player,en=g.enchantData();
   p.weapons.push('sword','bow');p.weaponLevels.sword=6;p.coins=30000;en.stones.fire=1;en.stones.ice=1;g.state='playing';
   const t=g.world.objects.find(o=>o.type==='enchanttable');Object.assign(p,{x:t.x-12,y:t.y+10});g.biome=Zak.biomeAt(p.x,p.y);
   assert('Al lado de la mesa, el aviso dice «Usar la mesa mágica»',g.nearbyAction().label==='Usar la mesa mágica');
   g.interact();await wait();
   assert('E abre la mesa mágica con las armas que se encantan (los puños no)',document.getElementById('modal-title').textContent==='La mesa mágica'&&document.querySelectorAll('#modal-content .enchant-weapon').length===2);
   const fire=[...document.querySelectorAll('#modal-content button')].find(b=>b.getAttribute('aria-label')==='Encantar Espada con Fuego'),bowFire=[...document.querySelectorAll('#modal-content button')].find(b=>b.getAttribute('aria-label')==='Encantar Arco con Fuego');
   assert('La espada al nivel 6 se puede encantar; el arco al nivel 1, no',fire&&!fire.disabled&&bowFire&&bowFire.disabled);
   fire.click();await wait();clickText('Dejarla en la mesa');await wait();
   assert('Al confirmar, la espada queda en la mesa y la cuenta regresiva aparece',en.table&&en.table.weapon==='sword'&&!!document.querySelector('#modal-content .enchant-left'));
   close();g.emit('tick');
   const slot=document.querySelector('#weapon-bar [data-weapon="sword"]');assert('En la barra, la espada se ve apagada mientras está en la mesa',slot.classList.contains('away')&&slot.disabled);
   en.table.readyAt=Date.now()-1;g.interact();await wait();clickText('Retirar el arma');await wait();g.emit('tick');
   assert('Se retira encantada y la barra la marca',g.weaponEnchants('sword')[0]==='fire'&&document.querySelector('#weapon-bar [data-weapon="sword"]').classList.contains('enchanted'));close();
   const n=g.world.npcs.find(m=>m.id==='enchanter');Zak.UI.showNpc(n);await wait();
   assert('Baltasar ofrece sacar el encantamiento, despertar piedras y la runa',[...document.querySelectorAll('#modal-content button')].some(b=>b.textContent.includes('Sacarle'))&&document.getElementById('modal-content').textContent.includes('Despertar una piedra')&&document.getElementById('modal-content').textContent.includes('Runa de combinación'));close();
   document.getElementById('bag-button').click();await wait();
   assert('La bolsa muestra las piedras mágicas y los encantamientos',document.getElementById('modal-content').textContent.includes('Piedras mágicas y runas')&&document.getElementById('modal-content').textContent.includes('Encantamientos'));close();}
  // v2.56: las fechas especiales.
  {Zak.UI.hideModal(false);Zak.FORCE_EVENT='christmas';g.newGame('paco');g.cutscene=null;g.state='playing';g.update(1/60);
   const santa=g.world.npcs.find(n=>n.name==='Papá Noel');g.festive().gifts=240;
   g.talkTo(santa);g.advanceCutscene(true);for(let k=0;k<5&&g.cutscene;k++)g.advanceCutscene(true);g.update(1/60);await wait();
   assert('Al terminar de hablar con Papá Noel se abre su tienda de regalos',document.getElementById('modal-title').textContent==='Papá Noel'&&document.getElementById('modal-content').textContent.includes('240 regalos'));
   const buy=[...document.querySelectorAll('#modal-content .shop-item')].find(r=>r.textContent.includes('Lanzanieves')).querySelector('button');
   assert('Los precios van en regalos',buy.textContent.includes('🎁 100')&&!buy.disabled);buy.click();await wait();
   assert('Cambiar regalos da el arma y la medalla',g.player.weapons.includes('snowball')&&g.hasMedal('xmastrade')&&document.getElementById('modal-content').textContent.includes('140 regalos'));
   close();g.emit('tick');await wait();
   assert('El arma nueva aparece en la barra con la tecla 6',!!document.querySelector('#weapon-bar [data-weapon="snowball"]')&&document.querySelector('#weapon-bar [data-weapon="snowball"] kbd').textContent==='6'&&!document.querySelector('#weapon-bar [data-weapon="necro"]'));
   g.festiveTrade('santa','armor:santa');document.getElementById('bag-button').click();await wait();
   assert('La bolsa muestra lo que juntaste y la armadura especial',document.getElementById('modal-content').textContent.includes('Fechas especiales')&&document.getElementById('modal-content').textContent.includes('Traje de Papá Noel'));
   clickText('Sacármela');await wait();assert('Y se la puede sacar',g.player.eventArmor===null);close();
   document.getElementById('pause-button').click();clickText('Apariencia');await wait();
   assert('Con la medalla de Papá Noel se desbloquean los trajes navideños',!document.querySelector('.look-option[data-outfit="duende"]').classList.contains('locked')&&document.querySelector('.look-option[data-outfit="conejo"]').classList.contains('locked'));
   Zak.UI.hideModal();Zak.FORCE_EVENT=null;}
  // v2.57: avisos, tamaño de los menús y tiendas que no vuelven al principio.
  {Zak.UI.hideModal(false);g.newGame('gero');g.cutscene=null;g.state='playing';
   document.getElementById('toast-container').replaceChildren();g.settings.alerts='none';g.emit('toast',{message:'Nada',error:true});
   assert('Con los avisos en «Ninguno» no sale ni el importante',!document.querySelector('#toast-container .toast'));
   g.settings.alerts='important';g.settings.notices=false;g.emit('toast',{message:'Común'});g.emit('toast',{message:'Importante',error:true});
   assert('En «Solo importantes» sale solo el importante',document.getElementById('toast-container').textContent==='Importante');
   g.settings.alerts='all';g.settings.notices=true;
   document.getElementById('settings-button').click();await wait();
   const alerts=document.getElementById('setting-alerts'),menus=document.getElementById('setting-menus');
   assert('Las opciones tienen los avisos y el tamaño de los menús',alerts.textContent==='TODOS'&&menus.textContent==='NORMAL');
   alerts.click();alerts.click();assert('Avisos: todos, solo importantes, ninguno',alerts.textContent==='NINGUNO'&&g.settings.alerts==='none'&&!g.settings.notices);alerts.click();
   menus.click();menus.click();
   assert('Menús muy chicos: la ventana se achica',menus.textContent==='MUY CHICO'&&getComputedStyle(document.documentElement).getPropertyValue('--menu').trim()==='0.72'&&g.menuScale===0.72&&getComputedStyle(document.getElementById('modal')).zoom==='0.72');
   menus.click();assert('Y vuelve a normal',g.menuScale===1);
   Zak.UI.hideModal(false);g.state='playing';g.player.coins=99999;
   const chiche=g.world.npcs.find(n=>n.name==='Don Chiche');Zak.UI.showNpc(chiche);await wait();
   const modal=document.getElementById('modal');modal.scrollTop=modal.scrollHeight;await wait();const before=modal.scrollTop;
   [...document.querySelectorAll('#modal-content .shop-buy')].find(b=>!b.disabled).click();await wait();await wait();
   assert('Comprar en una tienda no te devuelve al principio de la lista',before>0&&Math.abs(modal.scrollTop-before)<4);
   Zak.UI.hideModal();}
  // v2.59: de noche, el cementerio y la Cueva del Eco quedan tan oscuros como la aldea.
  {Zak.UI.hideModal(false);Zak.FORCE_EVENT=null;g.newGame('gero');g.cutscene=null;g.state='playing';g.player.playTime=1020;g.weather={kind:null,k:0};g.rain=0;g.fog=0;g.wetness=0;
   const light=(x,y)=>{Object.assign(g.player,{x,y});g.biome=Zak.biomeAt(x,y);for(let k=0;k<40;k++)g.renderer.draw(g,.05);const c=g.canvas.getContext('2d'),d=c.getImageData(0,0,g.canvas.width,g.canvas.height).data;let sum=0;for(let i=0;i<d.length;i+=16)sum+=d[i]+d[i+1]+d[i+2];return sum/(d.length/16);};
   const village=light(120,1180),grave=light(-300,1300),cave=light(560,250);
   assert('De noche el cementerio no está más claro que la aldea ('+Math.round(grave)+' / '+Math.round(village)+')',grave<=village*1.1);
   assert('Y la Cueva del Eco tampoco ('+Math.round(cave)+' / '+Math.round(village)+')',cave<=village*1.1);
   Object.assign(g.player,{x:120,y:1180});g.biome='village';g.renderer.draw(g,.05);const step=g.renderer.altarLight;Object.assign(g.player,{x:-40,y:1030});g.biome='altar';g.renderer.draw(g,.05);
   assert('Al cruzar al cementerio la luz cambia de a poco, no de golpe ('+step+' - '+g.renderer.altarLight+', '+g.state+')',g.renderer.altarLight>step&&g.renderer.altarLight-step<.1&&step<.1);}
  // v2.73: el botón para montar al Licon aparece solo con el Licon, y la tierra de los dioses se dibuja en su propio fondo.
  {Zak.UI.hideModal(false);g.newGame('gero');g.cutscene=null;g.state='playing';Zak.UI.updateHud(true);const btn=document.getElementById('mount-button');
   assert('Sin el Licon no hay botón para montar',btn.classList.contains('hidden'));
   g.tamePet('licon');Zak.UI.hideModal(false);g.state='playing';Zak.UI.updateHud(true);assert('Con el Licon aparece el botón Montar',!btn.classList.contains('hidden')&&/Montar/.test(btn.textContent));
   btn.click();assert('Tocarlo te sube al Licon',g.player.riding===true&&/Bajar/.test(btn.textContent));
   btn.click();Zak.UI.updateHud(true);assert('Bajarte deja 90 s de espera',!g.player.riding&&btn.disabled&&/90 s/.test(btn.textContent));
   g.equipPet(null);Zak.UI.updateHud(true);assert('Sin el Licon el botón se esconde',btn.classList.contains('hidden'));
   Object.assign(g.player,{x:Zak.SKY.plaza.x,y:Zak.SKY.plaza.y+60});g.biome=Zak.biomeAt(g.player.x,g.player.y);for(let k=0;k<3;k++)g.renderer.draw(g,.05);
   const c=g.canvas.getContext('2d'),px=c.getImageData(4,4,1,1).data;assert('La tierra de los dioses tiene su propio fondo: cielo, no negro ('+px.join()+')',px[0]+px[1]+px[2]>200);
   const shop=g.world.npcs.find(n=>n.id==='sky-shop');Zak.UI.showNpc(shop);assert('Aurelio es de la tierra de los dioses',/TIERRA DE LOS DIOSES/.test(document.getElementById('modal').textContent));Zak.UI.hideModal(false);}
  return {passed:results.filter(r=>r.pass).length,failed:results.filter(r=>!r.pass).length,results};
})()
