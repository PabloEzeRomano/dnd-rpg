# D&D RPG — WebGPU

A browser-based D&D-style RPG built with **Three.js** and **WebGPU**, featuring turn-based combat, NPC dialogues, dice rolling, and an immersive 3D world.

## Features

- **3D Rendering** — WebGPU-powered isometric world with sprites and lighting
- **Turn-Based Combat** — Attack, cast spells, use potions, or flee
- **Dice System** — Visual d20 rolls with modifiers
- **NPC Interactions** — Dialogue system with branching choices
- **HUD** — Real-time stats (HP, AC, STR, DEX, CON, INT), level tracking, potion count
- **Enemy Indicators** — HP bars and status for active combatants

## Controls

| Input | Action |
|-------|--------|
| `WASD` / Arrow Keys | Move |
| `E` / `Space` | Interact with NPCs / objects |
| Combat buttons | Attack, Spell, Potion, Flee |

## Tech Stack

- **Three.js** — 3D rendering
- **Vite** — Build tool
- **WebGPU** — Modern graphics API

## Getting Started

```bash
npm install
npm run dev    # Dev server at http://localhost:3000
npm run build  # Production build to /dist
```

## Deploy to GitHub Pages

1. Create a GitHub repo named `dnd-rpg`
2. Push your code:
   ```bash
   git init
   git add .
   git commit -m "feat: initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/dnd-rpg.git
   git push -u origin main
   ```
3. Go to repo **Settings > Pages** and set Source to **GitHub Actions**
4. Your game goes live at `https://YOUR_USERNAME.github.io/dnd-rpg/`

## License

MIT
