/* Zak's Throne — menús, accesibilidad y guardados locales. */
(function () {
  'use strict';
  const Zak = window.Zak;
  const $ = id => document.getElementById(id);
  const game = window.zakGame = new Zak.Game($('world'));
  $('world').tabIndex = 0;
  const SAVE_PREFIX = 'zak.throne.save.';
  const SETTINGS_KEY = 'zak.throne.settings.v1';
  const WEAPONS = ['fists', 'bow', 'sword', 'stone', 'elemental'];
  // Las cinco de siempre se ven aunque no las tengas; las de los eventos (events.js), solo cuando son tuyas.
  const shownWeapons = () => (Zak.WEAPON_ORDER || WEAPONS).filter(id => WEAPONS.includes(id) || (game.player && game.player.weapons.includes(id)));
  const weaponIcon = id => ICONS[id] || (Zak.WEAPON_TYPES[id] && Zak.WEAPON_TYPES[id].icon) || '⚔';
  let weaponsDrawn = '';
  const ICONS = { fists: '✊', bow: '➶', sword: '⚔', stone: '◆', elemental: '✧' };
  let selected = 'gero', modalResume = false, modalBack = null, lastFocus = null, modalVersion = 0, suppressPause = false, slotsView = null;
  let lastPortrait = '', lastHud = 0, hasStarted = false;
  // Apariencia elegida en la pantalla de personajes para la próxima aventura (src/outfits.js, ventana en ui-looks.js).
  let pendingLook = null;
  const number = value => Number.isFinite(Number(value)) ? Number(value) : 0;
  const fmt = value => Number(number(value).toFixed(1)).toLocaleString('es-AR');
  const character = id => Zak.CHARACTERS.find(c => c.id === id) || Zak.CHARACTERS[0];
  const visibleModal = () => !$('modal-overlay').classList.contains('hidden');
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text);
    return node;
  }
  function button(text, action, className = 'button secondary') {
    const node = el('button', className, text);
    node.type = 'button'; node.addEventListener('click', action);
    return node;
  }
  // Ícono decorativo por CSS: el texto del botón queda igual.
  function iconed(node, icon) { node.dataset.icon = icon; return node; }
  function paragraph(parent, text, className = '') { const node = el('p', className, text); parent.append(node); return node; }
  function text(id, value) { const node = $(id); if (node && node.textContent !== String(value)) node.textContent = String(value); }
  function toast(message, error = false) {
    const node = el('div', 'toast' + (error ? ' error' : ''), message);
    // Un solo aviso a la vez: el nuevo reemplaza al anterior en vez de apilarse.
    $('toast-container').replaceChildren(node);
    setTimeout(() => { node.classList.add('leaving'); setTimeout(() => node.remove(), 350); }, error ? 6500 : 4300);
  }
  function safeSettings() {
    try { const value = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); return value && typeof value === 'object' ? value : {}; }
    catch (_) { return {}; }
  }
  const preferences = safeSettings();
  Object.keys(game.settings).forEach(key => { if (typeof preferences[key] === 'boolean' && typeof game.settings[key] === 'boolean') game.settings[key] = preferences[key]; });
  const CONTROL_SIZES = { small: ['Chicos', .7, .82], medium: ['Medianos', .85, .96], large: ['Grandes', 1, 1.1] };
  if (CONTROL_SIZES[preferences.controls]) game.settings.controls = preferences.controls;
  const controlScale = () => CONTROL_SIZES[game.settings.controls][1];
  function applyControls() {
    document.documentElement.style.setProperty('--tc', controlScale());
    document.documentElement.style.setProperty('--tb', CONTROL_SIZES[game.settings.controls][2]);
  }
  applyControls();
  // Tamaño de los recuadros del HUD (vida, bolsa, jefe, diario…) y cuánto mundo entra en pantalla.
  const HUD_SIZES = { tiny: ['Muy chica', .7], small: ['Chica', .85], normal: ['Normal', 1], large: ['Grande', 1.15] };
  const VIEW_SIZES = { normal: ['Cerca', 1], far: ['Lejos', 1.3], farther: ['Muy lejos', 1.6] };
  // Tamaño de las ventanas (menús, tiendas, diario…) y de los avisos. El cuadro de diálogo de las charlas no cambia.
  const MENU_SIZES = { normal: ['Normal', 1], small: ['Chico', .85], tiny: ['Muy chico', .72] };
  // Avisos durante el juego: todos, solo los importantes (en rojo) o ninguno. Antes era activado o desactivado.
  const ALERT_LEVELS = { all: ['Todos'], important: ['Solo importantes'], none: ['Ninguno'] };
  if (MENU_SIZES[preferences.menus]) game.settings.menus = preferences.menus;
  if (ALERT_LEVELS[preferences.alerts]) game.settings.alerts = preferences.alerts;
  else if (preferences.notices === false) game.settings.alerts = 'important';
  game.settings.notices = game.settings.alerts === 'all';
  const alertAllowed = (error = false) => game.settings.alerts !== 'none' && (game.settings.notices || error);
  if (HUD_SIZES[preferences.hud]) game.settings.hud = preferences.hud;
  if (VIEW_SIZES[preferences.view]) game.settings.view = preferences.view;
  function applyView() {
    document.documentElement.style.setProperty('--hud', HUD_SIZES[game.settings.hud][1]);
    const menu = (MENU_SIZES[game.settings.menus] || MENU_SIZES.normal)[1]; document.documentElement.style.setProperty('--menu', menu); game.menuScale = menu;
    if (!game.renderer) return;
    const view = VIEW_SIZES[game.settings.view][1];
    if (game.renderer.view !== view) { game.renderer.view = view; game.renderer.resize(game.state === 'playing' || game.state === 'paused'); }
  }
  applyView();
  if (game.sound) game.sound.enabled = game.settings.sound;
  function updateSound() {
    const enabled = !!game.settings.sound;
    $('sound-toggle').setAttribute('aria-label', enabled ? 'Desactivar sonido' : 'Activar sonido');
    $('sound-toggle').setAttribute('aria-pressed', String(enabled));
    const slash = $('sound-toggle').querySelector('.sound-slash');
    if (slash) slash.classList.toggle('hidden', enabled);
    if (game.sound) {
      game.sound.enabled = enabled;
      if (enabled && typeof game.sound.unlock === 'function') {
        try { const promise = game.sound.unlock(); if (promise && promise.catch) promise.catch(() => {}); } catch (_) {}
      }
    }
  }
  function persistSettings() {
    updateSound();
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(game.settings)); }
    catch (_) { toast('Esta sesión aplica las opciones, pero el navegador no permite guardarlas.', true); }
  }
  $('sound-toggle').addEventListener('click', () => { game.settings.sound = !game.settings.sound; persistSettings(); });
  function validate(data) {
    const result = Zak.Game.validateSave(data);
    if (result === false) throw new Error('El archivo no contiene una partida válida.');
    return data;
  }
  function readSlot(index) {
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + index);
      if (!raw) return { state: 'empty', index };
      try { return { state: 'valid', index, data: validate(JSON.parse(raw)) }; }
      catch (_) { return { state: 'invalid', index }; }
    } catch (_) { return { state: 'unavailable', index }; }
  }
  function updateSaveCount() { text('save-count', [1,2,3].filter(index => readSlot(index).state === 'valid').length + ' / 3'); }
  function openModal(title, eyebrow, build, back = null) {
    const wasOpen = visibleModal();
    // Si se vuelve a dibujar la misma ventana (comprar, vender, ponerse algo), queda donde estabas en la lista.
    const keepScroll = wasOpen && $('modal-title') && $('modal-title').textContent === title ? $('modal').scrollTop : 0;
    slotsView = null;
    if (!wasOpen) {
      lastFocus = document.activeElement;
      modalResume = game.state === 'playing' || game.state === 'paused';
    }
    if (game.state === 'playing') {
      suppressPause = true;
      try { game.pause(); } finally { suppressPause = false; }
    }
    modalBack = back;
    $('modal').classList.remove('modal-sheet');
    $('modal-overlay').classList.remove('hidden');
    const content = $('modal-content');
    content.replaceChildren(el('div', 'modal-eyebrow', eyebrow), el('h2', '', title));
    content.querySelector('h2').id = 'modal-title';
    build(content);
    $('modal').scrollTop = keepScroll;
    const version = ++modalVersion;
    requestAnimationFrame(() => {
      if (version !== modalVersion || !visibleModal()) return;
      const first = content.querySelector('button:not(:disabled), input, [tabindex="0"]');
      // Sin desplazar: la ventana siempre arranca desde arriba (por ejemplo, el diálogo del herrero).
      (first || $('close-modal')).focus({ preventScroll: true }); $('modal').scrollTop = keepScroll;
    });
  }
  function hideModal(resume = true) {
    $('modal-overlay').classList.add('hidden'); modalVersion++;
    modalBack = null; slotsView = null;
    const shouldResume = resume && modalResume && game.player;
    modalResume = false;
    if (shouldResume && game.state === 'paused') game.resume();
    if (shouldResume && game.state === 'playing') $('world').focus();
    else if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  function closeModal() { if (modalBack) { const back = modalBack; modalBack = null; back(); } else hideModal(); }
  $('close-modal').addEventListener('click', closeModal);
  document.addEventListener('keydown', event => {
    if (!visibleModal()) {
      if (event.target.closest && event.target.closest('button') && (event.key === ' ' || event.key === 'Enter')) event.stopPropagation();
      return;
    }
    if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); closeModal(); return; }
    if (event.key !== 'Tab') { event.stopPropagation(); return; }
    const focusable = Array.from($('modal').querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),[tabindex="0"]')).filter(node => !node.hidden);
    if (!focusable.length) { event.preventDefault(); return; }
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !focusable.includes(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !focusable.includes(document.activeElement))) { event.preventDefault(); first.focus(); }
  }, true);
  function confirmAction(title, message, action, back, confirmLabel = 'Confirmar') {
    openModal(title, 'ANTES DE SEGUIR', parent => {
      paragraph(parent, message);
      const actions = el('div','modal-actions');
      actions.append(button(confirmLabel, action, 'button primary'), button('Volver', back));
      parent.append(actions);
    }, back);
  }
  function showMenu() {
    hideModal(false); game.state = 'menu'; game.renderer.resize(false);
    document.body.classList.remove('playing','exited','choosing');
    $('menu-screen').classList.remove('hidden'); $('character-screen').classList.add('hidden'); $('hud').classList.add('hidden');
    updateSaveCount(); if (Zak.UI.onMenu) Zak.UI.onMenu(); else $('new-game').focus();
  }
  function requestMenu() {
    if (game.shared && Zak.UI.leaveWorld) { Zak.UI.leaveWorld(); return; }
    confirmAction('¿Volver al inicio?', 'La partida sigue en memoria hasta que empieces otra. Los cambios que no guardaste se perderán al cerrar la pestaña o iniciar una aventura nueva.', showMenu, showPause);
  }
  function showCharacters() {
    hideModal(false); game.state = 'characters'; game.renderer.resize(false);
    document.body.classList.remove('playing','exited'); document.body.classList.add('choosing');
    $('menu-screen').classList.add('hidden'); $('character-screen').classList.remove('hidden'); $('hud').classList.add('hidden');
    renderCharacters();
  }
  function statRows(parent, stats) {
    Object.keys(Zak.STAT_LABELS).forEach(key => {
      const row = el('div','stat-row'); row.append(el('label','',Zak.STAT_LABELS[key]));
      const track = el('div','stat-track'), fill = el('i'); fill.style.width = Math.min(100, stats[key] / (key === 'health' ? 200 : 50) * 100) + '%';
      track.append(fill); row.append(track,el('b','',fmt(stats[key]))); parent.append(row);
    });
  }
  function traits(parent, c) {
    [['✦ ' + c.ability + (c.abilityPassive ? ' · Pasiva' : ''), c.abilityDescription, ''],
     ['＋ ' + c.advantage,c.advantageDescription,''], ['− ' + c.disadvantage,c.disadvantageDescription,'negative']].forEach(([title, description, cls]) => {
      const item = el('div','trait ' + cls); item.append(el('h3','',title)); paragraph(item,description); parent.append(item);
    });
  }
  function renderCharacters() {
    const grid = $('character-grid'); grid.replaceChildren();
    Zak.CHARACTERS.forEach(c => {
      const card = button('', () => { selected = c.id; renderCharacters(); grid.querySelector('[data-character="' + c.id + '"]').focus(); }, 'character-card' + (selected === c.id ? ' selected' : ''));
      card.dataset.character = c.id; card.setAttribute('aria-pressed', String(selected === c.id)); card.setAttribute('aria-label', c.name + '. ' + c.appearance);
      const portrait = el('canvas'); portrait.width = 88; portrait.height = 105;
      card.append(portrait,el('strong','',c.name),el('small','',c.abilityPassive ? 'HABILIDAD PASIVA' : 'HABILIDAD ACTIVA')); grid.append(card); Zak.drawPortrait(portrait,c.id);
    });
    // Detalle: retrato grande en su marco, estadísticas y lo que lo hace único.
    const detail = $('character-detail'); detail.replaceChildren();
    const c = character(selected), hero = el('div','choose-hero'), frame = el('div','sheet-frame'), big = el('canvas','sheet-portrait'), info = el('div','choose-info');
    big.width = 120; big.height = 150; big.setAttribute('aria-hidden','true'); Zak.drawPortrait(big,c.id,undefined,pendingLook); frame.append(big);
    info.append(el('span','sheet-kicker',c.abilityPassive ? 'HABILIDAD PASIVA' : 'HABILIDAD ACTIVA'),el('strong','sheet-name',c.name),el('p','choose-look',c.appearance)); hero.append(frame,info);
    const stats = el('div','choose-stats'), right = el('div','choose-traits'), benefits = el('div','traits sheet-traits stack');
    stats.append(el('h3','sheet-heading','Estadísticas')); statRows(stats,c.stats);
    traits(benefits,c); right.append(el('h3','sheet-heading','Lo que lo hace único'),benefits);
    detail.append(hero,stats,right);
  }
  $('new-game').addEventListener('click', showCharacters);
  document.querySelectorAll('[data-back="menu"]').forEach(node => node.addEventListener('click', showMenu));
  $('player-name').value = Zak.Ranking.profile().name;
  // Un apodo no permitido queda escrito (para que se vea cuál fue) y marcado, pero no se guarda.
  $('player-name').addEventListener('change', () => {
    const check = Zak.Ranking.checkName($('player-name').value); $('player-name').value = check.name;
    if (check.name && check.error) { $('player-name').classList.add('invalid'); toast(check.error,true); } else Zak.Ranking.setName(check.name);
  });
  $('player-name').addEventListener('input', () => $('player-name').classList.remove('invalid'));
  // Apariencia: va en la barra de abajo para que también se vea en el celular, donde el retrato grande no entra.
  $('look-button').addEventListener('click', () => Zak.UI.showLooks({ characterId: selected, look: pendingLook, medals: [], onDone: look => { pendingLook = look; hideModal(false); renderCharacters(); $('begin-adventure').focus(); } }));
  $('begin-adventure').addEventListener('click', () => {
    const check = Zak.Ranking.checkName($('player-name').value); $('player-name').value = check.name;
    if (check.error) { $('player-name').classList.add('invalid'); $('player-name').focus(); toast(check.error,true); return; }
    const name = Zak.Ranking.setName(check.name);
    updateSound(); autoFullscreen(); game.newGame(selected); game.player.rankName = name; game.player.look = Zak.Outfits.clean(pendingLook);
    // Si venía de «Mundo compartido» (ui-worlds.js), el personaje es de ese mundo y no va al ranking de amigos.
    const world = Zak.UI.takePendingWorld ? Zak.UI.takePendingWorld() : null; if (world) Zak.UI.startInWorld(world); else submitScore();
    // La intro (src/intro.js): la pieza, la compu, el portal y la llegada. El tutorial sale cuando termina.
    if (game.settings.intro) game.startIntro(); });
  function saveLabel(data) {
    const p = data.player || {};
    return character(p.characterId).name + ' · Nivel ' + Math.max(1,number(p.level));
  }
  function savedDate(data) {
    const date = new Date(data.savedAt || data.timestamp || Date.now());
    return Number.isFinite(date.getTime()) ? date.toLocaleString('es-AR',{ dateStyle:'short', timeStyle:'short' }) : 'Fecha no disponible';
  }
  function download(data) {
    try {
      validate(data);
      const blob = new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
      const url = URL.createObjectURL(blob), a = el('a');
      a.href = url; a.download = 'zaks-throne-' + (data.player && data.player.characterId || 'partida') + '-' + new Date().toISOString().slice(0,10) + '.json';
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url),1000);
      toast('Respaldo exportado. Conservá el archivo JSON.');
    } catch (error) { toast('No se pudo exportar: ' + error.message,true); }
  }
  function storeSlot(index, imported) {
    try {
      const data = imported || game.snapshot(); validate(data);
      const save = { ...data, savedAt: new Date().toISOString() };
      localStorage.setItem(SAVE_PREFIX + index,JSON.stringify(save));
      if (!imported) { game.currentSlot = index; lastStored = signature(save); submitScore(); }
      updateSaveCount(); toast((imported ? 'Partida importada' : 'Partida guardada') + ' en la ranura ' + index + '.');
      if (imported) showSlots('load'); else showPause();
      cloudAfterChange();
    } catch (error) {
      toast('No se pudo guardar. Podés exportar un respaldo JSON. ' + error.message,true);
    }
  }
  function chooseSlot(mode, index, imported) {
    const slot = readSlot(index);
    if (mode === 'load') {
      if (slot.state !== 'valid') return;
      try { autoFullscreen(); game.restore(slot.data,index); keepRankName(); lastStored = signature(game.snapshot()); hideModal(false); showPlaying(); toast('Partida de la ranura ' + index + ' cargada.'); }
      catch (error) { toast('No se pudo cargar: ' + error.message,true); }
    } else if (mode === 'export') {
      if (slot.state === 'valid') download(slot.data);
    } else if (slot.state === 'valid' || slot.state === 'invalid') {
      const label = slot.state === 'valid' ? saveLabel(slot.data) : 'un guardado dañado';
      confirmAction('¿Reemplazar la ranura ' + index + '?', 'Esta ranura contiene ' + label + '. Confirmar reemplaza solamente esta partida; las otras dos ranuras quedan intactas.', () => storeSlot(index,imported), () => showSlots(mode,imported));
    } else if (slot.state === 'empty') storeSlot(index,imported);
    else toast('El navegador bloquea el almacenamiento local. Exportá un respaldo para conservar tu partida.',true);
  }
  const slotRunId = slot => slot.state === 'valid' && slot.data.player && /^[\w-]{6,64}$/.test(String(slot.data.player.runId || '')) ? slot.data.player.runId : null;
  function deleteSlot(index, mode) {
    const slot = readSlot(index), runId = slotRunId(slot);
    // Si la misma partida está guardada en otra ranura, sigue en el ranking.
    const shared = runId && [1,2,3].some(other => other !== index && slotRunId(readSlot(other)) === runId);
    const label = slot.state === 'valid' ? saveLabel(slot.data) : 'un guardado dañado';
    const warning = !runId ? 'Esta partida no figura en el ranking.' : shared ? 'Esta misma partida está guardada en otra ranura, así que se mantiene en el ranking.' : 'También se va a eliminar del ranking de amigos, con su nivel, enemigos y jefes. Esto no se puede deshacer.';
    confirmAction('¿Borrar la ranura ' + index + '?', 'Esta ranura contiene ' + label + '. ' + warning, async () => {
      try { localStorage.removeItem(SAVE_PREFIX + index); }
      catch (_) { toast('El navegador no permitió borrar la ranura.',true); showSlots(mode); return; }
      if (game.currentSlot === index) game.currentSlot = null;
      // La partida en curso que se borró del ranking empieza a contar como una nueva.
      if (runId && !shared && game.player && game.player.runId === runId) game.player.runId = null;
      updateSaveCount(); showSlots(mode); cloudAfterChange();
      if (!runId || shared) { toast('Ranura ' + index + ' borrada.'); return; }
      try { const result = await Zak.Ranking.remove(runId); toast('Ranura ' + index + ' borrada' + (result.online ? ' y quitada del ranking.' : '.')); }
      catch (error) { toast('Ranura ' + index + ' borrada. No se pudo quitar del ranking online (' + error.message + '); se reintentará más tarde.',true); }
    }, () => showSlots(mode), 'Borrar partida');
  }
  // Partidas de antes de la v2.22: el apodo sale del ranking de este dispositivo, que todavía tiene el nombre con el que se publicó.
  function keepRankName() {
    const p = game.player; if (!p || p.rankName) return;
    const known = Zak.Ranking.local().find(entry => entry.run_id === p.runId);
    p.rankName = known ? known.name : Zak.Ranking.profile().name;
  }
  function showRankName() {
    openModal('Tu nombre en el ranking', 'ESTA PARTIDA', parent => {
      paragraph(parent,'Cada partida tiene su propio apodo. Cambiarlo acá no les cambia el nombre a tus otras partidas.');
      const label = el('label','cloud-field'), input = el('input'); label.append(el('span','','Apodo (hasta 16 letras)')); input.maxLength = 16; input.value = game.player.rankName || Zak.Ranking.profile().name; input.id = 'rank-name'; input.spellcheck = false; label.append(input); parent.append(label);
      const save = () => {
        const check = Zak.Ranking.checkName(input.value), name = check.name;
        if (check.error) { input.classList.add('invalid'); toast(name ? check.error : 'Escribí un apodo.',true); return; }
        game.player.rankName = name; submitScore(); toast('Esta partida ahora figura como ' + name + '. Guardala para que no se pierda.'); showPause();
      };
      input.addEventListener('keydown',event => { if (event.key === 'Enter') { event.preventDefault(); save(); } });
      const actions = el('div','modal-actions'); actions.append(button('Guardar el nombre',save,'button primary')); parent.append(actions);
    }, showPause);
  }
  function showSlots(mode = 'load', imported = null) {
    const titles = {load:'Cargar juego',save:'Guardar partida',import:'Importar partida',export:'Exportar un guardado'};
    openModal(titles[mode], 'TRES HISTORIAS, TRES RANURAS', parent => {
      paragraph(parent, mode === 'import' ? 'El archivo es válido. Elegí dónde conservar la partida importada.' : mode === 'save' ? 'Elegí una ranura. Si está ocupada, te vamos a pedir que confirmes el reemplazo.' : 'Cada ranura conserva una aventura independiente.');
      [1,2,3].forEach(index => {
        const slot = readSlot(index), btn = button('', () => chooseSlot(mode,index,imported),'save-slot');
        btn.append(el('span','slot-index','0' + index)); const content = el('span','slot-content');
        if (slot.state === 'valid') {
          content.append(el('strong','',saveLabel(slot.data)),el('small','',savedDate(slot.data) + (index === game.currentSlot ? ' · Partida actual' : '')));
        } else {
          const label = slot.state === 'empty' ? 'Ranura vacía' : slot.state === 'invalid' ? 'Guardado dañado' : 'Almacenamiento no disponible';
          content.append(el('strong','',label),el('small','',slot.state === 'empty' ? 'Un lugar para una nueva historia.' : slot.state === 'invalid' ? 'No se puede cargar. Guardar aquí requiere confirmación.' : 'Permití datos locales o usá un respaldo JSON.'));
        }
        btn.append(content,el('span','slot-arrow','→'));
        btn.disabled = slot.state === 'unavailable' || ((mode === 'load' || mode === 'export') && slot.state !== 'valid');
        if ((mode === 'load' || mode === 'save') && (slot.state === 'valid' || slot.state === 'invalid')) {
          const line = el('div','slot-line'), remove = button('🗑',() => deleteSlot(index,mode),'slot-delete');
          remove.title = 'Borrar la ranura ' + index; remove.setAttribute('aria-label','Borrar la ranura ' + index);
          line.append(btn,remove); parent.append(line);
        } else parent.append(btn);
      });
      const actions = el('div','inline-actions');
      actions.append(button('Importar JSON',pickImport));
      actions.append(button(mode === 'save' && game.player ? 'Exportar partida' : 'Exportar ranura',() => mode === 'save' && game.player ? download(game.snapshot()) : showSlots('export')));
      parent.append(actions);
      paragraph(parent,Zak.Cloud.session() ? 'Guardado manual, sincronizado con tu cuenta en todos tus dispositivos.' : 'Guardado manual en este navegador.' + (Zak.Cloud.available() ? ' Con una cuenta se sincroniza entre dispositivos.' : ' Un respaldo JSON permite llevar tu partida a otro equipo.'),'hint');
    }, game.player && (game.state === 'paused' || game.state === 'playing') ? showPause : null);
    slotsView = { mode, imported };
  }
  function pickImport() {
    const input = el('input'); input.type = 'file'; input.accept = '.json,application/json'; input.hidden = true;
    input.addEventListener('change', async () => {
      try {
        const file = input.files[0]; if (!file) return;
        if (file.size > 1024 * 1024) throw new Error('El archivo supera el máximo de 1 MB.');
        const data = validate(JSON.parse(await file.text()));
        if (Zak.Game.migrateSave(data)) { validate(data); toast('Partida anterior al rebalanceo: el nivel bajó a la mitad y recibís ◉ ' + Zak.REBALANCE_GIFT.toLocaleString('es-AR') + ' de compensación.'); }
        showSlots('import',data);
      } catch (error) { toast('No se importó el archivo: ' + error.message,true); }
      finally { input.remove(); }
    });
    input.addEventListener('cancel', () => input.remove(),{once:true});
    document.body.append(input); input.click();
  }
  $('load-game').addEventListener('click', () => { showSlots('load'); Zak.Cloud.sync(); });
  /* ---------- Cuenta y nube ---------- */
  const inGame = () => !!game.player && (game.state === 'playing' || game.state === 'paused');
  function cloudStatusText() {
    const s = Zak.Cloud.state;
    if (s.status === 'syncing') return 'Sincronizando…';
    if (s.status === 'ok') return 'Todo sincronizado · ' + new Date(s.lastSync).toLocaleTimeString('es-AR',{ hour:'2-digit', minute:'2-digit' });
    return s.message || '';
  }
  function updateCloudStatus() {
    $('cloud-button').classList.toggle('hidden',!Zak.Cloud.available());
    text('cloud-status',Zak.Cloud.session() ? 'Con sesión' : 'Sin sesión');
    const line = $('cloud-state'); if (line) line.textContent = cloudStatusText();
  }
  // Después de guardar o borrar: si no se pudo subir, se avisa, pero la partida ya quedó en el dispositivo.
  async function cloudAfterChange() {
    if (!Zak.Cloud.session()) return;
    if (!await Zak.Cloud.sync() && Zak.Cloud.state.message) toast(Zak.Cloud.state.message,Zak.Cloud.state.status !== 'offline');
    updateCloudStatus();
  }
  // Las sincronizaciones de fondo no interrumpen una partida en curso.
  function cloudBackground() { if (!inGame()) Zak.Cloud.sync(); }
  function showConflicts(list) {
    const [conflict, ...rest] = list, returnTo = slotsView && slotsView.mode;
    const after = () => { if (rest.length) showConflicts(rest); else if (inGame()) showPause(); else if (returnTo) showSlots(returnTo); else hideModal(false); };
    const pick = async choice => {
      try { await Zak.Cloud.resolve(conflict,choice); updateSaveCount(); if (choice !== 'later') toast('Ranura ' + conflict.slot + ' actualizada.'); }
      catch (error) { toast('No se pudo actualizar la ranura ' + conflict.slot + ': ' + error.message,true); }
      after();
    };
    openModal('La ranura ' + conflict.slot + ' tiene dos versiones','ELEGÍ CUÁL QUEDA',parent => {
      paragraph(parent,'Esta ranura cambió en dos dispositivos. La versión que no elijas se reemplaza y no se puede recuperar.');
      [['local','En este dispositivo',conflict.local],['cloud','En la nube',conflict.cloud]].forEach(([choice,label,data]) => {
        const btn = button('',() => pick(choice),'save-slot'), content = el('span','slot-content');
        content.append(el('strong','',label + ' · ' + saveLabel(data)),el('small','','Guardada: ' + savedDate(data)));
        btn.append(content,el('span','slot-arrow','→')); parent.append(btn);
      });
      const actions = el('div','inline-actions');
      actions.append(button('Decidir después',() => pick('later')),button('Exportar la de este dispositivo',() => download(conflict.local)));
      parent.append(actions);
      paragraph(parent,'Si decidís después, las dos versiones quedan como están.','hint');
    },() => pick('later'));
  }
  function cloudField(form, label, type, autocomplete) {
    const wrap = el('label','cloud-field'), input = el('input');
    wrap.append(el('span','',label)); input.type = type; input.autocomplete = autocomplete; input.required = true; input.spellcheck = false;
    wrap.append(input); form.append(wrap); return input;
  }
  // Corre una acción del formulario con los botones bloqueados y muestra el error ahí mismo.
  function cloudForm(parent, build) {
    const form = el('form','cloud-form'), error = el('p','cloud-error'); error.setAttribute('role','alert');
    const run = async action => {
      const buttons = [...form.querySelectorAll('button')]; buttons.forEach(node => { node.disabled = true; }); error.textContent = '';
      try { await action(); } catch (failure) { error.textContent = failure.message; buttons.forEach(node => { node.disabled = false; }); }
    };
    build(form,run); form.append(error); parent.append(form); return form;
  }
  const passwordProblem = value => value.length < 6 ? 'La contraseña tiene que tener al menos 6 caracteres.' : '';
  function showCloud() {
    openModal('Tus partidas, en todos lados','CUENTA Y NUBE',parent => {
      if (Zak.Cloud.session()) {
        paragraph(parent,'Entraste como ' + Zak.Cloud.email() + '. Tus tres ranuras se sincronizan solas al abrir el juego, al guardar y al borrar.');
        const line = el('p','cloud-state',cloudStatusText()); line.id = 'cloud-state'; line.setAttribute('aria-live','polite'); parent.append(line);
        const actions = el('div','modal-actions');
        actions.append(button('Sincronizar ahora',async () => { await Zak.Cloud.sync(); updateCloudStatus(); if (Zak.Cloud.state.status !== 'ok') toast(Zak.Cloud.state.message,true); },'button primary'),
          button('Cerrar sesión',() => confirmAction('¿Cerrar sesión?','Tus partidas quedan guardadas en este dispositivo y en la nube. Si es una computadora ajena, borrá las ranuras antes de irte.',async () => { await Zak.Cloud.signOut(); updateCloudStatus(); toast('Sesión cerrada.'); showCloud(); },showCloud,'Cerrar sesión')));
        parent.append(actions);
        const remove = button('Borrar mi cuenta',() => confirmAction('¿Borrar tu cuenta?','Se borran tu cuenta (' + Zak.Cloud.email() + '), tus partidas en la nube y esas partidas del ranking, también para tus otros dispositivos. No se puede deshacer. Las ranuras de este dispositivo quedan; si seguís jugándolas, vuelven a aparecer en el ranking.',async () => {
          try { await Zak.Cloud.deleteAccount(); updateCloudStatus(); toast('Tu cuenta se borró.'); showCloud(); }
          catch (error) { toast('No se pudo borrar la cuenta: ' + error.message,true); showCloud(); }
        },showCloud,'Borrar cuenta'),'button quiet danger-link');
        const privacy = el('p','hint'), link = el('a','','Política de privacidad'); link.href = 'privacidad.html'; link.target = '_blank'; link.rel = 'noopener';
        privacy.append(link); parent.append(remove,privacy);
        return;
      }
      paragraph(parent,'Con una cuenta, tus partidas te siguen a cualquier dispositivo. Sin cuenta, el juego sigue guardando solo en este navegador.');
      cloudForm(parent,(form,run) => {
        const email = cloudField(form,'Mail','email','email'), password = cloudField(form,'Contraseña','password','current-password');
        const fields = () => { const mail = email.value.trim(); if (!mail) throw new Error('Escribí tu mail.'); return mail; };
        const entered = message => { updateCloudStatus(); toast(message); showCloud(); Zak.Cloud.sync().then(updateCloudStatus); };
        const actions = el('div','modal-actions');
        const signIn = button('Entrar',() => {},'button primary'); signIn.type = 'submit';
        actions.append(signIn,button('Crear cuenta',() => run(async () => {
          const mail = fields(), problem = passwordProblem(password.value); if (problem) throw new Error(problem);
          if (await Zak.Cloud.signUp(mail,password.value)) entered('¡Cuenta creada! Tus partidas ya se sincronizan.');
          else { toast('Te mandamos un mail para confirmar la cuenta.'); showCloud(); }
        })),button('Olvidé mi contraseña',() => run(async () => { await Zak.Cloud.recover(fields()); toast('Si el mail tiene cuenta, te llegó un enlace para cambiar la contraseña.'); showCloud(); })));
        form.append(actions);
        form.addEventListener('submit',event => { event.preventDefault(); run(async () => { await Zak.Cloud.signIn(fields(),password.value); entered('¡Hola de nuevo! Sincronizando tus partidas.'); }); });
      });
      const privacy = el('p','hint'), link = el('a','','Política de privacidad: qué se guarda y cómo borrarlo'); link.href = 'privacidad.html'; link.target = '_blank'; link.rel = 'noopener';
      privacy.append(link); parent.append(privacy);
    },inGame() ? showPause : null);
  }
  function showNewPassword() {
    openModal('Elegí una contraseña nueva','CUENTA Y NUBE',parent => {
      cloudForm(parent,(form,run) => {
        const password = cloudField(form,'Contraseña nueva','password','new-password'), actions = el('div','modal-actions'), save = button('Guardar contraseña',() => {},'button primary');
        save.type = 'submit'; actions.append(save); form.append(actions);
        form.addEventListener('submit',event => { event.preventDefault(); run(async () => { const problem = passwordProblem(password.value); if (problem) throw new Error(problem); await Zak.Cloud.updatePassword(password.value); toast('Contraseña cambiada.'); hideModal(false); Zak.Cloud.sync().then(updateCloudStatus); }); });
      });
    });
  }
  Zak.Cloud.attach({
    read: readSlot,
    accept: data => { try { validate(data); return true; } catch (_) { return false; } },
    write: (index,data) => { Zak.Game.migrateSave(data); validate(data); localStorage.setItem(SAVE_PREFIX + index,JSON.stringify(data)); },
    remove: index => { localStorage.removeItem(SAVE_PREFIX + index); if (game.currentSlot === index) game.currentSlot = null; },
    onChange: () => { updateSaveCount(); if (visibleModal() && slotsView) showSlots(slotsView.mode,slotsView.imported); },
    onConflict: showConflicts,
    onStatus: updateCloudStatus
  });
  $('cloud-button').addEventListener('click',showCloud);
  function showPause() {
    openModal('Un respiro en el camino', 'PARTIDA EN PAUSA', parent => {
      if (game.player) {
        const p = game.player, card = el('div','pause-card'), face = el('canvas','pause-portrait'), info = el('div','pause-info');
        face.width = 40; face.height = 48; face.setAttribute('aria-hidden','true'); Zak.drawPortrait(face,p.characterId,undefined,p.look);
        info.append(el('strong','',saveLabel({player:p})),el('small','',(game.shared && Zak.UI.pauseWorldLine ? Zak.UI.pauseWorldLine() : game.currentSlot ? 'Ranura ' + game.currentSlot : 'Todavía sin guardar') + ' · ' + Zak.formatTime(p.playTime || 0) + ' de aventura'));
        card.append(face,info,el('span','pause-coins','◉ ' + fmt(p.coins || 0))); parent.append(card);
      }
      const actions = el('div','modal-actions');
      actions.append(iconed(button('Continuar la aventura', () => hideModal(), 'button primary'),'▶'));
      const grid = el('div','pause-grid');
      // En un mundo compartido (ui-worlds.js): guardar en el mundo, jugadores, chat y ranking del mundo, en vez de las ranuras y el ranking de amigos.
      const solo = game.shared && Zak.UI.worldPauseButtons ? Zak.UI.worldPauseButtons() : [iconed(button('Guardar partida', () => showSlots('save')),'💾'), iconed(button('Ranking de amigos', () => showRanking('level', showPause)),'♛'), iconed(button('Nombre en el ranking: ' + (game.player && game.player.rankName || Zak.Ranking.profile().name || '—'), showRankName),'✎')];
      grid.append(solo[0], ...(game.player ? [iconed(button('Apariencia', showLookPause),'✂')] : []), ...solo.slice(1), ...(Zak.Cloud.available() ? [iconed(button('Cuenta y nube',showCloud),'☁')] : []), iconed(button('Opciones y controles',showSettings),'⚙'), iconed(button('Volver al inicio',requestMenu,'button secondary leave'),'⌂'));
      actions.append(grid); parent.append(actions); paragraph(parent,game.shared ? 'En un mundo compartido tu progreso se guarda solo, cada minuto y al salir.' : 'La partida se guarda manualmente. Cerrá la pausa para seguir explorando.','hint');
    });
  }
  // Cambiar la apariencia en plena partida: queda en la partida al guardarla.
  function showLookPause() {
    const p = game.player;
    Zak.UI.showLooks({ characterId: p.characterId, look: p.look, medals: p.medals || [], back: showPause, onDone: look => { p.look = look; lastPortrait = ''; toast('Apariencia cambiada. Guardá la partida para que quede.'); showPause(); } });
  }
  function showSettings() {
    const returnToPause = !!game.player && (game.state === 'playing' || game.state === 'paused');
    openModal('A tu manera', 'OPCIONES Y CONTROLES', parent => {
      parent.append(el('h3','sheet-heading','Pantalla y sonido'));
      [['sound','Sonido ambiental y combate'],['particles','Partículas y efectos'],['shake','Sacudida de pantalla'],['tutorial','Consejos al empezar'],['intro','Escena de llegada en las partidas nuevas'],['tips','Tips: tecla para interactuar'],['fullscreen','Pantalla completa al jugar (celular)']].forEach(([key,label]) => {
        const row = el('div','setting-row'); row.append(el('span','',label));
        const toggle = button(game.settings[key] ? 'ACTIVADO' : 'DESACTIVADO', () => { game.settings[key] = !game.settings[key]; persistSettings(); toggle.textContent = game.settings[key] ? 'ACTIVADO' : 'DESACTIVADO'; toggle.setAttribute('aria-pressed',String(game.settings[key])); },'toggle');
        toggle.setAttribute('aria-label',label); toggle.setAttribute('aria-pressed',String(game.settings[key])); row.append(toggle); parent.append(row);
      });
      {const keys = Object.keys(ALERT_LEVELS), row = el('div','setting-row'); row.append(el('span','','Avisos durante el juego'));
       const toggle = button(ALERT_LEVELS[game.settings.alerts][0].toUpperCase(), () => {
         game.settings.alerts = keys[(keys.indexOf(game.settings.alerts) + 1) % keys.length]; game.settings.notices = game.settings.alerts === 'all'; persistSettings();
         toggle.textContent = ALERT_LEVELS[game.settings.alerts][0].toUpperCase(); if (game.settings.alerts === 'none') $('toast-container').replaceChildren();
       },'toggle');
       toggle.id = 'setting-alerts'; toggle.setAttribute('aria-label','Avisos durante el juego'); row.append(toggle); parent.append(row);}
      parent.append(el('h3','sheet-heading','Pantalla táctil'));
      const sizes = Object.keys(CONTROL_SIZES), sizeRow = el('div','setting-row'); sizeRow.append(el('span','','Tamaño de los controles táctiles'));
      const sizeToggle = button(CONTROL_SIZES[game.settings.controls][0].toUpperCase(), () => {
        game.settings.controls = sizes[(sizes.indexOf(game.settings.controls) + 1) % sizes.length]; persistSettings(); applyControls();
        sizeToggle.textContent = CONTROL_SIZES[game.settings.controls][0].toUpperCase();
      },'toggle');
      sizeToggle.setAttribute('aria-label','Tamaño de los controles táctiles'); sizeRow.append(sizeToggle); parent.append(sizeRow);
      parent.append(el('h3','sheet-heading','Interfaz y cámara'));
      [['hud','Tamaño de la interfaz',HUD_SIZES],['menus','Tamaño de menús y tiendas',MENU_SIZES],['view','Zoom de la cámara',VIEW_SIZES]].forEach(([key,label,options]) => {
        const keys = Object.keys(options), row = el('div','setting-row'); row.append(el('span','',label));
        const toggle = button(options[game.settings[key]][0].toUpperCase(), () => {
          game.settings[key] = keys[(keys.indexOf(game.settings[key]) + 1) % keys.length]; persistSettings(); applyView();
          toggle.textContent = options[game.settings[key]][0].toUpperCase();
        },'toggle');
        toggle.id = 'setting-' + key; toggle.setAttribute('aria-label',label); row.append(toggle); parent.append(row);
      });
      parent.append(el('h3','sheet-heading','Teclas'));
      const help = el('div','help-grid');
      [['Moverte','WASD / flechas'],['Talar o picar','E, quieto'],['Correr','Shift'],['Atacar','Espacio / clic'],['Rodar','Ctrl / clic derecho (hacia donde vas)'],['Habilidad','Q'],['Interactuar','E'],['Usar hierba','R'],['Usar objeto','F'],['Cambiar objeto','G'],['Bolsa y amuletos','B'],['Pescar','E en una laguna'],['Armas','1 — 5'],['Personaje','C'],['Diario','J'],['Medallas','L'],['Bestiario','K'],['Pausa','Esc']].forEach(([action,key]) => { const row = el('div'); row.append(el('span','',action),el('kbd','',key)); help.append(row); });
      parent.append(help);
      paragraph(parent,'La interfaz más chica deja ver más pantalla y alejar la cámara muestra más mundo alrededor. Los controles táctiles aparecen en pantallas compatibles. En un teléfono, giralo horizontalmente para ver mejor. El sonido se activa después de tu primera interacción.','hint');
    },returnToPause ? showPause : null);
  }
  $('settings-button').addEventListener('click',showSettings);

  // Ficha del personaje: dos páginas, la tuya y la de tu compañero (ui-extras.js dibuja la segunda).
  // Solo lo que hace al personaje: estadísticas, puntos para mejorar, habilidad, ventaja y desventaja.
  // La guita, los objetos y las reliquias van en la bolsa.
  const STAT_MAX = { health: 200, strength: 50, speed: 50, endurance: 50, intelligence: 50 };
  function sheetTabs(parent, page, pet) {
    const tabs = el('div','sheet-tabs'), p = game.player, petId = p.pet && game.ownsPet && game.ownsPet(p.pet) ? p.pet : null;
    [['me','♙ Tu personaje'],['pet',(petId ? Zak.PETS[petId].icon : '🐾') + ' Tu compañero']].forEach(([id,label]) => {
      const tab = button(label,() => showStats(id,pet),'sheet-tab' + (page === id ? ' selected' : '')); tab.setAttribute('aria-pressed',String(page === id)); tabs.append(tab);
    });
    parent.append(tabs);
  }
  function showStats(page = 'me', pet = null) {
    if (!game.player) return;
    const p = game.player, c = character(p.characterId), s = game.stats(), petPage = page === 'pet' && Zak.UI.petSheet;
    openModal(petPage ? 'Tu compañero' : c.name + ' · Nivel ' + p.level, 'FICHA DEL PERSONAJE', parent => {
      $('modal').classList.add('modal-sheet');
      sheetTabs(parent,petPage ? 'pet' : 'me',pet);
      if (petPage) { Zak.UI.petSheet(parent,pet,id => showStats('pet',id)); return; }
      const hero = el('div','sheet-hero'), frame = el('div','sheet-frame'), portrait = el('canvas','sheet-portrait');
      portrait.width = 120; portrait.height = 150; portrait.setAttribute('aria-label','Retrato de ' + c.name); Zak.drawPortrait(portrait,c.id,undefined,p.look);
      frame.append(portrait,el('span','sheet-frame-level','NVL ' + p.level)); hero.append(frame);
      const info = el('div','sheet-info'), need = Zak.xpNeeded(p.level), bar = el('div','sheet-xp'), fill = el('i');
      fill.style.width = Math.min(100,Math.round(100 * p.xp / need)) + '%'; bar.append(fill);
      info.append(el('span','sheet-kicker',c.abilityPassive ? 'HABILIDAD PASIVA' : 'HABILIDAD ACTIVA'),el('strong','sheet-name',c.name),el('small','sheet-xp-text','Experiencia · ' + fmt(p.xp) + ' / ' + need),bar);
      info.append(el('div','sheet-points' + (p.points ? ' ready' : ''),p.points ? '✦ ' + p.points + ' punto' + (p.points === 1 ? '' : 's') + ' para mejorar' : 'Al subir de nivel ganás un punto para mejorar'));
      hero.append(info); parent.append(hero);
      parent.append(el('h3','sheet-heading','Estadísticas'));
      const list = el('div','sheet-stats');
      Object.keys(Zak.STAT_LABELS).forEach(key => {
        const row = el('div','stats-upgrade'), track = el('div','sheet-track'), bit = el('i');
        bit.style.width = Math.min(100,p.stats[key] / STAT_MAX[key] * 100) + '%'; track.append(bit);
        row.append(el('span','',Zak.STAT_LABELS[key]),track,el('b','',fmt(p.stats[key])));
        const upgrade = button('+',() => { if (Zak.upgradeStat(p,key)) { showStats(); updateHud(true); } },'upgrade-button');
        upgrade.setAttribute('aria-label','Mejorar ' + Zak.STAT_LABELS[key]); upgrade.disabled = p.points < 1; row.append(upgrade); list.append(row);
      });
      parent.append(list);
      paragraph(parent,'Cada punto suma 5 de vida o 1 a las otras estadísticas.','hint sheet-hint');
      parent.append(el('h3','sheet-heading','Así peleás ahora'));
      const now = el('div','sheet-now');
      [['❤','Vida',fmt(s.maxHealth)],['✊','Poder de golpe',fmt(s.power)],['🛡','Armadura',fmt(s.armor)],['⚡','Golpe cada',fmt(s.attackCooldown) + ' s'],['👟','Movimiento',fmt(s.moveSpeed)],['»','Carrera',fmt(s.runDuration) + ' s'],['⚔','Daño de armas','×' + fmt(s.damageMultiplier)],['✧','Experiencia','×' + fmt(s.xpMultiplier)]]
        .forEach(([icon,label,value]) => { const tile = el('div','sheet-tile'); tile.append(el('span','sheet-tile-icon',icon),el('small','',label),el('b','',value)); now.append(tile); });
      parent.append(now);
      parent.append(el('h3','sheet-heading','Lo que lo hace único'));
      const benefits = el('div','traits sheet-traits'); traits(benefits,c); parent.append(benefits);
    });
  }
  // Un bloque del diario: ícono, nombre, cuánto llevás y una barrita.
  function journalBlock(parent, icon, title, count, share, onClick, cls = '', flag = '') {
    const block = button('',onClick,'journal-block ' + cls), bar = el('span','journal-block-bar'), fill = el('i');
    fill.style.width = Math.round(100 * Math.max(0,Math.min(1,share))) + '%'; bar.append(fill);
    block.append(el('span','journal-block-icon',icon),el('strong','',title),el('small','',count),bar);
    if (flag) block.append(el('b','journal-block-flag',flag));
    block.setAttribute('aria-label',title + ' · ' + count); parent.append(block); return block;
  }
  function missionCounts() {
    const ids = Object.keys(Zak.REQUESTS), state = id => game.requestState(id);
    return { ids, active: ids.filter(id => state(id) === 'active'), done: ids.filter(id => state(id) === 'done'), unknown: ids.filter(id => state(id) === 'new') };
  }
  function showJournal(completed = false, message = '') {
    if (!game.player) return;
    const p = game.player, back = () => showJournal(completed);
    openModal(completed ? 'Los Aromos ya te conoce' : 'Cada paso deja una historia', 'DIARIO DE VIAJE', parent => {
      $('modal').classList.add('modal-sheet');
      const cover = el('div','journal-cover');
      cover.append(el('p','journal-quote',completed ? '«Completaste los objetivos del diario. Todavía quedan caminos por andar.»' : '«Explorá a tu ritmo. Cada objetivo cumplido da guita: reclamala acá.»'));
      const facts = el('div','journal-facts');
      [['Enemigos vencidos',fmt(p.kills || 0)],['Jefes vencidos',fmt(p.bossKills || 0)],['Récord contra Zak',p.zakBest > 0 ? Zak.formatTime(p.zakBest) : '—']]
        .forEach(([label,value]) => { const fact = el('span',''); fact.append(el('b','',value),el('small','',label)); facts.append(fact); });
      cover.append(facts); parent.append(cover);
      if (message) paragraph(parent,message,'hint shop-message');
      const blocks = el('div','journal-blocks');
      if (Zak.MEDALS && Zak.UI.showMedals) journalBlock(blocks,'🏅','Medallero',(p.medals || []).length + ' de ' + Zak.MEDALS.length + ' · L',(p.medals || []).length / Zak.MEDALS.length,() => Zak.UI.showMedals(back),'journal-medals');
      const m = missionCounts(), ready = m.active.filter(id => game.requestProgress(id).ready).length;
      journalBlock(blocks,'📜','Misiones',m.active.length + ' en curso · ' + m.done.length + ' cumplidas',m.done.length / m.ids.length,() => showMissions(back),'journal-missions',ready ? '✓ ' + ready : '');
      parent.append(blocks);
      // Bestiario (como bloque) y desafío semanal (ui-codex.js).
      (Zak.UI.journalSections || []).forEach(section => section(parent, back, blocks));
      parent.append(el('h3','sheet-heading','Objetivos del diario'));
      const pending = game.unclaimedRewards();
      if (pending.length > 1) {
        const all = button('Reclamar todo · ◉ ' + pending.reduce((sum,q) => sum + q.reward,0),() => { pending.forEach(q => game.claimQuest(q.id)); showJournal(completed,'Cobraste todas las recompensas pendientes.'); updateHud(true); },'button primary journal-claim-all');
        parent.append(all);
      }
      const list = el('div','journal-list');
      game.questsWithRewards().forEach(quest => {
        const row = el('div','journal-task' + (quest.done ? ' done' : '')), body = el('div');
        body.append(el('strong','',quest.title),el('small','',quest.detail)); row.append(el('b','journal-check',quest.done ? '✓' : '◇'),body);
        if (quest.done && !quest.claimed) {
          const claim = button('Reclamar ◉ ' + quest.reward,() => { const result = game.claimQuest(quest.id); showJournal(completed,result.message); updateHud(true); },'shop-buy quest-claim');
          claim.setAttribute('aria-label','Reclamar ' + quest.reward + ' de guita por ' + quest.title); row.append(claim);
        } else row.append(el('span','quest-reward' + (quest.claimed ? ' claimed' : ''),(quest.claimed ? 'Cobrado ◉ ' : '◉ ') + quest.reward));
        list.append(row);
      });
      parent.append(list);
    });
  }
  // Misiones: los pedidos de los vecinos, en curso y cumplidos. Los que no descubriste no se cuentan.
  function showMissions(back = null) {
    if (!game.player) return;
    const m = missionCounts();
    openModal('Misiones','DIARIO DE VIAJE · PEDIDOS DE LOS VECINOS',parent => {
      paragraph(parent,'Los vecinos con algo para pedirte te lo cuentan cuando hablás con ellos. Cuando cumplís, volvé a verlos para entregar y cobrar.','hint');
      const section = (title,ids,kind) => {
        parent.append(el('h3','sheet-heading',title));
        const list = el('div','journal-list');
        ids.forEach(id => {
          const q = Zak.REQUESTS[id], ready = kind === 'active' && game.requestProgress(id).ready, row = el('div','journal-task mission ' + kind + (ready ? ' ready' : '')), body = el('div');
          body.append(el('strong','',q.title),el('small','mission-npc','Para ' + q.npc),el('small','',kind === 'done' ? '«' + q.thanks + '»' : game.requestText(id)));
          if (kind === 'active') body.append(el('small','mission-reward','Recompensa: ' + game.rewardText(id)));
          row.append(el('b','journal-check',kind === 'done' ? '✓' : ready ? '!' : '◇'),body);
          if (ready) row.append(el('span','quest-reward','Listo para entregar'));
          list.append(row);
        });
        parent.append(list);
      };
      if (m.active.length) section('En curso',m.active,'active');
      else paragraph(parent,'No tenés ningún pedido en curso.','journal-empty');
      if (m.done.length) section('Cumplidas',m.done,'done');
      paragraph(parent,m.unknown.length ? '◇ Todavía hay ' + m.unknown.length + ' vecino' + (m.unknown.length > 1 ? 's' : '') + ' con algo para pedirte. Salí a charlar.' : '✓ Cumpliste todos los pedidos de los vecinos.','hint mission-left');
    },back);
  }
  function showTutorial() {
    openModal('Primero, los pies en la tierra', 'BIENVENIDO A LOS AROMOS', parent => {
      if (isTouch()) {
        paragraph(parent,'La aldea es tu refugio. Apoyá el pulgar izquierdo en cualquier parte de la mitad izquierda y arrastralo para moverte. Buscá el arco y tocá E cerca de su brillo.');
        paragraph(parent,'⚔ es un segundo analógico: arrastralo para apuntar, mirá el indicador y soltalo para atacar. Si solo lo tocás, apunta solo al enemigo más cercano. Cada cuarto golpe seguido es crítico. ⟲ te hace rodar y esquivar cualquier golpe. ✦ es tu habilidad, » activa o desactiva la carrera, ❦ usa una hierba y el botón de arma cambia entre las que tengas.');
        paragraph(parent,'Los enemigos sueltan monedas: gastalas en el puesto de El Almacén, al oeste de la plaza. Arriba tenés la ficha (con tu compañero), la bolsa, el diario, la pausa para guardar y ⛶ para pantalla completa. Se juega mejor con el celular en horizontal.');
      } else {
        paragraph(parent,'La aldea es tu refugio. Movete con WASD o flechas y buscá el arco: acercate a su brillo y presioná E.');
        paragraph(parent,'Atacá con Espacio o clic: cada cuarto golpe seguido es crítico. Ctrl o clic derecho te hace rodar hacia donde vas y esquivar cualquier golpe. Q activa tu habilidad; Fede y Pepe tienen habilidades pasivas. Shift te permite correr: cuidá la energía.');
        paragraph(parent,'Los enemigos sueltan monedas. Gastalas en el puesto de El Almacén, al oeste de la plaza. Las hierbas van a tu bolsa y se usan con R.');
        paragraph(parent,'C abre tu ficha; B, la bolsa; J, el diario. Guardá manualmente en una de las tres ranuras desde Esc antes de irte.');
      }
      const actions = el('div','modal-actions'); actions.append(button('Ahora sí, a explorar',() => hideModal(),'button primary'),button('No mostrar este consejo otra vez',() => { game.settings.tutorial = false; persistSettings(); hideModal(); })); parent.append(actions);
    });
  }
  function costLine(option) {
    const line = el('small','smith-cost'), p = game.player;
    const need = (label,ok) => line.append(el('span','need' + (ok ? '' : ' missing'),label));
    if (option.cost.coins) need('◉ ' + option.cost.coins,p.coins >= option.cost.coins);
    Object.entries(option.cost.materials).forEach(([k,n]) => need(n + ' ' + Zak.MATERIALS[k].name.toLowerCase() + ' (' + (p.materials[k] || 0) + ')',(p.materials[k] || 0) >= n));
    Object.entries(option.cost.offerings || {}).forEach(([k,n]) => need(n + ' ' + Zak.OFFERINGS[k].name + ' (' + (p.offerings[k] || 0) + ')',(p.offerings[k] || 0) >= n));
    return line;
  }
  function showSmith(message) {
    if (!game.player) return;
    const p = game.player;
    openModal('El Taller', 'EL HERRERO DE LA ALDEA', parent => {
      const talk = el('div','smith-talk'), portrait = el('canvas','smith-portrait'), bubble = el('div','smith-bubble');
      portrait.width = 96; portrait.height = 132; portrait.setAttribute('aria-label','El herrero: sin remera, musculoso, barbudo y con un martillo'); Zak.drawSmithPortrait(portrait);
      bubble.append(el('strong','','El Herrero'),el('p','smith-line','“Acá todo con verdes, pa.”'));
      if (message) bubble.append(el('small','smith-message',message));
      talk.append(portrait,bubble); parent.append(talk);
      const bag = el('div','smith-bag'); bag.append(el('span','bag-coins','◉ ' + p.coins));
      Object.entries(Zak.MATERIALS).forEach(([k,m]) => bag.append(el('span','',m.icon + ' ' + m.name + ' ' + (p.materials[k] || 0)))); parent.append(bag);
      const options = game.craftOptions();
      [['tools','Herramientas'],['armor','Armaduras'],['items','Petardos y amuletos'],['weapons','Mejorar armas']].forEach(([group,title]) => {
        parent.append(el('h3','smith-heading',title));
        options.filter(o => o.group === group).forEach(option => {
          const row = el('div','shop-item' + (option.done ? ' sold-out' : '')), body = el('div');
          body.append(el('strong','',option.icon + ' ' + option.name),el('small','',option.detail));
          if (option.cost) body.append(costLine(option));
          const action = option.group === 'armor' ? 'Fabricar' : option.group === 'items' ? (option.id.startsWith('amulet:') ? 'Tallar' : 'Fabricar') : option.id === 'elemental' ? 'Forjar' : option.id === 'torch' || (option.group === 'tools' && !p[option.id]) ? 'Fabricar' : 'Mejorar';
          const go = button(option.done ? option.doneText : action,() => { const result = game.craft(option.id); showSmith(result.message); updateHud(true); },'shop-buy');
          go.disabled = option.done || option.missing.length > 0; go.setAttribute('aria-label',action + ' ' + option.name);
          row.append(body,go); parent.append(row);
        });
      });
      paragraph(parent,'La madera sale de los árboles (con hacha). Piedra y carbón, de la Cueva del Eco; hierro y oro, de la Cueva Profunda; diamante, de Las Entrañas. Cada veta necesita un pico de cierto nivel. La Piedra Elemental la suelta el Gólem Minero.','hint');
    });
  }
  function showShop(message) {
    if (!game.player) return;
    openModal('El Almacén de Don Ramón', 'PUESTO DE LA PLAZA', parent => {
      const purse = el('p','shop-purse'); purse.append(el('span','','Tu guita'),el('strong','','◉ ' + game.player.coins)); parent.append(purse);
      if (message) paragraph(parent,message,'hint shop-message');
      game.shopItems().forEach(item => {
        const row = el('div','shop-item' + (item.soldOut ? ' sold-out' : '')), body = el('div');
        body.append(el('strong','',item.icon + ' ' + item.name),el('small','',item.detail));
        if (item.note) body.append(el('small','shop-note',item.note));
        const buy = button(item.soldOut ? 'Agotado' : '◉ ' + item.price, () => { const result = game.buy(item.id); showShop(result.message); updateHud(true); },'shop-buy');
        buy.disabled = item.soldOut || !item.affordable; buy.setAttribute('aria-label','Comprar ' + item.name + ' por ' + item.price + ' monedas');
        row.append(body,buy); parent.append(row);
      });
      const sell = game.sellOptions();
      parent.append(el('h3','smith-heading','Vender ofrendas'));
      sell.forEach(item => {
        const row = el('div','shop-item' + (item.count ? '' : ' sold-out')), body = el('div');
        body.append(el('strong','',item.icon + ' ' + item.name),el('small','','La suelta ' + Zak.ENEMY_TYPES[item.boss].name + '. También sirve de ofrenda para el altar.'),el('small','shop-note','Tenés: ' + item.count));
        const go = button('Vender ◉ ' + item.price, () => { const result = game.sell(item.id); showShop(result.message); updateHud(true); },'shop-buy');
        go.disabled = !item.count; go.setAttribute('aria-label','Vender ' + item.name + ' por ' + item.price + ' monedas');
        row.append(body,go); parent.append(row);
      });
      paragraph(parent,'Chorros y jefes dejan más monedas. Si un chorro te noquea, se lleva parte de tu guita.','hint');
    });
  }
  // Una fila de tienda: lo que cuesta, lo que tenés y el botón.
  function offerRow(parent, o, onClick) {
    const row = el('div','shop-item' + (o.done || (o.kind === 'sell' && !o.count) ? ' sold-out' : '')), body = el('div');
    body.append(el('strong','',o.icon + ' ' + o.name),el('small','',o.detail));
    if (o.kind === 'sell') body.append(el('small','shop-note','Tenés: ' + o.count));
    else { if (o.cost && (Object.keys(o.cost.materials).length || o.cost.offerings)) body.append(costLine(o)); if (o.note) body.append(el('small','shop-note',o.note)); }
    const label = o.kind === 'sell' ? 'Vender ◉ ' + o.price : o.done ? o.doneText : o.kind === 'craft' ? 'Armar' : '◉ ' + o.cost.coins;
    const go = button(label,onClick,'shop-buy');
    go.disabled = o.kind === 'sell' ? !o.count : o.done || o.missing.length > 0;
    go.setAttribute('aria-label',(o.kind === 'sell' ? 'Vender ' : 'Conseguir ') + o.name);
    row.append(body,go); parent.append(row);
  }
  // Vecinos con pedido o tienda: se abre al terminar la charla.
  function showNpc(n, message) {
    if (!game.player || !n) return;
    const reqId = game.npcRequest(n), shop = game.npcShop(n);
    openModal(n.name, shop === 'wanderer' ? 'VENDEDOR AMBULANTE · ' + (Zak.BIOME_NAMES[Zak.biomeAt(n.x,n.y)] || '').toUpperCase() : Zak.isZakDimension(Zak.biomeAt(n.x,n.y)) ? 'DIMENSIÓN DE ZAK' : Zak.isSky && Zak.isSky(Zak.biomeAt(n.x,n.y)) ? 'LA TIERRA DE LOS DIOSES' : 'VECINOS DE PALIHUE CITY', parent => {
      const purse = el('p','shop-purse'); purse.append(el('span','','Tu guita'),el('strong','','◉ ' + game.player.coins)); parent.append(purse);
      if (message) paragraph(parent,message,'hint shop-message');
      if (reqId) {
        const q = Zak.REQUESTS[reqId], state = game.requestState(reqId), box = el('div','request-box');
        box.append(el('strong','',(state === 'done' ? '✓ ' : '◇ ') + 'Pedido · ' + q.title));
        if (state === 'done') paragraph(box,'«' + q.thanks + '»');
        else {
          paragraph(box,'«' + q.ask + '»');
          box.append(el('small','',game.requestText(reqId)),el('small','','Recompensa: ' + game.rewardText(reqId)));
          const actions = el('div','modal-actions');
          if (state === 'new') actions.append(button('Aceptar el pedido',() => { const r = game.acceptRequest(reqId); showNpc(n,r.message); updateHud(true); },'button primary'));
          else { const ready = game.requestProgress(reqId).ready, go = button(ready ? 'Entregar' : 'Todavía te falta',() => { const r = game.completeRequest(reqId); showNpc(n,r.message); updateHud(true); },'button primary'); go.disabled = !ready; actions.append(go); }
          box.append(actions);
        }
        parent.append(box);
      }
      const offers = game.npcOffers(n);
      if (offers.length) {
        parent.append(el('h3','smith-heading',shop === 'chiche' ? 'La caña y lo que pesques' : shop === 'merchant' ? 'Cosas del otro lado' : shop === 'wanderer' ? 'Cosas raras · precios de estafa' : 'Lo que tiene para vos'));
        offers.forEach(o => offerRow(parent,o,() => { const r = game.npcTrade(n,o.id); showNpc(n,r.message); updateHud(true); }));
      }
      if (shop === 'wanderer' && game.wandererNext) { const next = game.wandererNext(); if (next) paragraph(parent,next,'hint'); }
      if (shop === 'chiche') paragraph(parent,'Hay tres lagunas en la aldea. Mojarras, pejerreyes, bagres… y uno de cada veinte, un dorado.','hint');
      // Secciones de otros módulos: el truco de las almas y la viborita de Doña Herminia (ui-extras.js).
      (Zak.UI.npcSections || []).forEach(section => section(n, parent));
      const actions = el('div','modal-actions'); actions.append(button('Listo, gracias',() => hideModal(),'button secondary')); parent.append(actions);
    });
  }
  // Bolsa: todo lo que llevás encima menos la guita. Los pedidos están en el diario y los compañeros, en la ficha.
  const WEAPON_ICONS = { fists: '✊', sword: '🗡', bow: '🏹', stone: '🪨', elemental: '✨' };
  function bagTiles(parent, title, tiles, empty) {
    parent.append(el('h3','sheet-heading',title));
    if (!tiles.length) { paragraph(parent,empty,'bag-empty'); return; }
    const grid = el('div','bag-tiles');
    tiles.forEach(([icon,name,value,off]) => { const tile = el('div','bag-tile' + (off ? ' off' : '')); tile.append(el('span','bag-tile-icon',icon),el('small','',name),el('b','',value)); grid.append(tile); });
    parent.append(grid);
  }
  function showBag(message) {
    if (!game.player) return;
    const p = game.player;
    openModal('Tu bolsa','BOLSA, AMULETOS Y RELIQUIAS',parent => {
      $('modal').classList.add('modal-sheet');
      if (message) paragraph(parent,message,'hint shop-message');
      parent.append(el('h3','sheet-heading','Objetos'));
      paragraph(parent,isTouch() ? 'El botón 🎒 de la derecha usa el objeto elegido.' : 'F usa el objeto elegido y G cambia cuál. También podés usarlos desde acá.','hint');
      const owned = game.ownedItems(), chosen = game.selected(), items = el('div','bag-grid');
      if (!owned.length) paragraph(parent,'Todavía no tenés nada. El Almacén vende agua bendita, vendas, choripanes, vino y pergaminos; con la caña de Don Chiche podés pescar, y en las carpas del Pueblo Mágico siempre aparece algo.','bag-empty');
      owned.forEach(id => {
        const item = Zak.ITEMS[id], card = el('div','bag-item' + (id === chosen ? ' chosen' : '')), head = el('div','bag-item-head');
        head.append(el('span','bag-item-icon',item.icon),el('strong','',item.name),el('b','bag-count','×' + game.itemCount(id)));
        if (id === chosen) head.append(el('span','bag-tag','ELEGIDO'));
        card.append(head,el('small','',item.detail));
        const acts = el('div','bag-actions');
        const use = button('Usar',() => { const r = game.useItem(id); updateHud(true); if (r.ok && (id === 'scroll' || id === 'firecracker')) { hideModal(); return; } showBag(r.message); },'shop-buy');
        use.setAttribute('aria-label','Usar ' + item.name);
        const pick = button(id === chosen ? 'Elegido' : 'Elegir',() => { p.selectedItem = id; showBag(); updateHud(true); },'shop-buy'); pick.disabled = id === chosen;
        acts.append(use,pick); card.append(acts); items.append(card);
      });
      if (owned.length) parent.append(items);
      parent.append(el('h3','sheet-heading','Amuletos · ' + (p.equipped || []).length + ' de ' + (p.amuletSlots || 1) + ' puesto' + ((p.amuletSlots || 1) > 1 ? 's' : '')));
      const amulets = el('div','bag-grid');
      Object.entries(Zak.AMULETS).forEach(([id,a]) => {
        const has = (p.amulets || []).includes(id), on = (p.equipped || []).includes(id), card = el('div','bag-item amulet' + (has ? '' : ' locked') + (on ? ' chosen' : '')), head = el('div','bag-item-head');
        head.append(el('span','bag-item-icon',a.icon),el('strong','',a.name)); if (on) head.append(el('span','bag-tag','PUESTO'));
        card.append(head,el('small','',a.detail),el('small','shop-note',has ? 'Lo tenés.' : 'Cómo se consigue: ' + a.how));
        const go = button(!has ? 'No lo tenés' : on ? 'Sacármelo' : 'Ponérmelo',() => { const r = on ? game.unequipAmulet(id) : game.equipAmulet(id); showBag(r.message); updateHud(true); },'shop-buy');
        go.disabled = !has; const acts = el('div','bag-actions'); acts.append(go); card.append(acts); amulets.append(card);
      });
      parent.append(amulets);
      bagTiles(parent,'Armas',p.weapons.map(w => [WEAPON_ICONS[w] || Zak.WEAPON_TYPES[w].icon || '⚔',Zak.WEAPON_TYPES[w].name,w === 'elemental' ? 'forjada' : Zak.WEAPON_TYPES[w].trophy ? 'trofeo ' + Zak.WEAPON_TYPES[w].trophy : Zak.WEAPON_TYPES[w].event ? 'de ' + Zak.WEAPON_TYPES[w].event : 'nivel ' + (p.weaponLevels[w] || 1)]),'');
      const armor = p.armorTier ? Zak.ARMORS[p.armorTier] : null;
      bagTiles(parent,'Equipo y herramientas',[
        [armor ? armor.icon : '🛡',armor ? armor.name : 'Armadura',armor ? '+' + armor.armor + ' armadura' : 'sin armadura',!armor],
        ['⛏','Pico',p.pickaxe ? 'de ' + Zak.TIER_NAMES[p.pickaxe] : 'no tenés',!p.pickaxe],
        ['🪓','Hacha',p.axe ? 'de ' + Zak.TIER_NAMES[p.axe] : 'no tenés',!p.axe],
        ['🔥','Antorcha',p.torch ? 'la tenés' : 'no tenés',!p.torch],
        ['🎣','Caña de pescar',p.rod ? 'la tenés' : 'no tenés',!p.rod],
        ['❦','Hierbas',(p.herbs || 0) + ' / ' + Zak.HERB_BAG,!p.herbs]],'');
      bagTiles(parent,'Materiales',Object.entries(Zak.MATERIALS).map(([k,m]) => [m.icon,m.name,String(p.materials[k] || 0),!(p.materials[k] > 0)]),'');
      bagTiles(parent,'Reliquias',[['🗝','Llave del trono',String(p.throneKeys || 0),!(p.throneKeys > 0)],...Object.entries(Zak.OFFERINGS).map(([k,o]) => [o.icon,o.name,String(p.offerings[k] || 0),!(p.offerings[k] > 0)])],'');
      (Zak.UI.bagSections || []).forEach(section => section(parent));
      paragraph(parent,p.rod ? '🎣 Con la caña: E al lado de una laguna para pescar.' : '🎣 Don Chiche, en la Laguna de las Libélulas, vende una caña de pescar.','hint');
    });
  }
  // Publica el progreso como mucho cada 8 s; los pedidos que llegan antes se agrupan.
  let submitTimer = null, lastSubmit = 0, lastKills = 0, submitWarned = false;
  function submitScore() {
    if (!game.player || game.shared) return;
    clearTimeout(submitTimer);
    submitTimer = setTimeout(() => {
      lastSubmit = Date.now(); lastKills = game.player.kills;
      Zak.Ranking.submit(game).catch(() => { if (!submitWarned) { submitWarned = true; toast('No hay conexión con el ranking. Tu puntaje quedó guardado en este dispositivo y se sube después.',true); } });
    }, Math.max(0,8000 - (Date.now() - lastSubmit)));
  }
  // Cada envío manda la partida completa: cuando vuelve internet, se publica de nuevo sin esperar al próximo avance.
  window.addEventListener('online', () => { if (game.player && (game.state === 'playing' || game.state === 'paused')) submitScore(); });
  const RANK_TABS = [['level','Nivel'],['kills','Enemigos'],['bosses','Jefes'],['zak','Récord Zak'],['fury','Revancha Zak'],['medals','Medallas'],['weekly','Desafío']];
  const whenDone = ms => { const d = new Date(ms); return ['dom','lun','mar','mié','jue','vie','sáb'][d.getDay()] + ' ' + String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); };
  function showRanking(sort = 'level', back = null) {
    const own = Zak.Ranking.profile().id, version = modalVersion + 1;
    if (game.player && game.state !== 'menu') Zak.Ranking.saveLocal(Zak.Ranking.entryFor(game));
    openModal('Ranking de amigos', Zak.Ranking.online() ? 'EN LÍNEA · TODOS LOS DISPOSITIVOS' : 'SOLO ESTE DISPOSITIVO', parent => {
      const tabs = el('div','rank-tabs');
      RANK_TABS.forEach(([id,label]) => { const tab = button(label,() => showRanking(id,back),'rank-tab' + (sort === id ? ' selected' : '')); tab.setAttribute('aria-pressed',String(sort === id)); tabs.append(tab); });
      parent.append(tabs);
      if (sort === 'weekly' && Zak.weeklyFor) { const c = Zak.weeklyFor(Zak.weekId()); paragraph(parent,'Esta semana: «' + c.name + '». ' + c.detail + ' El primero en cumplirlo cobra x1,5.','hint'); }
      const list = el('div','rank-list'); list.append(el('p','hint','Cargando…')); parent.append(list);
      if (!Zak.Ranking.online()) paragraph(parent,'Para compartir el ranking con tus amigos hay que conectar Supabase en src/config.js (ver docs/RANKING.md). Mientras tanto se muestran las partidas jugadas en este dispositivo.','hint');
      Zak.Ranking.list(sort).then(result => render(result.entries)).catch(error => {
        if (version !== modalVersion) return;
        list.replaceChildren(el('p','hint','No se pudo cargar el ranking online (' + error.message + '). Partidas de este dispositivo:'));
        render(Zak.Ranking.local().sort(Zak.Ranking.SORTS[sort]),true);
      });
      function render(entries,append = false) {
        if (version !== modalVersion) return;
        if (!append) list.replaceChildren();
        // En «Récord Zak» y «Revancha Zak» solo aparecen las partidas que lo vencieron, de la más rápida a la más lenta.
        const zak = sort === 'zak', fury = sort === 'fury', medals = sort === 'medals', weekly = sort === 'weekly', timed = zak || fury, timeOf = entry => fury ? entry.zak_fury_time : entry.zak_time;
        if (timed) entries = entries.filter(entry => timeOf(entry) > 0);
        if (weekly) entries = entries.filter(entry => entry.weekly === Zak.weekId() && entry.weekly_at > 0);
        if (!entries.length) { list.append(el('p','hint',zak ? 'Todavía nadie venció a Zak. ¿Vas a ser el primero?' : fury ? 'Todavía nadie le ganó la revancha a Zak furioso.' : weekly ? 'Todavía nadie cumplió el desafío de esta semana. ¡El primero cobra x1,5!' : 'Todavía no hay partidas. ¡Salí a la aventura y estrená el ranking!')); return; }
        const head = el('div','rank-row rank-head'); ['#','Jugador','Nvl.',timed ? 'Tiempo' : medals ? 'Medallas' : weekly ? 'Cumplido' : 'Enemigos','Jefes'].forEach(label => head.append(el('span','',label))); list.append(head);
        entries.slice(0,50).forEach((entry,index) => {
          const row = el('div','rank-row' + (entry.player_id === own ? ' mine' : '') + (index < 3 ? ' top' : ''));
          const who = el('span','rank-player'); who.append(el('strong','',entry.name),el('small','',character(entry.character).name + (entry.player_id === own ? ' · vos' : '')));
          row.append(el('span','rank-pos',index < 3 ? ['♛','②','③'][index] : index + 1),who,el('span','',entry.level),el('span','',timed ? Zak.formatTime(timeOf(entry)) : medals ? '🏅 ' + (entry.medals || 0) : weekly ? (index === 0 ? '🥇 ' : '') + whenDone(entry.weekly_at) : entry.kills),el('span','',entry.bosses));
          list.append(row);
        });
      }
    }, back);
  }
  $('ranking-button').addEventListener('click',() => showRanking());
  function showPlaying() {
    document.body.classList.add('playing'); document.body.classList.remove('exited','choosing');
    $('menu-screen').classList.add('hidden'); $('character-screen').classList.add('hidden'); $('hud').classList.remove('hidden');
    lastPortrait = ''; updateHud(true); $('world').focus();
  }
  function renderWeapons() {
    const bar = $('weapon-bar'); bar.replaceChildren(); const list = shownWeapons(); weaponsDrawn = list.join();
    list.forEach(id => {
      const key = Zak.weaponKey ? Zak.weaponKey(id) : String((Zak.WEAPON_ORDER || WEAPONS).indexOf(id) + 1), definition = Zak.WEAPON_TYPES[id], slot = button('', () => game.equip(id),'weapon-slot');
      slot.dataset.weapon = id; slot.title = definition.name + ' (' + key + ') · ' + definition.description;
      slot.setAttribute('aria-label',slot.title); slot.append(el('kbd','',key),el('span','',weaponIcon(id)),el('span','ammo',''),el('i','weapon-recharge')); bar.append(slot);
    });
  }
  // Los estados (clima, mascota, efectos) van justo debajo del panel del jugador, o de la barra del jefe si está en esa columna.
  // Se mide en vez de usar una altura fija: el panel cambia de alto según la pantalla y el tamaño de la interfaz.
  function placeStatuses() {
    const fx = $('status-effects'), panel = document.querySelector('#hud>.player-panel'), boss = $('boss-bar');
    if (!fx || !panel) return;
    const area = $('hud').getBoundingClientRect(), box = panel.getBoundingClientRect();
    if (!box.height) return;
    let bottom = box.bottom;
    if (!boss.classList.contains('hidden')) { const b = boss.getBoundingClientRect(); if (b.height && b.left < box.right && b.bottom > bottom) bottom = b.bottom; }
    const zoom = parseFloat(getComputedStyle(fx).zoom) || 1, top = Math.round((bottom - area.top + 6) / zoom) + 'px';
    if (fx.style.top !== top) fx.style.top = top;
  }
  function updateHud(force = false) {
    if (!game.player) return;
    const now = performance.now(); if (!force && now - lastHud < 90) return; lastHud = now;
    const p = game.player, s = game.stats(), c = character(p.characterId);
    text('hud-name',c.name); text('hud-level','NVL. ' + p.level);
    $('health-fill').style.width = Math.max(0,Math.min(100,p.hp / s.maxHealth * 100)) + '%'; text('health-text',fmt(p.hp) + ' / ' + fmt(s.maxHealth));
    $('energy-fill').style.width = Math.max(0,Math.min(100,number(p.stamina) * 100)) + '%';
    // El rayito lo dibuja el CSS (.energy span::before), del alto de la barra; acá solo van los segundos de agotamiento.
    text('energy-text',p.exhausted > 0 ? Math.ceil(p.exhausted) + ' s' : '');
    $('xp-fill').style.width = Math.min(100,p.xp / Zak.xpNeeded(p.level) * 100) + '%';
    text('points-badge',p.points); $('points-badge').classList.toggle('hidden',p.points < 1);
    $('journal-badge').classList.toggle('hidden',game.unclaimedRewards().length < 1);
    const ctx = game.context(), biome = ctx.biome || 'village';
    text('hud-biome',Zak.BIOME_NAMES[biome] || biome); text('hud-safety',Zak.isSafe(biome) ? 'ZONA SEGURA' : 'ZONA PELIGROSA');
    $('hud-safety').classList.toggle('danger',!Zak.isSafe(biome));
    const hours = (Zak.DAY_START + Math.floor(number(p.playTime) / 60)) % 24, minutes = Math.floor(number(p.playTime) % 60);
    const phase = Zak.DAY_PHASES[Zak.dayClock(p.playTime).phase], clockText = String(hours).padStart(2,'0') + ':' + String(minutes).padStart(2,'0');
    const zakDimension = Zak.isZakDimension(biome), bloodMoon = p.bloodMoon === true;
    const sky = game.weatherNow ? game.weatherNow() : null, rainy = sky === 'rain' || sky === 'storm';
    text('hud-time',zakDimension ? '☾ NOCHE ETERNA' + (bloodMoon ? ' · LUNA ROJA' : '') : bloodMoon ? '☾ LUNA ROJA · ' + clockText : (sky ? (Zak.weatherName ? Zak.weatherName(sky) : Zak.WEATHER_NAMES[sky]) : phase.icon + ' ' + phase.name.toUpperCase()) + ' · ' + clockText);
    $('hud-time').classList.toggle('blood-moon',bloodMoon);
    const portraitKey = c.id + JSON.stringify(Zak.Outfits.clean(game.player.look));
    if (lastPortrait !== portraitKey) { Zak.drawPortrait($('hud-portrait'),c.id,undefined,game.player.look); lastPortrait = portraitKey; }
    const statuses = [];
    if (bloodMoon) statuses.push('☾ Luna roja: x2 EXP y ◉');
    if (sky === 'rain') statuses.push(game.snowing && game.snowing() ? '❄ Nevada' : '🌧 Lluvia: los peces pican más rápido');
    if (sky === 'storm') statuses.push(game.snowing && game.snowing() ? '❄ Tormenta de nieve' : '⛈ Tormenta');
    if (sky === 'fog') statuses.push('🌫 Niebla: se ve poco');
    (Zak.UI.statusTags || []).forEach(tags => tags(statuses));
    if (p.poison) statuses.push('☠ Veneno');
    if (p.slow > 0) statuses.push('↓ Mordedura ' + Math.ceil(p.slow) + ' s');
    if (p.exhausted > 0) statuses.push('Sin aliento ' + Math.ceil(p.exhausted) + ' s');
    if (p.frozen > 0) statuses.push('❄ Congelado ' + Math.ceil(p.frozen) + ' s');
    else if (p.stunned > 0) statuses.push('✦ Aturdido ' + Math.ceil(p.stunned) + ' s');
    if (p.grabbed > 0) statuses.push('✊ Agarrado');
    if (p.bleed) statuses.push('🩸 Desangrado');
    if (p.burn) statuses.push('🔥 Quemado');
    if (p.heavySlow > 0) statuses.push('↓↓ Muy lento ' + Math.ceil(p.heavySlow) + ' s');
    if (game.darkness > 0 && biome === 'throne') statuses.push('☾ Ira del gobernante ' + Math.ceil(game.darkness) + ' s');
    if (p.buffs.gero > 0) statuses.push('✦ Fé Judía ' + Math.ceil(p.buffs.gero) + ' s');
    if (game.spirits && game.spirits.length) statuses.push('✦ Madre tierra ' + Math.ceil(Math.max(...game.spirits.map(s => s.life))) + ' s');
    if (p.buffs.paco > 0) statuses.push('♥ ' + p.buffs.pacoAnimals + ' animales encantados');
    if (p.buffs.pepe > 0) statuses.push('✦ DeboraMundos');
    if (p.buffs.mate > 0) statuses.push('☕ Mate ' + Math.ceil(p.buffs.mate) + ' s');
    if (p.buffs.yuyos > 0) statuses.push('🧉 Yuyos ' + Math.ceil(p.buffs.yuyos) + ' s');
    if (p.buffs.chori > 0) statuses.push('🌭 Fuerza +20% ' + Math.ceil(p.buffs.chori) + ' s');
    if (p.buffs.wine > 0) statuses.push('🍷 Armadura +3 ' + Math.ceil(p.buffs.wine) + ' s');
    if (p.buffs.fireproof > 0) statuses.push('💧 Sin fuego ' + Math.ceil(p.buffs.fireproof) + ' s');
    if (p.buffs.rune > 0) statuses.push('✦ Runa +15% ' + Math.ceil(p.buffs.rune) + ' s');
    if (p.buffs.mango > 0) statuses.push('🥭 Daño +15% ' + Math.ceil(p.buffs.mango) + ' s');
    if (p.buffs.coco > 0) statuses.push('🥥 Armadura +3 ' + Math.ceil(p.buffs.coco) + ' s');
    if (p.invuln > 0) statuses.push('🐠 Inmune ' + Math.ceil(p.invuln) + ' s');
    if (p.buffs.dorado > 0) statuses.push('🐠 Energía infinita ' + Math.ceil(p.buffs.dorado) + ' s');
    if (c.id === 'fede' && p.hp <= s.maxHealth * .3) statuses.push('✦ Último aliento');
    if (c.id === 'paco' && biome === 'weeds') statuses.push('↑ Campesino +15%');
    if (c.id === 'tena' && ctx.pursuers >= 3) statuses.push('↓ Miedoso −10%');
    const statusKey = statuses.join('|');
    if ($('status-effects').dataset.status !== statusKey) { $('status-effects').dataset.status = statusKey; $('status-effects').replaceChildren(...statuses.map(label => el('span','status-tag',label))); }
    placeStatuses();
    text('hud-coins','◉ ' + p.coins); text('hud-herbs',p.herbs + '/' + Zak.HERB_BAG);
    $('herb-button').disabled = p.herbs < 1;
    const chosen = game.selected(), itemLabel = chosen ? Zak.ITEMS[chosen].icon + ' ' + game.itemCount(chosen) : '—';
    text('hud-item',itemLabel); text('touch-item-count',chosen ? Zak.ITEMS[chosen].icon + game.itemCount(chosen) : '—');
    $('item-button').disabled = !chosen; $('touch-item').disabled = !chosen;
    $('item-button').title = chosen ? 'Usar ' + Zak.ITEMS[chosen].name + ' (F). G cambia de objeto' : 'La bolsa está vacía';
    const comboReady = p.comboTime > 0 && p.combo % 4 === 3;
    text('hud-combo',p.comboTime > 0 && p.combo > 1 ? '×' + p.combo + (comboReady ? ' ✦' : '') : '');
    $('hud-combo').classList.toggle('ready',comboReady);
    const boss = game.bossTarget();
    $('boss-bar').classList.toggle('hidden',!boss);
    if (boss) {
      const lives = Zak.ENEMY_TYPES[boss.type].lives, warning = bossWarning(boss);
      text('boss-name',Zak.ENEMY_TYPES[boss.type].name + (boss.type === 'zak' && game.zakFury ? ' FURIOSO' : '') + ' · Nivel ' + boss.level + (lives ? ' · Vida ' + ((boss.life || 0) + 1) + '/' + lives + (boss.type === 'golem' ? ' (' + Zak.GOLEM_LIVES[boss.life || 0].name + ')' : '') : ''));
      $('boss-fill').style.width = Math.max(0,boss.hp / boss.maxHp * 100) + '%';
      text('boss-hint',warning || fmt(boss.hp) + ' / ' + fmt(boss.maxHp));
      $('boss-bar').classList.toggle('warning',!!warning);
    }
    const story = game.story(); if (story) text('quest-chapter',story.finished ? 'CONTINUARÁ…' : 'CAP. ' + story.current.number + ' · ' + story.current.title.toUpperCase()); if (story) text('quest-current',story.finished ? Zak.STORY_END.title : story.next.title);
    const cooldown = Math.max(0,number(p.abilityCooldown));
    text('ability-label',c.ability + (c.abilityPassive ? ' · Pasiva' : cooldown > 0 ? ' · ' + Math.ceil(cooldown) + ' s' : ''));
    $('ability-button').disabled = c.abilityPassive || cooldown > 0; $('ability-button').title = c.abilityDescription;
    $('ability-cooldown').style.width = (c.abilityPassive ? 100 : Math.max(0,1 - cooldown / (c.abilityCooldown || 1)) * 100) + '%';
    if (shownWeapons().join() !== weaponsDrawn) renderWeapons();
    shownWeapons().forEach(id => {
      const slot = $('weapon-bar').querySelector('[data-weapon="' + id + '"]'), owned = p.weapons.includes(id);
      slot.disabled = !owned; slot.classList.toggle('locked',!owned); slot.classList.toggle('selected',p.weapon === id); slot.setAttribute('aria-pressed',String(p.weapon === id));
      const recharge = slot.querySelector('.weapon-recharge'); if (recharge) recharge.style.width = (p.weapon === id && p.attackCooldown > 0 ? Math.max(0,1 - p.attackCooldown / Math.max(s.attackCooldown,id === 'bow' ? .7 : 0)) * 100 : 100) + '%';
      slot.querySelector('.ammo').textContent = id === 'stone' && owned ? p.stoneAmmo ? '1' : 'caminar' : Zak.weaponBadge ? Zak.weaponBadge(game,id) : '';
    });
    $('touch-ability').disabled = c.abilityPassive || cooldown > 0;
    text('touch-ability-label',c.abilityPassive ? 'Pasiva' : cooldown > 0 ? Math.ceil(cooldown) + ' s' : c.ability);
    text('touch-herb-count',p.herbs); $('touch-herb').disabled = p.herbs < 1;
    $('touch-weapon').firstChild.textContent = weaponIcon(p.weapon); $('touch-weapon').disabled = p.weapons.length < 2;
    $('touch-run').classList.toggle('active',game.runToggle); $('touch-run').setAttribute('aria-pressed',String(game.runToggle));
    if (game.world) {
      const nearby = game.nearbyAction();
      $('touch-interact').classList.toggle('available',!!nearby);
      $('interaction-hint').classList.toggle('hidden',!nearby || !game.settings.tips);
      if (nearby) text('interaction-hint',(isTouch() ? 'Tocá E · ' : 'E · ') + nearby.label);
    }
  }
  // Qué está por hacer el jefe, en pocas palabras y con la forma de esquivarlo.
  function bossWarning(boss) {
    // Los jefes del templo sagrado traen sus avisos (temple-bosses.js).
    const temple = Zak.templeWarning && Zak.templeWarning(boss); if (temple) return temple; if (temple === '') return '';
    if (boss.rain) return '¡LLUVIA DE CUCHILLOS! RODÁ (CTRL) · ' + boss.rain.hits + ' DE 5 TE NOQUEA';
    if (boss.telegraph > 0) return boss.type === 'capo' ? '¡VA A EMBESTIR! RODÁ (CTRL)' : boss.kind === 'tail' ? '¡COLAZO! ALEJATE O RODÁ (CTRL)' : '¡VENENO! RODÁ (CTRL)';
    if (boss.yielding) return game.exitPortal ? 'PORTAL A LA ALDEA · ' + Math.ceil(game.exitPortal.time) + ' s' : 'ZAK DEJA DE PELEAR';
    if (boss.seated) return 'SE CURA EN EL TRONO: VENCÉ AL JEFE INVOCADO';
    const a = boss.act;
    if (boss.shield > 0 && !a) return 'REFUERZO: INVENCIBLE ' + Math.ceil(boss.shield) + ' s';
    if (!a) return '';
    const hints = {
      rise: boss.type === 'golem' ? 'SE REARMA CON OTRO MATERIAL…' : 'SE VUELVE A LEVANTAR…',
      lunge: '¡EMBESTIDA SANGRIENTA! RODÁ (CTRL)', swipe: '¡MANOTAZO DOBLE! ALEJATE', drain: '¡TE CHUPA LA SANGRE!',
      retreat: 'SE ALEJA PARA INVOCAR MURCIÉLAGOS',
      quake: '¡TERREMOTO! SALÍ DEL CÍRCULO', throw: '¡PIEDRAZO! RODÁ (CTRL)',
      bite: '¡MORDIDA! DESANGRA', jump: '¡SALTA! SALÍ DEL CÍRCULO ROJO', dig: '¡ESCARBA! PEGALE ANTES DE 3 s',
      slash: '¡ESPADAZOS! ALEJATE O RODÁ (CTRL)', boomerang: '¡BUMERANES! RODÁ (CTRL)', raise: 'INVOCA ESQUELETOS', major: 'INVOCA A UN JEFE',
      overload: 'SOBRECARGA: ¡PEGALE Y SALÍ DEL CÍRCULO! · ' + Math.max(1,Math.ceil(Zak.OVERLOAD_TIME - (a.time || 0))) + ' s',
      teleport: 'SE TELETRANSPORTA…', nova: '¡BOLAS DE FUEGO! RODÁ (CTRL)', heal: 'SE CURA: ¡PEGALE PARA CORTARLO!', summon: boss.type === 'archmage' ? 'INVOCA ARMADURAS' : '¡INVOCA MURCIÉLAGOS!',
      laser: boss.act && boss.act.wave !== undefined ? '¡ONDA! RODÁ (CTRL) CUANDO TE LLEGUE' : '¡LÁSER RELOJ! ESQUIVÁ LOS RAYOS',
      storm: 'TORMENTA: ESQUIVÁ LOS RAYOS · SOLO LA PIEDRA LO DAÑA', roar: 'IRA DEL GOBERNANTE', purple: '¡PARATE EN EL CÍRCULO CLARO!'
    };
    return hints[a.id] || '';
  }
  $('stats-button').addEventListener('click',() => showStats()); $('journal-button').addEventListener('click',() => showJournal()); $('pause-button').addEventListener('click',showPause);
  $('ability-button').addEventListener('click',() => game.ability());
  $('herb-button').addEventListener('click',() => { game.useHerb(); $('world').focus(); });
  $('item-button').addEventListener('click',() => { game.useSelected(); $('world').focus(); });
  $('bag-button').addEventListener('click',() => showBag());
  const isTouch = () => game.touchMode || (window.matchMedia && matchMedia('(pointer:coarse)').matches);
  const capture = (node,id) => { try { node.setPointerCapture(id); } catch (_) {} };
  function touchButton(id,action) {
    $(id).addEventListener('pointerdown',event => {
      event.preventDefault(); if (game.state !== 'playing') return;
      game.touchMode = true; game.sound.unlock(); action(event);
    });
  }
  const zone = $('joystick-zone'), base = zone.querySelector('.stick-base'), knob = zone.querySelector('.stick-knob');
  let stickPointer = null, stickOrigin = null;
  function stickMove(event) {
    const max = 52 * controlScale(), dx = event.clientX - stickOrigin.x, dy = event.clientY - stickOrigin.y, len = Math.hypot(dx,dy) || 1, clamped = Math.min(max,len);
    knob.style.transform = 'translate(' + dx / len * clamped + 'px,' + dy / len * clamped + 'px)';
    game.stick = { x: dx / len * clamped / max, y: dy / len * clamped / max };
  }
  function stickEnd() {
    stickPointer = null; game.stick = { x: 0, y: 0 }; zone.classList.remove('active');
    knob.style.transform = ''; base.style.left = ''; base.style.top = '';
  }
  zone.addEventListener('pointerdown',event => {
    event.preventDefault(); if (game.state !== 'playing' || stickPointer !== null) return;
    game.touchMode = true; game.sound.unlock(); stickPointer = event.pointerId; capture(zone,event.pointerId);
    const bounds = zone.getBoundingClientRect(); stickOrigin = { x: event.clientX, y: event.clientY };
    base.style.left = event.clientX - bounds.left + 'px'; base.style.top = event.clientY - bounds.top + 'px'; zone.classList.add('active'); stickMove(event);
  });
  zone.addEventListener('pointermove',event => { if (event.pointerId === stickPointer) { event.preventDefault(); stickMove(event); } });
  ['pointerup','pointercancel','lostpointercapture'].forEach(type => zone.addEventListener(type,event => { if (event.pointerId === stickPointer) stickEnd(); }));
  // Analógico de ataque: mantenerlo muestra hacia dónde va el ataque y soltarlo lo ejecuta.
  // Sin arrastrar apunta solo al enemigo más cercano; volver al centro antes de soltar cancela.
  const aimStick = $('touch-attack'), aimKnob = aimStick.querySelector('.aim-knob'), AIM_RANGE = 38, AIM_DEAD_ZONE = .3, AIM_HOLD_MS = 140;
  let aimPointer = null, aimOrigin = null, aimDragged = false, aimHold = null;
  const actionScale = () => CONTROL_SIZES[game.settings.controls][2];
  function aimMove(event) {
    if (game.state !== 'playing') return;
    const scale = actionScale(), max = AIM_RANGE * scale, dx = event.clientX - aimOrigin.x, dy = event.clientY - aimOrigin.y, len = Math.hypot(dx,dy) || 1, clamped = Math.min(max,len);
    aimKnob.style.transform = 'translate(' + dx / len * clamped / scale + 'px,' + dy / len * clamped / scale + 'px)';
    if (clamped / max >= AIM_DEAD_ZONE) {
      aimDragged = true; clearTimeout(aimHold); game.attackPreview = false; game.attackStick = { x: dx / len, y: dy / len }; aimStick.classList.add('aiming');
    } else {
      game.attackStick = null; aimStick.classList.remove('aiming');
    }
  }
  function aimEnd(fire) {
    clearTimeout(aimHold);
    if (fire && (!aimDragged || game.attackStick)) game.releaseAttack();
    aimPointer = null; game.attackStick = null; game.attackPreview = false;
    aimStick.classList.remove('active','aiming'); aimKnob.style.transform = '';
  }
  touchButton('touch-attack',event => {
    if (aimPointer !== null) return;
    aimPointer = event.pointerId; capture(aimStick,event.pointerId); aimOrigin = { x: event.clientX, y: event.clientY }; aimDragged = false; aimStick.classList.add('active');
    // La espera evita que el indicador parpadee en cada toque corto.
    aimHold = setTimeout(() => { if (aimPointer !== null && !aimDragged && game.state === 'playing') game.attackPreview = true; },AIM_HOLD_MS);
  });
  aimStick.addEventListener('pointermove',event => { if (event.pointerId === aimPointer) { event.preventDefault(); aimMove(event); } });
  aimStick.addEventListener('pointerup',event => { if (event.pointerId === aimPointer) { event.preventDefault(); aimEnd(true); } });
  ['pointercancel','lostpointercapture'].forEach(type => aimStick.addEventListener(type,event => { if (event.pointerId === aimPointer) aimEnd(false); }));
  touchButton('touch-roll',() => game.roll());
  touchButton('touch-ability',() => game.ability());
  touchButton('touch-interact',() => game.interact());
  touchButton('touch-herb',() => game.useHerb());
  touchButton('touch-item',() => game.useSelected());
  touchButton('touch-weapon',() => game.cycleWeapon());
  touchButton('touch-run',() => { game.runToggle = !game.runToggle; updateHud(true); });
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) || navigator.standalone === true;
  function enterFullscreen(quiet) {
    const root = document.documentElement, request = root.requestFullscreen || root.webkitRequestFullscreen;
    if (document.fullscreenElement || document.webkitFullscreenElement || standalone()) return;
    // iPhone no tiene pantalla completa para páginas: solo instalándola en la pantalla de inicio.
    if (!request) { if (!quiet) toast(/iPhone|iPod/.test(navigator.userAgent) ? 'En iPhone: tocá Compartir → «Agregar a inicio» y abrí el juego desde ese ícono para verlo en pantalla completa.' : 'Este navegador no permite pantalla completa. Probá agregar el juego a la pantalla de inicio.'); return; }
    Promise.resolve(request.call(root,{ navigationUI: 'hide' })).then(() => {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
      // En pantalla completa, Ctrl+W/T/N no cierran ni abren pestañas: Ctrl es la tecla de rodar.
      if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['KeyW','KeyT','KeyN']).catch(() => {});
    }).catch(() => { if (!quiet) toast('No se pudo activar la pantalla completa.'); });
  }
  function toggleFullscreen() {
    if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    enterFullscreen(false);
  }
  function autoFullscreen() { if (game.settings.fullscreen && isTouch()) enterFullscreen(true); }
  ['fullscreen-button','menu-fullscreen'].forEach(id => $(id).addEventListener('click',() => { toggleFullscreen(); if (game.state === 'playing') $('world').focus(); }));
  ['fullscreenchange','webkitfullscreenchange'].forEach(type => document.addEventListener(type,() => {
    game.renderer.resize(game.state === 'playing' || game.state === 'paused');
    const full = !!(document.fullscreenElement || document.webkitFullscreenElement);
    ['fullscreen-button','menu-fullscreen'].forEach(id => text(id,full ? '🗗' : '⛶'));
  }));
  function exitGame() {
    suppressPause = true; try { if (game.player) game.pause(); } finally { suppressPause = false; }
    try { window.close(); } catch (_) {}
    game.state = 'exited'; game.keys.clear(); game.mouseHeld = false;
    document.body.classList.add('exited');
    openModal('Hasta el próximo camino', 'ZAK’S THRONE',parent => {
      paragraph(parent,'La aventura queda en pausa. Podés cerrar esta pestaña.');
      if (game.player) paragraph(parent,'Si todavía no guardaste tus últimos pasos, volvé a la partida y usá Guardar desde la pausa.','hint');
      const actions = el('div','modal-actions'); actions.append(button('Volver al inicio',showMenu,'button primary')); parent.append(actions);
    },showMenu);
    modalResume = false;
  }
  $('exit-game').addEventListener('click',exitGame);
  $('skip-intro').addEventListener('click',() => { game.finishIntro(); $('world').focus(); });
  document.querySelector('.brand').addEventListener('click',event => { event.preventDefault(); if (game.state === 'characters') showMenu(); });
  // Lo que usan las ventanas nuevas (ui-extras.js).
  Zak.UI = Object.assign(Zak.UI || {}, { iconed, journalBlock, showMissions, el, button, paragraph, openModal, hideModal, closeModal, toast, updateHud, showNpc, showBag, isTouch, showPause, showJournal, confirmAction, showCharacters, showPlaying, showCloud, showMenu, autoFullscreen });
  game.onEvent = (type, detail = {}) => {
    if (type === 'tick') { document.body.classList.toggle('cutscene', !!game.cutscene && game.state === 'playing'); document.body.classList.toggle('intro', !!game.cutscene && game.cutscene.id === 'intro' && game.state === 'playing'); updateHud(); if (game.player && game.state === 'playing' && game.player.kills - lastKills >= 5) submitScore(); }
    else if (type === 'toast') { if (alertAllowed(detail.error)) toast(detail.message,detail.error); }
    else if (type === 'start') {
      hasStarted = true;
      hideModal(false); showPlaying(); updateSound();
      if (!detail.loaded && game.settings.tutorial && !game.settings.intro) showTutorial();
    } else if (type === 'introEnd') { if (game.settings.tutorial) showTutorial(); }
    else if (type === 'escape') { if (game.cutscene && game.cutscene.id === 'intro' && !visibleModal()) game.finishIntro(); else if (visibleModal()) closeModal(); else if (game.player && game.state !== 'menu' && game.state !== 'characters') showPause(); }
    else if (type === 'pause' && !suppressPause) showPause();
    else if (type === 'stats') showStats();
    else if (type === 'journal') showJournal();
    else if (type === 'shop') showShop();
    else if (type === 'smith') showSmith();
    else if (type === 'npc') showNpc(detail.npc);
    else if (type === 'bag') showBag();
    else if (type === 'progress') submitScore();
    else if (type === 'boss') { if (alertAllowed()) toast('☠ ' + detail.name + ' te vio. Mirá sus avisos y rodá a tiempo.',true); }
    else if (type === 'biome') { updateHud(true); if (alertAllowed()) toast(detail.name + (detail.safe ? ' · Zona segura' : ' · Mirá por dónde pisás')); }
    else if (type === 'knockout') {
      openModal('De vuelta en casa', 'UN TROPIEZO EN EL CAMINO',parent => {
        paragraph(parent,detail.quote || 'Un respiro, y volvemos a intentarlo.','death-quote');
        // Si un caníbal te robó algo, lo dice en vez del aviso de siempre (forest.js).
        paragraph(parent,detail.stolen || 'Volviste a la aldea. Tu experiencia, mejoras y armas siguen con vos. El pozo puede ayudarte a recuperar vida.',detail.stolen ? 'hint shop-message' : undefined);
        if (detail.execute) paragraph(parent,'Zak se quedó con toda tu guita (◉ ' + detail.lost + '), tus materiales y tus ofrendas. Las armas y las herramientas siguen con vos.','hint');
        else if (detail.lost > 0) paragraph(parent,'En el tropiezo perdiste ◉ ' + detail.lost + ' monedas.','hint');
        const actions = el('div','modal-actions'); actions.append(button('Levantarme y seguir',() => hideModal(),'button primary')); parent.append(actions);
      });
    } else if (type === 'complete') showJournal(true);
  };
  // Rebalanceo de niveles: las partidas guardadas bajan a la mitad de nivel una sola vez, con compensación.
  function migrateSlots() {
    const migrated = [];
    [1,2,3].forEach(index => {
      const slot = readSlot(index);
      if (slot.state !== 'valid' || !Zak.Game.migrateSave(slot.data)) return;
      try { validate(slot.data); localStorage.setItem(SAVE_PREFIX + index, JSON.stringify(slot.data)); migrated.push(slot.data); } catch (_) {}
    });
    // El ranking muestra el nivel nuevo aunque la partida no se vuelva a cargar.
    migrated.forEach(data => { if (data.player.runId) Zak.Ranking.submit({ player: data.player }).catch(() => {}); });
    return migrated;
  }
  function showApology(migrated) {
    openModal('Te pedimos disculpas', 'AVISO IMPORTANTE', parent => {
      paragraph(parent, 'Rebalanceamos la experiencia del juego: subir de nivel era demasiado fácil y los jefes caían en pocos golpes. Para que la aventura vuelva a ser un desafío, bajamos el nivel de tus partidas guardadas a la mitad.');
      const list = el('ul','apology-list');
      migrated.forEach(data => list.append(el('li','',saveLabel(data))));
      parent.append(list);
      paragraph(parent, 'Tus estadísticas, puntos de mejora, armas y materiales quedan intactos. Como compensación, cada partida recibió ◉ ' + Zak.REBALANCE_GIFT.toLocaleString('es-AR') + ' de guita. ¡Gracias por la paciencia!');
      const actions = el('div','modal-actions'); actions.append(button('Entendido, a seguir jugando',() => hideModal(false),'button primary')); parent.append(actions);
    });
  }
  renderWeapons(); updateSound(); updateSaveCount();
  Zak.Outfits.ready.then(() => { lastPortrait = ''; if (game.state === 'characters') renderCharacters(); });
  const migrated = migrateSlots();
  if (migrated.length) showApology(migrated);
  updateCloudStatus();
  // Al volver de un mail de Supabase (recuperar contraseña o confirmar cuenta) y, siempre, al abrir el juego.
  Zak.Cloud.consumeRedirect().then(result => {
    if (result && result.error) toast(result.error,true);
    if (result && result.type === 'recovery') showNewPassword();
    else if (result) toast('Cuenta confirmada. Tus partidas ya se sincronizan.');
    updateCloudStatus(); cloudBackground();
  });
  document.addEventListener('visibilitychange',() => { if (!document.hidden) cloudBackground(); });
  /* ---------- Celular y app de Android: segundo plano, botón «atrás» y sin conexión ---------- */
  // Android puede cerrar una app minimizada sin avisar. Al minimizar se guarda una copia de emergencia (fuera de las
  // ranuras: no pisa ningún guardado ni viaja a la nube) y, si al volver a abrir el juego sigue ahí, se ofrece seguir.
  const RESUME_KEY = 'zak.throne.resume.v1', mobile = () => isTouch() || standalone();
  const signature = data => JSON.stringify({ ...data, savedAt: 0 });
  let lastStored = '';
  function keepResume() {
    // En un mundo compartido no: su progreso se guarda en el mundo (worlds.js), nunca como partida de Solo.
    if (!mobile() || !game.player || game.shared || (game.state !== 'playing' && game.state !== 'paused')) return;
    try {
      const data = validate(game.snapshot());
      if (signature(data) === lastStored) { dropResume(); return; } // Recién guardada: no hay nada que perder.
      localStorage.setItem(RESUME_KEY, JSON.stringify({ slot: game.currentSlot || null, data }));
    } catch (_) {}
  }
  function dropResume() { try { localStorage.removeItem(RESUME_KEY); } catch (_) {} }
  function readResume() {
    try { const value = JSON.parse(localStorage.getItem(RESUME_KEY) || 'null'); if (value && value.data) { Zak.Game.migrateSave(value.data); validate(value.data); return value; } } catch (_) {}
    dropResume(); return null;
  }
  function offerResume() {
    const resume = readResume(); if (!resume) return;
    openModal('Tu partida quedó abierta','SEGUÍ DONDE ESTABAS',parent => {
      paragraph(parent,'El juego se cerró mientras jugabas con ' + saveLabel(resume.data) + '. Podés seguir desde ese momento.');
      paragraph(parent,'Esta copia no está en ninguna ranura: guardá la partida para no perderla.','hint');
      const actions = el('div','modal-actions');
      actions.append(button('Seguir donde estaba',() => {
        try { autoFullscreen(); game.restore(resume.data,[1,2,3].includes(resume.slot) ? resume.slot : null); keepRankName(); dropResume(); hideModal(false); showPlaying(); toast('Seguís donde estabas. Acordate de guardar.'); }
        catch (error) { dropResume(); toast('No se pudo recuperar la partida: ' + error.message,true); hideModal(false); }
      },'button primary'),button('Descartarla',() => confirmAction('¿Descartar la partida?','Se pierde lo que no guardaste en una ranura. Las ranuras quedan como están.',() => { dropResume(); hideModal(false); },offerResume,'Descartar')));
      parent.append(actions);
    });
  }
  document.addEventListener('visibilitychange',() => {
    const ctx = game.sound && game.sound.ctx;
    if (document.hidden) { keepResume(); if (game.shared && Zak.Worlds) Zak.Worlds.save(); if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }
    else { dropResume(); if (game.settings.sound && game.sound) game.sound.unlock(); }
  });
  // «Atrás» de Android en la app instalada: cierra la ventana abierta o pone pausa, en vez de cerrar el juego.
  // En el menú, avisa y el segundo «atrás» sale. En una pestaña común del navegador no se activa.
  let backGuard = false, leaving = false;
  const guardBack = () => { if (backGuard && !(history.state && history.state.zakBack)) history.pushState({ zakBack: true },''); };
  function enableBackGuard() { backGuard = true; guardBack(); }
  window.addEventListener('popstate',() => {
    if (!backGuard) return;
    if (visibleModal()) closeModal();
    else if (game.player && (game.state === 'playing' || game.state === 'paused')) showPause();
    else if (game.state === 'characters') showMenu();
    else if (!leaving) { leaving = true; toast('Tocá «atrás» otra vez para salir.'); setTimeout(() => { leaving = false; guardBack(); },2500); return; }
    else return;
    guardBack();
  });
  if (standalone() || document.referrer.startsWith('android-app://')) enableBackGuard();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!migrated.length) offerResume();
  Zak.UI.enableBackGuard = enableBackGuard; Zak.UI.offerResume = offerResume;
  window.addEventListener('online',cloudBackground);
  window.addEventListener('beforeunload',event => {
    if (hasStarted && game.player && game.state !== 'menu') { event.preventDefault(); event.returnValue = ''; }
  });
})();

