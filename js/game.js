// Pacman Battle Royale 2 — Modern
// Game logic: a faithful 1:1 port of the original C/Allegro code.
// All rules, values, timings, quirks and the AI are preserved.
// Only the rendering (render.js) and the audio (audio.js) are new.

import {
  RIGHE, COLONNE, DIM_OBJ, OFF_X, OFF_Y,
  DX, GIU, SX, SU, OBJ_BLOCCO, OBJ_PUNTO,
  P_MAGNETE, P_MOLT, P_GHOSTB, P_WATCHD, NUM_POTERI,
  M_NORMAL, M_NIGHTMARE, M_TERMINATOR, M_CHAOS, M_ATTRACTION, M_SPEED_UP,
  M_PARADISE, M_ORIGINAL, M_SUPERPOWER, M_WATCHDOGS, M_GHOSTBUSTERS,
  M_APOCALYPSE, M_DARK_HOLE, M_SPECTRE,
  MOD_NAMES, MOD_DESCS, POWERS, PLAYER_DEFS, PORTAL_DEFS,
} from "./constants.js";
import { MAPS } from "./maps.js";

export const rand = (min, max) => min + Math.floor(Math.random() * (max + 1 - min));

export class Game {
  constructor(input) {
    this.input = input;

    // menu selection
    this.mod = 0;
    this.map = 0;
    this.contMenu = 0;
    this.gioco = 0;

    // rules
    this.puntiVittoria = 500;
    this.maxTResetPunti = 60000;
    this.tResetPunti = 60000;
    this.basicMult = 1;
    this.noRespawn = 0;

    // ghosts
    this.numFantasmi = 0;
    this.maxFantasmi = 4;
    this.maxTGenFantasmi = 15000;
    this.tGenFantasmi = 15000;
    this.speedFantasma = 300;
    this.ghosts = [];
    this.pendingSpawn = null; // next ghost spawn point (shown 3s in advance)

    // players
    this.players = PLAYER_DEFS.map((d, i) => ({
      nome: d.nome,
      score: 0,
      inizioX: d.x,
      inizioY: d.y,
      x: d.x,
      y: d.y,
      comandi: i,
      attesa: 0,
      vita: 1,
      dir: 0,
      umano: i === 0 ? 1 : 0, // by default only Player1 is human, the rest are BOTs
      potere: [0, 0, 0, 0],
      mult: 1,
      speed: 250,
      morti: 0,
      fantasmiMangiati: 0,
      giocatoriMangiati: 0,
      poteriRaccolti: 0,
      bufDir: -1,
      col: d.col,
      timer: 0,
      lastMove: 0,
    }));
    this.numPlayer = 4;
    this.tRespawn = 5000;
    this.spawnCasuale = 0;
    this.basicSpeedPlayer = 250;

    // powers
    this.poteriDisable = [0, 0, 0, 0];
    this.tGenPoteri = 15000;
    this.maxTGenPoteri = 15000;
    this.durataObjPotere = 15000;
    this.disabilitaPoteri = 0;
    this.obj = [];

    // portals
    this.portals = PORTAL_DEFS.map((p) => ({ ...p }));
    this.numPortali = 0;
    this.maxTCambioPortali = -1;
    this.tCambioPortali = -1;
    this.maxPortali = 0;

    // superpower mode
    this.tRandomPower = 15000;
    this.maxTRandomPower = 15000;

    this.pos = [];
    for (let i = 0; i < RIGHE; i++) this.pos.push(new Array(COLONNE).fill(0));
  }

  // ---------------------------------------------------------------- init
  initGame() {
    this.basicSpeedPlayer = 250;
    for (let i = 0; i < 8; i++) {
      const p = this.players[i];
      p.x = p.inizioX;
      p.y = p.inizioY;
      p.score = 0;
      p.vita = 1;
      p.dir = 0;
      p.attesa = 0;
      p.potere = [0, 0, 0, 0];
      p.speed = this.basicSpeedPlayer;
      p.morti = 0;
      p.fantasmiMangiati = 0;
      p.giocatoriMangiati = 0;
      p.poteriRaccolti = 0;
      p.bufDir = -1;
      p.timer = 0;
      p.mult = 1;
      p.lastMove = 0;
    }
    for (let i = 0; i < RIGHE; i++)
      for (let j = 0; j < COLONNE; j++) {
        this.pos[i][j] = MAPS[this.map][i][j] === "1" ? OBJ_BLOCCO : 0;
        if (this.pos[i][j] === 0) this.pos[i][j] = OBJ_PUNTO;
      }
    this.numFantasmi = 1;
    this.maxFantasmi = 4;
    this.maxTGenFantasmi = 15000;
    this.tGenFantasmi = this.maxTGenFantasmi;
    this.speedFantasma = 300;
    this.tRespawn = 5000;
    this.spawnCasuale = 0;
    this.maxTGenPoteri = 15000;
    this.tGenPoteri = this.maxTGenPoteri;
    this.durataObjPotere = 15000;
    this.obj = [];
    this.disabilitaPoteri = 0;
    this.poteriDisable = [0, 0, 0, 0];
    this.maxTCambioPortali = -1;
    this.tCambioPortali = this.maxTCambioPortali;
    this.numPortali = 0;
    this.maxPortali = 0;
    this.puntiVittoria = 500;
    this.maxTResetPunti = 60000;
    this.tResetPunti = this.maxTResetPunti;
    this.numPlayer = 4;
    this.basicMult = 1;
    this.noRespawn = 0;
    this.maxTRandomPower = 15000;
    this.tRandomPower = this.maxTRandomPower;
  }

