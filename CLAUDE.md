# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Run

```bash
cd client && npm install && npx vite
```
Open http://localhost:5173. No server needed — game is single-player client-only.

Build for production: `cd client && npx vite build` (outputs to `client/dist/`).

## Architecture

**Single-page Three.js game** with all game logic in one module-scope file (`client/public/src/main.js`, ~4000 lines). No framework, no ECS — imperative game loop with closure-shared state.

### Module Map

| File | Role | Lines |
|------|------|-------|
| `main.js` | God module: game state, all systems (combat, waves, shop, quests, weather, hunger/thirst, stealth, UI), game loop | ~4000 |
| `shared/constants.js` | All tunable numbers: zombie stats, weapon stats, game balance | ~135 |
| `rendering/MapRenderer.js` | Static city geometry, buildings, roads, infected biome, secret rooms, safe zones, evac point | ~950 |
| `rendering/ZombieModel.js` | 11 zombie type models (regular, red, fat, crawler, runner, spitter, exploder, invisible, screamer, dog, tank) | ~600 |
| `rendering/PlayerModel.js` | Roblox-style player, 7 weapon models (pistol, rifle, shotgun, bat, sniper, crossbow, chainsaw), crouch, shadow | ~500 |
| `rendering/WeaponEffects.js` | Muzzle flash, bullet trails, impacts, blood, acid pools, camera shake | ~220 |
| `rendering/SceneSetup.js` | Scene, fog, lights, ground, DayNightCycle class | ~112 |
| `rendering/Camera.js` | ThirdPersonCamera with sensitivity, yaw/pitch, smoothing | ~80 |
| `audio/SoundManager.js` | Procedural Web Audio API sounds (no audio files) — 20 sound types | ~1200 |
| `input/KeyboardInput.js` | Key state polling (WASD, sprint, crouch, weapon switch) | ~55 |
| `input/MouseInput.js` | Pointer lock, shoot callback, mouse look | ~47 |

### Key Patterns

- **Shared materials**: `sharedMats` and `sharedGeos` objects hold reusable Three.js materials/geometries for pickups, mines, grenades, barricades. Don't create per-instance materials.
- **Zombie speed**: Never mutate `z.speed` directly. Use `z.speedMul` (multiplier) to avoid conflicts between barbed wire, noise system, etc.
- **Damage formula**: `Math.max(1, damage + playerState.bonuses.damageBonus)` — `damageBonus` starts at 0.
- **DayNightCycle lights**: Use `dayNight.ambientLight`, `dayNight.dirLight`, `dayNight.hemiLight` instead of `scene.traverse()`.
- **Explosion particles**: Managed in `explosionParticles[]` array, updated in game loop — NOT independent `requestAnimationFrame`.
- **HUD caching**: All HUD DOM elements cached in `hudElements` object — don't use `getElementById` per frame.
- **Safe zones**: Zombie push-out runs every frame for ALL zones regardless of player position.
- **Flask mission**: Player must pick up flask from abandoned house (148, 149) before evacuation (155, 155) works.

### Zombie Types & Spawn Waves

| Type | Wave | Behavior |
|------|------|----------|
| regular | 1+ | Walk and grab |
| red | 1+ | Tackle, pin, 10s bite timer |
| fat | 2+ | Slow, tanky |
| runner | 2+ | Fast |
| dog | 3+ | Very fast, low profile |
| crawler | 3+ | Small, fast |
| spitter | 4+ | Ranged acid attack |
| exploder | 5+ | Self-destructs near player (use killZombie()) |
| invisible | 6+ | Transparent, reveals when close |
| screamer | 7+ | Summons runners on cooldown |
| tank | 8+ | Mini-boss, armored |
| boss | Every 5 waves | Huge, health bar |

### Infected Biome

Area at x:120-170, z:120-170. Contains abandoned house with flask, toxic fog, dead trees, biome-specific zombie spawning (runners/dogs). Evacuation point is at (155, 155) inside this biome.

## Vite Config

- Root: `client/public`
- `@shared` alias resolves to `../shared/`
- `server.fs.allow` includes parent dir for shared imports

## Dependencies (pinned, no ^)

- `three`: 0.175.0
- `vite`: 6.4.1
- `eslint`: 10.1.0
- `prettier`: 3.8.1

## Gotchas

- `main.js` is a god module — all game state is in module scope closures. No classes, no event bus.
- `PlayerModel.setPosition()` sets `_baseY` — crouch offset is computed from this. Never modify `group.position.y` directly in update loops.
- `ZombieModel.dispose()` traverses and disposes all child geometries/materials. Remove shared HP bar meshes from group BEFORE calling dispose.
- `restartGame()` must reset ALL state: weapons, hunger, thirst, armor, flask, quests, grenades, barricades, explosion particles, acid pools, blood splats, flashlight, noise level.
- `turnPlayerIntoZombie()` uses setTimeout — store timer ID in `playerState._zombifyTimer` and cancel on restart.
- Settings (volume, sensitivity, shadows, draw distance) persist in `localStorage` key `servival_settings`.
- Leaderboard scores persist in `localStorage` key `servival_scores`.
