/**
 * game/Ball.js
 * Represents a single falling ball with text.
 */

export class Ball {
  constructor({ text, bin, x, radius, color, speed, canvasH }) {
    this.text    = text;
    this.bin     = bin;
    this.x       = x;
    this.y       = -radius;
    this.radius  = radius;
    this.color   = color;
    this.speed   = speed;
    this.canvasH = canvasH;

    this.id       = Math.random().toString(36).slice(2);
    this.dragging = false;
    this.dragOffX = 0;
    this.dragOffY = 0;

    // ── Velocity vectors ──────────────────────────────────────────
    this.vy = speed;                        // vertical velocity (px/frame)
    this.vx = (Math.random() - 0.5) * 0.3; // horizontal drift

    // Throw velocity captured during drag
    this.velocityX = 0;
    this.velocityY = 0;

    // ── In-bin physics constants ──────────────────────────────────
    this.gravity       = 0.38;  // px/frame²
    this.restitution   = 0.55;  // bounciness (0 = dead, 1 = perfect) - INCREASED for better bounce
    this.floorFriction = 0.75;  // horizontal damping on floor hit
    this.wallFriction  = 0.85;  // horizontal damping on wall hit - ADDED

    // ── State ─────────────────────────────────────────────────────
    this.dead         = false;
    this.scored       = false;
    this.inBin        = false;  // true once ball enters a bin
    this.binSide      = null;   // 'left' | 'right'
    this.settleFrames = 0;      // frames nearly motionless on floor

    // ── Visual animation ──────────────────────────────────────────
    this.wobble      = 0;
    this.wobbleSpeed = 0.08 + Math.random() * 0.04;
    this.wobbleAmp   = 1.5  + Math.random() * 1.5;
    this.scale       = 0.1;
    this.targetScale = 1;
    this.opacity     = 0;
  }

  /** Free-fall update (in-bin physics handled separately by GameEngine) */
  update(canvasW, canvasH) {
    this.canvasH = canvasH;

    // Entrance pop
    if (this.scale < this.targetScale) {
      this.scale   = Math.min(this.targetScale, this.scale + 0.06);
      this.opacity = Math.min(1, this.opacity + 0.08);
    } else {
      this.opacity = 1;
    }

    if (this.dragging || this.inBin) return;

    this.y += this.vy;
    this.x += this.vx;
    this.wobble += this.wobbleSpeed;

    // Wall bounce with proper physics
    if (this.x < this.radius) {
      this.x = this.radius;
      this.vx = Math.abs(this.vx) * this.restitution;
    }
    if (this.x > canvasW - this.radius) {
      this.x = canvasW - this.radius;
      this.vx = -Math.abs(this.vx) * this.restitution;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.opacity;
    ctx.translate(this.x, this.y);
    ctx.scale(this.scale, this.scale);

    const wX = 1 + Math.sin(this.wobble) * 0.018 * this.wobbleAmp;
    const wY = 1 - Math.sin(this.wobble) * 0.018 * this.wobbleAmp;
    ctx.scale(wX, wY);

    const r = this.radius;

    const glowGrad = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.6);
    glowGrad.addColorStop(0, this.color + '44');
    glowGrad.addColorStop(1, 'transparent');
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
    ctx.fillStyle = glowGrad;
    ctx.fill();

    const bodyGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.05, 0, 0, r);
    bodyGrad.addColorStop(0, this.color + 'ff');
    bodyGrad.addColorStop(0.6, this.color + 'cc');
    bodyGrad.addColorStop(1, this.color + '88');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    const shineGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, -r * 0.3, -r * 0.3, r * 0.6);
    shineGrad.addColorStop(0, 'rgba(255,255,255,0.55)');
    shineGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    ctx.arc(-r * 0.15, -r * 0.15, r * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = shineGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = `bold ${Math.round(r * 0.48)}px 'Syne', sans-serif`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle    = '#fff';
    ctx.shadowColor  = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur   = 4;
    ctx.fillText(this.text, 0, 0);
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  isOffscreen() {
    return this.y - this.radius > this.canvasH;
  }

  contains(px, py) {
    const dx = px - this.x;
    const dy = py - this.y;
    return Math.sqrt(dx * dx + dy * dy) <= this.radius * 1.2;
  }

  startDrag(px, py) {
    this.dragging  = true;
    this.dragOffX  = this.x - px;
    this.dragOffY  = this.y - py;
    this._prevX    = px;
    this._prevY    = py;
    this.velocityX = 0;
    this.velocityY = 0;
  }

  moveDrag(px, py) {
    if (!this.dragging) return;
    this.velocityX = px - (this._prevX ?? px);
    this.velocityY = py - (this._prevY ?? py);
    this._prevX    = px;
    this._prevY    = py;
    this.x = px + this.dragOffX;
    this.y = py + this.dragOffY;
  }

  endDrag() {
    this.dragging = false;
  }
}