  initMod() {
    const m = this.mod;
    if (m === M_NIGHTMARE) {
      this.maxFantasmi = 8;
      this.maxTGenFantasmi = 10000;
      this.tGenFantasmi = this.maxTGenFantasmi;
    }
    if (m === M_TERMINATOR) {
      this.maxFantasmi = 1;
      this.speedFantasma = Math.floor(this.speedFantasma / 2);
      this.maxTGenFantasmi = 0;
    }
    if (m === M_CHAOS) {
      this.numPortali = 0;
      this.maxPortali = 4;
      this.maxTCambioPortali = 15000;
      this.tCambioPortali = 0;
    }
    if (m === M_ATTRACTION) {
      for (let i = 0; i < this.numPlayer; i++) this.players[i].potere[P_MAGNETE] = -1;
      this.poteriDisable[P_MAGNETE] = 1;
      this.puntiVittoria = 1000;
    }
    if (m === M_SPEED_UP) {
      this.speedFantasma = Math.floor(this.speedFantasma / 2);
      this.basicSpeedPlayer = Math.floor(this.basicSpeedPlayer / 2);
      for (let i = 0; i < this.numPlayer; i++)
        this.players[i].speed = Math.floor(this.players[i].speed / 2);
    }
    if (m === M_PARADISE) {
      this.maxFantasmi = 0;
      this.numFantasmi = 0;
    }
    if (m === M_ORIGINAL) {
      this.disabilitaPoteri = 1;
    }
    if (m === M_SUPERPOWER) {
      this.tRandomPower = 0;
      this.disabilitaPoteri = 1;
    }
    if (m === M_WATCHDOGS) {
      this.disabilitaPoteri = 1;
      this.basicMult = 0;
      for (let i = 0; i < 2; i++) {
        let num;
        do num = rand(0, this.numPlayer - 1);
        while (this.players[num].potere[P_WATCHD] === -1);
        this.players[num].potere[P_WATCHD] = -1;
      }
      for (let i = 0; i < 2; i++) {
        let num;
        do num = rand(0, this.numPlayer - 1);
        while (this.players[num].potere[P_GHOSTB] === -1 || this.players[num].potere[P_WATCHD] === -1);
        this.players[num].potere[P_GHOSTB] = -1;
      }
      for (let i = 0; i < this.numPlayer; i++) this.players[i].mult = 0;
      this.maxTGenFantasmi = 5000;
      this.tGenFantasmi = this.maxTGenFantasmi;
    }
    if (m === M_GHOSTBUSTERS) {
      this.maxFantasmi = 30;
      this.maxTGenFantasmi = 500;
      this.tGenFantasmi = this.maxTGenFantasmi;
      this.disabilitaPoteri = 1;
      for (let i = 0; i < this.numPlayer; i++) {
        this.players[i].mult = 0;
        this.players[i].potere[P_GHOSTB] = -1;
      }
      this.basicMult = 0;
      this.puntiVittoria = 1000;
    }
    if (m === M_APOCALYPSE) {
      this.maxFantasmi = 99;
      this.maxTGenFantasmi = 5000;
      this.tGenFantasmi = this.maxTGenFantasmi;
      this.disabilitaPoteri = 1;
      for (let i = 0; i < this.numPlayer; i++) this.players[i].mult = 0;
      this.basicMult = 0;
      this.noRespawn = 1;
      this.speedFantasma = 600;
    }
    if (m === M_DARK_HOLE) {
      // nothing special at init
    }
    if (m === M_SPECTRE) {
      this.maxTGenFantasmi = 0;
      this.numFantasmi = 3;
      this.maxFantasmi = 6;
    }
  }

