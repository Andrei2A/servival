# Servival — 3D Zombie Survival Browser Game

## Project Overview
Browser-based 3D multiplayer zombie survival game built with Three.js. Players must stay together and reach an evacuation helicopter while fighting off zombies.

## Tech Stack
- **Client**: Three.js + Vite (in `client/`)
- **Server**: Node.js + Express + Socket.io (in `server/` — not yet implemented)
- **Shared**: Constants and utilities (in `shared/`)

## Running the Game
```bash
cd client && npm install && npx vite
```
Open http://localhost:5173

## Project Structure
```
servival/
├── shared/          # Shared constants, message types, utils
├── client/          # Browser client (Three.js)
│   ├── public/
│   │   ├── index.html
│   │   └── src/
│   │       ├── main.js              # Game entry point + game loop
│   │       ├── rendering/           # 3D models and scene
│   │       │   ├── SceneSetup.js    # Scene, lighting, ground
│   │       │   ├── Camera.js        # Third-person camera
│   │       │   ├── PlayerModel.js   # Roblox-style player with weapons
│   │       │   ├── ZombieModel.js   # All zombie types
│   │       │   ├── MapRenderer.js   # Ruined city map
│   │       │   └── WeaponEffects.js # Muzzle flash, bullets, impacts
│   │       ├── input/               # Keyboard and mouse input
│   │       └── audio/               # Procedural sound (Web Audio API)
│   └── vite.config.js
├── server/          # Multiplayer server (planned)
└── docs/            # Technical specification
```

## Game Features (Current)
- 5 zombie types: Regular, Red-eyed (tackles), Fat, Crawler, Runner
- 4 weapons: Pistol (1), Rifle (2), Shotgun (3), Bat (4)
- Red-eyed zombie tackle: pins player, 10s bite timer, player turns into zombie
- Procedural audio (no audio files)
- Wave system with increasing difficulty
- Evacuation point win condition
- Spectator mode after death
- Map boundaries, ruined city with tanks, cars, barricades

## Key Conventions
- All game logic is in `client/public/src/main.js` (single-player for now)
- Models are low-poly box/cylinder based (Roblox style)
- Zombie face is on -Z side of model
- Player back faces camera during gameplay
- `@shared` alias in Vite resolves to `../shared/`
- Sounds generated procedurally via Web Audio API oscillators
