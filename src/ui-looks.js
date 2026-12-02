/* Ventana de apariencia: elegir un conjunto entero, o la cabeza de uno y la ropa de otro (src/outfits.js).
   Solo cambia cómo se ve el personaje: las estadísticas y la habilidad siguen siendo las suyas. */
(function () {
  'use strict';
  const Zak = window.Zak, U = Zak.UI, O = Zak.Outfits;
  const { el, button, paragraph } = U;
  const TABS = [['set', 'Conjuntos'], ['head', 'Cabeza'], ['body', 'Ropa']];
  const KINDS = [['all', 'Todas'], ['m', 'Masculinas'], ['f', 'Femeninas']];

  // Dibuja al personaje con esa apariencia, parado, con los pies cerca del borde de abajo.
  function preview(canvas, characterId, look, dir = 'down', scale = 0) {
    const c = canvas.getContext('2d'), s = scale || Math.max(1, Math.floor(Math.min(canvas.width / 22, (canvas.height - 6) / 38)));
    c.clearRect(0, 0, canvas.width, canvas.height); c.imageSmoothingEnabled = false;
    c.save(); c.translate(Math.round(canvas.width / 2), canvas.height - 4); Zak.Pixel.scale = s;
    try { Zak.drawCharacter(c, { x: 0, y: 0, characterId, dir, look }, 0, true); } finally { Zak.Pixel.scale = 1; c.restore(); }
  }
  // Elegir una parte. Si la otra era de un enterizo, pasa a ser del mismo conjunto que la elegida (o la original).
  function choose(look, tab, id) {
    if (tab === 'set') return id ? { head: id, body: id } : null;
    const current = O.clean(look) || { head: null, body: null }, other = tab === 'head' ? 'body' : 'head', next = { ...current, [tab]: id };
    if (current[other] && O.get(current[other]).whole) next[other] = id;
    return O.clean(next);
  }
  const partName = id => id ? O.get(id).name : 'Original';
  function chosen(look, tab, id) {
    const current = O.clean(look);
    if (tab === 'set') return id ? !!current && current.head === id && current.body === id : !current;
    return (current ? current[tab] : null) === id;
  }

  // options: { characterId, look, medals, onDone(look), back }
  // Los conjuntos vistosos se desbloquean con medallas de la partida (outfits.js, lockOf). Lo que ya tenías puesto
  // lo seguís pudiendo usar aunque esté bloqueado: el cambio no te saca nada.
  function showLooks(options) {
    const name = (Zak.CHARACTERS.find(c => c.id === options.characterId) || Zak.CHARACTERS[0]).name;
    let look = O.clean(options.look), tab = 'set', kind = 'all';
    const kept = look ? [look.head, look.body] : [], medals = options.medals || [];
    const open = id => !id || kept.includes(id) || O.unlocked(id, medals);
    const medalName = id => { const m = (Zak.MEDALS || []).find(x => x.id === O.lockOf(id)); return m ? m.name : 'una medalla'; };
    U.openModal('Tu apariencia', 'SOLO CAMBIA CÓMO SE VE', parent => {
      const low = window.innerHeight < 520, viewW = low ? 44 : 66, viewH = low ? 80 : 120;
      paragraph(parent, 'Elegí cómo se ve ' + name + '. Sus estadísticas y su habilidad no cambian. Podés usar un conjunto entero o mezclar la cabeza de uno con la ropa de otro.', 'looks-intro');
      const stage = el('div', 'looks-stage'), views = ['down', 'right', 'up'].map(dir => { const canvas = el('canvas', 'looks-view'); canvas.width = viewW; canvas.height = viewH; canvas.style.width = viewW + 'px'; canvas.style.height = viewH + 'px'; canvas.dataset.dir = dir; stage.append(canvas); return canvas; });
      const summary = el('p', 'looks-summary'); summary.setAttribute('aria-live', 'polite');
      const tabs = el('div', 'rank-tabs looks-tabs'), kinds = el('div', 'rank-tabs looks-kinds'), grid = el('div', 'looks-grid');
      parent.append(stage, summary, tabs, kinds, grid);
      const actions = el('div', 'modal-actions');
      actions.append(button('Listo', () => options.onDone(look), 'button primary'), button('Volver a la original', () => { look = null; update(); }));
      parent.append(actions);
      if (!O.loaded()) { grid.append(el('p', 'hint', 'Cargando los dibujos…')); O.ready.then(() => { if (document.contains(grid)) update(); }); }
      function update() {
        views.forEach(canvas => preview(canvas, options.characterId, look, canvas.dataset.dir, low ? 2 : 3));
        const current = O.clean(look);
        summary.textContent = !current ? 'Apariencia original de ' + name + '.' : current.head === current.body ? 'Conjunto: ' + partName(current.head) + (O.get(current.head).whole ? ' (enterizo)' : '') + '.' : 'Cabeza: ' + partName(current.head) + ' · Ropa: ' + partName(current.body) + '.';
        tabs.replaceChildren(...TABS.map(([id, label]) => { const b = button(label, () => { tab = id; update(); }, 'rank-tab' + (tab === id ? ' selected' : '')); b.setAttribute('aria-pressed', String(tab === id)); return b; }));
        kinds.replaceChildren(...KINDS.map(([id, label]) => { const b = button(label, () => { kind = id; update(); }, 'rank-tab' + (kind === id ? ' selected' : '')); b.setAttribute('aria-pressed', String(kind === id)); return b; }));
        if (!O.loaded()) return;
        const list = (tab === 'set' ? O.list : O.parts()).filter(o => kind === 'all' || o.kind === kind);
        grid.replaceChildren(...[null, ...list].map(outfit => {
          const id = outfit ? outfit.id : null, selected = chosen(look, tab, id);
          const free = open(id), option = button('', () => { if (!free) { summary.textContent = outfit.name + ': se desbloquea con la medalla «' + medalName(id) + '».'; return; } look = choose(look, tab, id); update(); }, 'look-option' + (selected ? ' selected' : '') + (free ? '' : ' locked'));
          option.dataset.outfit = id || 'original'; option.setAttribute('aria-pressed', String(selected)); if (!free) option.setAttribute('aria-disabled', 'true');
          const canvas = el('canvas'); canvas.width = 44; canvas.height = 80; canvas.setAttribute('aria-hidden', 'true');
          // En Cabeza y Ropa, la vista previa muestra esa parte con la otra que ya tenés.
          const sample = tab === 'set' ? (id ? { head: id, body: id } : null) : choose(look, tab, id);
          preview(canvas, options.characterId, sample, 'down', 2);
          option.append(canvas, el('span', '', outfit ? outfit.name : 'Original'));
          if (outfit && outfit.whole && tab === 'set') option.append(el('small', 'look-tag', 'Enterizo'));
          if (!free) option.append(el('small', 'look-tag look-lock', '🔒 ' + medalName(id)));
          return option;
        }));
      }
      update();
    }, options.back || null);
  }
  Zak.UI.showLooks = showLooks;
  Zak.UI.lookPreview = preview;
})();
