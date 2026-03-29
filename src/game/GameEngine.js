/**
 * game/GameEngine.js
 * Core game loop, ball management, collision detection, scoring.
 */

import { Ball } from './Ball.js';
import { GAME_CONFIG as CFG } from '../config/gameConfig.js';

export class GameEngine {
  constructor({ canvas, onScoreChange, onWin, onLose, onBallLost, onBallScored }) {
    this.canvas        = canvas;
    this.ctx           = canvas.getContext('2d');
    this.onScoreChange = onScoreChange;
    this.onWin         = onWin;
    this.onLose        = onLose;
    this.onBallLost    = onBallLost;
    this.onBallScored  = onBallScored;

    this.balls         = [];
    this.score         = 0;
    this.running       = false;
    this.paused        = false;
    this._rafId        = null;
    this._spawnTimer   = null;
    this._wordQueue    = [];

    this.binRects = { left: null, right: null };

    this._activeDrag   = null;

    this._resize();
    this._bindEvents();
  }

  // ── Public API ────────────────────────────────────────────────────

  start() {
    this.score   = 0;
    this.balls   = [];
    this.running = true;
    this.paused  = false;
    this._buildWordQueue();
    this._scheduleSpawn();
    this._tick();
  }

  pause()  { this.paused = true;  if (this._spawnTimer) clearTimeout(this._spawnTimer); }
  resume() { this.paused = false; this._scheduleSpawn(); this._tick(); }

  stop() {
    this.running = false;
    this.paused  = false;
    if (this._rafId)      cancelAnimationFrame(this._rafId);
    if (this._spawnTimer) clearTimeout(this._spawnTimer);
    this.balls   = [];
  }

  /** Called externally when a ball is drag-dropped onto a bin */
  dropBallIntoBin(ball, binId) {
    if (ball.scored || ball.dead) return;
    ball.scored  = true;
    ball.inBin   = true;
    ball.binSide = binId;

    // Transfer drag-throw velocity; use fall speed as minimum downward velocity
    ball.vx = ball.velocityX * 0.55;
    ball.vy = ball.velocityY > 0
      ? Math.max(ball.velocityY, ball.speed)
      : ball.speed;

    const correct = ball.bin === binId;
    this._applyScore(correct ? 1 : -1);
    this.onBallScored(ball, correct);
  }

  // ── Resize ───────────────────────────────────────────────────────

  _resize() {
    const dpr  = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width  = rect.width  * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.scale(dpr, dpr);
    this._W = rect.width;
    this._H = rect.height;
    this._updateBinRects();
  }

  _updateBinRects() {
    const canvasRect = this.canvas.getBoundingClientRect();
    const leftEl     = document.getElementById('bin-left');
    const rightEl    = document.getElementById('bin-right');
    if (!leftEl || !rightEl) return;
    const lr   = leftEl.getBoundingClientRect();
    const rr   = rightEl.getBoundingClientRect();
    const offY = canvasRect.top;

    this.binRects.left  = { x: lr.left - canvasRect.left, y: lr.top - offY, w: lr.width,  h: lr.height };
    this.binRects.right = { x: rr.left - canvasRect.left, y: rr.top - offY, w: rr.width,  h: rr.height };
  }

  // ── Event Bindings ────────────────────────────────────────────────

  _bindEvents() {
    window.addEventListener('resize', () => this._resize());

    this.canvas.addEventListener('pointerdown',   e => this._onDown(e));
    window.addEventListener      ('pointermove',  e => this._onMove(e));
    window.addEventListener      ('pointerup',    e => this._onUp(e));
    window.addEventListener      ('pointercancel',e => this._onUp(e));
  }

