/* Mundos compartidos: python tests/browser_check.py index.html --script tests/worlds.test.js
   Usa un servidor simulado que imita las funciones de docs/WORLDS.md y un WebSocket falso que imita Supabase Realtime.
   No usa Internet. Lo que NO prueba: las políticas reales de la base ni el Realtime real (se prueban en el proyecto). */
(async () => {
  'use strict';
  window.ZAK_CONFIG = {supabaseUrl: 'https://demo.supabase.co', supabaseKey: 'sb_publishable_demo', table: 'scores'};
  const g = window.zakGame, Z = window.Zak, W = Z.Worlds, results = [];
  const assert = (name, condition) => results.push({name, pass: !!condition});
  const wait = (ms = 25) => new Promise(resolve => setTimeout(resolve, ms));
  const $ = id => document.getElementById(id);
  cancelAnimationFrame(g.frame); g.settings.tutorial = false; g.settings.intro = false;
  const soloBefore = [1, 2, 3].map(n => localStorage.getItem('zak.throne.save.' + n));

  /* ---------- Servidor simulado ---------- */
  const server = {users: {}, tokens: {}, serial: 0, worlds: [], members: [], saves: [], gifts: [], requests: [], scores: 0, noSetup: false, down: false};
  const reply = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}});
  const tokensFor = user => { const access = 'access-' + (++server.serial), refresh = 'refresh-' + server.serial; server.tokens[access] = user.id; server.tokens[refresh] = user.id; return {access_token: access, refresh_token: refresh, expires_in: 3600, user: {id: user.id, email: user.email}}; };
  const fail = key => reply(400, {code: 'P0001', message: key});
  const worldJson = id => { const x = server.worlds.find(w => w.id === id); return {id: x.id, code: x.code, name: x.name, owner: x.owner, members: server.members.filter(m => m.world_id === id).map(m => ({user_id: m.user_id, nick: m.nick, summary: (server.saves.find(s => s.world_id === id && s.user_id === m.user_id) || {}).summary || null}))}; };
  const member = (w, u) => server.members.some(m => m.world_id === w && m.user_id === u);
  const RPC = {
    my_worlds: (me) => server.members.filter(m => m.user_id === me).map(m => worldJson(m.world_id)),
    create_world: (me, a) => { if (server.members.filter(m => m.user_id === me).length >= 3) return fail('too_many_worlds'); const id = 'w-' + (++server.serial), code = ('ZK' + (1000 + server.serial)).slice(0, 6); server.worlds.push({id, code, name: a.p_name, owner: me, banned: []}); server.members.push({world_id: id, user_id: me, nick: a.p_nick, at: server.serial}); return worldJson(id); },
    join_world: (me, a) => { const x = server.worlds.find(w => w.code === String(a.p_code).toUpperCase()); if (!x) return fail('not_found'); if (x.banned.includes(me)) return fail('banned'); if (member(x.id, me)) return worldJson(x.id);
      if (server.members.filter(m => m.user_id === me).length >= 3) return fail('too_many_worlds'); if (server.members.filter(m => m.world_id === x.id).length >= 8) return fail('world_full'); server.members.push({world_id: x.id, user_id: me, nick: a.p_nick, at: ++server.serial}); return worldJson(x.id); },
    rename_world: (me, a) => { const x = server.worlds.find(w => w.id === a.p_world && w.owner === me); if (!x) return fail('not_owner'); x.name = a.p_name; return null; },
    set_world_nick: (me, a) => { const m = server.members.find(m => m.world_id === a.p_world && m.user_id === me); if (!m) return fail('not_member'); m.nick = a.p_nick; return null; },
    leave_world: (me, a) => { if (!member(a.p_world, me)) return fail('not_member'); server.members = server.members.filter(m => !(m.world_id === a.p_world && m.user_id === me)); server.saves = server.saves.filter(s => !(s.world_id === a.p_world && s.user_id === me));
      const left = server.members.filter(m => m.world_id === a.p_world).sort((x, y) => x.at - y.at); const x = server.worlds.find(w => w.id === a.p_world); if (!left.length) server.worlds = server.worlds.filter(w => w !== x); else if (x.owner === me) x.owner = left[0].user_id; return null; },
    kick_member: (me, a) => { const x = server.worlds.find(w => w.id === a.p_world && w.owner === me); if (!x || a.p_user === me) return fail('not_owner'); server.members = server.members.filter(m => !(m.world_id === a.p_world && m.user_id === a.p_user)); server.saves = server.saves.filter(s => !(s.world_id === a.p_world && s.user_id === a.p_user)); x.banned.push(a.p_user); return null; },
    delete_world: (me, a) => { const x = server.worlds.find(w => w.id === a.p_world && w.owner === me); if (!x) return fail('not_owner'); server.worlds = server.worlds.filter(w => w !== x); server.members = server.members.filter(m => m.world_id !== x.id); server.saves = server.saves.filter(s => s.world_id !== x.id); server.gifts = server.gifts.filter(g => g.world_id !== x.id); return null; },
    load_world_save: (me, a) => { if (!member(a.p_world, me)) return fail('not_member'); const s = server.saves.find(s => s.world_id === a.p_world && s.user_id === me); return s ? {data: s.data, saved_at: s.saved_at} : null; },
    save_world_progress: (me, a) => { if (!member(a.p_world, me)) return fail('not_member'); server.saves = server.saves.filter(s => !(s.world_id === a.p_world && s.user_id === me)); server.saves.push({world_id: a.p_world, user_id: me, saved_at: a.p_saved_at, data: JSON.parse(JSON.stringify(a.p_data)), summary: a.p_summary}); return null; },
    send_gift: (me, a) => { if (!member(a.p_world, me) || a.p_to === me || !member(a.p_world, a.p_to)) return fail('bad_gift'); RPC.save_world_progress(me, a); const nick = server.members.find(m => m.world_id === a.p_world && m.user_id === me).nick; server.gifts.push({world_id: a.p_world, to: a.p_to, from: nick, gift: a.p_gift}); return null; },
    claim_gifts: (me, a) => { const mine = server.gifts.filter(x => x.world_id === a.p_world && x.to === me); server.gifts = server.gifts.filter(x => !mine.includes(x)); return mine.map(x => ({from: x.from, gift: x.gift})); }
  };
  window.fetch = async (rawUrl, options = {}) => {
    const url = new URL(rawUrl), path = url.pathname, method = options.method || 'GET', headers = options.headers || {}, body = options.body ? JSON.parse(options.body) : null;
    server.requests.push({path, method, body});
    if (server.down) throw new TypeError('Failed to fetch');
    if (path.endsWith('/rest/v1/scores')) { server.scores++; return reply(201); }
    const who = server.tokens[String(headers.Authorization || '').replace('Bearer ', '')];
    if (path === '/auth/v1/signup') { const user = server.users[body.email] = {id: 'user-' + (++server.serial), email: body.email, password: body.password}; return reply(200, tokensFor(user)); }
    if (path === '/auth/v1/token') { const user = server.users[body.email]; if (!user || user.password !== body.password) return reply(400, {error_code: 'invalid_credentials'}); return reply(200, tokensFor(user)); }
    if (path === '/auth/v1/logout') return reply(204);
    if (path === '/rest/v1/cloud_saves') return reply(200, []);
    const rpc = path.match(/^\/rest\/v1\/rpc\/(\w+)$/);
    if (rpc && RPC[rpc[1]]) { if (server.noSetup) return reply(404, {code: 'PGRST202', message: 'Could not find the function'}); if (!who) return reply(401, {}); const out = RPC[rpc[1]](who, body || {}); return out instanceof Response ? out : reply(200, out); }
    return reply(404, {});
  };

  /* ---------- Realtime simulado ---------- */
  const sockets = [];
  class FakeSocket {
    constructor(url) { this.url = url; this.readyState = 0; this.sent = []; sockets.push(this); setTimeout(() => { this.readyState = 1; this.onopen && this.onopen(); }, 0); }
    send(text) { const msg = JSON.parse(text); this.sent.push(msg); if (msg.event === 'phx_join') setTimeout(() => this.push({topic: msg.topic, event: 'phx_reply', ref: msg.ref, payload: {status: 'ok', response: {}}}), 0); }
    push(msg) { this.onmessage && this.onmessage({data: JSON.stringify(msg)}); }
    close() { this.readyState = 3; this.closed = true; this.onclose && this.onclose(); }
  }
  window.WebSocket = FakeSocket;
  const sock = () => sockets[sockets.length - 1];
  const sentOf = (event, topicPart) => sock().sent.filter(m => m.event === event && (!topicPart || m.topic.includes(topicPart)));
  const broadcasts = (event) => sock().sent.filter(m => m.event === 'broadcast' && m.payload.event === event);
  const modalButton = label => [...document.querySelectorAll('#modal-content button')].find(b => b.textContent.trim().startsWith(label));
  const modalText = () => $('modal-content').textContent;
  const closeAll = () => { for (let k = 0; k < 5 && !$('modal-overlay').classList.contains('hidden'); k++) $('close-modal').click(); };
  const toastText = () => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ');
  const advance = s => { for (let i = 0; i < Math.round(s * 60); i++) g.update(1 / 60); };
  // Lleva al personaje a un lugar libre de esa zona (la zona sale de la posición).
  const goTo = zone => { for (let y = 40; y < Z.WORLD_HEIGHT - 40; y += 16) for (let x = Z.WORLD_LEFT + 40; x < 2380; x += 16) if (Z.biomeAt(x, y) === zone && !Z.collides(g.world, x, y, 10)) { Object.assign(g.player, {x, y}); g.biome = zone; g.enemies.forEach(e => { e.dead = true; e.respawn = 999; }); return; } };

  /* ---------- Inicio ---------- */
  Z.UI.showMenu();
  assert('El inicio ofrece «Solo» y «Mundo compartido»', !$('solo-button').closest('.hidden') && !$('worlds-button').closest('.hidden') && !!$('new-game').closest('.hidden'));
  $('solo-button').click();
  assert('«Solo» muestra Juego nuevo y Cargar juego, con un botón para volver', !$('new-game').closest('.hidden') && !$('load-game').closest('.hidden') && !$('solo-back').closest('.hidden') && !!$('worlds-button').closest('.hidden'));
  $('solo-back').click(); assert('«Volver» regresa a los dos modos', !$('solo-button').closest('.hidden'));
  $('worlds-button').click();
  assert('Sin cuenta, el mundo compartido pide entrar', /necesitás una cuenta/.test(modalText()) && !!modalButton('Entrar o crear una cuenta'));
  closeAll();

  // Cuenta de Ana y su primer mundo.
  await Z.Cloud.signUp('ana@demo.com', '123456'); const ana = Z.Cloud.session().user.id;
  server.noSetup = true; $('worlds-button').click(); await wait(40);
  assert('Si falta preparar Supabase, la lista lo avisa', /docs\/WORLDS\.md/.test(modalText()));
  server.noSetup = false; closeAll(); $('worlds-button').click(); await wait(40);
  assert('Con cuenta y sin mundos, invita a crear uno o entrar con código', /Todavía no estás en ningún mundo/.test(modalText()) && !!modalButton('＋ Crear un mundo') && !!modalButton('Entrar con un código'));
  modalButton('＋ Crear un mundo').click();
  const fields = () => document.querySelectorAll('#modal-content .cloud-field input');
  fields()[0].value = ''; fields()[1].value = 'Ana'; modalButton('Crear el mundo').click(); await wait();
  assert('Un mundo sin nombre no se crea', /Ponele un nombre/.test(modalText()) && !server.worlds.length);
  fields()[0].value = 'Los de Palihue'; modalButton('Crear el mundo').click(); await wait(40);
  const world = server.worlds[0];
  assert('Crear el mundo muestra su código para invitar', !!world && modalText().includes(world.code) && $('modal-title').textContent === 'Los de Palihue' && /Jugadores · 1 de 8/.test(modalText()));
  assert('El creador puede cambiarle el nombre', !!modalButton('Cambiar el nombre'));

  // Personaje nuevo en el mundo.
  modalButton('Crear tu personaje en este mundo').click(); await wait(40);
  assert('Sin personaje, se elige uno nuevo para ese mundo', g.state === 'characters' && /PERSONAJE NUEVO PARA «LOS DE PALIHUE»/.test(document.querySelector('#character-screen .eyebrow').textContent));
  const scoresBefore = server.scores;
  document.querySelector('[data-character="mer"]').click(); $('player-name').value = 'Ana'; $('begin-adventure').click(); await wait(60);
  assert('La partida queda en el mundo y se sube a la nube enseguida', !!g.shared && g.shared.id === world.id && server.saves.some(s => s.world_id === world.id && s.user_id === ana && s.summary.c === 'mer'));
  assert('Un personaje de un mundo no va al ranking de amigos', server.scores === scoresBefore && !Z.Ranking.local().some(e => e.run_id === g.player.runId));
  assert('Se conecta a Realtime con canales privados y el token de la sesión', /\/realtime\/v1\/websocket\?apikey=sb_publishable_demo/.test(sock().url) && sentOf('phx_join', 'world:' + world.id).every(m => m.payload.config.private === true && m.payload.access_token));
  assert('Anuncia su presencia con su personaje y la zona', sentOf('presence').some(m => m.payload.payload.c === 'mer' && m.payload.payload.z === g.biome && m.payload.payload.n === 'Ana'));
  assert('En la aldea se une al canal de la zona segura', sentOf('phx_join', ':village').length === 1 && g.biome === 'village');
  assert('Aparece el botón del chat', !$('chat-button').classList.contains('hidden'));

  /* ---------- Verse ---------- */
  const mainTopic = 'realtime:world:' + world.id, zoneTopic = mainTopic + ':village', beto = 'user-beto';
  sock().push({topic: mainTopic, event: 'presence_state', payload: {[beto]: {metas: [{n: 'Beto', c: 'paco', l: 4, z: 'village', k: null}]}}});
  sock().push({topic: zoneTopic, event: 'broadcast', payload: {type: 'broadcast', event: 'move', payload: {u: beto, x: g.player.x + 40, y: g.player.y, d: 'left', m: 1, w: 'sword', f: null}}});
  advance(.1);
  const ghosts = W.visibleGhosts(g);
  assert('Un amigo en la misma zona segura se ve, con su personaje', ghosts.length === 1 && ghosts[0].u === beto && Math.abs(ghosts[0].x - (g.player.x + 40)) < 2);
  let drawn = true; try { g.renderer.draw(g, 1 / 60); } catch (error) { drawn = false; console.error(error); }
  assert('Se dibuja sin errores, con su nombre', drawn && Z.extraRenderables(g, () => true, 0).some(r => r.kind === 'custom'));
  sock().push({topic: zoneTopic, event: 'broadcast', payload: {type: 'broadcast', event: 'move', payload: {u: beto, x: g.player.x + 100, y: g.player.y, d: 'right', m: 1, w: 'sword', f: null}}});
  advance(.05); const mid = W.visibleGhosts(g)[0].x; advance(.6);
  assert('Se mueve suave hasta donde está (no salta)', mid > g.player.x + 40 && mid < g.player.x + 100 && Math.abs(W.visibleGhosts(g)[0].x - (g.player.x + 100)) < 2);
  const movesBefore = broadcasts('move').length; g.player.x += 30; advance(.4); const movesAfter = broadcasts('move').length; advance(1);
  assert('Al caminar manda su posición; quieto, no manda nada', movesAfter > movesBefore && broadcasts('move').length === movesAfter);
  sock().push({topic: zoneTopic, event: 'broadcast', payload: {type: 'broadcast', event: 'hello', payload: {u: beto}}});
  assert('Cuando alguien llega a la zona, le manda dónde está', broadcasts('move').length === movesAfter + 1);
  sock().push({topic: zoneTopic, event: 'broadcast', payload: {type: 'broadcast', event: 'emote', payload: {u: beto, e: 'wave'}}});
  assert('Los gestos aparecen arriba del amigo', W.visibleGhosts(g)[0].bubble && W.visibleGhosts(g)[0].bubble.text === '👋');
  // Pescar juntos.
  sock().push({topic: zoneTopic, event: 'broadcast', payload: {type: 'broadcast', event: 'move', payload: {u: beto, x: g.player.x + 50, y: g.player.y, d: 'right', m: 0, w: 'fists', f: {x: g.player.x + 60, y: g.player.y + 10, b: 0}}}});
  advance(.5); assert('Se ve cuando un amigo está pescando cerca', W.fishingBuddy(g));
  // Zona peligrosa: no se ve a nadie y no se manda la posición.
  const home = {x: g.player.x, y: g.player.y}, leavesBefore = sentOf('phx_leave', ':village').length; goTo('weeds'); advance(.1);
  assert('En una zona peligrosa deja el canal de la zona y no ve a nadie', sentOf('phx_leave', ':village').length === leavesBefore + 1 && W.visibleGhosts(g).length === 0 && sentOf('presence').slice(-1)[0].payload.payload.z === 'weeds');
  const movesWeeds = broadcasts('move').length; g.player.x += 30; advance(.5);
  assert('Y no manda su posición', broadcasts('move').length === movesWeeds);
  Object.assign(g.player, home); g.biome = 'village'; advance(.1); await wait();
  assert('Al volver a la aldea, vuelve al canal de la zona', sentOf('phx_join', ':village').length === 2);

  /* ---------- Chat ---------- */
  sock().push({topic: mainTopic, event: 'broadcast', payload: {type: 'broadcast', event: 'chat', payload: {u: beto, t: 'Hola forro, vamos a pescar'}}});
  assert('Los mensajes llegan con las malas palabras tapadas', W.state.chat.slice(-1)[0].t === 'Hola *** vamos a pescar' || W.state.chat.slice(-1)[0].t === 'Hola ***, vamos a pescar' || /\*\*\*/.test(W.state.chat.slice(-1)[0].t));
  assert('Y suman al globito del chat', !$('chat-badge').classList.contains('hidden') && $('chat-badge').textContent === '1' && /Beto/.test(toastText()));
  $('chat-button').click();
  assert('El chat muestra los mensajes y los gestos', $('modal-title').textContent === 'Chat del mundo' && /Beto/.test(modalText()) && !!modalButton('👋'));
  $('chat-input').value = 'Dale, voy'; document.querySelector('.chat-form').dispatchEvent(new Event('submit', {cancelable: true}));
  assert('Mandar un mensaje lo publica en el canal del mundo', broadcasts('chat').some(m => m.payload.payload.t === 'Dale, voy' && m.topic === mainTopic) && /Dale, voy/.test(modalText()));
  $('chat-input').value = 'otro'; document.querySelector('.chat-form').dispatchEvent(new Event('submit', {cancelable: true}));
  assert('No se puede mandar uno atrás del otro', !broadcasts('chat').some(m => m.payload.payload.t === 'otro'));
  closeAll(); assert('Leído el chat, el globito se apaga', $('chat-badge').classList.contains('hidden'));

  /* ---------- Pausa, jugadores y regalos ---------- */
  server.members.push({world_id: world.id, user_id: beto, nick: 'Beto', at: ++server.serial});
  $('pause-button').click();
  assert('La pausa del mundo guarda en el mundo y no muestra las ranuras ni el ranking de amigos', !!modalButton('Guardar ahora') && !!modalButton('Jugadores') && !modalButton('Guardar partida') && !modalButton('Ranking de amigos') && /Mundo «Los de Palihue»/.test(modalText()) && /se guarda solo/.test(modalText()));
  modalButton('Jugadores').click();
  assert('La lista de jugadores muestra quién está conectado y dónde', /Beto/.test(modalText()) && /Aldea|Palihue/.test(modalText()) && !!modalButton('🎁 Regalar'));
  g.player.coins = 500; g.addItem('water', 3); g.player.materials.wood = 20;
  modalButton('🎁 Regalar').click();
  const giftInputs = () => [...document.querySelectorAll('.gift-row input')];
  giftInputs()[0].value = 9999; modalButton('Mandar el regalo').click(); await wait(40);
  assert('No se puede regalar más de lo que tenés', /No te alcanza/.test(modalText()) && g.player.coins === 500 && !server.gifts.length);
  giftInputs()[0].value = 120; giftInputs()[1].value = 2; giftInputs()[giftInputs().length - 1].value = 5; modalButton('Mandar el regalo').click(); await wait(40);
  const sent = server.gifts[0];
  assert('Regalar descuenta, guarda y deja el regalo esperando', !!sent && sent.to === beto && sent.gift.coins === 120 && sent.gift.items.water === 2 && sent.gift.materials.wood === 5 && g.player.coins === 380 && g.itemCount('water') === 1 && g.player.materials.wood === 15);
  assert('La partida que se guardó ya no tiene lo regalado', server.saves.find(s => s.user_id === ana).data.player.coins === 380);
  assert('Y avisa al otro por el canal del mundo', broadcasts('gift').some(m => m.payload.payload.to === beto));
  closeAll();
  // Llega un regalo para Ana.
  server.gifts.push({world_id: world.id, to: ana, from: 'Beto', gift: {coins: 50, items: {banana: 2}, materials: {iron: 3}}});
  sock().push({topic: mainTopic, event: 'broadcast', payload: {type: 'broadcast', event: 'gift', payload: {u: beto, to: ana}}}); await wait(60);
  assert('Un regalo para vos se suma y se guarda', g.player.coins === 430 && g.itemCount('banana') === 2 && g.player.materials.iron >= 3 && !server.gifts.some(x => x.to === ana) && server.saves.find(s => s.user_id === ana).data.player.coins === 430 && /Beto te regaló/.test(toastText()));
  const spot = {x: g.player.x, y: g.player.y}; goTo('weeds'); advance(.1); let blocked = false; try { await W.gift(beto, {coins: 1}); } catch (error) { blocked = /zona segura/.test(error.message); }
  assert('Fuera de las zonas seguras no se regala', blocked && g.player.coins === 430); Object.assign(g.player, spot); g.biome = 'village'; advance(.1);

  /* ---------- Ranking del mundo ---------- */
  server.saves.push({world_id: world.id, user_id: beto, saved_at: 'x', data: {}, summary: {c: 'paco', l: 20, k: 300, b: 5, z: 0, f: 0, m: 4, ch: 3}});
  $('pause-button').click(); modalButton('Ranking del mundo').click(); await wait(60);
  const rows = [...document.querySelectorAll('.rank-row:not(.rank-head)')].map(r => r.textContent);
  assert('El ranking del mundo tiene solo a sus jugadores, ordenado', rows.length === 2 && /Beto/.test(rows[0]) && /Ana/.test(rows[1]));
  closeAll();

  /* ---------- Guardado y salida ---------- */
  g.player.level = 9; advance(61); await wait(40);
  assert('Se guarda solo cada minuto', server.saves.find(s => s.user_id === ana).data.player.level === 9 && server.saves.find(s => s.user_id === ana).summary.l === 9);
  g.player.level = 10;
  $('pause-button').click(); modalButton('Volver al inicio').click(); modalButton('Guardar y salir').click(); await wait(60);
  assert('Volver al inicio guarda y desconecta del mundo', g.state === 'menu' && !W.active() && !g.shared && sock().closed && server.saves.find(s => s.user_id === ana).data.player.level === 10 && $('chat-button').classList.contains('hidden'));
  assert('Las ranuras de Solo no se tocaron', [1, 2, 3].every((n, i) => localStorage.getItem('zak.throne.save.' + n) === soloBefore[i]));

  // Volver a entrar: se carga el personaje del mundo.
  $('worlds-button').click(); await wait(40);
  assert('La lista muestra el mundo con tu personaje', /Los de Palihue/.test(modalText()) && /Mer, nivel 10/.test(modalText()) && $('worlds-count').textContent === '1 / 3');
  document.querySelector('.world-slot').click(); modalButton('Jugar con').click(); await wait(60);
  assert('Entrar carga tu personaje de ese mundo ' + [g.state, !!g.shared, g.player.level, g.player.characterId, g.player.coins].join(','), g.state === 'playing' && g.shared && g.player.level === 10 && g.player.characterId === 'mer' && g.player.coins === 430);
  // Sin conexión: el progreso queda en el dispositivo y gana al volver a entrar.
  server.down = true; g.player.level = 11; const offline = await W.save(); server.down = false;
  assert('Sin conexión, guardar falla pero queda en el dispositivo', offline === false && JSON.parse(localStorage.getItem('zak.throne.world.' + world.id)).synced === false);
  W.stop(); const progress = await W.progress({id: world.id});
  assert('Al volver a entrar, la copia sin subir de este dispositivo gana', progress && progress.upload && progress.data.player.level === 11);
  assert('La copia del mundo no usa el prefijo de las ranuras de Solo', !Object.keys(localStorage).some(k => k.startsWith('zak.throne.save.') && localStorage.getItem(k).includes(world.id)));
  Z.UI.showMenu();

  /* ---------- Entrar con código, límites y sacar a alguien ---------- */
  await Z.Cloud.signOut(); await Z.Cloud.signUp('caro@demo.com', '123456'); const caro = Z.Cloud.session().user.id;
  $('worlds-button').click(); await wait(40); modalButton('Entrar con un código').click();
  fields()[0].value = 'XXXXXX'; fields()[1].value = 'Caro'; modalButton('Entrar al mundo').click(); await wait(40);
  assert('Un código que no existe se avisa', /No hay ningún mundo con ese código/.test(modalText()));
  fields()[0].value = world.code.toLowerCase(); modalButton('Entrar al mundo').click(); await wait(40);
  assert('Con el código (aunque esté en minúsculas) entra al mundo', member(world.id, caro) && $('modal-title').textContent === 'Los de Palihue' && !modalButton('Cambiar el nombre'));
  for (let k = 0; k < 2; k++) await RPC.create_world(caro, {p_name: 'Otro ' + k, p_nick: 'Caro'});
  let full = ''; try { await W.create('Cuarto', 'Caro'); } catch (error) { full = error.message; }
  assert('Nadie puede estar en más de 3 mundos', /Ya estás en 3 mundos/.test(full));
  for (let k = 0; k < 6; k++) server.members.push({world_id: world.id, user_id: 'extra-' + k, nick: 'X' + k, at: ++server.serial});
  await Z.Cloud.signOut(); await Z.Cloud.signUp('dani@demo.com', '123456');
  let crowd = ''; try { await W.join(world.code, 'Dani'); } catch (error) { crowd = error.message; }
  assert('Un mundo tiene como máximo 8 jugadores', /8 como máximo/.test(crowd));
  server.members = server.members.filter(m => !m.user_id.startsWith('extra-'));
  await Z.Cloud.signOut(); await Z.Cloud.signIn('ana@demo.com', '123456');
  const mine = (await W.mine()).find(w => w.id === world.id);
  assert('El creador ve a todos con su apodo', mine.isOwner && mine.members.some(m => m.nick === 'Caro'));
  await W.kick(world.id, caro);
  await Z.Cloud.signOut(); await Z.Cloud.signIn('caro@demo.com', '123456');
  let banned = ''; try { await W.join(world.code, 'Caro'); } catch (error) { banned = error.message; }
  assert('Al que sacan no puede volver a entrar', /te sacó/.test(banned) && !member(world.id, caro));
  await Z.Cloud.signOut(); await Z.Cloud.signIn('ana@demo.com', '123456');
  await W.rename(world.id, 'Los Pibes'); assert('El creador le cambia el nombre al mundo', server.worlds.find(w => w.id === world.id).name === 'Los Pibes');
  await W.leave(world.id);
  assert('Al salir el creador, el mundo queda a cargo del que sigue', !member(world.id, ana) && server.worlds.find(w => w.id === world.id).owner === beto && !server.saves.some(s => s.user_id === ana && s.world_id === world.id));
  assert('Y se borra la copia de ese mundo en el dispositivo', !localStorage.getItem('zak.throne.world.' + world.id));

  // v2.67: el creador borra el mundo para todos; un jugador común no puede.
  await Z.Cloud.signOut(); await Z.Cloud.signIn('ana@demo.com', '123456'); const doomed = await W.create('Para borrar', 'Ana');
  await Z.Cloud.signOut(); await Z.Cloud.signIn('caro@demo.com', '123456'); await W.join(doomed.code, 'Caro');
  let notOwner = ''; try { await W.remove(doomed.id); } catch (error) { notOwner = error.message; }
  assert('Solo el creador puede borrar el mundo', /Solo el creador/.test(notOwner) && server.worlds.some(w => w.id === doomed.id));
  closeAll(); $('worlds-button').click(); await wait(40); [...document.querySelectorAll('#modal-content button')].find(b => b.textContent.includes('Para borrar')).click(); await wait(40);
  assert('El que no creó el mundo no ve «Borrar el mundo»', !modalButton('Borrar el mundo'));
  modalButton('Crear tu personaje en este mundo').click(); await wait(40); document.querySelector('[data-character="gero"]').click(); $('player-name').value = 'Caro'; $('begin-adventure').click(); await wait(60);
  g.cutscene = null; g.state = 'playing'; localStorage.setItem('zak.throne.world.' + doomed.id, JSON.stringify({user: caro, data: {}, synced: true}));
  sock().push({topic: 'realtime:world:' + doomed.id, event: 'broadcast', payload: {type: 'broadcast', event: 'deleted', payload: {u: 'alguien'}}}); await wait();
  assert('Un aviso de borrado que no viene del creador no hace nada', W.active() && g.state === 'playing');
  sock().push({topic: 'realtime:world:' + doomed.id, event: 'broadcast', payload: {type: 'broadcast', event: 'deleted', payload: {u: ana}}}); await wait();
  assert('Si el creador lo borra, el que está jugando vuelve al inicio con un aviso', !W.active() && g.state === 'menu' && /borró el mundo «Para borrar»/.test($('toast-container').textContent) && !localStorage.getItem('zak.throne.world.' + doomed.id));
  await Z.Cloud.signOut(); await Z.Cloud.signIn('ana@demo.com', '123456');
  closeAll(); $('worlds-button').click(); await wait(40); [...document.querySelectorAll('#modal-content button')].find(b => b.textContent.includes('Para borrar')).click(); await wait(40);
  modalButton('Borrar el mundo').click(); await wait(); assert('Borrar pide confirmar y avisa que es para todos', /para todos/.test($('modal-title').textContent) && /No se puede deshacer/.test(modalText()));
  modalButton('Borrar el mundo').click(); await wait(60);
  assert('El creador borra el mundo: se van los miembros, el progreso y el código', !server.worlds.some(w => w.id === doomed.id) && !server.members.some(m => m.world_id === doomed.id) && !server.saves.some(s => s.world_id === doomed.id));
  let gone = ''; try { await W.join(doomed.code, 'Ana'); } catch (error) { gone = error.message; }
  assert('El código de un mundo borrado ya no anda', /No hay ningún mundo con ese código/.test(gone));

  // Partidas de Solo: siguen andando igual y van al ranking.
  closeAll(); Z.UI.showMenu(); $('new-game').click(); $('player-name').value = 'Ana'; const before = server.scores; $('begin-adventure').click(); await wait(8200);
  assert('Una partida de Solo no queda en ningún mundo y sí va al ranking', !g.shared && !W.active() && server.scores > before);
  await Z.Cloud.signOut(); closeAll();
  g.pause(); return {passed: results.filter(r => r.pass).length, failed: results.filter(r => !r.pass).length, results};
})()
