/* Apariencia de los personajes: conjuntos de ropa que cambian solo cómo se ve el personaje, nunca sus estadísticas.
   Los dibujos salen de tools/outfits-sheet.png (ver tools/build_outfits.py) y viven en src/outfits-art.js.
   Una apariencia es { head, body }: el conjunto del que sale la cabeza y el de la ropa. null en los dos es la
   apariencia original del personaje. Los conjuntos «enterizos» no se separan: cabeza y ropa son del mismo. */
(function () {
'use strict';
const Z = window.Zak = window.Zak || {};
const ART = Z.OUTFIT_ART;
// [id, nombre, celda de la hoja (fila y columna), m = ropa masculina / f = femenina, enterizo]
const LIST = [
  ['aventurero', 'Abrigo de aventurero', '00', 'm'], ['explorador', 'Explorador del bosque', '01', 'm'],
  ['caballero', 'Caballero de plata', '02', 'm'], ['asesino', 'Asesino de la bufanda', '03', 'm', true],
  ['hechicero', 'Hechicero encapuchado', '04', 'm', true], ['detective', 'Gabardina', '05', 'm'],
  ['templario', 'Templario', '06', 'm'], ['abismo', 'Armadura del abismo', '07', 'm'],
  ['campera', 'Campera azul', '10', 'm'], ['buzo', 'Buzo rojo', '11', 'm'],
  ['mago', 'Mago azul', '12', 'm'], ['peste', 'Médico de la peste', '13', 'm'],
  ['espectro', 'Espectro', '14', 'm', true], ['barbaro', 'Bárbaro de las pieles', '15', 'm'],
  ['paladin', 'Paladín dorado', '16', 'm'], ['druida', 'Druida', '17', 'm'],
  ['tiradores', 'Camisa y tiradores', '20', 'm'], ['traje', 'Traje violeta', '21', 'm'],
  ['brujo', 'Brujo del sombrero', '22', 'm'], ['ninja', 'Ninja', '23', 'm'],
  ['ronin', 'Ronin', '24', 'm'], ['encapuchado', 'Encapuchado blanco', '25', 'm', true],
  ['carmesi', 'Armadura carmesí', '26', 'm'], ['sacerdote', 'Sacerdote', '27', 'm', true],
  ['caperuza', 'Caperuza roja', '30', 'f'], ['exploradora', 'Exploradora del bosque', '31', 'f'],
  ['caballera', 'Caballera de plata', '32', 'f'], ['asesina', 'Asesina de la bufanda', '33', 'f', true],
  ['bruja', 'Bruja violeta', '34', 'f'], ['cazadora', 'Cazadora de cuero', '35', 'f'],
  ['sacerdotisa', 'Sacerdotisa', '36', 'f', true], ['abismal', 'Armadura del abismo', '37', 'f'],
  ['saco', 'Saco oscuro', '40', 'f'], ['rebelde', 'Rebelde pelirroja', '41', 'f'],
  ['maga', 'Maga azul', '42', 'f'], ['medica', 'Médica de la peste', '43', 'f'],
  ['espectra', 'Espectro', '44', 'f', true], ['salvaje', 'Cazadora de las pieles', '45', 'f'],
  ['paladina', 'Paladina dorada', '46', 'f'], ['driade', 'Dríade', '47', 'f'],
  ['colegiala', 'Uniforme escolar', '50', 'f'], ['gotica', 'Vestido negro', '51', 'f'],
  ['hechicera', 'Hechicera violeta', '52', 'f'], ['kunoichi', 'Kunoichi', '53', 'f'],
  ['miko', 'Sacerdotisa del santuario', '54', 'f', true], ['doncella', 'Doncella de hielo', '55', 'f'],
  ['carmesina', 'Armadura carmesí', '56', 'f'], ['angel', 'Ángel', '57', 'f', true]
];
const OUTFITS = LIST.map(([id, name, cell, kind, whole]) => ({ id, name, cell, kind, whole: !!whole }));
const BY_ID = Object.fromEntries(OUTFITS.map(o => [o.id, o]));
const VIEWS = { front: 'front', side: 'side', back: 'back' };

let atlas = null, white = null;
function silhouette(img) {
  const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height;
  const c = canvas.getContext('2d'); c.drawImage(img, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#ffffff'; c.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}
// El atlas va como data: URL, así se puede leer y dibujar aunque el juego se abra desde los archivos.
const ready = new Promise(resolve => {
  if (!ART || typeof Image === 'undefined') { resolve(false); return; }
  const img = new Image();
  img.onload = () => { atlas = img; try { white = silhouette(img); } catch (_) { white = null; } resolve(true); };
  img.onerror = () => resolve(false);
  img.src = ART.atlas;
});

// Deja una apariencia válida: ids conocidos y, si alguna parte es de un enterizo, el conjunto entero. null = original.
function clean(look) {
  if (!look || typeof look !== 'object') return null;
  let head = BY_ID[look.head] ? look.head : null, body = BY_ID[look.body] ? look.body : null;
  if (head && BY_ID[head].whole) body = head;
  else if (body && BY_ID[body].whole) head = body;
  return head || body ? { head, body } : null;
}

// Dibuja una vista con los pies en (0, 0). part: 'all', 'head' (lo que está arriba del mentón) o 'body'.
// Devuelve false si los dibujos todavía no cargaron.
function piece(c, id, view, part, dx = 0) {
  const outfit = BY_ID[id]; if (!outfit || !atlas) return false;
  if (Z.Pixel && Z.Pixel.mode === 'outline') return true; // los dibujos ya traen su contorno
  const source = Z.Pixel && Z.Pixel.mode === 'flash' && white ? white : atlas, S = (Z.Pixel && Z.Pixel.scale) || 1;
  const [x, y, w, h, ax] = ART.pieces[outfit.cell][VIEWS[view] || 'front'], neck = ART.neck;
  const top = part === 'body' ? h - neck : 0, rows = part === 'head' ? h - neck : part === 'body' ? neck : h;
  if (rows <= 0) return true;
  const left = Math.round((dx - ax) * S), up = Math.round((top - h) * S);
  c.imageSmoothingEnabled = false;
  c.drawImage(source, x, y + top, w, rows, left, up, Math.round(w * S), Math.round(rows * S));
  return true;
}
// La cabeza de un conjunto sobre la ropa de otro: se alinea el mentón con el cuello de la ropa.
function headOffset(headId, bodyId, view) {
  const v = VIEWS[view] || 'front', head = ART.pieces[BY_ID[headId].cell][v], body = ART.pieces[BY_ID[bodyId].cell][v];
  return (body[5] - body[4]) - (head[5] - head[4]);
}
function draw(c, look, view) {
  look = clean(look); if (!look || !atlas) return false;
  const { head, body } = look;
  if (head === body) return piece(c, head, view, 'all');
  if (body) piece(c, body, view, 'body');
  if (head) piece(c, head, view, 'head', body ? headOffset(head, body, view) : 0);
  return true;
}

Z.Outfits = {
  list: OUTFITS, get: id => BY_ID[id] || null, clean, draw, piece, ready,
  loaded: () => !!atlas,
  // ¿Esta apariencia se dibuja con los conjuntos? (Necesita los dibujos cargados y algo elegido.)
  active: look => !!atlas && !!clean(look),
  // Las partes sueltas que se pueden combinar: los enterizos solo van como conjunto.
  parts: () => OUTFITS.filter(o => !o.whole),
  NECK: ART ? ART.neck : 0
};
})();
