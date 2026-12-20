# Gry Małej Mi

The [game catalog](https://jakdar.github.io/mala-mi/) is a static page in `index.html`.
It links to Mi Tower and Ślubna przymiarka. Both games share the character rigs in
`models.js` and a local copy of Three.js 0.170.0. No build step is required.

## Playing on a phone

Tap **Pełny ekran** in either game's start or pause menu and **Wróć do okna**
to exit. On iPhones without fullscreen support, **Jak ukryć pasek?** explains
how to hide Safari's toolbar.

Choose **Zainstaluj gry** above the games in the catalog. On Android, accept the
browser's install prompt or use its menu. In Safari on iPhone, use **Udostępnij**
→ **Do ekranu głównego** and enable **Otwórz jako aplikację www** if shown.
Launch **Gry Mi** from its icon while online and wait for **Możesz grać bez
internetu**. Both games and all stages are then available offline.

If the app starts with a separate save, choose **Przenieś wyniki** in the
browser, copy the code and paste it under **Przenieś wyniki** in the app.
**Połącz wyniki** keeps unlocks, stars, the wedding photo, higher scores and
faster times from both saves.

## Publishing offline updates

Serve the site over HTTPS or localhost. Set a new `release` in `sw.js` for
each deployment and add new runtime assets to its file list. Run `bun test`
to check coverage. The service worker downloads the complete release before
replacing the previous cache. Open the catalog online to pick up updates.

The bundled `assets/three-170.js` exports Three.js and the EffectComposer,
OutputPass, RenderPass and UnrealBloomPass addons from `three@0.170.0`
(Bun browser build with minification). The Fredoka Latin and Latin Extended
variable fonts come from `@fontsource-variable/fredoka@5.3.1`. Their MIT and
OFL license files are in `assets/`.

## Ślubna przymiarka

Open `przymiarka.html` in a WebGL 2 browser. Take six photos in each of four rooms.
The six white wedding gowns have different cuts, with embroidery specific to each room.
Each stage explains its rules before the timer starts. Pause to read them again.

Choose a difficulty before playing any of the seven stages. The browser remembers
the selection. To change it during a run, pause and choose **Przerwij i wybierz etap**.
This ends the current attempt. Unlocked stages and the wedding photo are shared.
Stars, high scores and best times are tracked separately for each difficulty.

- **Na chillu** gives more time, shorter chases, a slower flight and gentler river crossings.
- **My life now** is the default and keeps the original balance and existing records.
- **Jolka** gives Mama sharper senses and longer chases. The carriers close in
  faster, the rocket flies faster and the platforms and patrols move faster.

The ballroom and conservatory accept any mirror. In the theatre and observatory,
follow the compass to the mirror with the glowing gold frame. Other mirrors stay
visible and remind you where to go.
In the theatre and observatory, moving spotlights alert Mama from across the room.
Sneaking prevents the spotlight alarm. Mama can still see Mi up close, and she
can see and hear her outside the light.

- Use W/S to run or back up, A/D to turn, Space to jump, E to dash, Shift to sneak,
  P or Esc to pause and M to toggle audio. The arrow keys also work.
- On touchscreens, steer with the stick, drag the view to turn, tap Skok or Zryw
  and hold the feather button to sneak.
- Jump over benches, or run onto a star to vault a hedge and collect a golden
  feather. Each feather grants five seconds once per run. Sneak to bypass a pad.
- Enter a fitting booth through its open side. The curtain closes and hides Mi
  automatically. Back out through the same opening, or turn and follow the arrow.
- In the conservatory, dash through a flower arch to emerge at its matching
  arch across the fountain and lose Mama. Running through the arch skips the shortcut.
- Sneak up to the bottle floating in the fountain to read the letter and
  earn 350 points once per round.
- Visiting a friend distracts Mama. The camera flash alerts her.
- In the first five stages, a pancake costs a heart and sends the current gown
  back to its stand. For ten seconds Mi can run and jump, but cannot try on a
  gown or lose another heart to Mama. Wait by a stand to put the gown on when
  the countdown ends. The pearl gown absorbs the first catch.
- If Mi lands out of reach on a wall or a booth roof, Mama steps back and
  throws pancakes. The red circle marks the landing spot from the moment she
  takes aim. Run out of it, dash or jump as the pancake lands. Hiding inside
  a booth still works.
- Winning unlocks the next stage. Each stage awards stars for avoiding hits,
  collecting all three feathers and beating its time goal. Dress locations and
  mirror assignments shuffle on replay. The browser saves progress, stars, best times and
  high scores locally. Photos last for one attempt.

The observatory unlocks three outdoor stages. An existing save with a win in the
observatory also unlocks the island. Each stage describes the wedding errand and its
controls before play and on pause.

- **Wyspa Hatifnatów**. Find six white boho gowns on the forest trails and take
  each one to the sun mirror in the central clearing. Putting on a gown starts
  a chase. Hattifatteners carry beetroot, wine and blueberries. A stain costs
  150 points and sends the gown back to its stand. Mama still takes a heart
  on contact. Aim with the mouse and click or hold the left button to shoot.
  Touch controls fire automatically and let you tap a target for a single shot.
  Hitting Mama with water triggers ten seconds of pancake throws. Subsequent
  hits during that time do not reset the timer. Jump or dash (E) while the tank refills.
- **Rakietą po wianek**. Ride the chili rocket to the finish with at least 81 flowers
  on easy, 108 on medium or 126 on hard. Tap A/D or left/right to switch ribbons, jump over cakes with Space,
  W or Up, and slide under bows with S or Down. Swipe in those four directions
  on a touchscreen or use the on-screen arrows. Flower streaks build speed and
  multiply the score. Golden feathers restore one missing heart.
- **Dwie obrączki**. Find a wedding band at the waterfall and another near the
  lighthouse. Either route can be first. The first band returns Mi to the fork.
  Move with WASD, arrows or the stick. Double-tap Space, Shift or the jump button
  to jump twice. Try Shift if your keyboard misses Space while holding two arrows.
  Bounce off mushrooms and knock guards away with E or the spin button. Drag
  to orbit the camera and press R to reset the view. New flags heal a missing
  heart and set the respawn point. Collecting both rings opens the wedding photo.
  Reopen it from the last stage after a campaign win, or download a copy.

Use `bun test` to test the simulation, including complete runs using movement inputs.
The `?debug` flag exposes the active round via `window.__salon.round`.
Use `?debug&level=5` (or any level from 1 to 7) for a practice session
with all stages available and no reads or writes to the campaign save.

## Mi Tower — Mała Mi i Papryczkowa Wieża 🌶️

A 3D browser platformer: Little My climbs the endless Moomin-house tower (Icy Tower style),
collects chili peppers and escapes the Groke (Buka), who freezes everything from below.
Now and then Moominmamma bursts out of a window of the house and hops after her with a plate of pancakes
(charging in long leaps when she falls behind) — if she catches Mi, all power-ups
are gone and a well-fed (rounder, slower) Mi has to digest for a while.

**Play:** https://jakdar.github.io/mala-mi/mi-tower.html

Desktop: arrows/WASD + Space.
Mobile: tilt the phone to run, tap anywhere to jump (or switch to the touch joystick).

Debug URL flags: `?debug` (screenshots + `__tick` stepping), `?closeup=angle,dist`, `?touch`, `?autostart`.
