# Sort Drop 🎮

A mobile-friendly, browser-based ball-sorting game built with vanilla JS + Canvas + Vite.

---

## Directory Structure

```
ball-drop-game/
├── index.html                  # Entry HTML — all screens declared here
├── package.json
├── vite.config.js
├── styles/
│   └── main.css                # All CSS (screens, HUD, bins, animations)
├── src/
│   ├── main.js                 # Wires engine ↔ UI ↔ DOM buttons
│   ├── config/
│   │   └── gameConfig.js       # ← EDIT THIS to add words / change rules
│   ├── game/
│   │   ├── GameEngine.js       # Core loop, physics, scoring, collision
│   │   └── Ball.js             # Ball class (draw, drag, physics)
│   └── ui/
│       └── UIManager.js        # All DOM UI: screens, HUD, toast, effects
└── assets/
    ├── fonts/                  # Drop custom .woff2 fonts here if needed
    └── sounds/                 # Add .mp3/.ogg sound FX here
```

---

## Setup (VSCode)

### Prerequisites
- Node.js 18+ installed  ([nodejs.org](https://nodejs.org))
- VSCode with the **ESLint** extension (optional but recommended)

### Steps

```bash
# 1. Open the project folder in VSCode
code ball-drop-game

# 2. Install dependencies (only Vite for dev server)
npm install

# 3. Start the development server
npm run dev
# → Opens http://localhost:3000 in your browser

# 4. To build for production
npm run build
# → Output goes to /dist, ready to deploy to any static host
```

### Mobile Testing
- Open Chrome DevTools → Toggle Device Toolbar (Ctrl+Shift+M)
- Or run `npm run dev` and access your local IP from a phone on the same WiFi

---

## Customising the Game

### Adding / changing words

Open `src/config/gameConfig.js` and edit the `words` array:

```js
words: [
  { text: 'Forest', bin: 'left'  },   // goes in the GREEN bin
  { text: 'Volcano', bin: 'right' },  // goes in the RED bin
  // add as many as you like ↓
  { text: 'YourWord', bin: 'left' },
],
```

### Renaming the bins

```js
bins: {
  left:  { id: 'left',  label: 'GOOD', color: '#00e87a' },
  right: { id: 'right', label: 'BAD',  color: '#ff3b5c' },
},
```

### Changing win/lose thresholds

```js
scoreToWin:  10,   // default 8
scoreToLose: -5,   // default -3
```

### Adding milestone messages

```js
milestones: {
  3:  '🔥 On Fire!',
  5:  '⚡ Unstoppable!',
  7:  '🚀 One More!',
  '-2': '😬 Careful...',
  // add new entries here
},
```

### Adjusting speed / spawn rate

```js
ball: {
  baseSpeed:      1.2,    // starting fall speed (px/frame)
  maxSpeed:       3.8,    // capped fall speed
  spawnIntervalMs: 2200,  // ms between spawns at start
  minIntervalMs:   900,   // fastest spawn rate
},
```

---

## Extending the Game (ideas)

| Feature | Where to add |
|---|---|
| Sound effects | `src/utils/SoundManager.js` → call from `main.js` |
| Power-ups (slow-mo, freeze) | `GameEngine.js` + new `PowerUp` class |
| Categories / themes | Add a `category` field to `gameConfig.js` words |
| High score persistence | `localStorage` in `main.js` |
| Background music | `assets/sounds/` + `SoundManager.js` |
| New bin themes | Duplicate `.bin` CSS styles with a new color |
| Particle burst on drop | Extend `Ball.draw()` or add to `UIManager.js` |
