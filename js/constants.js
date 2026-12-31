// Pacman Battle Royale 2 — Modern
// Game constants kept identical to the original C version.
// Only graphics, music and the underlying implementation are new.

export const DIM_X = 1920;
export const DIM_Y = 1080;
export const DIM_OBJ = 50;

export const COLONNE = 30; // maze columns
export const RIGHE = 20;   // maze rows

export const OFF_X = (DIM_X - COLONNE * DIM_OBJ) / 2; // 210
export const OFF_Y = (DIM_Y - RIGHE * DIM_OBJ) / 2;   // 40

// Directions (same values as the original)
export const DX = 0;
export const GIU = 1;
export const SX = 2;
export const SU = 3;

// Cell values
export const OBJ_BLOCCO = 1;
export const OBJ_PUNTO = 2;

// Powers
export const P_MAGNETE = 0;
export const P_MOLT = 1;
export const P_GHOSTB = 2;
export const P_WATCHD = 3;
export const NUM_POTERI = 4;

// Game modes
export const M_NORMAL = 0;
export const M_NIGHTMARE = 1;
export const M_TERMINATOR = 2;
export const M_CHAOS = 3;
export const M_ATTRACTION = 4;
export const M_SPEED_UP = 5;
export const M_PARADISE = 6;
export const M_ORIGINAL = 7;
export const M_SUPERPOWER = 8;
export const M_WATCHDOGS = 9;
export const M_GHOSTBUSTERS = 10;
export const M_APOCALYPSE = 11;
export const M_DARK_HOLE = 12;
export const M_SPECTRE = 13;
export const MAX_MOD = 14;
export const MAX_MAP = 5;

export const MOD_NAMES = [
  "NORMAL",
  "NIGHTMARE",
  "TERMINATOR",
  "CHAOS",
  "ATTRACTION",
  "SPEED-UP",
  "PARADISE",
  "ORIGINAL",
  "SUPERPOWER",
  "WATCHDOGS",
  "GHOSTBUSTERS",
  "APOCALYPSE",
  "DARK HOLE",
  "SPECTRE",
];

export const MOD_DESCS = [
  "No special rules, the first player to reach 500 points wins",
  "The maximum number of ghosts that can appear in the maze is increased to 8 and they spawn more frequently",
  "A powered-up ghost roams the maze, its speed is increased by 100% and after dying it immediately respawns",
  "The maze contains portals that teleport only the players who touch them from one portal to its counterpart, the portal positions change at regular intervals",
  "All players get unlimited magnet power, to win you need to get 1000 points",
  "The speed of players and ghosts is increased by 100%",
  "There are no ghosts in the maze",
  "There are no superpowers in the maze",
  "Every 15 seconds all players get a random power",
  "2 random players get unlimited watchdog power, the other 2 players get unlimited ghostbuster power, you only get points by eating your respective prey",
  "All players get unlimited ghostbuster power, ghosts spawn every half second and whoever eats the most wins (20 points per ghost)",
  "The maximum number of ghosts is unlimited, they spawn more frequently but their speed is reduced, the last surviving player wins, no superpowers",
  "A gravitational force pulls all players toward the center of the maze, hindering movement in the opposite direction and helping movement toward the center",
  "Ghosts can teleport from one side of the map to the other, catching players by surprise",
];

// Powers (durata = ms while active, effetto = strength)
export const POWERS = [
  { nome: "Magnet", durata: 20000, effetto: 3 },  // eff = magnet range in cells
  { nome: "Multiplier", durata: 20000, effetto: 2 }, // eff = point multiplier
  { nome: "Ghostbuster", durata: 20000, effetto: 20 },   // eff = points per ghost
  { nome: "Watchdog", durata: 20000, effetto: 50 },      // eff = points per player
];

// Players: start position (x = maze row, y = maze col), color RGB
export const PLAYER_DEFS = [
  { nome: "Player1", x: 1, y: 1, col: [255, 255, 0] },   // giallo
  { nome: "Player2", x: 1, y: 28, col: [0, 255, 0] },    // verde
  { nome: "Player3", x: 18, y: 1, col: [0, 0, 255] },    // blu
  { nome: "Player4", x: 18, y: 28, col: [0, 255, 255] }, // azzurro
  { nome: "Player5", x: 1, y: 1, col: [255, 1, 255] },   // purple light
  { nome: "Player6", x: 1, y: 28, col: [255, 128, 0] },  // orange
  { nome: "Player7", x: 18, y: 1, col: [128, 0, 255] },  // purple dark
  { nome: "Player8", x: 18, y: 28, col: [150, 75, 0] },  // marrone
];

export const PORTAL_DEFS = [
  { x1: 0, y1: 0, x2: 0, y2: 0, col: [255, 0, 0] },
  { x1: 0, y1: 0, x2: 0, y2: 0, col: [0, 255, 0] },
  { x1: 0, y1: 0, x2: 0, y2: 0, col: [0, 0, 255] },
  { x1: 0, y1: 0, x2: 0, y2: 0, col: [255, 255, 0] },
];

export const GHOST_COLOR = [255, 60, 60];