  _canvasPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  _onDown(e) {
    if (!this.running || this.paused) return;
    const p = this._canvasPoint(e);
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (!b.dead && !b.inBin && b.contains(p.x, p.y)) {
        b.startDrag(p.x, p.y);
        this._activeDrag = b;
        this.canvas.setPointerCapture(e.pointerId);
        break;
      }
    }
  }

  _onMove(e) {
    if (!this._activeDrag) return;
    const p = this._canvasPoint(e);
    this._activeDrag.moveDrag(p.x, p.y);
  }

  _onUp(e) {
    if (!this._activeDrag) return;
    const ball = this._activeDrag;
    this._activeDrag = null;
    ball.endDrag();

    const p = this._canvasPoint(e);
    const droppedBin = this._hitTestBins(p.x, p.y, ball);
    if (droppedBin) {
      this.dropBallIntoBin(ball, droppedBin);
    }
  }

  /** Returns bin id if the ball (>50% inside) overlaps a bin, else null */
  _hitTestBins(px, py, ball) {
    this._updateBinRects();
    for (const [id, rect] of Object.entries(this.binRects)) {
      if (!rect) continue;
      const bx = ball.x, by = ball.y;
      if (
        (bx >= rect.x && bx <= rect.x + rect.w && by >= rect.y) ||
        (px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h)
      ) {
        return id;
      }
    }
    return null;
  }

  // ── Game Loop ─────────────────────────────────────────────────────

  _tick() {
    if (!this.running) return;
    if (this.paused)   return;
    this._rafId = requestAnimationFrame(() => this._tick());
    this._update();
    this._render();
  }

  _update() {
    const W = this._W, H = this._H;
    this._updateBinRects(); // once per frame

    for (const ball of this.balls) {
      if (ball.dead) continue;

      // ── In-bin physics ─────────────────────────────────────────
      if (ball.inBin) {
        this._applyBinPhysics(ball);
        continue;
      }

      ball.update(W, H);

      // Auto-drop: ball falls naturally into bin area
      if (!ball.scored && !ball.dragging) {
        const hitBin = this._hitTestBallInBin(ball);
        if (hitBin) {
          ball.scored  = true;
          ball.inBin   = true;
          ball.binSide = hitBin;
          const correct = ball.bin === hitBin;
          this._applyScore(correct ? 1 : -1);
          this.onBallScored(ball, correct);
          continue;
        }
      }

      // Missed: fell off bottom without hitting a bin
      if (!ball.scored && ball.isOffscreen()) {
        ball.dead   = true;
        ball.scored = true;
        this._applyScore(-1);
        this.onBallLost(ball);
      }
    }

    this.balls = this.balls.filter(b => !b.dead);
  }

  /**
   * Full physics for a ball that is inside a bin:
   *  - gravity, wall bounce, floor bounce, rim collision, settle, fade-out
   */
  _applyBinPhysics(ball) {
    const rect = this.binRects[ball.binSide];
    if (!rect) { ball.dead = true; return; }

    const r     = ball.radius;
    // Interior bounds (leave a few px for the visual bin walls)
    const WALL  = 7;
    const FLOOR = 6;
    const RIM_THICKNESS = 12; // Thickness of bin rim for collision
    const iLeft  = rect.x + WALL;
    const iRight = rect.x + rect.w - WALL;
    const iFloor = rect.y + rect.h - FLOOR;
    const iRim   = rect.y;

    // ── Integrate velocity ──────────────────────────────────────
    ball.vy += ball.gravity;
    ball.y  += ball.vy;
    ball.x  += ball.vx;
    ball.wobble += ball.wobbleSpeed;

    // ── Wall collisions with horizontal movement ────────────────
    if (ball.x - r < iLeft) {
      ball.x  = iLeft + r;
      ball.vx = Math.abs(ball.vx) * ball.restitution;
      // Add slight random horizontal velocity for more natural bounce
      ball.vx += (Math.random() - 0.5) * 0.5;
    }
    if (ball.x + r > iRight) {
      ball.x  = iRight - r;
      ball.vx = -Math.abs(ball.vx) * ball.restitution;
      // Add slight random horizontal velocity for more natural bounce
      ball.vx += (Math.random() - 0.5) * 0.5;
    }

    // ── Floor collision ─────────────────────────────────────────
    if (ball.y + r >= iFloor) {
      ball.y  = iFloor - r;
      ball.vy = -Math.abs(ball.vy) * ball.restitution;
      ball.vx *= ball.floorFriction;
    }

    // ── RIM COLLISION: Handle balls partially outside bin ───────
    // If ball is partially above the rim and moving downward, it should collide with rim
    const ballTop = ball.y - r;
    const ballBottom = ball.y + r;
    const ballIsPartiallyOutside = ballTop < iRim && ball.y >= iRim;
    
    if (ballIsPartiallyOutside && ball.vy > 0) {
      // Ball is trying to enter from outside - check if it hits the rim
      const ballLeft = ball.x - r;
      const ballRight = ball.x + r;
      const binLeft = rect.x + WALL;
      const binRight = rect.x + rect.w - WALL;
      
      // Check if ball center is outside bin horizontal bounds
      const hitsLeftRim = ball.x < binLeft && ballRight > binLeft;
      const hitsRightRim = ball.x > binRight && ballLeft < binRight;
      
      if (hitsLeftRim || hitsRightRim) {
        // Ball collides with rim edge - bounce off
        ball.y = iRim - r;
        ball.vy = -Math.abs(ball.vy) * ball.restitution * 0.7; // Dampen bounce on rim
        
        // Apply horizontal deflection based on which side of rim was hit
        if (hitsLeftRim) {
          ball.vx = -Math.abs(ball.vx + 2) * ball.restitution; // Push left
        } else if (hitsRightRim) {
          ball.vx = Math.abs(ball.vx + 2) * ball.restitution; // Push right
        }
      }
    }

    // ── One-way rim: prevent escaping back out the top ──────────
    // Only apply if ball is inside bin horizontally
    const ballCenterInBinX = ball.x >= iLeft && ball.x <= iRight;
    if (ball.y - r < iRim && ballCenterInBinX && ball.vy < 0) {
      ball.y  = iRim + r;
      ball.vy = Math.abs(ball.vy) * 0.25; // heavy dampen at rim
    }

    // ── Settle detection → fade out ─────────────────────────────
    const onFloor = ball.y + r >= iFloor - 1;
    const slow    = Math.abs(ball.vy) < 0.9 && Math.abs(ball.vx) < 0.5;

    if (onFloor && slow) {
      ball.vy = 0;
      ball.vx *= 0.88; // extra friction while settling
      ball.settleFrames++;

      // Start fading after ~1.5 s of sitting still
      if (ball.settleFrames > 90) {
        ball.opacity = Math.max(0, ball.opacity - 0.016);
        if (ball.opacity <= 0) ball.dead = true;
      }
    } else {
      ball.settleFrames = 0;
    }
  }

  /** Returns bin id if ball centre has crossed the bin rim (>50% inside) */
  _hitTestBallInBin(ball) {
    for (const [id, rect] of Object.entries(this.binRects)) {
      if (!rect) continue;
      // Check if ball center is inside bin area
      if (
        ball.x >= rect.x && ball.x <= rect.x + rect.w &&
        ball.y >= rect.y
      ) {
        return id;
      }
    }
    return null;
  }

  // ── Rendering ─────────────────────────────────────────────────────

  _render() {
    const ctx = this.ctx;
    const W = this._W, H = this._H;
    ctx.clearRect(0, 0, W, H);

    this._drawAtmosphere(ctx, W, H);

    for (const ball of this.balls) {
      if (!ball.dead || ball.opacity > 0) {
        ball.draw(ctx);
      }
    }
  }

  _drawAtmosphere(ctx, W, H) {
    if (!this._dustPoints) {
      this._dustPoints = Array.from({ length: 30 }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        r: 1 + Math.random() * 2,
        a: 0.03 + Math.random() * 0.07,
      }));
    }
    for (const d of this._dustPoints) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${d.a})`;
      ctx.fill();
    }
  }

  // ── Spawning ──────────────────────────────────────────────────────

  _buildWordQueue() {
    this._wordQueue = [...CFG.words].sort(() => Math.random() - 0.5);
  }

  _nextWord() {
    if (this._wordQueue.length === 0) this._buildWordQueue();
    return this._wordQueue.pop();
  }

  _scheduleSpawn() {
    if (!this.running || this.paused) return;
    const elapsed  = Math.abs(this.score);
    const interval = Math.max(
      CFG.ball.minIntervalMs,
      CFG.ball.spawnIntervalMs - elapsed * 80
    );
    this._spawnTimer = setTimeout(() => {
      if (this.running && !this.paused) {
        this._spawnBall();
        this._scheduleSpawn();
      }
    }, interval);
  }

  _spawnBall() {
    const word  = this._nextWord();
    const r     = CFG.ball.radius;
    const x     = r + Math.random() * (this._W - r * 2);
    const speed = Math.min(
      CFG.ball.maxSpeed,
      CFG.ball.baseSpeed + Math.max(0, this.score) * 0.15
    );
    const color = CFG.ballColors[Math.floor(Math.random() * CFG.ballColors.length)];

    this.balls.push(new Ball({
      text: word.text,
      bin:  word.bin,
      x, radius: r, color, speed,
      canvasH: this._H,
    }));
  }

  // ── Scoring ───────────────────────────────────────────────────────

  _applyScore(delta) {
    this.score += delta;
    this.onScoreChange(this.score, delta);

    if (this.score >= CFG.scoreToWin) {
      this.stop();
      this.onWin();
    } else if (this.score <= CFG.scoreToLose) {
      this.stop();
      this.onLose();
    }
  }
}


