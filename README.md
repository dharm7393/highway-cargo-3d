# Highway Cargo — 3D Indian Truck Racing (React + Vite + Three.js)

A modular 3D browser arcade truck racing game built with **React 18**, **Vite**, **Three.js (WebGL)**, and the **Web Audio API**.

## Project Structure

```text
highway-cargo-react/
├── index.html
├── package.json
├── vite.config.js
├── README.md
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── styles/
    │   └── game.css
    ├── config/
    │   ├── gameConfig.js        # Modes, 5 Maps, 4 Themes, 10 Levels, Colors, Horns, localStorage
    │   └── aiConfig.js          # Rival speeds, adaptive rubber-banding & rollover impact thresholds
    ├── components/
    │   ├── MainMenu.jsx         # Live 3D truck showcase menu
    │   ├── PlayFlow.jsx         # Mode -> Map (SVG cards) -> Theme -> Level -> Truck Color -> Start
    │   ├── MapPreviewSVG.jsx    # Custom inline SVG artwork for all 5 maps
    │   ├── GarageScreen.jsx     # Live 3D truck paint customization
    │   ├── SettingsScreen.jsx   # Volume, Quality, 3 Horn sounds, Controls (saved in localStorage)
    │   ├── PauseAndResult.jsx   # Pause, Result (Retry / Next Level), Exit confirmation & Thanks screen
    │   └── GameHUD.jsx          # Speedometer, 1-Tap Nitro, Cargo Ropes, Touch Pedals & Hold-to-Honk Horn
    └── engine/
        ├── HighwayCargoEngine.js # 3D Three.js engine, dynamic maps/themes/modes, manual steering, rollover physics
        ├── textures.js          # Procedural PBR canvas textures
        └── audioEngine.js       # Web Audio API diesel engine, 3 hold-to-honk horns & crash SFX
```

## Key Features

- **Full React Menu System:** Main Menu, Play Flow (Mode → SVG Map Cards with lock progression → Theme → Levels 1–10 with stars → Truck Color → Summary), Garage, Settings, How to Play, In-Game Pause/Result, and Exit confirmation.
- **Real Map, Theme & Mode Differences:**
  - **5 Maps:** Mumbai Port (flat), Village (bumps), Desert (low-grip drift), Ghat Road (steep hairpins), Snow Pass (icy narrow cliffs) — unlocked progressively via `localStorage`.
  - **4 Themes:** Day, Sunset, Night (live headlights), Monsoon (3D rain particles & wet road reflections).
  - **4 Modes:** Race (3 laps, Top-3 win), Time Trial, Safe Delivery (zero damage), Endless.
- **6-Truck Starting Grid & 3-2-1-GO Countdown:** 2 trucks per row, zero movement before GO.
- **100% Manual Steering & One-Tap Full-Tank Nitro:** Steer manually through every curve; press **Shift** or tap **NITRO** once when `READY` to burn the full tank and auto-recharge.
- **Adaptive Rival AI & Rollover Physics:** 5 independent rivals with clamped adaptive pacing, curve braking, and overtaking. Light hits shake, medium hits skid with 3-second recovery, and hard impacts roll trucks over with scattered cargo, smoke/sparks, and road wreck obstacles.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Build & Deploy (Vercel / Netlify)

```bash
npm run build
```

Push the project to GitHub and import into **Vercel** — Vite is detected automatically!
