/* Ranking entre amigos: online con Supabase si está configurado; si no, en este dispositivo. */
(function () {
'use strict';
const Z = window.Zak = window.Zak || {};
const LOCAL_KEY = 'zak.throne.ranking.v1', PROFILE_KEY = 'zak.throne.profile.v1', DELETE_KEY = 'zak.throne.ranking.deleted.v1';
const ID_PATTERN = /^[\w-]{6,64}$/;
const config = () => window.ZAK_CONFIG || {};
const online = () => !!(config().supabaseUrl && config().supabaseKey);
const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
const int = (value, max) => Math.max(0, Math.min(max, Math.floor(Number(value) || 0)));
function readJson(key, fallback) { try { const value = JSON.parse(localStorage.getItem(key) || 'null'); return value === null ? fallback : value; } catch (_) { return fallback; } }
function writeJson(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} }
function cleanName(name) { return String(name || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16); }
// Filtro de apodos ofensivos. El apodo se lleva a una forma simple (minúsculas, sin tildes, sin separadores y con los
// números que imitan letras cambiados por la letra) y se busca cada raíz adentro, aceptando letras estiradas
// («puuuto»). Raíces cortas que aparecen en nombres comunes (Vergara, pijama, Pete, Níger…) quedan afuera a propósito.
// Supabase aplica la misma expresión (docs/RANKING.md, «Filtro de apodos»): si cambiás la lista, cambiala en los dos lados.
const LEET = { 0: 'o', 1: 'i', 2: 'z', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '!': 'i', '|': 'i' };
function simplify(name) {
  return String(name || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[0-9@$!|]/g, c => LEET[c]).replace(/[^a-z]/g, '');
}
const BLOCKED = ['puto', 'puta', 'trolo','pelotud', 'boludo', 'forro', 'forra', 'conchud', 'concha', 'culiad', 'culiao', 'culear',
  'pajero', 'pajera', 'sorete', 'mierda', 'garca', 'mogolic', 'retrasad', 'petero', 'petera', 'maricon', 'pedofil', 'violad',
  'nazi', 'hitler', 'nigger', 'nigga', 'faggot', 'fuck', 'bitch', 'whore'];
// Cada letra puede repetirse: «forro» queda f+o+r+r+o+ (acepta «fooorrro»; las dos erres siguen haciendo falta, así que «Forastero» pasa).
const NAME_FILTER = BLOCKED.map(stem => stem.split('').join('+') + '+').join('|');
const NAME_PATTERN = new RegExp(NAME_FILTER);
const offensive = name => NAME_PATTERN.test(simplify(name));
function endpoint() { return String(config().supabaseUrl).replace(/\/+$/, '') + '/rest/v1/' + encodeURIComponent(config().table || 'scores'); }
function headers() {
  const key = config().supabaseKey, result = { apikey: key };
  // Las claves "anon" antiguas son JWT y también van como Bearer; las "publishable" nuevas, no.
  if (/^eyJ/.test(key)) result.Authorization = 'Bearer ' + key;
  return result;
}
// Lo que llega del servidor se normaliza antes de mostrarlo.
function normalize(entry) {
  if (!entry || typeof entry !== 'object' || !ID_PATTERN.test(String(entry.run_id || ''))) return null;
  return {
    // Un apodo ofensivo (de antes del filtro, o que alguien mandó salteándose el juego) se muestra y se publica como «Jugador».
    run_id: String(entry.run_id), player_id: String(entry.player_id || ''), name: offensive(entry.name) ? 'Jugador' : cleanName(entry.name) || 'Anónimo',
    character: Z.CHARACTERS.some(c => c.id === entry.character) ? entry.character : 'gero',
    level: Math.max(1, int(entry.level, 500)), kills: int(entry.kills, 1e5), bosses: int(entry.bosses, 1e4),
    play_time: int(entry.play_time, 1e7), zak_time: Number(entry.zak_time) > 0 ? Math.max(1, int(entry.zak_time, 1e7)) : null,
    zak_fury_time: Number(entry.zak_fury_time) > 0 ? Math.max(1, int(entry.zak_fury_time, 1e7)) : null, medals: int(entry.medals, 1000),
    // Desafío semanal (v2.24): la semana que cumplió y cuándo (milisegundos).
    weekly: /^\d{4}-W\d{2}$/.test(String(entry.weekly || '')) && Number(entry.weekly_at) > 0 ? String(entry.weekly) : null, weekly_at: /^\d{4}-W\d{2}$/.test(String(entry.weekly || '')) && Number(entry.weekly_at) > 0 ? int(entry.weekly_at, 1e14) : null,
    updated_at: String(entry.updated_at || '')
  };
}
// Partidas borradas que todavía no se pudieron quitar del servidor (por ejemplo, sin conexión).
function pendingDeletes() { const list = readJson(DELETE_KEY, []); return Array.isArray(list) ? list.filter(id => ID_PATTERN.test(String(id))) : []; }
const SORTS = {
  level: (a, b) => b.level - a.level || b.kills - a.kills || b.bosses - a.bosses,
  kills: (a, b) => b.kills - a.kills || b.level - a.level,
  bosses: (a, b) => b.bosses - a.bosses || b.level - a.level || b.kills - a.kills,
  // Récord contra Zak: el menor tiempo gana; quienes no lo vencieron van al final.
  zak: (a, b) => (a.zak_time || Infinity) - (b.zak_time || Infinity) || b.level - a.level,
  // Revancha contra Zak furioso (v2.21): igual que el récord, con su propio tiempo.
  fury: (a, b) => (a.zak_fury_time || Infinity) - (b.zak_fury_time || Infinity) || b.level - a.level,
  medals: (a, b) => b.medals - a.medals || b.level - a.level || b.kills - a.kills,
  // Desafío semanal: el que lo cumplió primero, arriba.
  weekly: (a, b) => (a.weekly_at || Infinity) - (b.weekly_at || Infinity) || b.level - a.level
};
// Columnas de la v2.24: el desafío semanal. Si faltan, se reintenta sin ellas.
const WEEKLY_COLUMNS = ['weekly', 'weekly_at'];
// Columnas de la v2.21 (ver docs/RANKING.md): si el servidor todavía no las tiene, se reintenta sin ellas.
const NEW_COLUMNS = ['zak_fury_time', 'medals'];
// Columnas de la tabla. `zak_time` se agregó en la v2.7 (ver docs/RANKING.md): si el servidor todavía no la tiene,
// se reintenta sin ella para que el resto del ranking siga andando.
const COLUMNS = 'run_id,player_id,name,character,level,kills,bosses,play_time,updated_at';
Z.Ranking = {
  online, SORTS, offensive, NAME_FILTER,
  profile() {
    let profile = readJson(PROFILE_KEY, null);
    if (!profile || !ID_PATTERN.test(String(profile.id || ''))) { profile = { id: uid(), name: '' }; writeJson(PROFILE_KEY, profile); }
    return profile;
  },
  // Un apodo ofensivo no se guarda: queda vacío, como si no se hubiera escrito.
  setName(name) { const profile = this.profile(), clean = cleanName(name); profile.name = offensive(clean) ? '' : clean; writeJson(PROFILE_KEY, profile); return profile.name; },
  // Devuelve el apodo limpio, o un error en castellano si está vacío o no se permite.
  checkName(name) {
    const clean = cleanName(name);
    if (!clean) return { name: '', error: 'Escribí tu apodo para el ranking antes de empezar.' };
    if (offensive(clean)) return { name: clean, error: 'Ese apodo no está permitido en el ranking. Elegí otro.' };
    return { name: clean, error: '' };
  },
  entryFor(game) {
    const p = game.player; if (!ID_PATTERN.test(String(p.runId || ''))) p.runId = uid();
    const profile = this.profile();
    return normalize({ run_id: p.runId, player_id: profile.id, name: cleanName(p.rankName) || profile.name, character: p.characterId, level: p.level, kills: p.kills, bosses: p.bossKills, play_time: p.playTime, zak_time: p.zakBest > 0 ? Math.round(p.zakBest) : null, zak_fury_time: p.zakFuryBest > 0 ? Math.round(p.zakFuryBest) : null, medals: Array.isArray(p.medals) ? p.medals.length : 0, weekly: p.weekly && p.weekly.done ? p.weekly.week : null, weekly_at: p.weekly && p.weekly.done ? p.weekly.at : null, updated_at: new Date().toISOString() });
  },
  local() { const list = readJson(LOCAL_KEY, []); return Array.isArray(list) ? list.map(normalize).filter(Boolean) : []; },
  saveLocal(entry) { const list = this.local().filter(e => e.run_id !== entry.run_id); list.push(entry); writeJson(LOCAL_KEY, list.slice(-200)); },
  async remove(runId) {
    if (!ID_PATTERN.test(String(runId || ''))) return { online: online(), removed: false };
    writeJson(LOCAL_KEY, this.local().filter(e => e.run_id !== runId));
    if (!online()) return { online: false, removed: true };
    writeJson(DELETE_KEY, [...new Set([...pendingDeletes(), runId])].slice(-50));
    await this.flushDeletes();
    return { online: true, removed: true };
  },
  async flushDeletes() {
    for (const id of pendingDeletes()) {
      const response = await fetch(endpoint() + '?run_id=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: { ...headers(), Prefer: 'return=minimal' } });
      if (!response.ok) throw new Error('el servidor respondió ' + response.status);
      writeJson(DELETE_KEY, pendingDeletes().filter(other => other !== id));
    }
  },
  async submit(game) {
    const entry = this.entryFor(game); this.saveLocal(entry);
    if (!online()) return { online: false, entry };
    this.flushDeletes().catch(() => {});
    const body = { ...entry }; if (body.zak_time === null) delete body.zak_time; if (body.zak_fury_time === null) delete body.zak_fury_time; if (!body.medals) delete body.medals; if (!body.weekly) { delete body.weekly; delete body.weekly_at; }
    const post = data => fetch(endpoint() + '?on_conflict=run_id', {
      method: 'POST', body: JSON.stringify(data),
      headers: { ...headers(), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }
    });
    let response = await post(body);
    if (response.status === 400 && WEEKLY_COLUMNS.some(k => k in body)) { WEEKLY_COLUMNS.forEach(k => delete body[k]); response = await post(body); }
    if (response.status === 400 && NEW_COLUMNS.some(k => k in body)) { NEW_COLUMNS.forEach(k => delete body[k]); response = await post(body); }
    if (response.status === 400 && 'zak_time' in body) { delete body.zak_time; response = await post(body); }
    if (!response.ok) throw new Error('el servidor respondió ' + response.status);
    return { online: true, entry };
  },
  // ¿Fue esta partida la primera en cumplir el desafío de la semana? null si no se puede saber.
  async weeklyFirst(week, runId) {
    if (!online() || !/^\d{4}-W\d{2}$/.test(String(week))) return null;
    const response = await fetch(endpoint() + '?select=run_id,weekly,weekly_at&weekly=eq.' + encodeURIComponent(week) + '&weekly_at=not.is.null&order=weekly_at.asc&limit=1', { headers: headers() });
    if (response.status === 400) return null;
    if (!response.ok) throw new Error('el servidor respondió ' + response.status);
    const data = await response.json(), top = Array.isArray(data) && data[0];
    return !top || top.run_id === runId;
  },
  async list(sort = 'level') {
    const order = { level: 'level.desc,kills.desc', kills: 'kills.desc,level.desc', bosses: 'bosses.desc,level.desc', zak: 'zak_time.asc.nullslast,level.desc', fury: 'zak_fury_time.asc.nullslast,level.desc', medals: 'medals.desc.nullslast,level.desc', weekly: 'weekly_at.asc.nullslast,level.desc' }[sort] || 'level.desc';
    const week = Z.weekId ? Z.weekId() : '';
    if (sort === 'weekly' && !online()) return { online: false, entries: this.local().filter(e => e.weekly === week).sort(SORTS.weekly) };
    if (!online()) return { online: false, entries: this.local().sort(SORTS[sort] || SORTS.level) };
    const query = columns => endpoint() + '?select=' + columns + '&order=' + order + (sort === 'zak' ? '&zak_time=not.is.null' : sort === 'fury' ? '&zak_fury_time=not.is.null' : sort === 'weekly' ? '&weekly=eq.' + encodeURIComponent(week) + '&weekly_at=not.is.null' : '') + '&limit=100';
    let response = await fetch(query(COLUMNS + ',zak_time,' + NEW_COLUMNS.join(',') + ',' + WEEKLY_COLUMNS.join(',')), { headers: headers() });
    if (response.status === 400 && sort === 'weekly') throw new Error('faltan las columnas del desafío semanal en Supabase (ver docs/RANKING.md)');
    if (response.status === 400) response = await fetch(query(COLUMNS + ',zak_time,' + NEW_COLUMNS.join(',')), { headers: headers() });
    if (response.status === 400) {
      if (sort === 'fury' || sort === 'medals') throw new Error('falta la columna ' + (sort === 'fury' ? 'zak_fury_time' : 'medals') + ' en Supabase (ver docs/RANKING.md)');
      response = await fetch(query(COLUMNS + ',zak_time'), { headers: headers() });
    }
    if (response.status === 400) {
      if (sort === 'zak') throw new Error('falta la columna zak_time en Supabase (ver docs/RANKING.md)');
      response = await fetch(query(COLUMNS), { headers: headers() });
    }
    if (!response.ok) throw new Error('el servidor respondió ' + response.status);
    const data = await response.json(), hidden = new Set(pendingDeletes());
    return { online: true, entries: (Array.isArray(data) ? data : []).map(normalize).filter(entry => entry && !hidden.has(entry.run_id)).sort(SORTS[sort] || SORTS.level) };
  }
};
})();
