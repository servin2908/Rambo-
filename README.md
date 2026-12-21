# Jungle Strike: Last Commando

A self-contained, procedural 2D run-and-gun game built with plain HTML, CSS, JavaScript, and Canvas 2D. No build step, external packages, image files, or audio files are required: open `index.html` in a modern browser and play.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | Left/Right arrows or A/D | On-screen direction pad |
| Aim up/down | Up/Down arrows or W/S | On-screen direction pad |
| Fire | Z, J, or Space | FIRE |
| Jump | X or K | JUMP |
| Crouch | Hold Down or S | Hold down direction |
| Throw grenade | C or L | GRENADE |
| Knife | V | KNIFE |
| Switch weapon | 1–6 | — |
| Pause/resume | P or Escape | PAUSE |
| Start / choose title option | Enter or tap | Tap the canvas |

Tap the difficulty buttons on the title screen to choose Easy, Normal, or Hard. For the most comfortable phone layout, rotate the device to landscape; the game also fits portrait screens.

## Features

- Five distinct stages: jungle, river and bridge, enemy base, cave, and final fortress.
- A complete campaign loop with title and difficulty selection, stage cards, checkpoints, five boss fights, victory, defeat, and restart.
- Run, jump, crouch, eight-direction aiming, knife attacks, grenades, shield charges, health, and lives.
- Six weapons with individual firing patterns and finite pickup ammo; the pistol has unlimited ammunition.
- Rifle grunts, grenade throwers, knife soldiers, snipers, turrets, attack dogs, armored vehicles, helicopters, and a river gunboat.
- Explosive barrels, crates, fire, spikes, water crossings, weapon and health drops, grenade packs, shields, and extra lives.
- Combo scoring, persistent high score, responsive HUD, boss health bars, particles, screen shake, procedural lighting, stage-two rain, and a cave light radius.
- Procedural pixel-art scenery and Web Audio-generated effects and music; no external assets or libraries.
- Pooled bullet and particle objects, a delta-time animation loop, and responsive pixelated canvas scaling.

## Project layout

- `index.html` — local, static entry point and script loading order.
- `style.css` — responsive canvas and mobile controls.
- `js/core.js` — shared helpers, input, Web Audio, bullets, and particles.
- `js/level.js` — stage themes, geometry, hazards, waves, and backgrounds.
- `js/entities.js` — player, enemy, weapon, and boss behaviors.
- `js/game.js` — game loop, rendering, UI, combat, and campaign progression.
