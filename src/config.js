/* Configuración del ranking online. Ver docs/RANKING.md.
   Con los dos valores vacíos, el ranking funciona solo en este dispositivo.
   La clave "anon" o "publishable" de Supabase es pública por diseño: se puede subir al repo. */
window.ZAK_CONFIG = {
  supabaseUrl: 'https://eawgtjoouzwinjlhztil.supabase.co',
  supabaseKey: 'sb_publishable_vbtvkUGJTy1-iYH2l8ISYA_qi5T5qrO',
  table: 'scores',
  // Mail de contacto que muestra privacidad.html para pedir el borrado de datos. Usá uno propio del juego.
  contactEmail: 'lordzaktral@gmail.com'
};
