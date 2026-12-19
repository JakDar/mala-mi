# Gry Małej Mi

The [game catalog](https://jakdar.github.io/mala-mi/) is a static page in `index.html`.
It links to Mi Tower and Ślubna przymiarka. Both games share the character rigs in
`models.js` and load Three.js 0.170.0 from jsDelivr. No build step is required.

## Ślubna przymiarka

Open `przymiarka.html` in a WebGL 2 browser. Pick up a dress and reach any of
the three mirrors for a photo. Collect all six photos in 105 seconds. The flash
alerts Moominmamma. Break her line of sight behind a screen, walk quietly or
sneak inside a turquoise fitting booth. The photo album lasts one run. The
best score stays in local storage.

- Desktop: W/S move, A/D turn, Shift sneaks, Space dashes, P or Esc pauses, M toggles audio.
- Touch: steer with the left stick, hold the feather to sneak, tap the arrows to dash.

Use `bun test przymiarka/round.test.js` to test the simulation, including a full run.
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
