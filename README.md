# PACMAN BATTLE ROYALE 2 — MODERN

Modern remake of the classic C/Allegro game, keeping **everything** the same
(gameplay, rules, modes, maps, powers, AI, timings, menus, texts) and changing
only three things:

1. **Graphics** — new neon/arcade graphics, rendered in real time (Canvas 2D)
2. **Music** — 14 new procedural synthwave tracks (Web Audio), one picked at
   random for every match, exactly like the original's 14 tracks
3. **Implementation** — plain JavaScript (ES modules), no dependencies, runs
   in any modern browser

## HOW TO PLAY

Open `index.html` in a modern browser, or serve the folder:

```bash
cd pacman-modern
python3 -m http.server 8000
# then open http://localhost:8000
```

Press any key to enable audio (required by browsers).

## PLAY ONLINE

https://davide97l.github.io/pacman-battle-royale/

## DEPLOY (Railway)

The repo includes a tiny Node static server (`server.js` + `package.json`).

Dashboard: [railway.app](https://railway.app) → New Project → Deploy from
GitHub → pick this repo. Railway detects Node.js and runs `npm start`
automatically. Then Settings → Networking → Generate Domain to get a public
URL.

CLI:

```bash
npm i -g @railway/cli
railway login
railway init
railway up
```

## CONTROLS

PLAYER1 (YELLOW)

```
A = LEFT
D = RIGHT
W = UP
S = DOWN
```

PLAYER2 (GREEN)

```
MOVES WITH THE ARROW KEYS
```

PLAYER3 (BLUE) — ALWAYS BOT

PLAYER4 (CYAN) — ALWAYS BOT

Only 2 players can be human at the same time: **Player1 uses WASD** and
**Player2 uses the arrow keys**. Players 3 and 4 are always BOTs.

By default only **Player1 is human**. In the menu: **ARROWS LEFT/RIGHT**
change the mode, **ARROWS UP/DOWN** change the map, **click on the Player1
or Player2 card** to switch between PLAYER/BOT, **ENTER or the START button**
to start, **ESC** to return to the menu during a match. A red warning ring
marks where the next ghost will spawn 3 seconds before it appears.

## POWERS

- **MAGNET**: attracts all nearby dots
- **DOUBLE POINTS**: dots are worth x 2
- **WATCHDOG**: you can eat other players and your speed is increased
- **GHOSTBUSTER**: you can eat ghosts

## MODES (14)

NORMAL, NIGHTMARE, TERMINATOR, CHAOS, ATTRACTION, SPEED-UP, PARADISE,
ORIGINAL, SUPERPOWER, WATCHDOGS, GHOSTBUSTERS, APOCALYPSE, DARK HOLE,
SPECTRE. Every mode is played by 4 players. The mode descriptions are shown
in the menu when each mode is selected.

**DARK HOLE** — gravity pulls players toward the center of the maze: moving
toward the center is faster (strongest pull at the center, weaker toward the
edges), moving away is slower everywhere, with a visible vortex in the
middle. **APOCALYPSE** — the last survivor wins, players do not respawn.

## STRUCTURE

```
index.html          — page
css/style.css       — page style
js/maps.js          — the 5 original mazes (extracted 1:1 from the C source)
js/constants.js     — original constants (rules, modes, powers, colors)
js/game.js          — logic: 1:1 port of the C code (AI included)
js/render.js        — new neon graphics
js/audio.js         — new procedural music (14 tracks)
js/main.js          — input and game loop
```
