# Gry Małej Mi

The [game catalog](https://jakdar.github.io/mala-mi/) is a static page in `index.html`.
It links to Mi Tower and Ślubna przymiarka. Both games share the character rigs in
`models.js` and load Three.js 0.170.0 from jsDelivr. No build step is required.

## Ślubna przymiarka

Open `przymiarka.html` in a WebGL 2 browser. Take six photos in each of four rooms.
The ballroom accepts any mirror. Later dresses have matching mirrors, shown by the
compass. The layouts include side galleries, raised displays and spring pads.
The theatre and observatory have moving spotlights that alert Mama unless Mi sneaks.

- Use W/S to run or back up, A/D to turn, Space to jump, E to dash, Shift to sneak,
  P or Esc to pause and M to toggle audio. The arrow keys also work.
- On touchscreens, steer with the stick, drag the view to turn, tap Skok or Zryw
  and hold the feather button to sneak.
- Jump over benches, or run onto a star to vault a hedge and collect a golden
  feather. Each feather grants five seconds once per run. Sneak to bypass a pad.
- Hide in a booth or visit a friend to lose Mama. The camera flash alerts her.
- Winning unlocks the next room. Each room awards stars for avoiding hits,
  collecting all three feathers and beating its time goal. Dress locations and
  mirror assignments shuffle on replay. The browser saves progress, stars, best times and
  high scores locally. Photos last for one attempt.

Use `bun test` to test the simulation, including complete runs using movement inputs.
The `?debug` flag exposes the active round via `window.__salon.round`.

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