  // ---------------------------------------------------------------- ticker (1ms timer in the original)
  tick(dt) {
    if (this.gioco !== 1) return;
    let i, k;
    for (i = 0; i < this.numPlayer; i++) {
      const p = this.players[i];
      if (p.timer > 0) p.timer = Math.max(0, p.timer - dt);
      if (p.attesa > 0) p.attesa = Math.max(0, p.attesa - dt);
      for (k = 0; k < NUM_POTERI; k++)
        if (p.potere[k] > 0) {
          p.potere[k] = Math.max(0, p.potere[k] - dt);
          if (p.potere[P_WATCHD] === 0) p.speed = this.basicSpeedPlayer;
        }
      p.lastMove += dt;
    }
    for (i = 0; i < this.numFantasmi; i++) {
      const g = this.ghosts[i];
      if (g.timer > 0) g.timer = Math.max(0, g.timer - dt);
      if (g.teletrasporto === 1 && g.tTeletrasporto > 0)
        g.tTeletrasporto = Math.max(0, g.tTeletrasporto - dt);
    }
    for (i = 0; i < this.obj.length; i++)
      if (this.obj[i].durata > 0) this.obj[i].durata = Math.max(0, this.obj[i].durata - dt);
    if (this.tGenFantasmi > 0) this.tGenFantasmi = Math.max(0, this.tGenFantasmi - dt);
    if (this.tGenPoteri > 0) this.tGenPoteri = Math.max(0, this.tGenPoteri - dt);
    if (this.tResetPunti > 0) this.tResetPunti = Math.max(0, this.tResetPunti - dt);
    if (this.mod === M_SUPERPOWER && this.tRandomPower > 0)
      this.tRandomPower = Math.max(0, this.tRandomPower - dt);
    if (this.tCambioPortali > 0) this.tCambioPortali = Math.max(0, this.tCambioPortali - dt);
  }

  // ---------------------------------------------------------------- helpers
  finePartita() {
    for (let i = 0; i < this.numPlayer; i++)
      if (this.players[i].score >= this.puntiVittoria) return true;
    return false;
  }

  contaPunti() {
    let num = 0;
    for (let i = 0; i < RIGHE; i++)
      for (let j = 0; j < COLONNE; j++) if (this.pos[i][j] === OBJ_PUNTO) num++;
    return num;
  }

  checkPortalCollision(i, j) {
    for (let k = 0; k < this.numPortali; k++) {
      if (this.portals[k].x1 === i && this.portals[k].y1 === j) return k;
      if (this.portals[k].x2 === i && this.portals[k].y2 === j) return k;
    }
    return -1;
  }

  checkPowerCollision(i, j) {
    for (let k = 0; k < this.obj.length; k++)
      if (this.obj[k].x === i && this.obj[k].y === j) return k;
    return -1;
  }

  checkPlayerCollision(i, j) {
    for (let k = 0; k < this.numPlayer; k++)
      if (this.players[k].x === i && this.players[k].y === j) return k;
    return -1;
  }

  checkOtherPlayerCollision(i, j, self) {
    for (let k = 0; k < this.numPlayer; k++)
      if (this.players[k].x === i && this.players[k].y === j && k !== self) return k;
    return -1;
  }

  checkPlayerAlive() {
    let num = 0;
    for (let k = 0; k < this.numPlayer; k++) if (this.players[k].vita > 0) num++;
    return num;
  }

  checkGhostCollision(i, j) {
    for (let k = 0; k < this.numFantasmi; k++)
      if (this.ghosts[k].x === i && this.ghosts[k].y === j) return k;
    return -1;
  }

  resetPunti() {
    if (this.tResetPunti === 0 || this.contaPunti() === 0) {
      this.tResetPunti = this.maxTResetPunti;
      for (let i = 0; i < RIGHE; i++)
        for (let j = 0; j < COLONNE; j++)
          if (this.pos[i][j] === 0) this.pos[i][j] = OBJ_PUNTO;
    }
  }

  // ---------------------------------------------------------------- spawning
  generazionePotere() {
    let x, y;
    do {
      x = rand(1, RIGHE - 2);
      y = rand(1, COLONNE - 2);
    } while (
      this.pos[x][y] === OBJ_BLOCCO ||
      this.checkPlayerCollision(x, y) >= 0 ||
      this.checkPowerCollision(x, y) >= 0
    );
    let premio;
    do premio = rand(0, NUM_POTERI - 1);
    while (this.poteriDisable[premio] === 1);
    this.obj.push({ x, y, premio, durata: this.durataObjPotere });
  }

