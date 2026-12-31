// Pacman Battle Royale 2 — Modern
// Rendering layer: new neon/arcade graphics drawn with Canvas2D.
// The layout, panels, texts and positions mirror the original screens.

import {
  DIM_X, DIM_Y, DIM_OBJ, OFF_X, OFF_Y, RIGHE, COLONNE,
  DX, GIU, SX, SU, OBJ_BLOCCO, OBJ_PUNTO,
  P_MAGNETE, P_MOLT, P_GHOSTB, P_WATCHD,
  MOD_NAMES, MOD_DESCS, GHOST_COLOR, PLAYER_DEFS, M_DARK_HOLE,
} from "./constants.js";
import { MAPS } from "./maps.js";

const rgb = (c, a = 1) =>
  `rgba(${c[0]},${c[1]},${c[2]},${a})`;

const FONT_TITLE = '900 76px "Arial Black","Arial",sans-serif';
const FONT_MED = '900 52px "Arial Black","Arial",sans-serif';
const FONT_HUD = '700 22px "Arial",sans-serif';
const FONT_BIG = '700 40px "Arial Black","Arial",sans-serif';
const FONT_SMALL = '600 18px "Arial",sans-serif';

// movement controls shown in each player box when the player is human
const CONTROL_LABELS = ["W A S D", "ARROW KEYS", "I J K L", "NUMPAD 4 5 6 8"];

// aura colors for active powers (magnet, multiplier, ghostbuster, watchdog)
const POWER_COLORS = ["#ff5577", "#ffe14d", "#7fe0ff", "#ffa64d"];

// clickable INFO button in the menu (logical coordinates)
export const INFO_BTN = { x: 790, y: 786, w: 340, h: 62 };
// clickable START button (Enter works too)
export const START_BTN = { x: 740, y: 930, w: 440, h: 74 };

export class Renderer {
  constructor() {
    this.bgLayer = null;
    this.wallLayer = null;
    this.wallKey = null;
  }

