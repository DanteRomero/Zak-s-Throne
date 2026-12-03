/* Intro de las partidas nuevas: estás en tu pieza jugando a la compu, la pantalla se apaga, una voz desconocida
   (la de Zak) te invita a su juego, tocás «Jugar» y un portal violeta te chupa. Caés en Palihue City y Don Ramón te
   muestra cada zona de la dimensión inicial. El personaje se dibuja con su apariencia real (src/outfits.js).
   Es una escena más del motor de escenas (Z.SCENES, en bosses.js): Cada diálogo espera a que toques E, Espacio, Enter o la pantalla; Esc la saltea. */
(function () {
'use strict';
const Z = window.Zak, CPS = Z.CUTSCENE_CPS || 32, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const VOICE = '¿Querés divertirte un rato? Jugá a mi juego. Creeme: no vas a poder dejar de jugarlo.';
const THINK = '¿Un anuncio? Qué creativo… Dale, toco «Jugar».';
const LAUGH = 'Je, je, je… ¡JA, JA, JA, JA, JA!';
const SCREAM = '¡AAAAAAAAAAAH!';
const WHERE = '¿Dónde estoy?';
const ANSWER = 'En Palihue City, pa.';
const FINAL = 'Te recomiendo quedarte acá: este mundo es cruel con los débiles y no parecés muy equipado.';
const GUIDE = 'Don Ramón', GUIDE_ID = 'neighbor-0';
// El recorrido: solo la dimensión inicial (el Trono es de Zak). x, y: adónde mira la cámara; sin ellos, al medio de sus enemigos.
const TOUR = [
  { biome: 'village', x: 770, y: 930, text: 'Esta es la aldea. Acá estás a salvo: ningún bicho entra. Tenés el pozo para curarte, El Almacén, el herrero y a todos los vecinos.' },
  { biome: 'weeds', text: 'Al este, Los Yuyos: pasto alto, ratas y serpientes. Arriba de todo anida La Yarará Madre. Con esa, ni te metas.' },
  { biome: 'forest', text: 'Por el sendero de Los Yuyos se llega al Bosque profundo. Los monos te saltan encima desde los árboles, y los caníbales andan en grupo: cuantos más juntos, más fuerte pegan.' },
  { biome: 'cave', text: 'Al norte, la Cueva del Eco: chorros que te afanan la guita y perros callejeros. En el fondo, El Capo del Eco no deja pasar a nadie.' },
  { biome: 'cave2', text: 'Más abajo, la Cueva Profunda. Sin antorcha no ves nada. Murciélagos, arañas, y El Chupasangre cuidando la bajada.' },
  { biome: 'cave3', text: 'Y al fondo de todo, Las Entrañas: gusanos que salen de la tierra, vetas de diamante y El Gólem Minero.' },
  { biome: 'altar', text: 'Al oeste está el Altar del gobernante, un cementerio lleno de esqueletos con escudo y arqueros. Cerbero cuida el altar. Dicen que ahí se abre un portal… mejor ni pensarlo.' }
];
// Lo que tarda en escribirse un diálogo, más un respiro. Los diálogos esperan a que el jugador toque E o la pantalla.
const read = text => text.length / CPS + .6;
const wait = s => { s.line.wait = true; };
const heroName = game => (Z.CHARACTERS.find(c => c.id === game.player.characterId) || Z.CHARACTERS[0]).name;

// Momentos de la escena (segundos). Los pasos con `skip` son los que adelanta el jugador.
const T = Z.INTRO_SCENE = {};
const steps = [], at = (time, run, skip = false) => steps.push({ at: time, skip, run });
T.off = 2.8; T.voice = T.off + 1.3; T.ad = T.voice + read(VOICE); T.think = T.ad + .7; T.cursor = T.think + read(THINK);
T.click = T.cursor + 1; T.laugh = T.click + .4; T.portal = T.laugh + read(LAUGH); T.suck = T.portal + 1.5; T.flash = T.suck + 1.8; T.land = T.flash + .7;
T.where = T.land + 1; T.answer = T.where + read(WHERE) + .4; T.tour = T.answer + read(ANSWER);
at(T.off, function () { this.sound.play('powerdown'); });
at(T.voice, function (s) { this.say(s, '???', VOICE); s.line.voice = 'zak'; wait(s); }, true);
at(T.ad, function (s) { s.line = null; this.sound.play('blip'); });
at(T.think, function (s) { this.say(s, heroName(this), THINK); wait(s); }, true);
at(T.click, function (s) { s.line = null; this.sound.play('click'); });
// Al tocar «Jugar», la voz se ríe y recién ahí sale el portal.
at(T.laugh, function (s) { this.say(s, '???', LAUGH); Object.assign(s.line, { voice: 'zak', quiet: true }); wait(s); this.sound.play('laugh'); this.shake(1.5, 1.2); }, true);
at(T.portal, function () { this.sound.play('portal'); this.shake(2, 1.4); });
at(T.suck, function (s) { this.say(s, heroName(this), SCREAM); this.sound.play('drain'); this.shake(5, 1.6); }, true);
at(T.flash, function (s) { arrive.call(this, s); });
at(T.land, function (s) { const p = this.player; p.y = s.landY; this.shake(4, .3); this.sound.play('slam'); this.effect(p.x, p.y, 'wave', .5, { radius: 36 }); });
at(T.where, function (s) { this.say(s, heroName(this), WHERE); wait(s); s.guideWalk = true; }, true);
at(T.answer, function (s) { this.say(s, GUIDE, ANSWER); wait(s); }, true);
let next = T.tour;
TOUR.forEach(zone => { at(next, function (s) { show.call(this, s, zone); this.say(s, GUIDE, zone.text); wait(s); }, true); next += read(zone.text) + .3; });
T.final = next;
at(T.final, function (s) { back.call(this, s); this.say(s, GUIDE, FINAL); wait(s); }, true);
T.end = T.final + read(FINAL) + .4;
at(T.end, function () { this.finishIntro(); }, true);

// Del destello de la pieza a la plaza: el portal se abre arriba tuyo y caés.
function arrive(s) {
  const p = this.player;
  s.room = false; s.line = null; s.flashAt = s.t; s.flashColor = '244,236,255'; s.arriveAt = s.t;
  Object.assign(p, { x: s.landX, y: s.landY - 70, dir: 'down', moving: false });
  this.biome = 'village'; s.focus = { x: s.landX, y: s.landY - 20 }; this.renderer.initialized = false;
  this.sound.play('portal');
}
// La cámara va a una zona: la intro cambia la zona del juego para que se vea con su luz, y la devuelve al final.
function show(s, zone) {
  let x = zone.x, y = zone.y;
  if (x === undefined) {
    const spots = this.world.enemySpawns.filter(e => Z.biomeAt(e.x, e.y) === zone.biome);
    x = spots.reduce((a, e) => a + e.x, 0) / Math.max(1, spots.length); y = spots.reduce((a, e) => a + e.y, 0) / Math.max(1, spots.length);
  }
  this.biome = zone.biome; s.zone = zone.biome; s.focus = { x: Math.round(x), y: Math.round(y) }; s.hidePlayer = zone.biome !== 'village'; this.renderer.initialized = false;
}
function back(s) {
  const p = this.player; this.biome = 'village'; s.zone = null; s.hidePlayer = false; s.focus = { x: p.x + 8, y: p.y - 10 }; this.renderer.initialized = false;
}
const guide = game => game.world.npcs.find(n => n.id === GUIDE_ID);

Z.SCENES.intro = {
  steps,
  tick(s, dt) {
    const p = this.player;
    // La caída desde el portal.
    if (s.arriveAt !== undefined && s.t < T.land) { const k = clamp((s.t - s.arriveAt) / (T.land - s.arriveAt), 0, 1); p.y = s.landY - 70 * (1 - k * k); }
    // Don Ramón se acerca caminando y se queda a tu lado, mirándote.
    const n = s.guideWalk && guide(this);
    if (n) {
      const tx = p.x + 20, ty = p.y + 2, dx = tx - n.x, dy = ty - n.y, len = Math.hypot(dx, dy);
      if (len > 1) { const step = Math.min(len, 55 * dt); n.x += dx / len * step; n.y += dy / len * step; n.moving = true; n.walk = (n.walk || 0) + dt * 9; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; }
      else { n.moving = false; n.dir = 'left'; n.targetX = n.x; n.targetY = n.y; n.wait = 6; }
    }
  },
  // La pieza se dibuja encima del mundo, en la pantalla. Después, solo el portal de la llegada.
  stage(c, s, W, H, time) {
    const Px = Z.Pixel, R = (x, y, w, h, color) => Px.rect(c, Math.round(x), Math.round(y), Math.round(w), Math.round(h), color);
    if (!s.room) {
      // El portal de llegada, arriba de la plaza, se cierra cuando aterrizás.
      const k = s.arriveAt === undefined ? 0 : 1 - clamp((s.t - T.land) / .6, 0, 1);
      if (k > 0 && this.camera) { c.save(); c.translate(Math.round(s.landX - this.camera.x), Math.round(s.landY - 64 - this.camera.y)); Px.scale = k; Z.drawPortal(c, 0, 0, time * 3, '#a77bff'); Px.scale = 1; c.restore(); }
      return;
    }
    const cx = Math.round(W / 2), fy = Math.round(H * .64), dy = fy - 34, off = s.t >= T.off, portal = s.t >= T.portal;
    // Pared, zócalo y piso de madera.
    R(0, 0, W, H, '#2b2740'); for (let x = (cx % 12); x < W; x += 12) R(x, 0, 1, fy - 6, '#322d4a');
    R(0, fy - 6, W, 6, '#3d3550'); R(0, fy, W, H - fy, '#5b4331');
    for (let y = fy + 7, row = 0; y < H; y += 8, row++) { R(0, y, W, 1, '#4a3628'); for (let x = (row % 2) * 24; x < W; x += 48) R(x, y - 7, 1, 7, '#4a3628'); }
    // Ventana con la noche, y cortinas.
    const wx = cx - 160, wy = fy - 112;
    R(wx - 12, wy - 6, 9, 54, '#7a3346'); R(wx + 55, wy - 6, 9, 54, '#7a3346'); R(wx - 3, wy - 3, 58, 46, '#1b1626'); R(wx, wy, 52, 40, '#18264a');
    [[6, 6], [14, 28], [33, 8], [44, 30], [20, 14], [40, 20]].forEach(([x, y]) => R(wx + x, wy + y, 1, 1, '#e8e4ff'));
    Px.oval(c, wx + 38, wy + 11, 5, 5, '#efe6c4'); R(wx + 25, wy, 2, 40, '#1b1626'); R(wx, wy + 19, 52, 2, '#1b1626');
    // Póster de un juego en la pared.
    const px = cx - 88, py = fy - 116;
    R(px, py, 28, 36, '#e7be72'); R(px + 2, py + 2, 24, 32, '#2a1f3a'); R(px + 7, py + 12, 14, 5, '#e7be72'); R(px + 7, py + 9, 2, 3, '#e7be72'); R(px + 13, py + 8, 2, 4, '#e7be72'); R(px + 19, py + 9, 2, 3, '#e7be72');
    // Cama.
    const bx = cx + 92, by = fy - 30;
    R(bx + 92, by - 34, 7, 64, '#3b2a22'); R(bx, by, 96, 30, '#3b2a22'); R(bx + 2, by - 8, 90, 16, '#4f6aa8'); R(bx + 2, by - 8, 90, 2, '#6a86c4'); R(bx + 68, by - 15, 22, 9, '#e8e4dc');
    // Escritorio, gabinete, lámpara, teclado y mouse.
    R(cx - 58, dy, 116, 6, '#7a5634'); R(cx - 58, dy + 6, 116, 2, '#5a3e26'); R(cx - 54, dy + 8, 4, 32, '#5a3e26'); R(cx + 50, dy + 8, 4, 32, '#5a3e26');
    R(cx + 32, dy - 30, 16, 30, '#22252b'); R(cx + 34, dy - 28, 12, 1, '#353a42'); R(cx + 38, dy - 22, 2, 2, off ? (portal ? '#a77bff' : '#3a1414') : (Math.sin(time * 4) > 0 ? '#5fe08a' : '#2f7a4a'));
    R(cx - 50, dy - 4, 10, 4, '#3a3a40'); R(cx - 46, dy - 17, 2, 13, '#3a3a40'); R(cx - 52, dy - 23, 14, 7, '#d9b24a');
    R(cx - 18, dy - 3, 36, 3, '#2e3036'); R(cx + 22, dy - 3, 5, 3, '#2e3036');
    // Monitor.
    const mx = cx - 26, my = dy - 42, mw = 52, mh = 34, scx = cx, scy = my + mh / 2;
    R(mx - 3, my - 3, mw + 6, mh + 6, '#111216'); R(cx - 4, my + mh + 3, 8, 3, '#111216'); R(cx - 10, dy - 2, 20, 2, '#111216');
    if (!off) {
      // Un jueguito: cielo, pasto, un heroíto que corre y un bicho.
      R(mx, my, mw, mh, '#5a8fd8'); R(mx, my, mw, 8, '#4a7cc8'); R(mx + 8, my + 6, 10, 3, '#e8f0ff'); R(mx + 30, my + 10, 8, 2, '#e8f0ff');
      R(mx, my + mh - 8, mw, 8, '#4e8a3e'); R(mx, my + mh - 8, mw, 1, '#7ab85a');
      const hx = mx + 4 + ((time * 18) % (mw - 14)); R(hx, my + mh - 14, 3, 6, '#e7be72'); R(hx, my + mh - 15, 3, 2, '#5a3a2a');
      R(mx + mw - 12 - Math.round(Math.sin(time * 3) * 3), my + mh - 12, 6, 4, '#c0303a'); Px.text(c, '3200', mx + mw - 3, my + 7, '#ffffff', 5, 'right');
    } else {
      R(mx, my, mw, mh, '#050508');
      // Se apaga como un tubo viejo: queda una raya blanca que se achica.
      const k = (s.t - T.off) / .35; if (k < 1) R(mx + mw / 2 * k, scy, mw * (1 - k), 1, '#ffffff');
      if ((s.t >= T.voice && s.t < T.ad) || (s.t >= T.laugh && !portal)) for (let i = 0; i < 9; i++) { const h = 2 + Math.round(Math.abs(Math.sin(time * 13 + i * 1.3)) * 9); R(mx + 8 + i * 4, scy - h / 2, 2, h, '#a77bff'); }
      if (s.t >= T.ad && s.t < T.laugh) {
        Px.text(c, '¿JUGAMOS?', scx, my + 9, '#e6d6ff', 5, 'center');
        const pressed = s.t >= T.click, by = scy - 3 + (pressed ? 1 : 0), face = pressed ? '#7a52c8' : '#a77bff';
        // Px.text centra en vertical: el texto va a la mitad del botón, con la sombra del mismo violeta.
        R(scx - 16, by, 32, 12, face); R(scx - 16, by + 11, 32, 1, '#4b2f86'); Px.text(c, 'JUGAR', scx, by + 6, '#120f18', 6, 'center', face);
        // El cursor va hasta el botón.
        const m = clamp((s.t - T.cursor) / (T.click - T.cursor), 0, 1), e = 1 - (1 - m) * (1 - m), ux = Math.round(mx + mw - 6 + (scx + 4 - (mx + mw - 6)) * e), uy = Math.round(my + mh - 5 + (scy + 3 - (my + mh - 5)) * e);
        R(ux, uy, 1, 5, '#ffffff'); R(ux + 1, uy + 1, 1, 3, '#ffffff'); R(ux + 2, uy + 2, 1, 1, '#ffffff');
      }
      if (portal) R(mx, my, mw, mh, '#2a1450');
    }
    // Luz: la de la pantalla y la lámpara; apagada, la pieza queda a oscuras.
    if (!off) { Px.glow(c, scx, scy, 80, '#9cc4ff', .28); Px.glow(c, cx - 45, dy - 18, 30, '#ffd98a', .35); }
    else { c.fillStyle = 'rgba(6,5,16,.5)'; c.fillRect(0, 0, W, H); if (s.t >= T.voice && !portal) Px.glow(c, scx, scy, 50, '#a77bff', .16 + Math.abs(Math.sin(time * 6)) * .1); }
    // El personaje: sentado de espaldas frente a la compu; con el portal, sale volando hacia la pantalla.
    const p = this.player, hero = { ...p, x: 0, y: 0, dir: 'up', moving: false, attackAnim: 0, roll: 0, gather: null, hitFlash: 0, hurt: 0 };
    const sucked = clamp((s.t - T.suck) / (T.flash - T.suck - .2), 0, 1);
    const chair = () => { R(cx - 9, fy - 2, 18, 14, '#7a2e38'); R(cx - 9, fy - 2, 18, 2, '#9a4048'); R(cx - 11, fy + 12, 22, 3, '#5a2028'); R(cx - 1, fy + 15, 2, 5, '#2a2a30'); R(cx - 8, fy + 20, 16, 2, '#2a2a30'); R(cx - 9, fy + 22, 2, 2, '#18181c'); R(cx + 7, fy + 22, 2, 2, '#18181c'); };
    const drawHero = (x, y, scale, turn) => { c.save(); c.translate(Math.round(x), Math.round(y)); if (turn) { c.translate(0, -12); c.rotate(turn); c.translate(0, 12); } c.scale(scale, scale); Z.drawCharacter(c, hero, time, true); c.restore(); };
    if (portal) {
      // El portal sale de la pantalla y se agranda; todo se tiñe de violeta y se lo va chupando.
      const grow = clamp((s.t - T.portal) / 1.3, 0, 1);
      c.fillStyle = 'rgba(120,60,210,' + (.12 + grow * .18) + ')'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 14; i++) { const a = i * 2.4 + time, d = (1 - ((time * .9 + i * .07) % 1)) * 120; R(scx + Math.cos(a) * d, scy + Math.sin(a) * d * .6, 2, 2, i % 2 ? '#e6d6ff' : '#a77bff'); }
      Px.glow(c, scx, scy, 70 + grow * 50, '#a77bff', .35);
      c.save(); c.translate(scx, scy + 14); Px.scale = .4 + grow * 1.6; Z.drawPortal(c, 0, 0, time * 4, '#a77bff'); Px.scale = 1; c.restore();
    }
    if (sucked <= 0) { drawHero(cx, fy + 16 + (!off && Math.sin(time * 9) > .7 ? 1 : 0), 1, 0); chair(); }
    else { chair(); const e = sucked * sucked; drawHero(cx + (scx - cx) * e, fy + 16 + (scy + 10 - fy - 16) * e, 1 - e * .85, Math.floor(sucked * 14) * Math.PI / 2); }
    // Justo antes de llegar, la pantalla se va a blanco.
    const white = (s.t - (T.flash - .45)) / .45; if (white > 0) { c.fillStyle = 'rgba(244,236,255,' + Math.min(1, white) + ')'; c.fillRect(0, 0, W, H); }
  }
};

Object.assign(Z.Game.prototype, {
  // Empieza la intro: la partida ya está creada, en la plaza.
  startIntro() {
    const p = this.player; if (!p) return;
    this.biome = 'village'; this.startCutscene('intro', { room: true, landX: p.x, landY: p.y });
  },
  // Termina (o saltea) la intro: el jugador queda en la plaza, con la zona y la cámara de siempre.
  finishIntro() {
    const s = this.cutscene; if (!s || s.id !== 'intro') return;
    const p = this.player; Object.assign(p, { x: s.landX, y: s.landY, dir: 'down', moving: false });
    const n = guide(this); if (n) { n.moving = false; n.targetX = n.x; n.targetY = n.y; }
    this.biome = 'village'; this.renderer.initialized = false; this.endCutscene(); this.emit('introEnd');
  }
});
})();