  generazioneFantasma() {
    let x, y;
    if (
      this.pendingSpawn &&
      this.pos[this.pendingSpawn.x][this.pendingSpawn.y] !== OBJ_BLOCCO &&
      this.checkPlayerCollision(this.pendingSpawn.x, this.pendingSpawn.y) < 0
    ) {
      // spawn exactly where the warning ring was shown
      x = this.pendingSpawn.x;
      y = this.pendingSpawn.y;
    } else {
      do {
        x = rand(1, RIGHE - 2);
        y = rand(1, COLONNE - 2);
      } while (this.pos[x][y] === OBJ_BLOCCO || this.checkPlayerCollision(x, y) >= 0);
    }
    this.pendingSpawn = null;
    const g = {
      x, y,
      bersaglio: 0,
      bufMov: 0,
      teletrasporto: this.mod !== M_SPECTRE ? 0 : 1,
      dir: 0,
      speed: this.speedFantasma,
      timer: 0,
      tTeletrasporto: 0,
      maxTTeletrasporto: 0,
      col: [255, 0, 0],
    };
    if (this.mod === M_SPECTRE) {
      g.maxTTeletrasporto = 8000 + rand(0, 4000);
      g.tTeletrasporto = g.maxTTeletrasporto;
    }
    this.ghosts.push(g);
    this.numFantasmi++;
  }

  // ---------------------------------------------------------------- mode rules (every frame)
  gestioneMod() {
    if (this.mod === M_SUPERPOWER && this.tRandomPower === 0) {
      let tempToggle = -1;
      this.tRandomPower = this.maxTRandomPower;
      for (let i = 0; i < this.numPlayer; i++) {
        const p = this.players[i];
        for (let j = 0; j < NUM_POTERI; j++)
          if (p.potere[j] === -1) {
            p.potere[j] = 0;
            tempToggle = i;
          }
        let tempPot;
        do tempPot = rand(0, NUM_POTERI - 1);
        while (tempPot === tempToggle);
        p.potere[tempPot] = -1;
      }
    }
    if (this.mod === M_APOCALYPSE)
      if (this.checkPlayerAlive() === 1)
        for (let i = 0; i < this.numPlayer; i++)
          if (this.players[i].vita > 0) this.players[i].score = this.puntiVittoria;
    if (this.mod === M_DARK_HOLE)
      for (let i = 0; i < this.numPlayer; i++) {
        // gravity: pull toward the center; strong at the center, weak at the edges
        const p = this.players[i];
        const cx = (RIGHE - 1) / 2;
        const cy = (COLONNE - 1) / 2;
        const r = Math.hypot(Math.abs(p.x - cx) / cx, Math.abs(p.y - cy) / cy) / Math.SQRT2;
        const pull = 50 * (1 - r); // 0 at the edges -> 50 at the center
        let toward = 0; // +1 moving toward the center, -1 moving away
        if (p.dir === GIU) toward = p.x < cx ? 1 : p.x > cx ? -1 : 0;
        if (p.dir === SU) toward = p.x > cx ? 1 : p.x < cx ? -1 : 0;
        if (p.dir === DX) toward = p.y < cy ? 1 : p.y > cy ? -1 : 0;
        if (p.dir === SX) toward = p.y > cy ? 1 : p.y < cy ? -1 : 0;
        if (toward >= 0) {
          // moving toward the center: faster (smaller ms per cell)
          p.speed = Math.floor((this.basicSpeedPlayer * (100 - toward * pull)) / 100);
        } else {
          // moving away from the center: slower, even far from the center
          p.speed = Math.floor((this.basicSpeedPlayer * (100 + 20 + 30 * (1 - r))) / 100);
        }
        if (p.timer > p.speed) p.speed = p.timer;
      }
  }

  gestionePortali() {
    if (this.tCambioPortali === 0) {
      if (this.numPortali < this.maxPortali) this.numPortali++;
      for (let i = 0; i < this.numPortali; i++) {
        let x, y;
        do {
          x = rand(1, RIGHE - 2);
          y = rand(1, COLONNE - 2);
        } while (
          this.pos[x][y] === OBJ_BLOCCO ||
          this.checkPlayerCollision(x, y) >= 0 ||
          this.checkPortalCollision(x, y) >= 0
        );
        this.portals[i].x1 = x;
        this.portals[i].y1 = y;
        do {
          x = rand(1, RIGHE - 2);
          y = rand(1, COLONNE - 2);
        } while (
          this.pos[x][y] === OBJ_BLOCCO ||
          this.checkPlayerCollision(x, y) >= 0 ||
          this.checkPortalCollision(x, y) >= 0
        );
        this.portals[i].x2 = x;
        this.portals[i].y2 = y;
      }
      this.tCambioPortali = this.maxTCambioPortali;
    }
  }

  gestionePoteri() {
    for (let i = 0; i < this.obj.length; ) {
      if (this.obj[i].durata === 0) this.obj.splice(i, 1);
      else i++;
    }
  }

