// Pacman Battle Royale 2 — Modern
// Bootstrap, input handling and the main loop.
// Controls are identical to the original:
//   Player1: WASD | Player2: Arrows | Player3: IJKL | Player4: Numpad 4568
//   Menu: arrows select mode/map, 1-4 toggle PLAYER/CPU, ENTER start, ESC exit to menu.

import { DIM_X, DIM_Y, MAX_MOD } from "./constants.js";
import { Game } from "./game.js";
import { Renderer, INFO_BTN, START_BTN } from "./render.js";
import { MusicEngine } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// roundRect fallback for older browsers
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
    return this;
  };
}

// ------------------------------------------------------------ input
class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
  }
  isDown(code) {
    return this.down.has(code);
  }
  consume(code) {
    const v = this.pressed.has(code);
    this.pressed.delete(code);
    return v;
  }
  clearPressed() {
    this.pressed.clear();
  }
}

const PREVENT_DEFAULT = new Set([
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "Space",
]);

const input = new Input();
const game = new Game(input);
const music = new MusicEngine();
const renderer = new Renderer();

// handy debug/automation hooks
window.__game = game;
window.__music = music;

const hintBar = document.getElementById("hint");
function hideHint() {
  if (hintBar) hintBar.style.display = "none";
}

window.addEventListener("keydown", (e) => {
  if (PREVENT_DEFAULT.has(e.code)) e.preventDefault();
  if (!e.repeat) input.pressed.add(e.code);
  input.down.add(e.code);
  music.ensure();
  hideHint();
});
window.addEventListener("keyup", (e) => {
  input.down.delete(e.code);
});
window.addEventListener("blur", () => input.down.clear());

let mouse = null;
canvas.addEventListener("mousemove", (e) => {
  const r = canvas.getBoundingClientRect();
  mouse = {
    x: ((e.clientX - r.left) * DIM_X) / r.width,
    y: ((e.clientY - r.top) * DIM_Y) / r.height,
  };
});
canvas.addEventListener("mousedown", () => {
  music.ensure();
  hideHint();
});
canvas.addEventListener("click", () => {
  if (state === "menu" && mouse) {
    if (infoOpen) {
      infoOpen = false; // click anywhere closes the help window
      return;
    }
    if (
      mouse.x >= INFO_BTN.x && mouse.x <= INFO_BTN.x + INFO_BTN.w &&
      mouse.y >= INFO_BTN.y && mouse.y <= INFO_BTN.y + INFO_BTN.h
    ) {
      infoOpen = true;
      return;
    }
    if (
      mouse.x >= START_BTN.x && mouse.x <= START_BTN.x + START_BTN.w &&
      mouse.y >= START_BTN.y && mouse.y <= START_BTN.y + START_BTN.h
    ) {
      startMatch();
      return;
    }
    menuClick(mouse);
  }
});

function startMatch() {
  game.startGame();
  renderer.prerender(game);
  music.startRandom();
  state = STATE_GAME;
}

// ------------------------------------------------------------ state machine
const STATE_LOADING = "loading";
const STATE_MENU = "menu";
const STATE_GAME = "game";
const STATE_WIN_DELAY = "winDelay";
const STATE_END = "end";

let state = STATE_LOADING;
let stateStart = performance.now();
let infoOpen = false;

function menuClick(m) {
  const l = 400, h = 300;
  const cards = [
    [50, 50], [DIM_X - 50 - l, 50], [50, DIM_Y - 50 - h], [DIM_X - 50 - l, DIM_Y - 50 - h],
  ];
  for (let i = 0; i < 2; i++) {
    // max 2 human players: only Player1 and Player2 can be toggled
    const [x, y] = cards[i];
    if (m.x >= x && m.x <= x + l && m.y >= y && m.y <= y + h) {
      game.players[i].umano = game.players[i].umano === 1 ? 0 : 1;
      break;
    }
  }
}

function menuStep() {
  // while the help window is open, block the other menu keys
  if (infoOpen) {
    if (input.consume("Escape") || input.consume("Enter")) infoOpen = false;
    return;
  }
  // arrows ◀ ▶ change the MODE, arrows ▲ ▼ change the MAP
  if (input.consume("ArrowLeft")) {
    game.mod--;
    if (game.mod < 0) game.mod = MAX_MOD - 1;
  }
  if (input.consume("ArrowRight")) {
    game.mod++;
    if (game.mod >= MAX_MOD) game.mod = 0;
  }
  if (input.consume("ArrowUp")) {
    game.map--;
    if (game.map < 0) game.map = 4;
  }
  if (input.consume("ArrowDown")) {
    game.map++;
    if (game.map >= 5) game.map = 0;
  }
  if (input.consume("Enter")) {
    startMatch();
  }
}

function endStep() {
  if (input.consume("Enter")) {
    state = STATE_MENU;
  }
}

// ------------------------------------------------------------ main loop
renderer.prerender(game); // build background + walls before first frame
let last = performance.now();
function frame(now) {
  const time = performance.now() - stateStart;
  const dt = Math.min(50, now - last);
  last = now;

  switch (state) {
    case STATE_LOADING:
      if (time > 1100) {
        renderer.prerender(game);
        state = STATE_MENU;
        stateStart = performance.now();
      } else {
        renderer.drawLoading(ctx, time);
      }
      break;

    case STATE_MENU:
      menuStep();
      renderer.drawMenu(ctx, game, mouse, time, infoOpen);
      break;

    case STATE_GAME:
      if (input.consume("Escape")) {
        music.stop();
        game.stopGame();
        state = STATE_MENU;
        stateStart = performance.now();
        break;
      }
      game.tick(dt);
      if (game.gioco === 1) {
        game.step();
        if (game.finePartita()) {
          game.gioco = 0;
          music.stop();
          state = STATE_WIN_DELAY;
          stateStart = performance.now();
        }
      }
      renderer.drawGame(ctx, game, time);
      break;

    case STATE_WIN_DELAY:
      // original: stop_sample(musica_gioco); rest(1000);
      renderer.drawGame(ctx, game, time);
      ctx.save();
      ctx.fillStyle = `rgba(4,6,18,${Math.min(0.55, (time / 1000) * 0.55)})`;
      ctx.fillRect(0, 0, DIM_X, DIM_Y);
      ctx.font = '900 84px "Arial Black","Arial",sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = "#5cff9d";
      ctx.shadowColor = "rgba(92,255,157,0.9)";
      ctx.shadowBlur = 26;
      ctx.fillText("GAME OVER", DIM_X / 2, DIM_Y / 2);
      ctx.restore();
      if (time > 1000) {
        state = STATE_END;
        stateStart = performance.now();
      }
      break;

    case STATE_END:
      endStep();
      renderer.drawEnd(ctx, game, time);
      break;
  }

  input.clearPressed();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