  // ----------------------------------------------------------- prerender
  prerender(g) {
    // background
    const bg = document.createElement("canvas");
    bg.width = DIM_X;
    bg.height = DIM_Y;
    {
      const c = bg.getContext("2d");
      const grad = c.createLinearGradient(0, 0, 0, DIM_Y);
      grad.addColorStop(0, "#04050f");
      grad.addColorStop(0.5, "#070b22");
      grad.addColorStop(1, "#04050f");
      c.fillStyle = grad;
      c.fillRect(0, 0, DIM_X, DIM_Y);
      // subtle grid
      c.strokeStyle = "rgba(80,140,255,0.05)";
      c.lineWidth = 1;
      for (let x = 0; x <= DIM_X; x += 50) {
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x, DIM_Y); c.stroke();
      }
      for (let y = 0; y <= DIM_Y; y += 50) {
        c.beginPath(); c.moveTo(0, y); c.lineTo(DIM_X, y); c.stroke();
      }
      // soft player-colored glows in the corners
      const cornerGlows = [
        [0, 0, "255,255,0"],
        [DIM_X, 0, "0,255,0"],
        [0, DIM_Y, "0,0,255"],
        [DIM_X, DIM_Y, "0,255,255"],
      ];
      for (const [gx, gy, rgbcol] of cornerGlows) {
        const rg = c.createRadialGradient(gx, gy, 60, gx, gy, 560);
        rg.addColorStop(0, `rgba(${rgbcol},0.10)`);
        rg.addColorStop(1, `rgba(${rgbcol},0)`);
        c.fillStyle = rg;
        c.fillRect(gx - 560, gy - 560, 1120, 1120);
      }
      // starfield
      for (let i = 0; i < 110; i++) {
        const sx = (i * 137.51 + 40) % DIM_X;
        const sy = (i * 61.17 + 90) % DIM_Y;
        const sr = 0.5 + ((i * 7) % 13) / 10;
        const sa = 0.08 + ((i * 3) % 7) * 0.05;
        c.fillStyle = `rgba(200,225,255,${sa})`;
        c.beginPath();
        c.arc(sx, sy, sr, 0, Math.PI * 2);
        c.fill();
      }
      // vignette
      const v = c.createRadialGradient(DIM_X / 2, DIM_Y / 2, 300, DIM_X / 2, DIM_Y / 2, 1200);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,0.55)");
      c.fillStyle = v;
      c.fillRect(0, 0, DIM_X, DIM_Y);
    }
    this.bgLayer = bg;

    // walls
    const key = JSON.stringify(g.pos.map((r) => r.join("")));
    const w = document.createElement("canvas");
    w.width = DIM_X;
    w.height = DIM_Y;
    {
      const c = w.getContext("2d");
      for (let i = 0; i < RIGHE; i++)
        for (let j = 0; j < COLONNE; j++) {
          if (g.pos[i][j] !== OBJ_BLOCCO) continue;
          const x = OFF_X + j * DIM_OBJ;
          const y = OFF_Y + i * DIM_OBJ;
          const inset = 3;
          const r = 8;
          c.save();
          c.shadowColor = "rgba(40,190,255,0.85)";
          c.shadowBlur = 14;
          c.fillStyle = "#0e1a3e";
          c.strokeStyle = "#2ec7ff";
          c.lineWidth = 2;
          c.beginPath();
          c.roundRect(x + inset, y + inset, DIM_OBJ - inset * 2, DIM_OBJ - inset * 2, r);
          c.fill();
          c.shadowBlur = 6;
          c.stroke();
          // top light edge
          c.shadowBlur = 0;
          c.strokeStyle = "rgba(120,230,255,0.35)";
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(x + inset + r, y + inset + 1.5);
          c.lineTo(x + DIM_OBJ - inset - r, y + inset + 1.5);
          c.stroke();
          c.restore();
        }
    }
    this.wallLayer = w;
    this.wallKey = key;
  }

  // ----------------------------------------------------------- shared bits
  fieldToScreen(x, y) {
    return { px: OFF_X + y * DIM_OBJ + DIM_OBJ / 2, py: OFF_Y + x * DIM_OBJ + DIM_OBJ / 2 };
  }

  drawDots(c, g, time) {
    const pulse = 1 + 0.1 * Math.sin(time / 300);
    for (let i = 0; i < RIGHE; i++)
      for (let j = 0; j < COLONNE; j++) {
        if (g.pos[i][j] !== OBJ_PUNTO) continue;
        const { px, py } = this.fieldToScreen(i, j);
        c.save();
        c.shadowColor = "rgba(255,255,255,0.9)";
        c.shadowBlur = 9;
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.arc(px, py, 4 * pulse, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
  }

  drawPowerObject(c, g, o, time) {
    const { px, py } = this.fieldToScreen(o.x, o.y);
    const bob = Math.sin(time / 250 + o.x * 3 + o.y * 7) * 3;
    const fading = o.durata < 3000 && Math.floor(o.durata / 250) % 2 === 0;
    if (fading) return;
    c.save();
    c.globalAlpha = 0.95;
    this.drawPowerIcon(c, o.premio, px, py + bob, 38, time);
    c.restore();
  }

  drawPowerIcon(c, premio, x, y, size, time) {
    const s = size / 2;
    c.save();
    c.translate(x, y);
    // badge
    c.shadowColor = "rgba(120,220,255,0.9)";
    c.shadowBlur = 16;
    c.fillStyle = "rgba(8,14,36,0.85)";
    c.strokeStyle = "#7fd7ff";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-s - 3, -s - 3, size + 6, size + 6, 10);
    c.fill();
    c.shadowBlur = 0;
    c.stroke();

    if (premio === P_MAGNETE) {
      // U-magnet, red with white tips
      c.strokeStyle = "#ff4455";
      c.lineWidth = s * 0.42;
      c.lineCap = "butt";
      c.beginPath();
      c.arc(0, s * 0.12, s * 0.52, Math.PI, 0, false);
      c.stroke();
      c.lineWidth = s * 0.16;
      c.strokeStyle = "#ffdce0";
      c.beginPath();
      c.moveTo(-s * 0.52, s * 0.12); c.lineTo(-s * 0.52, -s * 0.45); c.stroke();
      c.beginPath();
      c.moveTo(s * 0.52, s * 0.12); c.lineTo(s * 0.52, -s * 0.45); c.stroke();
    } else if (premio === P_MOLT) {
      c.shadowColor = "rgba(255,230,80,0.9)";
      c.shadowBlur = 10;
      c.fillStyle = "#ffe14d";
      c.font = `900 ${size * 0.72}px "Arial Black","Arial",sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("x2", 0, 2);
    } else if (premio === P_GHOSTB) {
      // ghost with crosshair
      this.ghostShape(c, 0, s * 0.05, s * 0.72, time);
      c.fillStyle = "rgba(235,245,255,0.95)";
      c.fill();
      c.strokeStyle = "#ff4455";
      c.lineWidth = s * 0.14;
      c.beginPath();
      c.arc(0, s * 0.05, s * 0.85, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.moveTo(-s * 1.1, s * 0.05); c.lineTo(s * 1.1, s * 0.05); c.stroke();
      c.beginPath();
      c.moveTo(0, -s * 1.05); c.lineTo(0, s * 1.15); c.stroke();
    } else if (premio === P_WATCHD) {
      // paw print
      c.fillStyle = "#ffd24d";
      c.beginPath();
      c.ellipse(0, s * 0.4, s * 0.42, s * 0.34, 0, 0, Math.PI * 2);
      c.fill();
      const toes = [
        [-s * 0.42, -s * 0.25], [0, -s * 0.45], [s * 0.42, -s * 0.25],
      ];
      for (const [tx, ty] of toes) {
        c.beginPath();
        c.ellipse(tx, ty, s * 0.2, s * 0.26, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }

  ghostShape(c, x, y, r, time) {
    const wob = Math.sin(time / 180) * 0.12;
    c.beginPath();
    c.arc(x, y - r * 0.15, r, Math.PI, 0, false);
    const bottom = y + r * 0.72;
    c.lineTo(x + r, bottom);
    const n = 4;
    for (let i = n; i >= 1; i--) {
      const seg = (r * 2) / n;
      const bx = x + r - seg * i + seg / 2;
      c.quadraticCurveTo(
        x + r - seg * i + seg * 0.25,
        bottom + (i % 2 === 0 ? seg * 0.5 * (1 + wob) : -seg * 0.28),
        x + r - seg * (i - 1),
        bottom
      );
    }
    c.closePath();
  }

  drawPortals(c, g, time) {
    for (let k = 0; k < g.numPortali; k++) {
      const p = g.portals[k];
      const col = rgb(p.col);
      for (const [x1, y1] of [[p.x1, p.y1], [p.x2, p.y2]]) {
        const { px, py } = this.fieldToScreen(x1, y1);
        c.save();
        c.translate(px, py);
        c.shadowColor = col;
        c.shadowBlur = 22;
        c.strokeStyle = col;
        c.lineWidth = 3;
        const spin = time / 400 + k;
        // two rotating arcs
        for (let a = 0; a < 2; a++) {
          c.beginPath();
          c.arc(0, 0, 19, spin + a * Math.PI, spin + a * Math.PI + Math.PI * 1.1);
          c.stroke();
        }
        c.globalAlpha = 0.85;
        c.beginPath();
        c.arc(0, 0, 12 + Math.sin(time / 200 + k) * 3, 0, Math.PI * 2);
        c.fillStyle = col;
        c.shadowBlur = 14;
        c.fill();
        c.globalAlpha = 0.25;
        c.beginPath();
        c.arc(0, 0, 24, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }
  }

  drawPlayer(c, p, time) {
    const o = p.drawOffset;
    if (o === null || o === undefined) return;
    let px = OFF_X + p.y * DIM_OBJ + DIM_OBJ / 2;
    let py = OFF_Y + p.x * DIM_OBJ + DIM_OBJ / 2;
    if (p.dir === DX) px += o;
    if (p.dir === SX) px -= o;
    if (p.dir === GIU) py += o;
    if (p.dir === SU) py -= o;
    // ---- superpower indicators: pulsing aura ring + icons above the head
    const active = [];
    for (let k = 0; k < 4; k++) if (p.potere[k] !== 0) active.push(k);
    if (active.length > 0) {
      const pulse = 1 + 0.12 * Math.sin(time / 160);
      c.save();
      c.shadowColor = POWER_COLORS[active[0]];
      c.shadowBlur = 28;
      c.strokeStyle = POWER_COLORS[active[0]];
      c.lineWidth = 3;
      c.beginPath();
      c.arc(px, py, 24 * pulse, 0, Math.PI * 2);
      c.stroke();
      c.restore();
      c.save();
      for (let k = 0; k < active.length; k++) {
        const i = active[k];
        const bob = Math.sin(time / 210 + k * 1.7) * 2.5;
        this.drawPowerIcon(c, i, px + (k - (active.length - 1) / 2) * 36, py - 46 + bob, 28, time);
      }
      c.restore();
    }
    // ---- body
    const col = rgb(p.col);
    c.save();
    c.translate(px, py);
    c.rotate((p.dir * Math.PI) / 2);
    const open = 0.06 + 0.6 * (1 - p.timer / p.speed);
    c.shadowColor = col;
    c.shadowBlur = 22;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 19, open / 2, Math.PI * 2 - open / 2);
    c.closePath();
    c.fill();
    c.shadowBlur = 0;
    // eye
    c.fillStyle = "rgba(0,0,0,0.85)";
    c.beginPath();
    c.arc(3, -9, 2.6, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  drawGhost(c, gh, time) {
    const o = gh.drawOffset;
    let px = OFF_X + gh.y * DIM_OBJ + DIM_OBJ / 2;
    let py = OFF_Y + gh.x * DIM_OBJ + DIM_OBJ / 2;
    if (gh.dir === DX) px += o;
    if (gh.dir === SX) px -= o;
    if (gh.dir === GIU) py += o;
    if (gh.dir === SU) py -= o;
    c.save();
    c.translate(px, py);
    c.shadowColor = "rgba(255,60,60,0.9)";
    c.shadowBlur = 18;
    c.fillStyle = rgb(GHOST_COLOR);
    this.ghostShape(c, 0, 0, 18, time);
    c.fill();
    c.shadowBlur = 0;
    // eyes look toward current direction
    const ex = gh.dir === DX ? 1 : gh.dir === SX ? -1 : 0;
    const ey = gh.dir === GIU ? 1 : gh.dir === SU ? -1 : 0;
    for (const side of [-6, 6]) {
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.ellipse(side, -4, 4.4, 5.2, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#2040c8";
      c.beginPath();
      c.arc(side + 1.8 * (ex || (side < 0 ? -1 : 1)), -4 + 1.6 * ey, 2.2, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  // ----------------------------------------------------------- HUD
  drawHud(c, g, time) {
    const l = OFF_X; // 210 (same as original)
    const h = 250;
    for (let i = 0; i < g.numPlayer && i < 4; i++) {
      const p = g.players[i];
      let x, y;
      if (i === 0) { x = 0; y = OFF_Y; }
      if (i === 1) { x = DIM_X - OFF_X; y = OFF_Y; }
      if (i === 2) { x = 0; y = DIM_Y - OFF_Y - h; }
      if (i === 3) { x = DIM_X - OFF_X; y = DIM_Y - OFF_Y - h; }
      const col = rgb(p.col);
      const powered = [];
      for (let k = 0; k < 4; k++) if (p.potere[k] !== 0) powered.push(k);
      c.save();
      // panel (glows with the power color when a superpower is active)
      c.shadowColor = powered.length ? POWER_COLORS[powered[0]] : col;
      c.shadowBlur = powered.length ? 26 : 16;
      const pg = c.createLinearGradient(x, y, x, y + h);
      pg.addColorStop(0, "rgba(15,22,50,0.94)");
      pg.addColorStop(1, "rgba(6,10,28,0.88)");
      c.fillStyle = pg;
      c.strokeStyle = powered.length ? POWER_COLORS[powered[0]] : col;
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(x, y, l, h, 14);
      c.fill();
      c.shadowBlur = 0;
      c.stroke();
      // accent bar (power color when powered)
      c.fillStyle = powered.length ? POWER_COLORS[powered[0]] : col;
      c.beginPath();
      c.roundRect(x + 12, y + 6, l - 24, 4, 2);
      c.fill();
      // name plate
      c.fillStyle = "rgba(255,255,255,0.07)";
      c.strokeStyle = col;
      c.lineWidth = 1.5;
      c.beginPath();
      c.roundRect(x + 20, y + 10, l - 40, 30, 8);
      c.fill();
      c.stroke();
      c.fillStyle = "#ffffff";
      c.font = FONT_HUD;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(p.nome, x + l / 2, y + 26);
      // score
      c.textAlign = "left";
      c.fillStyle = "#e8f4ff";
      c.fillText(`Score: ${p.score}`, x + 20, y + 58);
      if (p.vita === 0) {
        c.fillStyle = "#ff8080";
        if (g.noRespawn === 1) {
          c.fillText("NO RESPAWN", x + 20, y + 80);
        } else {
          c.fillText(`Respawn: ${Math.ceil(p.attesa / 1000)}`, x + 20, y + 80);
        }
      } else if (p.umano === 1 && p.comandi < CONTROL_LABELS.length) {
        c.font = FONT_SMALL;
        c.fillStyle = "#8efcff";
        c.fillText(CONTROL_LABELS[p.comandi], x + 20, y + 80);
        c.font = FONT_HUD;
      } else {
        c.font = FONT_SMALL;
        c.fillStyle = "#ffc46e";
        c.fillText("BOT", x + 20, y + 80);
        c.font = FONT_HUD;
      }
      // active powers (permanent powers are shown too, marked PERMANENT)
      let powerOn = 0;
      for (let k = 0; k < 4; k++) {
        if (p.potere[k] !== 0) {
          const yy = y + 100 + powerOn * 50;
          this.drawPowerIcon(c, k, x + 20 + 17, yy + 17, 34, time);
          if (p.potere[k] > 0) {
            const ratio = Math.max(0, p.potere[k] / 20000);
            const barW = Math.max(0, (l - 90) * ratio);
            const grad = c.createLinearGradient(x + 70, 0, x + l - 20, 0);
            grad.addColorStop(0, `rgb(${Math.round(255 - 255 * ratio)},${Math.round(255 * ratio)},0)`);
            grad.addColorStop(1, "#00ff3c");
            c.fillStyle = grad;
            c.beginPath();
            c.roundRect(x + 70, yy, barW, 30, 7);
            c.fill();
            c.strokeStyle = "rgba(0,0,0,0.9)";
            c.lineWidth = 2;
            c.beginPath();
            c.roundRect(x + 70, yy, l - 90, 30, 7);
            c.stroke();
          } else {
            c.font = FONT_SMALL;
            c.fillStyle = "#cfe9ff";
            c.textAlign = "center";
            c.textBaseline = "middle";
            c.fillText("PERMANENT", x + 70 + (l - 90) / 2, yy + 16);
            c.strokeStyle = "rgba(0,0,0,0.9)";
            c.lineWidth = 2;
            c.beginPath();
            c.roundRect(x + 70, yy, l - 90, 30, 7);
            c.stroke();
            c.textAlign = "left";
            c.textBaseline = "alphabetic";
          }
          powerOn++;
        }
      }
      c.restore();
    }
    // top-center info
    const info = `MODE: ${MOD_NAMES[g.mod]}     TARGET POINTS: ${g.puntiVittoria}`;
    c.save();
    c.font = FONT_HUD;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#4dff88";
    c.shadowColor = "rgba(77,255,136,0.7)";
    c.shadowBlur = 10;
    c.fillText(info, DIM_X / 2, OFF_Y / 2);
    // ESC hint (bottom center, free of the corner panels)
    c.font = FONT_SMALL;
    c.fillStyle = "rgba(157,179,216,0.95)";
    c.shadowBlur = 0;
    c.fillText("ESC = EXIT TO MENU", DIM_X / 2, DIM_Y - 12);
    c.restore();
  }

  // ----------------------------------------------------------- menu
  drawMenu(c, g, mouse, time, infoOpen = false) {
    c.drawImage(this.bgLayer, 0, 0);

    // ---- floating pac-dots ambience ----
    c.save();
    for (let i = 0; i < 22; i++) {
      const seed = i * 37.7;
      const x0 = 150 + ((seed * 137.5) % 1620);
      const y0 = (time * (0.006 + (i % 5) * 0.004) + seed * 9.1) % DIM_Y;
      const sway = Math.sin(time / 900 + i) * 14;
      const a = 0.07 + (i % 4) * 0.045;
      c.fillStyle = `rgba(220,240,255,${a})`;
      c.beginPath();
      c.arc(x0 + sway, y0, 1.6 + (i % 3), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // ---- title (letter-spaced, glowing, with pacman & ghost) ----
    c.save();
    const title = "PACMAN BATTLE ROYALE";
    const tfs = 52;
    const spacing = 6;
    const ty = 46;
    c.font = `900 ${tfs}px "Arial Black","Arial",sans-serif`;
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    let tw = 0;
    for (const ch of title) tw += c.measureText(ch).width + spacing;
    tw -= spacing;
    const tx0 = DIM_X / 2 - tw / 2;
    // pacman chasing a ghost around the title
    const bob = Math.sin(time / 520) * 4;
    this.drawPacIcon(c, tx0 - 56, ty - 20 + bob, 17, time, 0);
    this.drawGhostIcon(c, tx0 + tw + 56, ty - 18 - bob, 15, time);
    // decorative side lines with diamond tips
    c.strokeStyle = "rgba(53,230,156,0.6)";
    c.lineWidth = 2;
    c.shadowColor = "rgba(53,230,156,0.8)";
    c.shadowBlur = 8;
    for (const [x1, x2] of [[470, tx0 - 90], [tx0 + tw + 90, 1450]]) {
      c.beginPath();
      c.moveTo(x1, ty - 22);
      c.lineTo(x2, ty - 22);
      c.stroke();
      c.fillStyle = "#35e69c";
      c.beginPath();
      c.moveTo(x1, ty - 22 - 7);
      c.lineTo(x1 + 7, ty - 22);
      c.lineTo(x1, ty - 22 + 7);
      c.lineTo(x1 - 7, ty - 22);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(x2, ty - 22 - 7);
      c.lineTo(x2 + 7, ty - 22);
      c.lineTo(x2, ty - 22 + 7);
      c.lineTo(x2 - 7, ty - 22);
      c.closePath();
      c.fill();
    }
    // letters with glow + dark outline
    c.shadowColor = "#2ee6a8";
    c.shadowBlur = 20 + 5 * Math.sin(time / 420);
    const tg = c.createLinearGradient(0, 8, 0, 50);
    tg.addColorStop(0, "#ffffff");
    tg.addColorStop(0.55, "#a8f7d8");
    tg.addColorStop(1, "#35e69c");
    c.fillStyle = tg;
    c.strokeStyle = "rgba(3,30,22,0.9)";
    c.lineWidth = 2;
    let txx = tx0;
    for (const ch of title) {
      c.strokeText(ch, txx, ty);
      c.fillText(ch, txx, ty);
      txx += c.measureText(ch).width + spacing;
    }
    // subtitle
    c.shadowBlur = 0;
    c.font = FONT_SMALL;
    c.textAlign = "center";
    c.fillStyle = `rgba(157,179,216,${0.7 + 0.3 * Math.sin(time / 600)})`;
    c.fillText("M O D E R N   E D I T I O N", DIM_X / 2, 76);
    c.restore();

    // player cards
    const l = 400, h = 300;
    for (let i = 0; i < 4; i++) {
      const p = g.players[i];
      const togglable = i < 2; // max 2 human players: only Player1 (WASD) and Player2 (arrows)
      let x, y;
      if (i === 0) { x = 50; y = 50; }
      if (i === 1) { x = DIM_X - 50 - l; y = 50; }
      if (i === 2) { x = 50; y = DIM_Y - 50 - h; }
      if (i === 3) { x = DIM_X - 50 - l; y = DIM_Y - 50 - h; }
      const hover = togglable && mouse && mouse.x >= x && mouse.x <= x + l && mouse.y >= y && mouse.y <= y + h;
      const col = rgb(p.col);
      c.save();
      c.globalAlpha = togglable ? 1 : 0.72;
      c.shadowColor = col;
      c.shadowBlur = hover ? 30 : 16;
      const cg = c.createLinearGradient(x, y, x, y + h);
      cg.addColorStop(0, "rgba(18,26,56,0.95)");
      cg.addColorStop(1, "rgba(7,11,28,0.9)");
      c.fillStyle = cg;
      c.strokeStyle = col;
      c.lineWidth = hover ? 3 : 2;
      c.beginPath();
      c.roundRect(x, y, l, h, 20);
      c.fill();
      c.shadowBlur = 0;
      c.stroke();
      // colored accent bar on top
      const ac = c.createLinearGradient(x, y, x + l, y);
      ac.addColorStop(0, "rgba(255,255,255,0.02)");
      ac.addColorStop(0.5, col);
      ac.addColorStop(1, "rgba(255,255,255,0.02)");
      c.fillStyle = ac;
      c.beginPath();
      c.roundRect(x + 12, y + 7, l - 24, 5, 3);
      c.fill();
      // mini pacman + name (icon in the player's color)
      this.drawPacIcon(c, x + 64, y + 52, 15, time, 0, p.col);
      c.fillStyle = "#ffffff";
      c.font = FONT_BIG;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(p.nome, x + l / 2 + 14, y + 52);
      // status pill
      const pillW = 150, pillH = 40;
      const pillX = x + l / 2 - pillW / 2, pillY = y + 92;
      const human = p.umano === 1;
      c.fillStyle = human ? "rgba(142,252,255,0.10)" : "rgba(255,196,110,0.10)";
      c.strokeStyle = human ? "#8efcff" : "#ffc46e";
      c.lineWidth = 1.5;
      c.beginPath();
      c.roundRect(pillX, pillY, pillW, pillH, 20);
      c.fill();
      c.stroke();
      c.fillStyle = human ? "#8efcff" : "#ffc46e";
      c.font = FONT_HUD;
      c.fillText(human ? "PLAYER" : "BOT", x + l / 2, pillY + pillH / 2 + 1);
      // controls: keycaps for humans, autopilot chip for bots
      if (human && p.comandi < CONTROL_LABELS.length) {
        if (p.comandi === 0) {
          this.drawKeycap(c, "W", x + l / 2, y + 168, 42);
          this.drawKeycap(c, "A", x + l / 2 - 56, y + 214, 42);
          this.drawKeycap(c, "S", x + l / 2, y + 214, 42);
          this.drawKeycap(c, "D", x + l / 2 + 56, y + 214, 42);
        } else {
          this.drawKeycap(c, "\u2191", x + l / 2, y + 168, 42);
          this.drawKeycap(c, "\u2190", x + l / 2 - 56, y + 214, 42);
          this.drawKeycap(c, "\u2193", x + l / 2, y + 214, 42);
          this.drawKeycap(c, "\u2192", x + l / 2 + 56, y + 214, 42);
        }
      } else {
        c.fillStyle = "rgba(255,196,110,0.08)";
        c.strokeStyle = "rgba(255,196,110,0.5)";
        c.lineWidth = 1.5;
        c.beginPath();
        c.roundRect(x + l / 2 - 85, y + 166, 170, 50, 12);
        c.fill();
        c.stroke();
        c.fillStyle = "#ffc46e";
        c.font = FONT_SMALL;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText("AUTOPILOT AI", x + l / 2, y + 192);
      }
      // bottom hint with cursor icon
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = hover ? "#ffffff" : "#9fb3d8";
      c.font = FONT_HUD;
      const hint = togglable ? "Click to change" : "BOT only";
      c.fillText(hint, x + l / 2, y + h - 36);
      if (togglable) {
        const hw = c.measureText(hint).width;
        const mx = x + l / 2 - hw / 2 - 28;
        const my = y + h - 36;
        c.fillStyle = hover ? "#ffffff" : "#9fb3d8";
        c.beginPath();
        c.moveTo(mx, my - 11);
        c.lineTo(mx, my + 7);
        c.lineTo(mx + 12, my - 3);
        c.closePath();
        c.fill();
      }
      c.restore();
    }

    // center panel: MODE on the left, MAP on the right
    const bx = 520, by = 360, bw = 880, bh = 380;
    const colL = bx + 480; // vertical split between the two columns
    const lcx = bx + 240;  // left column center
    const rcx = colL + 200; // right column center
    c.save();
    const pg2 = c.createLinearGradient(bx, by, bx, by + bh);
    pg2.addColorStop(0, "rgba(12,18,40,0.9)");
    pg2.addColorStop(1, "rgba(5,8,22,0.9)");
    c.fillStyle = pg2;
    c.strokeStyle = "rgba(160,220,255,0.8)";
    c.lineWidth = 2;
    c.shadowColor = "rgba(90,180,255,0.5)";
    c.shadowBlur = 20;
    c.beginPath();
    c.roundRect(bx, by, bw, bh, 24);
    c.fill();
    c.shadowBlur = 0;
    c.stroke();

    // ---- left column: MODE (change with ◀ ▶) ----
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.font = FONT_SMALL;
    c.fillStyle = "#7d8db5";
    c.fillText("MODE", lcx, by + 40);
    this.drawCircleBtn(c, "\u25C0", bx + 82, by + 78, 20);
    this.drawCircleBtn(c, "\u25B6", colL - 82, by + 78, 20);
    c.fillStyle = "#5cff9d";
    c.shadowColor = "rgba(92,255,157,0.8)";
    c.shadowBlur = 14;
    this.fontToFit(c, MOD_NAMES[g.mod], 264, 40, '"Arial Black","Arial",sans-serif');
    c.fillText(MOD_NAMES[g.mod], lcx, by + 90);
    c.shadowBlur = 0;
    c.font = FONT_SMALL;
    c.fillStyle = "#7d8db5";
    c.fillText("change mode with \u25C0 \u25B6", lcx, by + 116);
    // description inside an inset box
    c.fillStyle = "rgba(255,255,255,0.03)";
    c.strokeStyle = "rgba(120,170,255,0.2)";
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(bx + 22, by + 134, 436, bh - 158, 14);
    c.fill();
    c.stroke();
    c.font = FONT_SMALL;
    const lines = wrapText(c, MOD_DESCS[g.mod], 396);
    c.textAlign = "left";
    c.fillStyle = "#cfe9ff";
    let yy = by + 164;
    for (const ln of lines) {
      c.fillText(ln, bx + 42, yy);
      yy += ln === "" ? 30 : 23;
    }

    // separator
    c.strokeStyle = "rgba(120,170,255,0.22)";
    c.beginPath();
    c.moveTo(colL, by + 26);
    c.lineTo(colL, by + bh - 26);
    c.stroke();

    // ---- right column: MAP (change with ▲ ▼) ----
    c.textAlign = "center";
    c.font = FONT_SMALL;
    c.fillStyle = "#7d8db5";
    c.fillText("MAP", rcx, by + 40);
    this.drawCircleBtn(c, "\u25B2", rcx - 92, by + 78, 20);
    this.drawCircleBtn(c, "\u25BC", rcx + 92, by + 78, 20);
    c.font = FONT_BIG;
    c.fillStyle = "#5cff9d";
    c.shadowColor = "rgba(92,255,157,0.8)";
    c.shadowBlur = 14;
    c.fillText(`MAP ${g.map + 1}`, rcx, by + 90);
    c.shadowBlur = 0;
    c.font = FONT_SMALL;
    c.fillStyle = "#7d8db5";
    c.fillText("change map with \u25B2 \u25BC", rcx, by + 116);
    // framed mini-map
    this.drawMiniMap(c, g.map, rcx, by + 144, 8);
    // map progress dots
    for (let m = 0; m < 5; m++) {
      const dx = rcx - 44 + m * 22;
      const active = m === g.map;
      c.fillStyle = active ? "#5cff9d" : "rgba(125,141,181,0.35)";
      c.shadowColor = active ? "rgba(92,255,157,0.9)" : "rgba(0,0,0,0)";
      c.shadowBlur = active ? 8 : 0;
      c.beginPath();
      c.arc(dx, by + bh - 24, active ? 5 : 3.5, 0, Math.PI * 2);
      c.fill();
      c.shadowBlur = 0;
    }
    c.restore();

    // INFO button
    const ib = INFO_BTN;
    const ibHover = mouse && mouse.x >= ib.x && mouse.x <= ib.x + ib.w && mouse.y >= ib.y && mouse.y <= ib.y + ib.h;
    c.save();
    c.shadowColor = "rgba(92,255,157,0.6)";
    c.shadowBlur = ibHover ? 22 : 10;
    const ibg = c.createLinearGradient(ib.x, ib.y, ib.x, ib.y + ib.h);
    ibg.addColorStop(0, ibHover ? "rgba(20,70,56,0.95)" : "rgba(14,40,58,0.9)");
    ibg.addColorStop(1, ibHover ? "rgba(12,48,38,0.95)" : "rgba(8,24,42,0.9)");
    c.fillStyle = ibg;
    c.strokeStyle = ibHover ? "#8efcff" : "#5cff9d";
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(ib.x, ib.y, ib.w, ib.h, 31);
    c.fill();
    c.shadowBlur = 0;
    c.stroke();
    c.fillStyle = "rgba(92,255,157,0.15)";
    c.beginPath();
    c.arc(ib.x + 32, ib.y + ib.h / 2, 21, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#5cff9d";
    c.font = '900 26px "Arial",sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("\u24D8", ib.x + 32, ib.y + ib.h / 2 + 1);
    c.font = FONT_HUD;
    c.fillText("HOW TO PLAY", ib.x + 32 + (ib.w - 32) / 2 + 4, ib.y + ib.h / 2 + 1);
    c.restore();

    // START button: ENTER or click
    const sb = START_BTN;
    const sbHover = mouse && mouse.x >= sb.x && mouse.x <= sb.x + sb.w && mouse.y >= sb.y && mouse.y <= sb.y + sb.h;
    const pulse = 0.55 + 0.45 * Math.sin(time / 350);
    c.save();
    // pulsing outer ring
    c.strokeStyle = `rgba(92,255,157,${0.2 + 0.25 * pulse})`;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(sb.x - 9, sb.y - 9, sb.w + 18, sb.h + 18, 26);
    c.stroke();
    c.shadowColor = "rgba(92,255,157,0.85)";
    c.shadowBlur = sbHover ? 34 : 16 + 10 * pulse;
    const sbg = c.createLinearGradient(sb.x, sb.y, sb.x, sb.y + sb.h);
    sbg.addColorStop(0, sbHover ? "#2fd68e" : "#1f9e6a");
    sbg.addColorStop(1, sbHover ? "#168a5c" : "#0f6b45");
    c.fillStyle = sbg;
    c.strokeStyle = "#9df7cf";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(sb.x, sb.y, sb.w, sb.h, 22);
    c.fill();
    c.shadowBlur = 0;
    c.stroke();
    // shine
    c.fillStyle = "rgba(255,255,255,0.15)";
    c.beginPath();
    c.roundRect(sb.x + 10, sb.y + 6, sb.w - 20, sb.h / 2 - 10, 14);
    c.fill();
    c.fillStyle = "#06160f";
    c.font = FONT_BIG;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("\u25B6  START", sb.x + sb.w / 2, sb.y + 30);
    c.font = FONT_SMALL;
    c.fillStyle = "#0a2b1d";
    c.fillText("(or press ENTER)", sb.x + sb.w / 2, sb.y + 56);
    c.restore();

    if (infoOpen) this.drawInfoOverlay(c, mouse, time);
  }

  // small pacman icon (used in the menu)
  drawPacIcon(c, x, y, r, time, angle, col = [255, 225, 77]) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    const open = 0.35 + 0.5 * Math.abs(Math.sin(time / 240));
    c.shadowColor = rgb(col);
    c.shadowBlur = 14;
    c.fillStyle = rgb(col);
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, r, open / 2, Math.PI * 2 - open / 2);
    c.closePath();
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = "rgba(0,0,0,0.8)";
    c.beginPath();
    c.arc(r * 0.15, -r * 0.45, r * 0.14, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // small ghost icon (used in the menu)
  drawGhostIcon(c, x, y, r, time) {
    c.save();
    c.translate(x, y);
    c.shadowColor = "rgba(255,60,60,0.9)";
    c.shadowBlur = 12;
    c.fillStyle = "rgb(255,64,64)";
    this.ghostShape(c, 0, 0, r, time);
    c.fill();
    c.shadowBlur = 0;
    for (const side of [-r * 0.32, r * 0.32]) {
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(side, -r * 0.18, r * 0.26, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#2040c8";
      c.beginPath();
      c.arc(side + r * 0.08, -r * 0.18, r * 0.12, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  // keyboard keycap with label
  drawKeycap(c, label, cx, cy, size) {
    c.save();
    const r = size / 2;
    c.shadowColor = "rgba(160,210,255,0.5)";
    c.shadowBlur = 8;
    const kg = c.createLinearGradient(cx, cy - r, cx, cy + r);
    kg.addColorStop(0, "#2a3558");
    kg.addColorStop(1, "#131a33");
    c.fillStyle = kg;
    c.strokeStyle = "rgba(170,215,255,0.65)";
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(cx - r, cy - r, size, size, 9);
    c.fill();
    c.shadowBlur = 0;
    c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.18)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(cx - r + 6, cy - r + 2);
    c.lineTo(cx + r - 6, cy - r + 2);
    c.stroke();
    c.fillStyle = "#eaf4ff";
    c.font = `900 ${size * 0.44}px "Arial",sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(label, cx, cy + 1);
    c.restore();
  }

  // round arrow button
  drawCircleBtn(c, glyph, cx, cy, r) {
    c.save();
    c.shadowColor = "rgba(92,255,157,0.8)";
    c.shadowBlur = 10;
    const bg = c.createRadialGradient(cx - r * 0.3, cy - r * 0.4, 2, cx, cy, r);
    bg.addColorStop(0, "rgba(26,60,72,0.95)");
    bg.addColorStop(1, "rgba(9,22,40,0.95)");
    c.fillStyle = bg;
    c.strokeStyle = "#5cff9d";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.stroke();
    c.fillStyle = "#5cff9d";
    c.font = `900 ${r}px "Arial",sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(glyph, cx, cy + 1);
    c.restore();
  }

  // set the context font (weight 900) so text fits within maxWidth
  fontToFit(c, text, maxWidth, size, family) {
    let s = size;
    c.font = `900 ${s}px ${family}`;
    while (s > 20 && c.measureText(text).width > maxWidth) {
      s -= 2;
      c.font = `900 ${s}px ${family}`;
    }
  }

  // full-screen help overlay: how to play + superpower effects
  drawInfoOverlay(c, mouse, time) {
    c.save();
    c.fillStyle = "rgba(2,4,12,0.8)";
    c.fillRect(0, 0, DIM_X, DIM_Y);

    const x = 360, y = 130, w = 1200, h = 830;
    c.shadowColor = "rgba(92,255,157,0.6)";
    c.shadowBlur = 30;
    c.fillStyle = "rgba(6,10,28,0.98)";
    c.strokeStyle = "#5cff9d";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(x, y, w, h, 24);
    c.fill();
    c.shadowBlur = 0;
    c.stroke();

    // title
    c.font = FONT_BIG;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillStyle = "#5cff9d";
    c.shadowColor = "rgba(92,255,157,0.8)";
    c.shadowBlur = 14;
    c.fillText("HOW TO PLAY", x + w / 2, y + 52);
    c.shadowBlur = 0;

    // close button
    const bx = x + w - 58, by = y + 22, bs = 46;
    const hov = mouse && mouse.x >= bx && mouse.x <= bx + bs && mouse.y >= by && mouse.y <= by + bs;
    c.fillStyle = hov ? "rgba(255,80,80,0.95)" : "rgba(255,80,80,0.55)";
    c.shadowColor = "rgba(255,80,80,0.7)";
    c.shadowBlur = hov ? 14 : 0;
    c.beginPath();
    c.roundRect(bx, by, bs, bs, 12);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = "#ffffff";
    c.font = '700 26px "Arial",sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("\u2715", bx + bs / 2, by + bs / 2 + 1);

    // sections (tight spacing so nothing overflows the panel)
    let yy = y + 86;
    const section = (heading, text) => {
      c.font = FONT_HUD;
      c.textAlign = "left";
      c.textBaseline = "alphabetic";
      c.fillStyle = "#5cff9d";
      c.fillText(heading, x + 50, yy);
      yy += 28;
      c.font = FONT_SMALL;
      c.fillStyle = "#cfe9ff";
      const lines = wrapText(c, text, w - 100);
      for (const ln of lines) {
        c.fillText(ln, x + 50, yy);
        yy += 22;
      }
      yy += 10;
    };

    section(
      "OBJECTIVE",
      "Eat the dots to score points. The first player to reach the target points wins. If all the dots are eaten or 60 seconds pass, they come back."
    );
    section(
      "GHOSTS",
      "Red ghosts chase the nearest player and kill on contact. After dying you wait 5 seconds and respawn at your corner. A red warning ring marks where a new ghost will appear. In APOCALYPSE there is no respawn!"
    );
    section(
      "CONTROLS",
      "Player1 moves with WASD, Player2 with the Arrow Keys. In the menu: \u25C0 \u25B6 change mode, \u25B2 \u25BC change map, click the Player1/Player2 cards to switch between PLAYER and BOT, ENTER or the START button begins the match, ESC returns to the menu."
    );

    // superpowers with icons
    c.font = FONT_HUD;
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    c.fillStyle = "#5cff9d";
    c.fillText("SUPERPOWERS", x + 50, yy);
    yy += 28;
    c.font = FONT_SMALL;
    c.fillStyle = "#9fb3d8";
    c.fillText("Power-ups last 20 seconds. A colored ring means a superpower is active!", x + 50, yy);
    yy += 28;
    const powerInfo = [
      [P_MAGNETE, "MAGNET", "Attracts all the dots near you"],
      [P_MOLT, "DOUBLE POINTS", "Every dot is worth x2"],
      [P_WATCHD, "WATCHDOG", "You can eat other players (+50 points each) and you move faster"],
      [P_GHOSTB, "GHOSTBUSTER", "You can eat ghosts (+20 points each)"],
    ];
    for (const [idx, name, desc] of powerInfo) {
      this.drawPowerIcon(c, idx, x + 72, yy + 16, 30, time);
      c.fillStyle = POWER_COLORS[idx];
      c.fillText(name, x + 108, yy + 8);
      c.fillStyle = "#cfe9ff";
      c.fillText("\u2014 " + desc, x + 108, yy + 30);
      yy += 44;
    }
    yy += 2;

    section(
      "GAME MODES",
      "There are 14 modes, from NORMAL to SPECTRE, each one described in the menu when selected. All modes are played by 4 players."
    );

    // close hint
    c.font = FONT_SMALL;
    c.textAlign = "center";
    c.fillStyle = "#7d8db5";
    c.fillText("[ click anywhere or press ESC to close ]", x + w / 2, y + h - 26);
    c.restore();
  }

  // vector mini-map of the selected maze, centered on (cx, topY)
  drawMiniMap(c, mapIndex, cx, topY, cell) {
    const w = COLONNE * cell;
    const h = RIGHE * cell;
    const x0 = cx - w / 2;
    c.save();
    c.fillStyle = "rgba(255,255,255,0.04)";
    c.beginPath();
    c.roundRect(x0 - 8, topY - 8, w + 16, h + 16, 10);
    c.fill();
    for (let i = 0; i < RIGHE; i++)
      for (let j = 0; j < COLONNE; j++) {
        if (MAPS[mapIndex][i][j] !== "1") continue;
        c.fillStyle = "#1d4f7a";
        c.strokeStyle = "rgba(46,199,255,0.85)";
        c.lineWidth = 1;
        c.beginPath();
        c.roundRect(x0 + j * cell + 1, topY + i * cell + 1, cell - 2, cell - 2, 3);
        c.fill();
        c.stroke();
      }
    // spawn positions of the 4 players
    for (let k = 0; k < 4; k++) {
      const d = PLAYER_DEFS[k];
      c.fillStyle = rgb(d.col);
      c.shadowColor = rgb(d.col);
      c.shadowBlur = 4;
      c.beginPath();
      c.arc(x0 + d.y * cell + cell / 2, topY + d.x * cell + cell / 2, cell * 0.28, 0, Math.PI * 2);
      c.fill();
      c.shadowBlur = 0;
    }
    c.restore();
  }

  // ----------------------------------------------------------- end screen
  drawEnd(c, g, time) {
    c.drawImage(this.bgLayer, 0, 0);
    const n = g.numPlayer;
    const l = 600;
    const rowH = n <= 4 ? 100 : 64;
    const h = 140 + n * rowH + 40;
    const x = (DIM_X - l) / 2;
    const y = (DIM_Y - h) / 2;
    c.save();
    c.shadowColor = "rgba(92,255,157,0.8)";
    c.shadowBlur = 24;
    const eg = c.createLinearGradient(x, y, x, y + h);
    eg.addColorStop(0, "rgba(10,16,38,0.95)");
    eg.addColorStop(1, "rgba(5,8,22,0.92)");
    c.fillStyle = eg;
    c.strokeStyle = "#5cff9d";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(x, y, l, h, 22);
    c.fill();
    c.shadowBlur = 0;
    c.stroke();
    c.fillStyle = "#5cff9d";
    c.beginPath();
    c.roundRect(x + 14, y + 8, l - 28, 5, 3);
    c.fill();

    for (let i = 0; i < n; i++) {
      const p = g.players[i];
      const rowY = y + 120 + i * rowH;
      const col = rgb(p.col);
      c.font = FONT_HUD;
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillStyle = col;
      c.shadowColor = col;
      c.shadowBlur = 8;
      c.fillText(p.nome, x + 50, rowY);
      c.shadowBlur = 0;
      c.fillStyle = "#ffffff";
      let scoreText = `${p.score}`;
      if (p.score >= g.puntiVittoria) scoreText = `${p.score} WINNER`;
      c.fillStyle = p.score >= g.puntiVittoria ? "#ffe14d" : "#ffffff";
      c.fillText(scoreText, x + 200, rowY);
    }

    c.font = FONT_TITLE;
    c.textAlign = "center";
    c.fillStyle = "#5cff9d";
    c.shadowColor = "rgba(92,255,157,0.8)";
    c.shadowBlur = 20;
    c.fillText("LEADERBOARD", DIM_X / 2, y - 60);

    const pulse = 0.55 + 0.45 * Math.sin(time / 350);
    c.font = FONT_BIG;
    c.fillStyle = `rgba(92,255,157,${pulse})`;
    c.fillText("PRESS ENTER TO RETURN", DIM_X / 2, DIM_Y - 130);
    c.restore();
  }

  // ----------------------------------------------------------- loading
  drawLoading(c, time) {
    c.drawImage(this.bgLayer, 0, 0);
    c.save();
    c.font = FONT_TITLE;
    c.textAlign = "center";
    const tg = c.createLinearGradient(0, 420, 0, 500);
    tg.addColorStop(0, "#eafff5");
    tg.addColorStop(1, "#35e69c");
    c.fillStyle = tg;
    c.shadowColor = "#2ee6a8";
    c.shadowBlur = 28;
    c.fillText("PACMAN BATTLE ROYALE", DIM_X / 2, DIM_Y / 2 - 40);
    c.font = FONT_HUD;
    c.fillStyle = "#9fb3d8";
    const dots = ".".repeat(1 + (Math.floor(time / 300) % 3));
    c.fillText("LOADING" + dots, DIM_X / 2, DIM_Y / 2 + 60);
    c.restore();
  }

  // ----------------------------------------------------------- game scene
  drawGame(c, g, time) {
    c.drawImage(this.bgLayer, 0, 0);
    c.drawImage(this.wallLayer, 0, 0);
    this.drawDots(c, g, time);
    this.drawSpawnWarning(c, g, time);
    for (const o of g.obj) this.drawPowerObject(c, g, o, time);
    this.drawPortals(c, g, time);
    if (g.mod === M_DARK_HOLE) this.drawVortex(c, time);
    for (const p of g.players) this.drawPlayer(c, p, time);
    for (const gh of g.ghosts) this.drawGhost(c, gh, time);
    this.drawHud(c, g, time);
  }

  // swirling gravitational vortex at the center of the maze (DARK HOLE mode)
  drawVortex(c, time) {
    const cx = DIM_X / 2;
    const cy = OFF_Y + (RIGHE * DIM_OBJ) / 2;
    c.save();
    c.translate(cx, cy);
    const rot = time / 700;
    c.strokeStyle = "rgba(165,125,255,0.85)";
    c.shadowColor = "rgba(165,125,255,0.8)";
    c.shadowBlur = 14;
    c.lineWidth = 3;
    for (let arm = 0; arm < 3; arm++) {
      const a0 = rot + (arm * Math.PI * 2) / 3;
      c.beginPath();
      for (let t = 0; t <= 1; t += 0.05) {
        const r = 6 + t * 72;
        const a = a0 + t * 4.4;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (t === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    }
    // particles spiraling inward
    c.fillStyle = "rgba(205,175,255,0.9)";
    c.shadowBlur = 8;
    for (let i = 0; i < 8; i++) {
      const ph = (time / 950 + i * 0.125) % 1;
      const r = 10 + 66 * (1 - ph);
      const a = time / 420 - ph * 6 + i * 1.4;
      c.beginPath();
      c.arc(Math.cos(a) * r, Math.sin(a) * r, 3, 0, Math.PI * 2);
      c.fill();
    }
    // dark core
    const pulse = 1 + 0.12 * Math.sin(time / 260);
    c.shadowBlur = 22;
    c.fillStyle = "rgba(12,8,30,0.9)";
    c.beginPath();
    c.arc(0, 0, 10 * pulse, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = "rgba(165,125,255,0.7)";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 12 * pulse, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  // red warning ring where the next ghost will spawn (last 3 seconds)
  drawSpawnWarning(c, g, time) {
    if (!g.pendingSpawn) return;
    if (g.tGenFantasmi <= 0) return;
    if (g.numFantasmi >= g.maxFantasmi) return;
    const intensity = 1 - Math.min(1, g.tGenFantasmi / 3000);
    const { px, py } = this.fieldToScreen(g.pendingSpawn.x, g.pendingSpawn.y);
    const pulse = 0.5 + 0.5 * Math.sin(time / 110);
    c.save();
    c.translate(px, py);
    c.globalAlpha = 0.45 + 0.55 * intensity;
    c.shadowColor = "rgba(255,60,60,0.95)";
    c.shadowBlur = 18;
    c.strokeStyle = "#ff5050";
    c.lineWidth = 3;
    c.setLineDash([7, 5]);
    c.beginPath();
    c.arc(0, 0, 21 + 4 * pulse, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = "#ff5050";
    c.font = '900 30px "Arial Black","Arial",sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("!", 0, 2);
    // expanding ring
    const ring = (time % 900) / 900;
    c.globalAlpha = (0.5 - 0.5 * ring) * (0.5 + 0.5 * intensity);
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 8 + ring * 20, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
}

// word wrap that mirrors the original write_text() behavior
function wrapText(c, text, maxWidth) {
  const lines = [];
  const words = text.split(" ");
  let current = "";
  for (let word of words) {
    // '/' inside a word forces a paragraph break
    while (word.includes("/")) {
      const idx = word.indexOf("/");
      const before = word.slice(0, idx);
      word = word.slice(idx + 1);
      if (before) {
        const w = c.measureText(before).width;
        if (current && c.measureText(current).width + 8 + w > maxWidth) {
          lines.push(current);
          current = "";
        }
        current = current ? current + " " + before : before;
      }
      lines.push(current);
      current = "";
      lines.push(""); // blank line (double height in original)
    }
    if (!word) continue;
    const w = c.measureText(word).width;
    if (current && c.measureText(current).width + 8 + w > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = current ? current + " " + word : word;
    }
  }
  if (current) lines.push(current);
  return lines;
}