  // ---------------------------------------------------------------- players
  mortePlayer(num) {
    const p = this.players[num];
    p.vita = 0;
    if (this.spawnCasuale === 0) {
      p.x = p.inizioX;
      p.y = p.inizioY;
    } else {
      do {
        p.x = rand(1, RIGHE - 2);
        p.y = rand(1, COLONNE - 2);
      } while (
        this.pos[p.x][p.y] === OBJ_BLOCCO ||
        this.checkGhostCollision(p.x, p.y) >= 0
      );
    }
    p.attesa = this.tRespawn;
    for (let i = 0; i < NUM_POTERI; i++) if (p.potere[i] > 0) p.potere[i] = 0;
    p.mult = 1;
    p.bufDir = -1;
    p.timer = 0;
  }

  checkPower(num) {
    const p = this.players[num];
    for (let i = 0; i < NUM_POTERI; i++) {
      if (p.potere[i] > 0 || p.potere[i] < 0) {
        if (i === P_MAGNETE) {
          const eff = POWERS[i].effetto;
          for (let a = -eff; a <= eff; a++)
            for (let b = -eff; b <= eff; b++) {
              const nx = p.x + a;
              const ny = p.y + b;
              if (
                nx >= 0 && nx < RIGHE && ny >= 0 && ny < COLONNE &&
                this.pos[nx][ny] === OBJ_PUNTO
              ) {
                this.pos[nx][ny] = 0;
                p.score += p.mult;
              }
            }
        }
        if (i === P_MOLT) {
          p.mult = p.mult * POWERS[i].effetto;
        }
        if (i === P_GHOSTB) {
          const ghost = this.checkGhostCollision(p.x, p.y);
          if (ghost >= 0) {
            this.ghosts.splice(ghost, 1);
            this.numFantasmi--;
            p.score += POWERS[i].effetto;
            this.tGenFantasmi = this.maxTGenFantasmi;
          }
        }
        if (i === P_WATCHD) {
          const k = this.checkOtherPlayerCollision(p.x, p.y, num);
          if (k >= 0 && this.players[k].vita > 0 && this.players[k].potere[P_WATCHD] === 0) {
            this.mortePlayer(k);
            p.score += POWERS[i].effetto;
          }
          if (this.mod !== M_DARK_HOLE)
            p.speed = Math.floor((this.basicSpeedPlayer * 80) / 100);
        } else {
          p.speed = this.basicSpeedPlayer;
        }
      }
    }
  }

