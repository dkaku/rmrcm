/**
 * game/Ball.js
 * Represents a single falling ball with text.
 */

export class Ball {
  /**
   * @param {object} opts
   * @param {string} opts.text   — label displayed on ball
   * @param {string} opts.bin    — 'left' | 'right'
   * @param {number} opts.x      — spawn x (canvas coords)
   * @param {number} opts.radius
   * @param {string} opts.color  — fill color
   * @param {number} opts.speed  — px per frame drop speed
   * @param {number} opts.canvasH
   */
  constructor({ text, bin, x, radius, color, speed, canvasH }) {
    this.text    = text;
    this.bin     = bin;       // which bin it SHOULD go into
    this.x       = x;
    this.y       = -radius;   // start above canvas
    this.radius  = radius;
    this.color   = color;
    this.speed   = speed;
    this.canvasH = canvasH;

    this.id       = Math.random().toString(36).slice(2);
    this.dragging = false;
    this.dragOffX = 0;
    this.dragOffY = 0;

    this.velocityX  = 0;   // for throw physics
    this.velocityY  = 0;
    this.settled    = false;
    this.dead       = false;  // remove from list
    this.scored     = false;  // already triggered a score event
    this.sinking    = false;  // scored but still falling to bottom

    // Wobble animation state
    this.wobble      = 0;
    this.wobbleSpeed = 0.08 + Math.random() * 0.04;
    this.wobbleAmp   = 1.5 + Math.random() * 1.5;

    // Horizontal drift
    this.driftX = (Math.random() - 0.5) * 0.3;

    // Scale animation (entrance pop)
    this.scale      = 0.1;
    this.targetScale = 1;

    // Opacity fade-in
    this.opacity = 0;
  }

  /** Update physics each frame */
  update(canvasW, canvasH) {
    this.canvasH = canvasH;

    // Entrance pop
    if (this.scale < this.targetScale) {
      this.scale = Math.min(this.targetScale, this.scale + 0.06);
      this.opacity = Math.min(1, this.opacity + 0.08);
    } else {
      this.opacity = 1;
    }

    if (this.dragging) return; // physics paused while dragging

    // Drop physics
    this.y += this.speed;
    this.x += this.driftX;
    this.wobble += this.wobbleSpeed;

    // Clamp horizontal
    if (this.x < this.radius) { this.x = this.radius; this.driftX *= -1; }
    if (this.x > canvasW - this.radius) { this.x = canvasW - this.radius; this.driftX *= -1; }
  }

  /** Draw on canvas */
  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.opacity;
    ctx.translate(this.x, this.y);
    ctx.scale(this.scale, this.scale);

    // Wobble squish (subtle)
    const wX = 1 + Math.sin(this.wobble) * 0.018 * this.wobbleAmp;
    const wY = 1 - Math.sin(this.wobble) * 0.018 * this.wobbleAmp;
    ctx.scale(wX, wY);

    const r = this.radius;

    // Glow
    const glowGrad = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.6);
    glowGrad.addColorStop(0, this.color + '44');
    glowGrad.addColorStop(1, 'transparent');
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
    ctx.fillStyle = glowGrad;
    ctx.fill();

    // Ball body
    const bodyGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.05, 0, 0, r);
    bodyGrad.addColorStop(0, this.color + 'ff');
    bodyGrad.addColorStop(0.6, this.color + 'cc');
    bodyGrad.addColorStop(1, this.color + '88');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Shine
    const shineGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, -r * 0.3, -r * 0.3, r * 0.6);
    shineGrad.addColorStop(0, 'rgba(255,255,255,0.55)');
    shineGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    ctx.arc(-r * 0.15, -r * 0.15, r * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = shineGrad;
    ctx.fill();

    // Border
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Text
    ctx.font = `bold ${Math.round(r * 0.48)}px 'Syne', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur  = 4;
    ctx.fillText(this.text, 0, 0);
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  /** Returns true if ball has fallen below canvas */
  isOffscreen() {
    return this.y - this.radius > this.canvasH;
  }

  /** Hit-test: is point (px, py) inside this ball? */
  contains(px, py) {
    const dx = px - this.x;
    const dy = py - this.y;
    return Math.sqrt(dx * dx + dy * dy) <= this.radius * 1.2;
  }

  startDrag(px, py) {
    this.dragging = true;
    this.dragOffX = this.x - px;
    this.dragOffY = this.y - py;
    this._prevX = px;
    this._prevY = py;
  }

  moveDrag(px, py) {
    if (!this.dragging) return;
    this.velocityX = px - (this._prevX ?? px);
    this.velocityY = py - (this._prevY ?? py);
    this._prevX = px;
    this._prevY = py;
    this.x = px + this.dragOffX;
    this.y = py + this.dragOffY;
  }

  endDrag() {
    this.dragging = false;
  }
}
