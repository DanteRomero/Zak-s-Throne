# Zak's Throne

Juego de navegador en JavaScript puro, sin dependencias ni paso de compilación: `index.html` carga los archivos de `src/`. Todo lo que ve el jugador y la documentación van en castellano rioplatense.

## Al terminar un pedido

1. **Corré los tests** (ver abajo). Si alguno falla, no hagas push: arreglalo o avisá qué falló.
2. **Sumá la versión nueva** en estos tres lugares:
   - `CHANGELOG.md`: entrada arriba de todo con `## vX.Y — AAAA-MM-DD`, seguida de `* Feature`, `* Change` o `* Fix`, cada uno con líneas `- cambio concreto`. Quedan solo las últimas 15 versiones: al sumar una, borrá la más vieja (las anteriores siguen en el historial de git).
   - `index.html`: la versión del pie de página.
   - `README.md`: la línea «Versión actual».

   Al registro van solo las cosas importantes: funciones nuevas, cambios que el jugador va a notar y errores reales corregidos. Los retoques visuales chicos (unos píxeles de tamaño, un ícono que se salía, espaciados, contraste de un texto) quedan afuera. Si un pedido no tiene nada importante, no sumes entrada ni cambies la versión: el commit mantiene el número actual (`tests/ui.test.js` exige que la versión del pie esté en `CHANGELOG.md`).
3. **Antes de pushear, hacé `git pull`.** Otras sesiones o máquinas suben versiones en paralelo. Si en el remoto hay versiones nuevas, integralas y numerá la tuya después de la última del `CHANGELOG.md`.
4. **Hacé commit y push directo a `main`**, salvo que se pida una rama o un pull request. El mensaje del commit es la versión, por ejemplo `v2.17`. La rama `dev` es la de prueba: usala solo cuando se pida probar algo antes de que llegue a `main`, que es de donde juegan los amigos.

## Tests

```
node tests/rules.test.js
python tests/browser_check.py tests/index.html --script tests/engine.test.js
python tests/browser_check.py index.html --script tests/ui.test.js
python tests/browser_check.py index.html --script tests/ranking.test.js
python tests/browser_check.py index.html --script tests/cloud.test.js
python tests/browser_check.py index.html --script tests/worlds.test.js
python tests/browser_check.py index.html --touch --width 844 --height 390 --script tests/touch.test.js
python tests/browser_check.py index.html --touch --width 400 --height 850 --script tests/touch.test.js
```

Los tests de navegador imprimen un JSON con `passed` y `failed`. Usan Chrome: toman la ruta de `CHROME_PATH` y, si no está definida, la de Windows. Si agregás pruebas, actualizá los totales de la sección de tests del `README.md`.

## No ensuciar el ranking

Las pruebas no deben dejar perfiles en el ranking de los amigos.

- Probá siempre con `tests/browser_check.py` o su clase `Browser`, también en los scripts sueltos y las capturas. Bloquean Supabase, así que nada llega al ranking ni a la nube reales.
- Si tenés que usar otra herramienta sobre el juego real, poné el apodo `Test` y, al terminar, borrá esa fila por su `run_id`. Si no se puede borrar, avisá; el apodo `Test` la deja identificada.
- Nunca borres filas de otros nombres sin que te lo pidan: pueden ser partidas reales.

## Partidas guardadas

Hay amigos jugando partidas reales, guardadas en su navegador con claves que empiezan con `zak.throne.save.`. Un cambio no debe hacerles perder progreso:

- No cambies ese prefijo.
- Las partidas viejas tienen que seguir cargando. Si cambia el formato, agregá valores por defecto o una migración, con un test que cargue un guardado viejo.
- Tené cuidado con `src/cloud.js`: borrar una ranura en la nube también la borra en los otros dispositivos de esa cuenta.
- Los personajes de los mundos compartidos (`src/worlds.js`) se guardan en la nube y, en el dispositivo, con el prefijo `zak.throne.world.`. Nunca deben mezclarse con las ranuras de Solo.