  // ---------------------------------------------------------------- CPU AI (ported 1:1)
  aiMove(num) {
    const p = this.players[num];
    const pos = this.pos;

    const direzioniPossibili = (a, b) => {
      let vie = 0;
      if (pos[a - 1][b] !== OBJ_BLOCCO) vie++;
      if (pos[a + 1][b] !== OBJ_BLOCCO) vie++;
      if (pos[a][b + 1] !== OBJ_BLOCCO) vie++;
      if (pos[a][b - 1] !== OBJ_BLOCCO) vie++;
      return vie;
    };

    const calcolaValore = (x, y) => {
      let v = 0;
      if (pos[x][y] === OBJ_PUNTO) v++;
      const gh = this.checkGhostCollision(x, y);
      if (gh >= 0 && p.potere[P_GHOSTB] === 0) v -= 200;
      if (gh >= 0 && p.potere[P_GHOSTB] !== 0) v += 100;
      if (this.checkPowerCollision(x, y) >= 0) v += 50;
      const pl = this.checkPlayerCollision(x, y);
      if (pl >= 0 && this.players[pl].potere[P_WATCHD] !== 0 && p.potere[P_WATCHD] === 0) v -= 100;
      if (pl >= 0 && this.players[pl].potere[P_WATCHD] === 0 && p.potere[P_WATCHD] !== 0) v += 100;
      return v;
    };

    // only one/two ways: pick a random valid direction (never reverse)
    if (direzioniPossibili(p.x, p.y) < 3) {
      let k1, k2, dir;
      do {
        k1 = 0;
        k2 = 0;
        dir = rand(0, 3);
        if (dir === DX && p.dir !== SX) { k1 = 0; k2 = 1; }
        if (dir === GIU && p.dir !== SU) { k1 = 1; k2 = 0; }
        if (dir === SX && p.dir !== DX) { k1 = 0; k2 = -1; }
        if (dir === SU && p.dir !== GIU) { k1 = -1; k2 = 0; }
      } while ((k1 === 0 && k2 === 0) || pos[p.x + k1][p.y + k2] === OBJ_BLOCCO);
      p.dir = dir;
      return;
    }

    // junction: score every path recursively (depth up to 2)
    let percorso = Array.from({ length: RIGHE }, () => new Array(COLONNE).fill(0));
    const val = [0, 0, 0, 0];
    const tempX = new Array(12).fill(0);
    const tempY = new Array(12).fill(0);
    let deep = 0;

    const direzioniPossibiliPercorso = (a, b) => {
      let vie = 0;
      if (percorso[a - 1][b] !== 1) vie++;
      if (percorso[a + 1][b] !== 1) vie++;
      if (percorso[a][b + 1] !== 1) vie++;
      if (percorso[a][b - 1] !== 1) vie++;
      return vie;
    };

    const controllaVia = (x, y) => {
      let num = 0;
      while (direzioniPossibili(x, y) < 3 && direzioniPossibiliPercorso(x, y) > 0) {
        let cambio = 0;
        if (pos[x][y] !== OBJ_BLOCCO) {
          num += calcolaValore(x, y);
          percorso[x][y] = 1;
        }
        if (cambio === 0 && pos[x - 1][y] !== OBJ_BLOCCO && percorso[x - 1][y] === 0) { x--; cambio = 1; }
        if (cambio === 0 && pos[x + 1][y] !== OBJ_BLOCCO && percorso[x + 1][y] === 0) { x++; cambio = 1; }
        if (cambio === 0 && pos[x][y + 1] !== OBJ_BLOCCO && percorso[x][y + 1] === 0) { y++; cambio = 1; }
        if (cambio === 0 && pos[x][y - 1] !== OBJ_BLOCCO && percorso[x][y - 1] === 0) { y--; cambio = 1; }
      }
      tempX[deep] = x;
      tempY[deep] = y;
      if (percorso[x][y] === 0) {
        num += calcolaValore(x, y);
        percorso[x][y] = 1;
      }
      return num;
    };

    const controllaViaDir = (x, y, dir, dirVia) => {
      let k1 = 0, k2 = 0;
      if (dir === DX) { k1 = 0; k2 = 1; }
      if (dir === GIU) { k1 = 1; k2 = 0; }
      if (dir === SX) { k1 = 0; k2 = -1; }
      if (dir === SU) { k1 = -1; k2 = 0; }
      if (pos[x + k1][y + k2] !== OBJ_BLOCCO && percorso[x + k1][y + k2] === 0) {
        percorso[x][y] = 1;
        x += k1;
        y += k2;
        val[dirVia] += controllaVia(x, y);
        return 1;
      } else {
        if (deep === 0) val[dirVia] = -1000;
        return -1;
      }
    };

    const controllaTutte = (profondita, dirVia) => {
      deep++;
      tempX[deep] = tempX[deep - 1];
      tempY[deep] = tempY[deep - 1];
      if (controllaViaDir(tempX[deep], tempY[deep], DX, dirVia) > 0 && deep < profondita)
        controllaTutte(profondita, dirVia);
      tempX[deep] = tempX[deep - 1];
      tempY[deep] = tempY[deep - 1];
      if (controllaViaDir(tempX[deep], tempY[deep], GIU, dirVia) > 0 && deep < profondita)
        controllaTutte(profondita, dirVia);
      tempX[deep] = tempX[deep - 1];
      tempY[deep] = tempY[deep - 1];
      if (controllaViaDir(tempX[deep], tempY[deep], SX, dirVia) > 0 && deep < profondita)
        controllaTutte(profondita, dirVia);
      tempX[deep] = tempX[deep - 1];
      tempY[deep] = tempY[deep - 1];
      if (controllaViaDir(tempX[deep], tempY[deep], SU, dirVia) > 0 && deep < profondita)
        controllaTutte(profondita, dirVia);
      deep--;
    };

    let profondita = 0;
    let direzioneTrovata = false;
    do {
      for (let a = 0; a < 4; a++) {
        for (let b = 0; b < RIGHE; b++)
          for (let c = 0; c < COLONNE; c++)
            percorso[b][c] = pos[b][c] === OBJ_BLOCCO ? 1 : 0;
        deep = 0;
        const dirVia = a;
        val[a] = 0;
        tempX[0] = p.x;
        tempY[0] = p.y;
        controllaViaDir(p.x, p.y, a, dirVia);
        if (val[dirVia] >= 0 && profondita > 0) controllaTutte(profondita, dirVia);
      }
      profondita++;
      direzioneTrovata =
        new Set(val).size === 4 &&
        (val[0] !== val[1] && val[0] !== val[2] && val[0] !== val[3]) &&
        (val[1] !== val[0] && val[1] !== val[2] && val[1] !== val[3]) &&
        (val[2] !== val[0] && val[2] !== val[1] && val[2] !== val[3]) &&
        (val[3] !== val[0] && val[3] !== val[1] && val[3] !== val[2]);
    } while (!direzioneTrovata && profondita < 3);

    let max = -1000;
    let bestWay = 0;
    for (let i = 0; i < 4; i++)
      if (val[i] >= max) {
        bestWay = i;
        max = val[i];
      }
    p.dir = bestWay;
  }

