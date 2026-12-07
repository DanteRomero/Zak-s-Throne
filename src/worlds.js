/* Mundos compartidos (v2.65): hasta 3 mundos por cuenta y 8 jugadores por mundo. Cada uno tiene su propio personaje
   y su progreso en cada mundo, guardado en la nube de su cuenta. Los del mismo mundo se ven solo en las zonas seguras
   (la aldea, la guardería, el Santuario y la Feria), chatean, se saludan, pescan juntos y se regalan cosas.
   En las zonas peligrosas cada uno pelea en su partida: nadie ve los enemigos del otro.
   Servidor: funciones de Supabase (docs/WORLDS.md) y su canal en tiempo real (Realtime, por WebSocket). */
(function () {
'use strict';
const Z = window.Zak;
const LIMITS = Z.WORLD_LIMITS = {worlds: 3, members: 8, nick: 16, name: 24, chat: 120, coins: 100000, log: 40};
const CACHE_PREFIX = 'zak.throne.world.';
// Cada cuánto se manda la posición al caminar, cada cuánto se guarda solo y cada cuánto se buscan regalos.
const SEND_EVERY = .33, AUTOSAVE = 60, CLAIM_EVERY = 120, CHAT_GAP = .8;
const EMOTES = Z.WORLD_EMOTES = {
 wave: {icon: '👋', label: 'Saludar'}, laugh: {icon: '😂', label: 'Jaja'}, ok: {icon: '👍', label: 'Dale'},
 love: {icon: '❤', label: 'Gracias'}, fish: {icon: '🎣', label: '¿Pescamos?'}
};
const ERRORS = {
 no_session: 'Tu sesión terminó. Volvé a entrar.', not_found: 'No hay ningún mundo con ese código.',
 too_many_worlds: 'Ya estás en 3 mundos. Salí de uno para entrar a otro.', world_full: 'Ese mundo ya está lleno: son 8 como máximo.',
 banned: 'El creador de ese mundo te sacó: no podés volver a entrar.', not_member: 'Ya no sos parte de ese mundo.',
 not_owner: 'Solo el creador del mundo puede hacer eso.', bad_gift: 'Ese regalo no es válido.', bad_name: 'Ese nombre no es válido.'
};
const finite = v => Number.isFinite(Number(v)) ? Number(v) : 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const clean = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const config = () => window.ZAK_CONFIG || {};
const baseUrl = () => String(config().supabaseUrl || '').replace(/\/+$/, '');
class WorldError extends Error { constructor(message, kind = 'server') { super(message); this.kind = kind; } }
// Palabras ofensivas del chat: las mismas que no se aceptan como apodo.
const offensive = word => !!(Z.Ranking && Z.Ranking.offensive && Z.Ranking.offensive(word));
const censor = text => clean(text, LIMITS.chat).split(' ').map(w => offensive(w) ? '***' : w).join(' ');
const isCode = code => /^[A-Z0-9]{6}$/.test(String(code || '').trim().toUpperCase());
const me = () => { const s = Z.Cloud && Z.Cloud.session(); return s ? s.user.id : null; };
const validChar = id => Z.CHARACTERS.some(c => c.id === id) ? id : 'dante';

async function rpc(name, args = {}) {
 const response = await Z.Cloud.api('/rest/v1/rpc/' + name, {method: 'POST', body: JSON.stringify(args)});
 let body = null; const raw = await response.text(); try { body = raw ? JSON.parse(raw) : null; } catch (_) { body = null; }
 if (response.status === 404 && (!body || body.code === 'PGRST202' || !ERRORS[String(body.message || '').trim()])) throw new WorldError('Falta preparar los mundos compartidos en Supabase (ver docs/WORLDS.md).', 'setup');
 if (!response.ok) { const key = String(body && body.message || '').trim(); throw new WorldError(ERRORS[key] || (response.status >= 500 ? 'El servidor no responde. Probá más tarde.' : 'No se pudo completar (' + response.status + ').'), key === 'no_session' ? 'auth' : 'server'); }
 return body;
}
// Lo que llega del servidor se limpia antes de usarlo.
function summaryOf(s) {
 s = s && typeof s === 'object' ? s : null; if (!s) return null;
 return {c: validChar(s.c), l: Math.max(1, Math.floor(finite(s.l))), k: Math.max(0, Math.floor(finite(s.k))), b: Math.max(0, Math.floor(finite(s.b))),
  z: Math.max(0, finite(s.z)), f: Math.max(0, finite(s.f)), m: Math.max(0, Math.floor(finite(s.m))), ch: Math.max(0, Math.floor(finite(s.ch)))};
}
function normWorld(w) {
 if (!w || typeof w !== 'object' || !w.id || !isCode(w.code)) return null;
 const members = (Array.isArray(w.members) ? w.members : []).filter(m => m && m.user_id).map(m => ({user_id: String(m.user_id), nick: clean(m.nick, LIMITS.nick) || 'Jugador', summary: summaryOf(m.summary), me: String(m.user_id) === me()}));
 const mine = members.find(m => m.me);
 return {id: String(w.id), code: String(w.code).toUpperCase(), name: clean(w.name, LIMITS.name) || 'Mundo', owner: w.owner ? String(w.owner) : null,
  isOwner: !!w.owner && String(w.owner) === me(), members, nick: mine ? mine.nick : '', mine: mine ? mine.summary : null};
}
// Resumen para la lista del mundo y su ranking: lo arma cada uno al guardar.
function summaryFor(game) {
 const p = game.player, st = game.story ? game.story() : null;
 return {c: p.characterId, l: p.level, k: p.kills || 0, b: p.bossKills || 0, z: p.zakBest > 0 ? Math.round(p.zakBest) : 0, f: p.zakFuryBest > 0 ? Math.round(p.zakFuryBest) : 0,
  m: (p.medals || []).length, ch: st ? (st.finished ? st.total + 1 : st.current.number) : 0};
}
// Copia local de cada mundo: si se corta internet, el progreso queda acá y se sube cuando vuelve.
const cacheKey = id => CACHE_PREFIX + id;
function readCache(id) { try { const v = JSON.parse(localStorage.getItem(cacheKey(id)) || 'null'); return v && v.data && v.user ? v : null; } catch (_) { return null; } }
function writeCache(id, value) { try { if (value) localStorage.setItem(cacheKey(id), JSON.stringify(value)); else localStorage.removeItem(cacheKey(id)); } catch (_) {} }

/* ---------- Conexión en tiempo real (protocolo de Supabase Realtime) ---------- */
async function freshToken() {
 let s = Z.Cloud.session(); if (!s) throw new WorldError(ERRORS.no_session, 'auth');
 if (s.expires_at - Date.now() / 1000 < 120) s = await Z.Cloud.refresh();
 return s.access_token;
}
class Live {
 constructor(handlers) { this.handlers = handlers; this.ref = 0; this.channels = {}; this.closed = false; this.retry = 0; this.open(); }
 open() {
  const url = baseUrl().replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(config().supabaseKey || '') + '&vsn=1.0.0';
  let ws; try { ws = this.ws = new WebSocket(url); } catch (_) { this.again(); return; }
  ws.onopen = () => { this.retry = 0; clearInterval(this.beat); this.beat = setInterval(() => this.raw('phoenix', 'heartbeat', {}), 25000); Object.keys(this.channels).forEach(t => this.join(this.channels[t].name)); };
  ws.onmessage = event => { try { this.receive(JSON.parse(event.data)); } catch (_) {} };
  ws.onclose = () => { clearInterval(this.beat); Object.values(this.channels).forEach(ch => { ch.joined = false; }); this.handlers.status(false); if (!this.closed) this.again(); };
  ws.onerror = () => {};
 }
 again() { clearTimeout(this.timer); this.timer = setTimeout(() => { if (!this.closed) this.open(); }, Math.min(30000, 1000 * 2 ** this.retry++)); }
 raw(topic, event, payload, joinRef) {
  if (!this.ws || this.ws.readyState !== 1) return null;
  const ref = String(++this.ref); this.ws.send(JSON.stringify({topic, event, payload, ref, join_ref: joinRef || null})); return ref;
 }
 async join(name, opts) {
  const topic = 'realtime:' + name, ch = this.channels[topic] = this.channels[topic] || {name, opts: opts || {}, joined: false, meta: null};
  if (opts) ch.opts = opts;
  if (!this.ws || this.ws.readyState !== 1) return;
  let token; try { token = await freshToken(); } catch (_) { return; }
  if (this.channels[topic] !== ch) return;
  ch.joinRef = this.raw(topic, 'phx_join', {config: {broadcast: {self: false, ack: false}, presence: {key: ch.opts.key || '', enabled: !!ch.opts.presence}, postgres_changes: [], private: true}, access_token: token});
 }
 leave(name) { const topic = 'realtime:' + name, ch = this.channels[topic]; if (!ch) return; delete this.channels[topic]; this.raw(topic, 'phx_leave', {}, ch.joinRef); }
 joined(name) { const ch = this.channels['realtime:' + name]; return !!(ch && ch.joined); }
 send(name, event, payload) { const ch = this.channels['realtime:' + name]; if (!ch || !ch.joined) return false; return !!this.raw('realtime:' + name, 'broadcast', {type: 'broadcast', event, payload}, ch.joinRef); }
 track(name, meta) { const ch = this.channels['realtime:' + name]; if (!ch) return; ch.meta = meta; if (ch.joined) this.raw('realtime:' + name, 'presence', {type: 'presence', event: 'track', payload: meta}, ch.joinRef); }
 receive(msg) {
  const ch = msg && this.channels[msg.topic]; if (!ch) return;
  const p = msg.payload || {};
  if (msg.event === 'phx_reply' && msg.ref === ch.joinRef) {
   if (p.status === 'ok') { ch.joined = true; if (ch.meta) this.track(ch.name, ch.meta); this.handlers.status(true); this.handlers.joined(ch.name); }
   else this.handlers.failed(ch.name);
  } else if (msg.event === 'broadcast') this.handlers.broadcast(ch.name, p.event, p.payload || {});
  else if (msg.event === 'presence_state') this.handlers.presence(ch.name, p, {});
  else if (msg.event === 'presence_diff') this.handlers.presence(ch.name, p.joins || {}, p.leaves || {});
  else if (msg.event === 'phx_close' || msg.event === 'phx_error') { ch.joined = false; setTimeout(() => { if (this.channels[msg.topic] === ch && !this.closed) this.join(ch.name); }, 2000); }
 }
 async refreshToken() { let token; try { token = await freshToken(); } catch (_) { return; } Object.entries(this.channels).forEach(([topic, ch]) => { if (ch.joined) this.raw(topic, 'access_token', {access_token: token}, ch.joinRef); }); }
 close() { this.closed = true; clearTimeout(this.timer); clearInterval(this.beat); Object.keys(this.channels).forEach(t => this.raw(t, 'phx_leave', {}, this.channels[t].joinRef)); this.channels = {}; try { if (this.ws) this.ws.close(); } catch (_) {} }
}

/* ---------- La sesión dentro de un mundo ---------- */
const S = {world: null, game: null, live: null, connected: false, online: {}, ghosts: {}, chat: [], unread: 0, zone: null, zoneChannel: null,
 send: 0, last: '', saveT: 0, claimT: 0, tokenT: 0, saving: null, again: false, bubble: null, chatAt: 0, presence: '', listeners: new Set(), lastSave: null, saveError: ''};
const mainName = () => 'world:' + S.world.id;
const notify = what => S.listeners.forEach(fn => { try { fn(what); } catch (_) {} });
const metaFor = game => { const p = game.player; return {n: S.world.nick || clean(p.rankName, LIMITS.nick) || 'Jugador', c: p.characterId, l: p.level, z: game.biome, k: p.look || null}; };
function presenceMeta(raw) {
 const m = raw && Array.isArray(raw.metas) ? raw.metas[raw.metas.length - 1] : null; if (!m) return null;
 return {n: clean(m.n, LIMITS.nick) || 'Jugador', c: validChar(m.c), l: Math.max(1, Math.floor(finite(m.l))), z: String(m.z || ''), k: Z.Outfits ? Z.Outfits.clean(m.k) : null};
}
function stateOf(game) {
 const p = game.player, f = p.fishing;
 return {u: me(), x: Math.round(p.x), y: Math.round(p.y), d: p.dir, m: p.moving ? 1 : 0, w: p.weapon, f: f ? {x: Math.round(f.x), y: Math.round(f.y), b: f.bit ? 1 : 0} : null};
}
function sendState(force) {
 const game = S.game; if (!S.live || !S.zoneChannel || !game.player) return;
 const state = stateOf(game), key = JSON.stringify(state);
 if (!force && key === S.last) return;
 if (S.live.send(S.zoneChannel, 'move', state)) S.last = key;
}
function ghostOf(u) {
 const who = S.online[u]; if (!who) return null;
 return S.ghosts[u] = S.ghosts[u] || {u, x: 0, y: 0, tx: 0, ty: 0, d: 'down', m: 0, w: 'fists', f: null, walk: 0, moving: false, placed: false, bubble: null};
}
const handlers = {
 status(on) { if (S.connected !== on) { S.connected = on; notify('status'); } },
 joined(name) { if (name === S.zoneChannel) { S.live.send(name, 'hello', {u: me()}); sendState(true); } },
 failed(name) { if (name === mainName()) { S.connected = false; notify('status'); } },
 broadcast(name, event, data) {
  const u = String(data.u || ''); if (!S.world || u === me()) return;
  if (name === S.zoneChannel) {
   if (event === 'hello') { sendState(true); return; }
   const g = ghostOf(u); if (!g) return;
   if (event === 'move') {
    g.tx = finite(data.x); g.ty = finite(data.y); g.d = ['down', 'up', 'left', 'right'].includes(data.d) ? data.d : 'down'; g.m = data.m ? 1 : 0;
    g.w = Z.WEAPON_TYPES && Z.WEAPON_TYPES[data.w] ? data.w : 'fists'; g.f = data.f && typeof data.f === 'object' ? {x: finite(data.f.x), y: finite(data.f.y), b: !!data.f.b} : null;
    if (!g.placed) { g.x = g.tx; g.y = g.ty; g.placed = true; }
   } else if (event === 'emote' && EMOTES[data.e]) g.bubble = {text: EMOTES[data.e].icon, t: 3};
  } else if (name === mainName()) {
   if (event === 'chat') {
    const who = S.online[u], text = censor(data.t); if (!text) return;
    const line = {u, n: who ? who.n : (memberNick(u) || 'Jugador'), t: text, at: Date.now()};
    S.chat.push(line); S.chat = S.chat.slice(-LIMITS.log); S.unread++;
    const g = S.ghosts[u]; if (g) g.bubble = {text: text.length > 28 ? text.slice(0, 27) + '…' : text, t: 5};
    notify({chat: line});
   } else if (event === 'gift' && String(data.to) === me()) Worlds.claim();
   else if (event === 'roster') Worlds.refresh();
   // El creador borró el mundo: los que están adentro vuelven al inicio.
   else if (event === 'deleted' && S.world && String(data.u) === String(S.world.owner)) Worlds.gone('deleted');
  }
 },
 presence(name, joins, leaves) {
  if (!S.world || name !== mainName()) return;
  for (const [u, raw] of Object.entries(joins)) { const m = presenceMeta(raw); if (m) S.online[u] = m; if (!memberNick(u)) Worlds.refresh(); }
  for (const u of Object.keys(leaves)) if (!joins[u]) { delete S.online[u]; delete S.ghosts[u]; }
  for (const u of Object.keys(S.ghosts)) if (!S.online[u] || S.online[u].z !== (S.game && S.game.biome)) delete S.ghosts[u];
  notify('players');
 }
};
const memberNick = u => { const m = S.world && S.world.members.find(x => x.user_id === u); return m ? m.nick : ''; };
function setZone(game) {
 const zone = game.biome, safe = Z.isSafe(zone), want = safe ? mainName() + ':' + zone : null;
 if (want === S.zoneChannel) return;
 if (S.zoneChannel) S.live.leave(S.zoneChannel);
 S.zoneChannel = want; S.ghosts = {}; S.last = '';
 if (want) S.live.join(want, {});
}
function trackPresence(game) {
 const meta = metaFor(game), key = JSON.stringify(meta); if (key === S.presence) return;
 S.presence = key; S.live.track(mainName(), meta);
}

const Worlds = Z.Worlds = {
 LIMITS, EMOTES, censor, isCode, summaryFor, normWorld, WorldError, state: S,
 available: () => !!(Z.Cloud && Z.Cloud.available()),
 signedIn: () => !!me(),
 on(fn) { S.listeners.add(fn); return () => S.listeners.delete(fn); },
 async mine() { const list = await rpc('my_worlds'); return (Array.isArray(list) ? list : []).map(normWorld).filter(Boolean); },
 async create(name, nick) { return normWorld(await rpc('create_world', {p_name: clean(name, LIMITS.name), p_nick: clean(nick, LIMITS.nick)})); },
 async join(code, nick) { if (!isCode(code)) throw new WorldError('El código tiene 6 letras y números.'); return normWorld(await rpc('join_world', {p_code: String(code).trim().toUpperCase(), p_nick: clean(nick, LIMITS.nick)})); },
 async rename(id, name) { await rpc('rename_world', {p_world: id, p_name: clean(name, LIMITS.name)}); if (S.world && S.world.id === id) { S.world.name = clean(name, LIMITS.name); if (S.game && S.game.shared) S.game.shared.name = S.world.name; } this.roster(); },
 async setNick(id, nick) { await rpc('set_world_nick', {p_world: id, p_nick: clean(nick, LIMITS.nick)}); if (S.world && S.world.id === id) { S.world.nick = clean(nick, LIMITS.nick); if (S.game) trackPresence(S.game); } this.roster(); },
 async leave(id) { await rpc('leave_world', {p_world: id}); writeCache(id, null); },
 // Solo el creador: borra el mundo para todos (personajes, progreso y regalos) y el código deja de andar.
 async remove(id) {
  await rpc('delete_world', {p_world: id}); writeCache(id, null);
  if (S.world && S.world.id === id) { if (S.live) S.live.send(mainName(), 'deleted', {u: me()}); this.stop(); }
 },
 // El mundo ya no está para vos (lo borraron o te sacaron): se deja de jugar ahí sin intentar guardar.
 gone(reason) {
  if (!S.world) return; const {id, name} = S.world; writeCache(id, null); this.stop(); notify({gone: reason, name});
 },
 async kick(id, user) { await rpc('kick_member', {p_world: id, p_user: user}); if (S.world && S.world.id === id) { S.world.members = S.world.members.filter(m => m.user_id !== user); this.roster(); } },
 // Avisa a los demás que cambió la lista (alguien entró, salió o cambió de nombre).
 roster() { if (S.live && S.world) S.live.send(mainName(), 'roster', {u: me()}); },
 async refresh() { if (!S.world) return; try { const w = (await this.mine()).find(x => x.id === S.world.id); if (!S.world) return; if (w) { Object.assign(S.world, w); notify('players'); } else this.gone('removed'); } catch (_) {} },
 // Lo que hay para cargar al entrar: la copia sin subir de este dispositivo gana (se jugó sin conexión) y si no, la de la nube.
 async progress(world) {
  const user = me(), cache = readCache(world.id), local = cache && cache.user === user ? cache : null;
  let cloud = null;
  try { cloud = await rpc('load_world_save', {p_world: world.id}); }
  catch (error) { if (error.kind === 'offline' && local) return {data: local.data, upload: true}; throw error; }
  if (local && !local.synced) return {data: local.data, upload: true};
  if (cloud && cloud.data && typeof cloud.data === 'object') return {data: cloud.data, upload: false};
  return null;
 },
 // Empieza a jugar en el mundo: se conecta y avisa a los demás.
 enter(game, world) {
  this.stop(); S.world = {...world, members: world.members.slice()}; S.game = game;
  game.shared = {id: world.id, name: world.name, code: world.code};
  game.player.rankName = world.nick || game.player.rankName;
  S.chat = []; S.unread = 0; S.online = {}; S.ghosts = {}; S.saveT = 0; S.claimT = CLAIM_EVERY - 3; S.tokenT = 0; S.presence = ''; S.zone = null; S.zoneChannel = null; S.saveError = '';
  S.live = new Live(handlers); S.live.join(mainName(), {presence: true, key: me()}); trackPresence(game); setZone(game);
  notify('enter');
 },
 stop() {
  if (S.live) S.live.close();
  if (S.game) S.game.shared = null;
  Object.assign(S, {live: null, world: null, game: null, connected: false, online: {}, ghosts: {}, zoneChannel: null, bubble: null});
  notify('stop');
 },
 active: () => !!S.world,
 world: () => S.world,
 // Guarda en este dispositivo y en la nube. Si ya hay uno en curso, vuelve a guardar al terminar.
 save(game = S.game) {
  if (!game || !game.shared || !game.player || !S.world) return Promise.resolve(false);
  if (S.saving) { S.again = true; return S.saving; }
  S.saving = (async () => {
   let ok = false;
   do {
    S.again = false;
    const data = {...game.snapshot(), savedAt: new Date().toISOString()}, id = S.world.id, user = me();
    writeCache(id, {user, data, synced: false});
    try { await rpc('save_world_progress', {p_world: id, p_saved_at: data.savedAt, p_data: data, p_summary: summaryFor(game)}); writeCache(id, {user, data, synced: true}); ok = true; S.saveError = ''; S.lastSave = Date.now(); }
    catch (error) { ok = false; S.saveError = error.message; }
   } while (S.again && S.world);
   S.saving = null; S.saveT = 0; notify('saved'); return ok;
  })();
  return S.saving;
 },
 players() {
  if (!S.world) return [];
  const ids = new Set([...S.world.members.map(m => m.user_id), ...Object.keys(S.online), me()]);
  return [...ids].map(u => {
   // Vos siempre figurás conectado, con lo que tenés ahora (el servidor puede no devolverte tu propia presencia).
   const member = S.world.members.find(m => m.user_id === u), live = u === me() && S.game && S.game.player ? metaFor(S.game) : S.online[u];
   return {user_id: u, nick: live ? live.n : member ? member.nick : 'Jugador', online: !!live, zone: live ? live.z : '', level: live ? live.l : member && member.summary ? member.summary.l : 0,
    character: live ? live.c : member && member.summary ? member.summary.c : null, me: u === me(), owner: u === S.world.owner};
  }).sort((a, b) => (b.me - a.me) || (b.online - a.online) || a.nick.localeCompare(b.nick));
 },
 say(text) {
  if (!S.live || !S.world) return {ok: false, message: 'No estás en un mundo compartido.'};
  const t = censor(text); if (!t) return {ok: false, message: 'Escribí algo.'};
  const now = Date.now(); if (now - S.chatAt < CHAT_GAP * 1000) return {ok: false, message: 'Más despacio, que no te leen.'};
  if (!S.live.send(mainName(), 'chat', {u: me(), t})) return {ok: false, message: 'Sin conexión con el mundo. Probá en un rato.'};
  S.chatAt = now; const line = {u: me(), n: S.world.nick || 'Vos', t, at: now, mine: true}; S.chat.push(line); S.chat = S.chat.slice(-LIMITS.log);
  S.bubble = {text: t.length > 28 ? t.slice(0, 27) + '…' : t, t: 5}; notify({chat: line}); return {ok: true};
 },
 emote(id) {
  if (!S.world || !EMOTES[id]) return {ok: false};
  if (!Z.isSafe(S.game.biome)) return {ok: false, message: 'Los gestos se ven solo en las zonas seguras.'};
  S.bubble = {text: EMOTES[id].icon, t: 3}; if (S.live && S.zoneChannel) S.live.send(S.zoneChannel, 'emote', {u: me(), e: id}); return {ok: true};
 },
 // Regalos: guita, consumibles y materiales. Se descuentan y se guarda al mismo tiempo que se manda (send_gift).
 async gift(to, gift) {
  const game = S.game, p = game && game.player; if (!S.world || !p) throw new WorldError('No estás en un mundo compartido.');
  if (!Z.isSafe(game.biome)) throw new WorldError('Los regalos se hacen en una zona segura.');
  const coins = Math.floor(clamp(finite(gift.coins), 0, LIMITS.coins)), items = {}, materials = {};
  for (const [k, n] of Object.entries(gift.items || {})) { const c = Math.floor(finite(n)); if (Z.ITEMS[k] && c > 0) items[k] = c; }
  for (const [k, n] of Object.entries(gift.materials || {})) { const c = Math.floor(finite(n)); if (Z.MATERIALS[k] && c > 0) materials[k] = c; }
  if (!coins && !Object.keys(items).length && !Object.keys(materials).length) throw new WorldError('Elegí qué regalar.');
  if (coins > (p.coins || 0) || Object.entries(items).some(([k, n]) => n > game.itemCount(k)) || Object.entries(materials).some(([k, n]) => n > (p.materials[k] || 0))) throw new WorldError('No te alcanza para ese regalo.');
  const take = sign => { p.coins += sign * coins; for (const [k, n] of Object.entries(items)) { p.items[k] = game.itemCount(k) + sign * n; if (!p.items[k]) delete p.items[k]; } for (const [k, n] of Object.entries(materials)) p.materials[k] += sign * n; };
  take(-1);
  const data = {...game.snapshot(), savedAt: new Date().toISOString()};
  try { await rpc('send_gift', {p_world: S.world.id, p_to: to, p_gift: {coins, items, materials}, p_saved_at: data.savedAt, p_data: data, p_summary: summaryFor(game)}); }
  catch (error) { take(1); throw error; }
  writeCache(S.world.id, {user: me(), data, synced: true}); S.saveT = 0;
  if (S.live) S.live.send(mainName(), 'gift', {u: me(), to});
  game.sound.play('buy'); game.emit('tick'); return {coins, items, materials};
 },
 // Busca regalos para vos, los suma y guarda enseguida.
 async claim() {
  const game = S.game; if (!S.world || !game || !game.player || S.claiming) return [];
  S.claiming = true; S.claimT = 0;
  try {
   const list = await rpc('claim_gifts', {p_world: S.world.id}), got = [];
   for (const row of Array.isArray(list) ? list : []) {
    const g = row && row.gift && typeof row.gift === 'object' ? row.gift : {}, p = game.player, parts = [];
    const coins = Math.floor(clamp(finite(g.coins), 0, LIMITS.coins)); if (coins) { p.coins += coins; parts.push('◉ ' + coins.toLocaleString('es-AR')); }
    let lost = 0;
    for (const [k, n] of Object.entries(g.items || {})) { const c = Math.floor(clamp(finite(n), 0, 99)); if (!Z.ITEMS[k] || !c) continue; const added = game.addItem(k, c); lost += c - added; parts.push(Z.ITEMS[k].icon + ' ' + c); }
    for (const [k, n] of Object.entries(g.materials || {})) { const c = Math.floor(clamp(finite(n), 0, 1e5)); if (!Z.MATERIALS[k] || !c) continue; p.materials[k] = Math.min(1e6, (p.materials[k] || 0) + c); parts.push(Z.MATERIALS[k].icon + ' ' + c); }
    if (!parts.length) continue;
    got.push(row);
    game.emit('toast', {message: '🎁 ' + clean(row.from, LIMITS.nick) + ' te regaló ' + parts.join(', ') + '.' + (lost ? ' (' + lost + ' no entraron en la bolsa)' : '')});
   }
   if (got.length) { game.sound.play('legend'); game.emit('tick'); await this.save(game); }
   return got;
  } catch (_) { return []; } finally { S.claiming = false; }
 },
 // ¿Hay alguien del mundo pescando cerca? (pescar juntos hace que piquen más rápido).
 fishingBuddy(game) {
  if (!S.world || game !== S.game) return false;
  const p = game.player; return Object.values(S.ghosts).some(g => g.f && Math.hypot(g.x - p.x, g.y - p.y) < 160);
 },
 tick(game, dt) {
  if (!S.world || game !== S.game || !S.live) return;
  if (game.biome !== S.zone) { S.zone = game.biome; setZone(game); notify('players'); }
  trackPresence(game);
  if (S.zoneChannel) { S.send -= dt; if (S.send <= 0) { S.send = SEND_EVERY; sendState(false); } }
  for (const g of Object.values(S.ghosts)) {
   const dx = g.tx - g.x, dy = g.ty - g.y, d = Math.hypot(dx, dy);
   if (d > 160) { g.x = g.tx; g.y = g.ty; } else if (d > .5) { const step = Math.min(d, Math.max(70, d * 6) * dt); g.x += dx / d * step; g.y += dy / d * step; }
   g.moving = d > 1.5 || !!g.m; if (g.moving) g.walk += dt * 8;
   if (g.bubble) { g.bubble.t -= dt; if (g.bubble.t <= 0) g.bubble = null; }
  }
  if (S.bubble) { S.bubble.t -= dt; if (S.bubble.t <= 0) S.bubble = null; }
  S.saveT += dt; if (S.saveT >= AUTOSAVE && !game.cutscene) { S.saveT = 0; this.save(game); }
  S.claimT += dt; if (S.claimT >= CLAIM_EVERY) this.claim();
  S.tokenT += dt; if (S.tokenT >= 300) { S.tokenT = 0; S.live.refreshToken(); }
 },
 // Los de tu mundo en tu misma zona segura.
 visibleGhosts(game) {
  if (!S.world || game !== S.game || !Z.isSafe(game.biome)) return [];
  return Object.values(S.ghosts).filter(g => g.placed && S.online[g.u] && S.online[g.u].z === game.biome);
 }
};

/* ---------- En el juego ---------- */
const P = Z.Game.prototype, baseUpdate = P.update, baseNew = P.newGame, baseRestore = P.restore, baseFish = P.startFishing;
P.update = function (dt) { baseUpdate.call(this, dt); if (this.shared && this.state === 'playing') Worlds.tick(this, dt); };
// Una partida nueva o cargada empieza fuera de los mundos; la pantalla de mundos la mete después con Worlds.enter.
P.newGame = function (...args) { if (S.world && S.game === this) Worlds.stop(); this.shared = null; return baseNew.apply(this, args); };
P.restore = function (...args) { if (S.world && S.game === this) Worlds.stop(); const result = baseRestore.apply(this, args); this.shared = null; return result; };
if (baseFish) P.startFishing = function (pond) {
 const ok = baseFish.call(this, pond);
 if (ok && this.player.fishing && Worlds.fishingBuddy(this)) { this.player.fishing.bite *= .7; this.emit('toast', {message: '🎣 Pescando en compañía: pican más rápido.'}); }
 return ok;
};
// Los personajes de un mundo no van al ranking de amigos: cada mundo tiene el suyo.
if (Z.Ranking) { const baseSubmit = Z.Ranking.submit; Z.Ranking.submit = function (game, ...rest) { if (game && game.shared) return Promise.resolve({online: false, skipped: true}); return baseSubmit.call(this, game, ...rest); }; }

// Dibujo: los demás, con su nombre en celeste, la caña si están pescando y su globito.
const Px = Z.Pixel, baseExtras = Z.extraRenderables;
function bubble(c, text, x, y) { Px.text(c, text, x, y, '#ffffff', 7, 'center', '#000000', true); }
Z.extraRenderables = function (game, visible, time) {
 const list = baseExtras ? baseExtras(game, visible, time) : [];
 for (const g of Worlds.visibleGhosts(game)) {
  if (!visible(g.x, g.y, 50)) continue;
  const who = S.online[g.u];
  list.push({y: g.y, kind: 'custom', draw: (c, t) => {
   c.save(); c.globalAlpha = .93;
   Z.drawCharacter(c, {x: g.x, y: g.y, characterId: who.c, dir: g.d, look: who.k, moving: g.moving, walk: g.walk, weapon: g.f ? 'fists' : g.w, attackAnim: 0, roll: 0, frozen: 0, gather: null}, t);
   c.restore();
   if (g.f) { const side = g.d === 'left' ? -1 : g.d === 'right' ? 1 : 0, tx = g.x + side * 12 + (side ? 0 : 6), ty = g.y - 24, dip = g.f.b ? 2 : 0;
    Px.line(c, g.x + side * 4, g.y - 12, tx, ty, '#7a5634'); c.globalAlpha = .7; Px.line(c, tx, ty, g.f.x, g.f.y + dip - 1, '#e9e4d6'); c.globalAlpha = 1; c.fillStyle = '#d9503f'; c.fillRect(g.f.x - 1, g.f.y + dip - 2, 3, 2); }
   Px.text(c, who.n, g.x, g.y - 40, '#9fd8ff', 6, 'center', '#000000', true);
   if (g.bubble) bubble(c, g.bubble.text, g.x, g.y - 52);
  }});
 }
 const p = game.player;
 if (S.bubble && S.world && game === S.game && p) list.push({y: p.y + 1, kind: 'custom', draw: c => bubble(c, S.bubble.text, p.x, p.y - 52)});
 return list;
};
})();
