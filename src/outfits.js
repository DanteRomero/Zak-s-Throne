/* Apariencia de los personajes: conjuntos de ropa que cambian solo cómo se ve el personaje, nunca sus estadísticas.
   Cada conjunto es una cabeza (pelo y lo que lleva puesto) y una ropa (colores y capas), dibujadas píxel por píxel
   con el mismo cuerpo animado de los personajes (src/render.js, characterBody). Están inspirados en la hoja
   tools/outfits-sheet.png, que queda como referencia de los colores.
   Una apariencia es { head, body }: el conjunto del que sale la cabeza y el de la ropa; null es la parte original del
   personaje. Los enterizos no se separan: cabeza y ropa son del mismo conjunto. */
(function () {
'use strict';
const Z = window.Zak = window.Zak || {};

// Aclara (k > 0) u oscurece (k < 0) un color #rrggbb.
function tone(hex, k) {
  const n = parseInt(hex.slice(1), 16), parts = [n >> 16, (n >> 8) & 255, n & 255];
  return '#' + parts.map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0')).join('');
}
const SKIN = '#d9a476', SKIN_SHADE = '#b47c55';

// Pelo: short, messy, spiky, bob, long, ponytail o none. gear: lo que lleva en la cabeza (ver headGear en render.js).
// Ropa: shirt (torso), pants, boot, sleeve y glove ('skin' = la piel), y layers: capas encima (ver dress* en render.js).
const SETS = [
  // ----- Ropa masculina -----
  { id: 'aventurero', name: 'Abrigo de aventurero', kind: 'm',
    head: { hair: '#4a3226', style: 'messy' },
    body: { shirt: '#e4dccb', pants: '#2b2f3f', boot: '#6a4630', sleeve: '#3f4a6b', layers: [{ type: 'coat', color: '#3f4a6b', trim: '#c99a4a', long: true }, { type: 'collar', color: '#d9b26a' }, { type: 'hooddown', color: '#3f4a6b' }] } },
  { id: 'explorador', name: 'Explorador del bosque', kind: 'm',
    head: { hair: '#4a3226', style: 'messy' },
    body: { shirt: '#4e6a3e', pants: '#3a3226', boot: '#6a4630', layers: [{ type: 'cape', color: '#4a6438', lining: '#34482a' }, { type: 'collar', color: '#c7a35a' }, { type: 'belt', color: '#5a3a24', buckle: '#c9a24a' }] } },
  { id: 'caballero', name: 'Caballero de plata', kind: 'm',
    head: { style: 'none', gear: [{ type: 'helmet', metal: '#c9ced6', visor: 'slit', horns: 'side', hornColor: '#e8ecf0' }] },
    body: { shirt: '#c9ced6', pants: '#3b4a86', boot: '#c9ced6', sleeve: '#aeb6c2', glove: '#c9ced6', layers: [{ type: 'armor', metal: '#c9ced6' }, { type: 'belt', color: '#3b4a86', buckle: '#e8ecf0' }] } },
  { id: 'asesino', name: 'Asesino de la bufanda', kind: 'm',
    head: { hair: '#2e2a36', style: 'short', gear: [{ type: 'hood', color: '#3b3340' }, { type: 'mask', color: '#a8323a' }] },
    body: { shirt: '#2f2a33', pants: '#2a2630', boot: '#4a3430', glove: '#2a2228', layers: [{ type: 'scarf', color: '#a8323a' }, { type: 'belt', color: '#5a3a2a', buckle: '#8a8f96' }] } },
  { id: 'hechicero', name: 'Hechicero encapuchado', kind: 'm', whole: true,
    head: { style: 'none', face: 'shadow', glow: '#f2d16b', gear: [{ type: 'hood', color: '#5a2f96', rim: '#d9b24a' }] },
    body: { shirt: '#4a2a7a', pants: '#4a2a7a', boot: '#3a2a36', sleeve: '#5a2f96', layers: [{ type: 'robe', color: '#4a2a7a', trim: '#d9b24a', center: true }] } },
  { id: 'detective', name: 'Gabardina', kind: 'm',
    head: { hair: '#4a3226', style: 'short' },
    body: { shirt: '#3a3036', pants: '#2e2c38', boot: '#5a3a2a', sleeve: '#6b4b35', layers: [{ type: 'coat', color: '#6b4b35', trim: '#4a3426', long: true }, { type: 'collar', color: '#e6e0d6' }, { type: 'belt', color: '#4a3426', buckle: '#c9a24a' }] } },
  { id: 'templario', name: 'Templario', kind: 'm',
    head: { style: 'none', gear: [{ type: 'helmet', metal: '#d6d9de', visor: 't' }] },
    body: { shirt: '#b8bec8', pants: '#3a3a46', boot: '#7a2e36', sleeve: '#b8bec8', glove: '#9aa2ae', layers: [{ type: 'tabard', color: '#f0efe9', cross: '#b8323a' }, { type: 'armor', metal: '#b8bec8', pads: true }] } },
  { id: 'abismo', name: 'Armadura del abismo', kind: 'm',
    head: { style: 'none', gear: [{ type: 'helmet', metal: '#3a2a4e', visor: 'glow', glow: '#c07aff', horns: 'up', hornColor: '#6a4a96' }] },
    body: { shirt: '#34264a', pants: '#2a2038', boot: '#3a2a4e', sleeve: '#2e2240', glove: '#3a2a4e', layers: [{ type: 'armor', metal: '#3a2a4e', glow: '#b67aff' }] } },
  { id: 'campera', name: 'Campera azul', kind: 'm',
    head: { hair: '#2e2a36', style: 'short' },
    body: { shirt: '#a9b9d4', pants: '#2a2c40', boot: '#4a4660', sleeve: '#363c5e', layers: [{ type: 'coat', color: '#363c5e', trim: '#2a2e48' }, { type: 'hooddown', color: '#363c5e' }] } },
  { id: 'buzo', name: 'Buzo rojo', kind: 'm',
    head: { hair: '#5a3a2a', style: 'short' },
    body: { shirt: '#e4e2dc', pants: '#2e2c38', boot: '#2a2430', sleeve: '#9a3038', layers: [{ type: 'coat', color: '#9a3038', trim: '#e4e2dc' }, { type: 'hooddown', color: '#9a3038' }] } },
  { id: 'mago', name: 'Mago azul', kind: 'm',
    head: { hair: '#c9ccd6', style: 'short', gear: [{ type: 'cone', color: '#2f45b0', band: '#d9b24a', star: '#f2d16b' }] },
    body: { shirt: '#2a3a8a', pants: '#283a96', boot: '#2a3a96', sleeve: '#2f45b0', layers: [{ type: 'robe', color: '#283a96', trim: '#d9b24a', center: true, runes: '#f2d16b' }] } },
  { id: 'peste', name: 'Médico de la peste', kind: 'm',
    head: { style: 'none', gear: [{ type: 'plague', mask: '#e8e4dc', hat: '#2e2830' }] },
    body: { shirt: '#3a3040', pants: '#2e2830', boot: '#2a2228', glove: '#2a2228', layers: [{ type: 'coat', color: '#3a3040', trim: '#2a2230', long: true }, { type: 'belt', color: '#5a4a3a', buckle: '#8a8f96' }] } },
  { id: 'espectro', name: 'Espectro', kind: 'm', whole: true,
    head: { style: 'none', face: 'none', gear: [{ type: 'skull', bone: '#ecebe6', hood: '#2a2632' }] },
    body: { shirt: '#2a2632', pants: '#2a2632', boot: '#2a2632', sleeve: '#2a2632', glove: '#ecebe6', layers: [{ type: 'robe', color: '#2a2632', trim: '#3c3646' }, { type: 'smoke', color: '#e8e8ee' }] } },
  { id: 'barbaro', name: 'Bárbaro de las pieles', kind: 'm',
    head: { hair: '#e6e6ea', style: 'spiky' },
    body: { shirt: '#5a3a2e', pants: '#4a3228', boot: '#6a4a3a', sleeve: 'skin', layers: [{ type: 'collar', color: '#ecebe6' }, { type: 'belt', color: '#3a2620', buckle: '#c9a24a' }, { type: 'sash', color: '#3a2620' }] } },
  { id: 'paladin', name: 'Paladín dorado', kind: 'm',
    head: { hair: '#e8c26a', style: 'short', gear: [{ type: 'helmet', metal: '#e2b54a', visor: 'open', crest: '#2a3a8a' }] },
    body: { shirt: '#2a3a8a', pants: '#26306e', boot: '#e2b54a', sleeve: '#2a3a8a', glove: '#e2b54a', layers: [{ type: 'cape', color: '#2a3a8a', lining: '#1e2a6a' }, { type: 'armor', metal: '#e2b54a' }] } },
  { id: 'druida', name: 'Druida', kind: 'm',
    head: { hair: '#6a4232', style: 'messy', gear: [{ type: 'leaves', color: '#7aa04a' }] },
    body: { shirt: '#4e6a3a', pants: '#3a3a46', boot: '#6a3a2e', layers: [{ type: 'cape', color: '#5a7e36', lining: '#3e5a26' }, { type: 'leaves', color: '#8ab05a' }, { type: 'belt', color: '#5a3a24', buckle: '#8ab05a' }] } },
  { id: 'tiradores', name: 'Camisa y tiradores', kind: 'm',
    head: { hair: '#2e2a36', style: 'short' },
    body: { shirt: '#ecece8', pants: '#262430', boot: '#3a2a2a', layers: [{ type: 'suspenders', color: '#2a2430' }, { type: 'tie', color: '#c0703a' }] } },
  { id: 'traje', name: 'Traje violeta', kind: 'm',
    head: { hair: '#5a3a2a', style: 'short' },
    body: { shirt: '#4e4470', pants: '#2e2c3c', boot: '#2a2020', layers: [{ type: 'lapels', color: '#f0f0ea', tie: '#b8323a' }] } },
  { id: 'brujo', name: 'Brujo del sombrero', kind: 'm',
    head: { hair: '#2e2a36', style: 'short', gear: [{ type: 'witch', color: '#3e3466', band: '#7a6aa8' }] },
    body: { shirt: '#3e3466', pants: '#2e2638', boot: '#3a3048', sleeve: '#4a3e7a', layers: [{ type: 'coat', color: '#4a3e7a', trim: '#2a2244', long: true }, { type: 'belt', color: '#2a2244', buckle: '#b8a0e0' }] } },
  { id: 'ninja', name: 'Ninja', kind: 'm',
    head: { style: 'none', gear: [{ type: 'ninja', color: '#33313c' }] },
    body: { shirt: '#33313c', pants: '#2e2c38', boot: '#2a2830', glove: '#2a2830', layers: [{ type: 'sash', color: '#5a5466' }, { type: 'belt', color: '#5a5466', buckle: '#5a5466' }] } },
  { id: 'ronin', name: 'Ronin', kind: 'm',
    head: { hair: '#2e2a36', style: 'short', gear: [{ type: 'straw', color: '#d6b48a' }] },
    body: { shirt: '#4a4070', pants: '#3a3450', boot: '#2e2a36', layers: [{ type: 'sash', color: '#2e2a3c' }, { type: 'belt', color: '#2a2430', buckle: '#2a2430' }, { type: 'dress', color: '#3a3450', trim: '#2e2a3c' }] } },
  { id: 'encapuchado', name: 'Encapuchado blanco', kind: 'm',
    head: { hair: '#c9ccd6', style: 'short', gear: [{ type: 'hood', color: '#e8e8ec', rim: '#3a5aa8' }, { type: 'mask', color: '#3a5aa8' }] },
    body: { shirt: '#e8e8ec', pants: '#2a2c48', boot: '#2a2c48', sleeve: '#e8e8ec', glove: '#2a2c48', layers: [{ type: 'coat', color: '#e8e8ec', trim: '#3a5aa8', long: true }, { type: 'belt', color: '#3a5aa8', buckle: '#e8e8ec' }] } },
  { id: 'carmesi', name: 'Armadura carmesí', kind: 'm',
    head: { style: 'none', gear: [{ type: 'helmet', metal: '#2a2228', visor: 'glow', glow: '#ff5a4a', horns: 'up', hornColor: '#9a1e2a' }] },
    body: { shirt: '#2a2228', pants: '#221c22', boot: '#5a121e', sleeve: '#2a2228', glove: '#2a2228', layers: [{ type: 'cape', color: '#8a1e28', lining: '#5a121a' }, { type: 'armor', metal: '#2a2228', glow: '#c0303a' }] } },
  { id: 'sacerdote', name: 'Sacerdote', kind: 'm',
    head: { hair: '#5a3a2a', style: 'short', gear: [{ type: 'circlet', color: '#d9b24a', gem: '#e05a4a' }] },
    body: { shirt: '#efeee8', pants: '#efeee8', boot: '#d9c8a0', sleeve: '#efeee8', layers: [{ type: 'robe', color: '#efeee8', trim: '#d9b24a', center: true }, { type: 'cape', color: '#e4e1d6', lining: '#d9b24a' }] } },
  // ----- Ropa femenina -----
  { id: 'caperuza', name: 'Caperuza roja', kind: 'f',
    head: { hair: '#6a4030', style: 'bob' },
    body: { shirt: '#ecebe6', pants: '#2a1e26', boot: '#3a2a2e', sleeve: '#ecebe6', layers: [{ type: 'cape', color: '#b02a3a', lining: '#7a1a28' }, { type: 'hooddown', color: '#b02a3a' }, { type: 'dress', color: '#2a2436', trim: '#2a2436' }] } },
  { id: 'exploradora', name: 'Exploradora del bosque', kind: 'f',
    head: { hair: '#6a4030', style: 'bob' },
    body: { shirt: '#3e5a3a', pants: 'skin', boot: '#3a4a2e', layers: [{ type: 'dress', color: '#3e5a3a', trim: '#d9c08a' }, { type: 'belt', color: '#5a3a24', buckle: '#d9c08a' }, { type: 'collar', color: '#d9c08a' }] } },
  { id: 'caballera', name: 'Caballera de plata', kind: 'f',
    head: { hair: '#d6d6de', style: 'long', gear: [{ type: 'circlet', color: '#9aa6c8', gem: '#6a8ad8' }] },
    body: { shirt: '#c9ced6', pants: '#e8ecf4', boot: '#c9ced6', sleeve: '#aeb6c2', glove: '#c9ced6', layers: [{ type: 'dress', color: '#e8ecf4', trim: '#3b4a86' }, { type: 'armor', metal: '#c9ced6' }] } },
  { id: 'asesina', name: 'Asesina de la bufanda', kind: 'f',
    head: { hair: '#2e2a36', style: 'bob', gear: [{ type: 'hood', color: '#3b3340' }, { type: 'mask', color: '#a8323a' }] },
    body: { shirt: '#2a2630', pants: '#2a2630', boot: '#3a2a30', glove: '#2a2228', layers: [{ type: 'scarf', color: '#a8323a' }, { type: 'dress', color: '#2a2630', trim: '#3b3340' }, { type: 'belt', color: '#5a3a2a', buckle: '#8a8f96' }] } },
  { id: 'bruja', name: 'Bruja violeta', kind: 'f',
    head: { hair: '#a8324a', style: 'long', gear: [{ type: 'witch', color: '#6a34b8', band: '#d9b24a' }] },
    body: { shirt: '#6a34b8', pants: '#6a34b8', boot: '#e8e0f0', layers: [{ type: 'robe', color: '#6a34b8', trim: '#d9b24a' }] } },
  { id: 'cazadora', name: 'Cazadora de cuero', kind: 'f',
    head: { hair: '#6a4232', style: 'bob' },
    body: { shirt: '#5a3a2e', pants: '#3a2420', boot: '#4a2e26', layers: [{ type: 'dress', color: '#4a2e26', trim: '#3a2420' }, { type: 'belt', color: '#2a1e1a', buckle: '#c9a24a' }, { type: 'sash', color: '#3a2420' }] } },
  { id: 'sacerdotisa', name: 'Sacerdotisa', kind: 'f',
    head: { hair: '#6a4232', style: 'long' },
    body: { shirt: '#f0efea', pants: '#f0efea', boot: '#4a1e2a', sleeve: '#f0efea', layers: [{ type: 'robe', color: '#f0efea', trim: '#b8323a' }, { type: 'tabard', color: '#f0efea', cross: '#b8323a' }] } },
  { id: 'abismal', name: 'Armadura del abismo', kind: 'f',
    head: { style: 'none', gear: [{ type: 'helmet', metal: '#3a2a4e', visor: 'glow', glow: '#c07aff', horns: 'up', hornColor: '#6a4a96' }] },
    body: { shirt: '#34264a', pants: '#2a2038', boot: '#3a2a4e', sleeve: '#2e2240', glove: '#3a2a4e', layers: [{ type: 'dress', color: '#2a1e36', trim: '#8a62c8' }, { type: 'armor', metal: '#3a2a4e', glow: '#b67aff' }] } },
  { id: 'saco', name: 'Saco oscuro', kind: 'f',
    head: { hair: '#3a2a30', style: 'bob' },
    body: { shirt: '#2e2c3e', pants: '#2e2a36', boot: '#2a2228', sleeve: '#4a4456', layers: [{ type: 'coat', color: '#4a4456', trim: '#2e2c3e', long: true }, { type: 'tie', color: '#1e1c26' }] } },
  { id: 'rebelde', name: 'Rebelde pelirroja', kind: 'f',
    head: { hair: '#a8324a', style: 'ponytail' },
    body: { shirt: '#2a2430', pants: '#3a3440', boot: '#b8323a', sleeve: '#2a2430', layers: [{ type: 'coat', color: '#2a2430', trim: '#b8323a' }, { type: 'dress', color: '#2a2430', trim: '#b8323a' }] } },
  { id: 'maga', name: 'Maga azul', kind: 'f',
    head: { hair: '#ecc874', style: 'long', gear: [{ type: 'cone', color: '#2f45b0', band: '#e8e4d0', star: '#f2d16b' }] },
    body: { shirt: '#2a3a8a', pants: '#2f45b0', boot: '#3a4a96', sleeve: '#2f45b0', layers: [{ type: 'robe', color: '#2f45b0', trim: '#e8e4d0', center: true, runes: '#f2d16b' }] } },
  { id: 'medica', name: 'Médica de la peste', kind: 'f',
    head: { style: 'none', gear: [{ type: 'plague', mask: '#e8e4dc', hat: '#2e2830' }] },
    body: { shirt: '#3a3040', pants: '#2e2830', boot: '#2a2228', glove: '#2a2228', layers: [{ type: 'coat', color: '#3a3040', trim: '#2a2230', long: true }, { type: 'dress', color: '#2e2830', trim: '#3a3040' }] } },
  { id: 'espectra', name: 'Espectro', kind: 'f', whole: true,
    head: { style: 'none', face: 'none', gear: [{ type: 'skull', bone: '#2a2632', hood: '#e0dee6', eyes: '#e8e8ee' }] },
    body: { shirt: '#2a2632', pants: '#2a2632', boot: '#2a2632', sleeve: '#e0dee6', glove: '#e0dee6', layers: [{ type: 'robe', color: '#2a2632', trim: '#e0dee6' }, { type: 'smoke', color: '#f4f4f8' }] } },
  { id: 'salvaje', name: 'Cazadora de las pieles', kind: 'f',
    head: { hair: '#e6e6ea', style: 'long' },
    body: { shirt: '#4a2e26', pants: '#2a1e1e', boot: '#5a3a30', sleeve: 'skin', layers: [{ type: 'collar', color: '#ecebe6' }, { type: 'dress', color: '#4a2e26', trim: '#ecebe6' }, { type: 'belt', color: '#2a1e1a', buckle: '#c9a24a' }] } },
  { id: 'paladina', name: 'Paladina dorada', kind: 'f',
    head: { hair: '#ecc874', style: 'long', gear: [{ type: 'crown', color: '#e2b54a', gem: '#3a5ad8' }] },
    body: { shirt: '#2a3a8a', pants: '#2a3a8a', boot: '#e2b54a', sleeve: '#2a3a8a', glove: '#e2b54a', layers: [{ type: 'robe', color: '#2a3a8a', trim: '#e2b54a' }, { type: 'armor', metal: '#e2b54a' }] } },
  { id: 'driade', name: 'Dríade', kind: 'f',
    head: { hair: '#5a8a3a', style: 'long', gear: [{ type: 'leaves', color: '#9ac85a' }] },
    body: { shirt: '#4e6a3a', pants: 'skin', boot: '#4a2e26', layers: [{ type: 'cape', color: '#5a7e36', lining: '#3e5a26' }, { type: 'dress', color: '#4e6a3a', trim: '#8ab05a' }, { type: 'leaves', color: '#9ac85a' }] } },
  { id: 'colegiala', name: 'Uniforme escolar', kind: 'f',
    head: { hair: '#6a4030', style: 'bob' },
    body: { shirt: '#ecebe6', pants: '#eceae6', boot: '#2a2a36', layers: [{ type: 'dress', color: '#2e3050', trim: '#2e3050' }, { type: 'bow', color: '#b8323a' }] } },
  { id: 'gotica', name: 'Vestido negro', kind: 'f',
    head: { hair: '#4a2e2a', style: 'bob', gear: [{ type: 'band', color: '#1e1c26' }] },
    body: { shirt: '#2a2632', pants: '#2a2632', boot: '#3a2e3a', layers: [{ type: 'dress', color: '#2a2632', trim: '#5a5466' }, { type: 'collar', color: '#e8e4ec' }] } },
  { id: 'hechicera', name: 'Hechicera violeta', kind: 'f',
    head: { hair: '#8a4ac8', style: 'long', gear: [{ type: 'witch', color: '#3e2266', band: '#8a5ad8' }] },
    body: { shirt: '#3e2266', pants: '#3e2266', boot: '#2a1e42', layers: [{ type: 'robe', color: '#3e2266', trim: '#8a5ad8', runes: '#c8a0ff' }] } },
  { id: 'kunoichi', name: 'Kunoichi', kind: 'f',
    head: { hair: '#2a2a36', style: 'ponytail', gear: [{ type: 'ninja', color: '#2a2a36' }] },
    body: { shirt: '#2a2a36', pants: '#2a2a36', boot: '#2a2a36', glove: '#2a2a36', layers: [{ type: 'sash', color: '#a8323a' }, { type: 'dress', color: '#2a2a36', trim: '#a8323a' }] } },
  { id: 'miko', name: 'Sacerdotisa del santuario', kind: 'f',
    head: { hair: '#2a2430', style: 'long', gear: [{ type: 'band', color: '#ecebe6' }] },
    body: { shirt: '#f4f4f0', pants: '#b02a3a', boot: '#ecebe6', sleeve: '#f4f4f0', layers: [{ type: 'robe', color: '#b02a3a', trim: '#7a1a28' }, { type: 'bow', color: '#b02a3a' }] } },
  { id: 'doncella', name: 'Doncella de hielo', kind: 'f',
    head: { hair: '#e8ecf4', style: 'long', gear: [{ type: 'band', color: '#3a5aa8' }] },
    body: { shirt: '#3a5aa8', pants: '#f0f2f6', boot: '#1e2a5a', sleeve: '#3a5aa8', layers: [{ type: 'robe', color: '#f0f2f6', trim: '#3a5aa8' }, { type: 'apron', color: '#ffffff' }] } },
  { id: 'carmesina', name: 'Armadura carmesí', kind: 'f',
    head: { style: 'none', gear: [{ type: 'helmet', metal: '#2a2228', visor: 'glow', glow: '#ff5a4a', horns: 'up', hornColor: '#9a1e2a' }] },
    body: { shirt: '#2a2228', pants: '#221c22', boot: '#5a121e', sleeve: '#2a2228', glove: '#2a2228', layers: [{ type: 'dress', color: '#8a1e28', trim: '#c0303a' }, { type: 'armor', metal: '#2a2228', glow: '#c0303a' }] } },
  { id: 'angel', name: 'Ángel', kind: 'f',
    head: { hair: '#f0dca0', style: 'long', gear: [{ type: 'halo', color: '#f2d16b' }] },
    body: { shirt: '#f2f0ea', pants: '#f2f0ea', boot: '#f2f0ea', sleeve: '#f2f0ea', layers: [{ type: 'wings', color: '#fbfaf6' }, { type: 'robe', color: '#f2f0ea', trim: '#d9b24a' }] } },
  // ----- Trajes de las fechas especiales (v2.56): los da la medalla de cambiarle algo a Papá Noel, al Conejo o a la Parca -----
  // Las piezas nuevas de la cabeza (gorro navideño, orejas de conejo y calabaza) se dibujan en events-art.js.
  { id: 'duende', name: 'Duende navideño', kind: 'm', event: 'christmas',
    head: { hair: '#7a4a2a', style: 'messy', gear: [{ type: 'xmashat', color: '#2f8a3a', trim: '#f4f1e6' }] },
    body: { shirt: '#2f8a3a', pants: '#b5383f', boot: '#3a2a1c', sleeve: '#2f8a3a', glove: '#f4f1e6', layers: [{ type: 'collar', color: '#b5383f' }, { type: 'belt', color: '#2a1f18', buckle: '#f2c94c' }] } },
  { id: 'mamanoel', name: 'Mamá Noel', kind: 'f', event: 'christmas',
    head: { hair: '#f0dca0', style: 'bob', gear: [{ type: 'xmashat', color: '#c23a3f', trim: '#f4f1e6' }] },
    body: { shirt: '#c23a3f', pants: '#c23a3f', boot: '#2a1f18', sleeve: '#c23a3f', glove: '#f4f1e6', layers: [{ type: 'dress', color: '#c23a3f', trim: '#f4f1e6' }, { type: 'belt', color: '#2a1f18', buckle: '#f2c94c' }, { type: 'collar', color: '#f4f1e6' }] } },
  { id: 'conejo', name: 'Conejo de Pascua', kind: 'm', event: 'easter',
    head: { hair: '#c9b08a', style: 'short', gear: [{ type: 'bunnyears', color: '#f2ece0', inner: '#f0a0b0' }] },
    body: { shirt: '#f2ece0', pants: '#8ec6e6', boot: '#f2ece0', sleeve: '#f2ece0', glove: '#f2ece0', layers: [{ type: 'suspenders', color: '#8ec6e6' }, { type: 'bow', color: '#f0a0b0' }] } },
  { id: 'coneja', name: 'Coneja de Pascua', kind: 'f', event: 'easter',
    head: { hair: '#e8c75a', style: 'long', gear: [{ type: 'bunnyears', color: '#f6d6e4', inner: '#e07a9a' }] },
    body: { shirt: '#f6d6e4', pants: '#f6d6e4', boot: '#f2ece0', sleeve: '#f6d6e4', layers: [{ type: 'dress', color: '#b9e3c6', trim: '#f2ece0' }, { type: 'bow', color: '#e07a9a' }] } },
  { id: 'calabaza', name: 'Cabeza de calabaza', kind: 'm', event: 'halloween', whole: true,
    head: { style: 'none', gear: [{ type: 'pumpkinhead', color: '#e2772a' }] },
    body: { shirt: '#3a2a4a', pants: '#2a2230', boot: '#2a1f18', sleeve: '#3a2a4a', glove: '#2a2230', layers: [{ type: 'cape', color: '#2a2230', lining: '#e2772a' }, { type: 'belt', color: '#6a4a2a', buckle: '#e2772a' }] } },
  { id: 'catrina', name: 'Catrina', kind: 'f', event: 'halloween',
    head: { hair: '#1f1a24', style: 'long', face: 'soft', gear: [{ type: 'catrina', color: '#f2ece0', flower: '#d9503f' }] },
    body: { shirt: '#1f1a24', pants: '#1f1a24', boot: '#1f1a24', sleeve: '#1f1a24', layers: [{ type: 'dress', color: '#5a2a6a', trim: '#e2772a' }, { type: 'collar', color: '#e2772a' }] } }
];
// Conjuntos que se desbloquean con una medalla (v2.56). El de cada par masculino y femenino pide la misma.
// La ropa de todos los días queda libre. Quien ya tenía puesto uno bloqueado lo sigue usando hasta cambiarlo.
const LOCKS = {
  caballero: 'capo', caballera: 'capo', peste: 'yarara', medica: 'yarara', carmesi: 'vampire', carmesina: 'vampire',
  barbaro: 'golem', salvaje: 'golem', templario: 'cerbero', sacerdotisa: 'cerbero', hechicero: 'archmage', bruja: 'archmage',
  abismo: 'zak', abismal: 'zak', paladin: 'fury', paladina: 'fury', ronin: 'elemental', miko: 'elemental',
  mago: 'enchant1', maga: 'enchant1', encapuchado: 'stoneice', doncella: 'stoneice', sacerdote: 'struck', angel: 'struck',
  espectro: 'ambush', espectra: 'ambush', asesino: 'counters', asesina: 'counters', ninja: 'zakcounter', kunoichi: 'zakcounter',
  druida: 'kennel', driade: 'kennel', brujo: 'truco', hechicera: 'truco',
  duende: 'xmastrade', mamanoel: 'xmastrade', conejo: 'eastertrade', coneja: 'eastertrade', calabaza: 'halloweentrade', catrina: 'halloweentrade'
};

// Tonos de luz y sombra de cada color, calculados una sola vez.
function prepare(set) {
  const b = set.body, h = set.head;
  b.shade = tone(b.shirt, -.28); b.light = tone(b.shirt, .22);
  if (b.pants !== 'skin') b.pantsShade = tone(b.pants, -.25);
  if (b.sleeve && b.sleeve !== 'skin') b.sleeveShade = tone(b.sleeve, -.25);
  if (b.glove) b.gloveShade = tone(b.glove, -.25);
  b.layers.forEach(l => {
    for (const k of ['color', 'metal']) if (l[k]) { l[k + 'Light'] = tone(l[k], .3); l[k + 'Shade'] = tone(l[k], -.3); }
  });
  if (h.hair) h.hairShade = tone(h.hair, -.25);
  // Las cabezas de la ropa femenina tienen la cara fina, salvo que lleven otra.
  if (!h.face) h.face = set.kind === 'f' ? 'soft' : 'normal';
  (h.gear || []).forEach(g => { for (const k of ['color', 'metal', 'mask', 'hood', 'bone']) if (g[k]) { g[k + 'Light'] = tone(g[k], .3); g[k + 'Shade'] = tone(g[k], -.3); } });
  return set;
}
const OUTFITS = SETS.map(prepare).map(s => ({ ...s, whole: !!s.whole }));
const BY_ID = Object.fromEntries(OUTFITS.map(o => [o.id, o]));

// Deja una apariencia válida: ids conocidos y, si alguna parte es de un enterizo, el conjunto entero. null = original.
function clean(look) {
  if (!look || typeof look !== 'object') return null;
  let head = BY_ID[look.head] ? look.head : null, body = BY_ID[look.body] ? look.body : null;
  if (head && BY_ID[head].whole) body = head;
  else if (body && BY_ID[body].whole) head = body;
  return head || body ? { head, body } : null;
}
// Lo que necesita el dibujo: la cabeza y la ropa elegidas (o null) y la piel de la cara.
// Pepe es un pollito: con una cabeza de conjunto usa una piel común. El resto conserva su piel.
function dress(look, characterId, base) {
  look = clean(look); if (!look) return null;
  const skin = characterId === 'pepe' || !base ? SKIN : base.skin, skinShade = characterId === 'pepe' || !base ? SKIN_SHADE : base.skinShade;
  return { head: look.head ? BY_ID[look.head].head : null, body: look.body ? BY_ID[look.body].body : null, skin, skinShade };
}
// Colores del brazo para el puñetazo y las herramientas: los de la manga y el guante del conjunto.
function limbs(look, characterId, base) {
  const d = dress(look, characterId, base); if (!d || !d.body) return null;
  const b = d.body, skinTone = d.head ? d.skin : (characterId === 'pepe' ? '#ebd776' : base.skin);
  return { sleeve: b.sleeve === 'skin' ? skinTone : b.sleeve || b.shade, hand: b.glove || skinTone };
}

Z.Outfits = {
  list: OUTFITS, get: id => BY_ID[id] || null, clean, dress, limbs, tone,
  // Se dibujan en el momento: no hay nada que cargar (lo dejamos para quien espere los dibujos).
  ready: Promise.resolve(true), loaded: () => true,
  active: look => !!clean(look),
  // Las partes sueltas que se pueden combinar: los enterizos solo van como conjunto.
  parts: () => OUTFITS.filter(o => !o.whole),
  // La medalla que desbloquea un conjunto (null: libre) y si una lista de medallas lo tiene desbloqueado.
  lockOf: id => LOCKS[id] || null,
  unlocked: (id, medals) => !id || !LOCKS[id] || (Array.isArray(medals) && medals.includes(LOCKS[id])),
  locks: LOCKS
};
})();