  // ---------------------------------------------------------------- player update (one frame)
  gestionePlayer(num) {
    const p = this.players[num];
    const pos = this.pos;

    // ghost kills you
    if (
      this.checkGhostCollision(p.x, p.y) >= 0 &&
      p.potere[P_GHOSTB] === 0 &&
      p.vita > 0
    ) {
      this.mortePlayer(num);
    }
    if (p.attesa === 0 && p.vita === 0 && this.noRespawn === 0) p.vita = 1;

    if (p.vita > 0) {
      // pick up power
      const pk = this.checkPowerCollision(p.x, p.y);
      if (pk >= 0) {
        const premio = this.obj[pk].premio;
        p.potere[premio] = POWERS[premio].durata;
        this.obj.splice(pk, 1);
      }
      this.checkPower(num);

      // human input (only WASD for Player1 and ARROW KEYS for Player2)
      if (p.umano === 1) {
        const inpt = this.input;
        if (p.comandi === 0) {
          if (inpt.isDown("KeyA")) p.bufDir = SX;
          if (inpt.isDown("KeyD")) p.bufDir = DX;
          if (inpt.isDown("KeyW")) p.bufDir = SU;
          if (inpt.isDown("KeyS")) p.bufDir = GIU;
        }
        if (p.comandi === 1) {
          if (inpt.isDown("ArrowLeft")) p.bufDir = SX;
          if (inpt.isDown("ArrowRight")) p.bufDir = DX;
          if (inpt.isDown("ArrowDown")) p.bufDir = GIU;
          if (inpt.isDown("ArrowUp")) p.bufDir = SU;
        }
      }

      // move
      if (p.timer === 0) {
        if (p.umano === 0) this.aiMove(num);

        if (p.bufDir === SX && pos[p.x][p.y - 1] !== OBJ_BLOCCO) { p.dir = SX; p.bufDir = -1; }
        if (p.bufDir === DX && pos[p.x][p.y + 1] !== OBJ_BLOCCO) { p.dir = DX; p.bufDir = -1; }
        if (p.bufDir === SU && pos[p.x - 1][p.y] !== OBJ_BLOCCO) { p.dir = SU; p.bufDir = -1; }
        if (p.bufDir === GIU && pos[p.x + 1][p.y] !== OBJ_BLOCCO) { p.dir = GIU; p.bufDir = -1; }
        if (p.dir === SX && pos[p.x][p.y - 1] !== OBJ_BLOCCO) { p.y--; p.lastMove = 0; }
        if (p.dir === DX && pos[p.x][p.y + 1] !== OBJ_BLOCCO) { p.y++; p.lastMove = 0; }
        if (p.dir === SU && pos[p.x - 1][p.y] !== OBJ_BLOCCO) { p.x--; p.lastMove = 0; }
        if (p.dir === GIU && pos[p.x + 1][p.y] !== OBJ_BLOCCO) { p.x++; p.lastMove = 0; }
        p.timer = p.speed;
        if (pos[p.x][p.y] === OBJ_PUNTO) {
          pos[p.x][p.y] = 0;
          p.score += p.mult;
        }
        this.checkPower(num);
        const portal = this.checkPortalCollision(p.x, p.y);
        if (portal >= 0) {
          const por = this.portals[portal];
          if (p.x === por.x1 && p.y === por.y1) {
            p.x = por.x2;
            p.y = por.y2;
          } else {
            p.x = por.x1;
            p.y = por.y1;
          }
          p.timer = 0;
        }
      }

      // interpolation offset (identical formula to the original)
      let offset = (DIM_OBJ * (p.speed - p.timer)) / p.speed - DIM_OBJ;
      if (p.umano === 1 && pos[p.x][p.y - 1] === OBJ_BLOCCO && p.dir === SX && p.lastMove >= p.speed) offset = 0;
      if (p.umano === 1 && pos[p.x][p.y + 1] === OBJ_BLOCCO && p.dir === DX && p.lastMove >= p.speed) offset = 0;
      if (p.umano === 1 && pos[p.x - 1][p.y] === OBJ_BLOCCO && p.dir === SU && p.lastMove >= p.speed) offset = 0;
      if (p.umano === 1 && pos[p.x + 1][p.y] === OBJ_BLOCCO && p.dir === GIU && p.lastMove >= p.speed) offset = 0;

      p.drawOffset = offset;
      p.mult = this.basicMult;
    } else {
      p.drawOffset = null; // dead players are not drawn (like the original)
    }
  }

  // ---------------------------------------------------------------- ghost update (one frame)
  gestioneFantasmi(num) {
    const gh = this.ghosts[num];
    const pos = this.pos;
    if (gh.timer === 0) {
      if (gh.tTeletrasporto === 0 && gh.teletrasporto === 1) {
        let x, y;
        gh.tTeletrasporto = gh.maxTTeletrasporto + rand(0, 5000);
        do {
          x = rand(1, RIGHE - 2);
          y = rand(1, COLONNE - 2);
        } while (pos[x][y] === OBJ_BLOCCO || this.checkPlayerCollision(x, y) >= 0);
        gh.x = x;
        gh.y = y;
      }
      let min = 100;
      for (let i = 0; i < this.numPlayer; i++) {
        const d = Math.abs(this.players[i].x - gh.x) + Math.abs(this.players[i].y - gh.y);
        if (d < min && this.players[i].vita > 0) {
          min = d;
          gh.bersaglio = i;
        }
      }
      const spostamentoFantasma = (dir) => {
        let k1 = 0, k2 = 0;
        if (dir === DX && gh.dir !== SX) { k1 = 0; k2 = 1; }
        if (dir === GIU && gh.dir !== SU) { k1 = 1; k2 = 0; }
        if (dir === SX && gh.dir !== DX) { k1 = 0; k2 = -1; }
        if (dir === SU && gh.dir !== GIU) { k1 = -1; k2 = 0; }
        if (pos[gh.x + k1][gh.y + k2] !== OBJ_BLOCCO && !(k1 === 0 && k2 === 0)) {
          gh.x += k1;
          gh.y += k2;
          gh.bufMov = dir;
          gh.dir = dir;
          return 1;
        }
        return 0;
      };
      let mossa = 0;
      const tg = this.players[gh.bersaglio];
      if (gh.y < tg.y && Math.abs(gh.y - tg.y) >= Math.abs(gh.x - tg.x))
        if (mossa === 0) mossa = spostamentoFantasma(DX);
      if (gh.y > tg.y && Math.abs(gh.y - tg.y) >= Math.abs(gh.x - tg.x))
        if (mossa === 0) mossa = spostamentoFantasma(SX);
      if (gh.x < tg.x && Math.abs(gh.y - tg.y) <= Math.abs(gh.x - tg.x))
        if (mossa === 0) mossa = spostamentoFantasma(GIU);
      if (gh.x > tg.x && Math.abs(gh.y - tg.y) <= Math.abs(gh.x - tg.x))
        if (mossa === 0) mossa = spostamentoFantasma(SU);
      while (mossa === 0) mossa = spostamentoFantasma(rand(0, 3));
      gh.timer = gh.speed;
    }
    gh.drawOffset = (DIM_OBJ * (gh.speed - gh.timer)) / gh.speed - DIM_OBJ;
  }

  // ---------------------------------------------------------------- main loop (one frame)
  step() {
    this.resetPunti();
    this.gestioneMod();
    this.gestionePortali();
    for (let i = 0; i < this.numPlayer; i++) this.gestionePlayer(i);
    // mark the next ghost spawn point 3 seconds in advance
    if (
      this.maxTGenFantasmi >= 3000 &&
      this.tGenFantasmi > 0 &&
      this.tGenFantasmi <= 3000 &&
      this.numFantasmi < this.maxFantasmi &&
      !this.pendingSpawn
    ) {
      let x, y;
      do {
        x = rand(1, RIGHE - 2);
        y = rand(1, COLONNE - 2);
      } while (this.pos[x][y] === OBJ_BLOCCO || this.checkPlayerCollision(x, y) >= 0);
      this.pendingSpawn = { x, y };
    }
    if (this.tGenFantasmi === 0 && this.numFantasmi < this.maxFantasmi) {
      this.generazioneFantasma();
      this.tGenFantasmi = this.maxTGenFantasmi;
    }
    this.gestionePoteri();
    if (this.tGenPoteri === 0 && this.disabilitaPoteri === 0) {
      this.generazionePotere();
      this.tGenPoteri = this.maxTGenPoteri;
    }
    for (let i = 0; i < this.numFantasmi; i++) this.gestioneFantasmi(i);
  }

  startGame() {
    // at most 2 human players: Player3..Player8 are always BOTs
    for (let i = 2; i < 8; i++) this.players[i].umano = 0;
    this.initGame();
    this.initMod();
    const maxI = this.numFantasmi;
    this.numFantasmi = 0;
    this.ghosts = [];
    this.pendingSpawn = null;
    for (let i = 0; i < maxI; i++) this.generazioneFantasma();
    this.gioco = 1;
  }

  stopGame() {
    this.gioco = 0;
    this.ghosts = [];
    this.numFantasmi = 0;
    this.obj = [];
  }
}
