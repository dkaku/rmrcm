/**
 * ui/UIManager.js
 * Manages all DOM-based UI: screens, HUD, toasts, milestones, win/lose.
 */

import { GAME_CONFIG as CFG } from '../config/gameConfig.js';

export class UIManager {
  constructor() {
    // Screens
    this.screens = {
      start: document.getElementById('screen-start'),
      game:  document.getElementById('screen-game'),
      pause: document.getElementById('screen-pause'),
      win:   document.getElementById('screen-win'),
      lose:  document.getElementById('screen-lose'),
    };

    // HUD elements
    this.scoreValue   = document.getElementById('score-value');
    this.scoreBarFill = document.getElementById('score-bar-fill');
    this.scoreBarMark = document.getElementById('score-bar-marker');
    this.binLeftLabel  = document.getElementById('bin-left-label');
    this.binRightLabel = document.getElementById('bin-right-label');

    // Result screens
    this.winScoreEl  = document.getElementById('win-score');
    this.loseScoreEl = document.getElementById('lose-score');

    // Characters
    this.characterBoy  = document.getElementById('character-boy');
    this.characterGirl = document.getElementById('character-girl');

    // Toast
    this._toastTimer = null;

    // Combo
    this._combo       = 0;
    this._lastDelta   = 0;
    this.comboEl      = null;

    // Speed indicator
    this.speedEl      = null;
  }

  // ── Screen Management ─────────────────────────────────────────────

  showScreen(name) {
    for (const [key, el] of Object.entries(this.screens)) {
      el.classList.toggle('active', key === name);
    }
  }

  // ── Setup game screen ─────────────────────────────────────────────

  setupGameScreen() {
    // Set bin labels from config
    const bins = CFG.bins;
    this.binLeftLabel.textContent  = bins.left.label;
    this.binRightLabel.textContent = bins.right.label;

    // Reset HUD
    this.updateScore(0);

    // Reset character positions to starting state
    if (this.characterBoy && this.characterGirl) {
      this.characterBoy.style.left = '0%';
      this.characterGirl.style.right = '0%';
      this.characterBoy.src = 'assets/boy_positive.png';
      this.characterGirl.src = 'assets/girl_positive.png';
    }

    // Add combo + speed elements if not present
    if (!this.comboEl) {
      this.comboEl = document.createElement('div');
      this.comboEl.id = 'combo-display';
      document.getElementById('arena').appendChild(this.comboEl);
    }
    if (!this.speedEl) {
      this.speedEl = document.createElement('div');
      this.speedEl.id = 'speed-indicator';
      this.speedEl.textContent = '';
      document.getElementById('arena').appendChild(this.speedEl);
    }

    // Show drag hint first time
    const hint = document.getElementById('drag-hint');
    hint.classList.remove('hidden');
    setTimeout(() => hint.classList.add('hidden'), 3500);

    this._combo = 0;
  }

  // ── HUD ───────────────────────────────────────────────────────────

  updateScore(score, delta) {
    this.scoreValue.textContent = score;

    // Score bar: maps [scoreToLose .. scoreToWin] → [0% .. 100%]
    const min   = CFG.scoreToLose;
    const range = CFG.totalRange;
    const pct   = ((score - min) / range) * 100;
    this.scoreBarFill.style.width = `${pct}%`;
    this.scoreBarMark.style.left  = `${pct}%`;

    // Bump animation
    this.scoreValue.classList.remove('bump');
    void this.scoreValue.offsetWidth; // reflow
    this.scoreValue.classList.add('bump');

    // Score value color tint
    if (score > 0)      this.scoreValue.style.color = 'var(--clr-green)';
    else if (score < 0) this.scoreValue.style.color = 'var(--clr-red)';
    else                this.scoreValue.style.color = 'var(--clr-text)';

    // Update character positions based on score
    this._updateCharacterPositions(score);

    // Combo tracking
    if (delta !== undefined) {
      if (delta > 0) {
        this._combo++;
        if (this._combo >= 3) this._showCombo();
      } else {
        this._combo = 0;
        this.comboEl && this.comboEl.classList.remove('active');
      }
    }

    // Milestone banners
    const msg = CFG.milestones[String(score)];
    if (msg) this._showMilestoneBanner(msg);
  }

  updateSpeedIndicator(score) {
    if (!this.speedEl) return;
    const speed = Math.min(CFG.ball.maxSpeed, CFG.ball.baseSpeed + Math.max(0, score) * 0.15);
    const level = speed < 2 ? 'NORMAL' : speed < 3 ? 'FAST ⚡' : 'TURBO 🔥';
    this.speedEl.textContent = level;
  }

  // ── Bin Feedback ──────────────────────────────────────────────────

  flashBin(binId, correct) {
    const el = document.getElementById(`bin-${binId}`);
    if (!el) return;
    el.classList.remove('highlight-correct', 'highlight-wrong');
    void el.offsetWidth;
    el.classList.add(correct ? 'highlight-correct' : 'highlight-wrong');
    setTimeout(() => el.classList.remove('highlight-correct', 'highlight-wrong'), 500);

    // Splash emoji
    const splashEl = document.getElementById(`splash-${binId}`);
    if (splashEl) {
      splashEl.textContent = correct ? '✓' : '✗';
      splashEl.style.color = correct ? 'var(--clr-green)' : 'var(--clr-red)';
      splashEl.classList.remove('pop');
      void splashEl.offsetWidth;
      splashEl.classList.add('pop');
    }
  }

  // ── Toast ─────────────────────────────────────────────────────────

  showToast(msg, type = '') {
    const el = document.getElementById('toast');
    if (this._toastTimer) clearTimeout(this._toastTimer);
    el.textContent = msg;
    el.className   = 'toast' + (type ? ` toast-${type}` : '');
    this._toastTimer = setTimeout(() => el.classList.add('hidden'), 1600);
  }

  // ── Milestone Banner ──────────────────────────────────────────────

  _showMilestoneBanner(text) {
    const arena = document.getElementById('arena');
    const el    = document.createElement('div');
    el.className   = 'milestone-banner';
    el.textContent = text;
    arena.appendChild(el);
    setTimeout(() => el.remove(), 2100);
  }

  // ── Combo Display ─────────────────────────────────────────────────

  _showCombo() {
    if (!this.comboEl) return;
    this.comboEl.textContent = `${this._combo}× COMBO! 🔥`;
    this.comboEl.classList.remove('active');
    void this.comboEl.offsetWidth;
    this.comboEl.classList.add('active');
  }

  // ── Character Movement ────────────────────────────────────────────

  _updateCharacterPositions(score) {
    if (!this.characterBoy || !this.characterGirl) return;

    // Calculate position based on score
    // Score range: scoreToLose (-3) to scoreToWin (8) = 11 points total
    // At score 0: characters are far apart
    // At max positive (8): characters are close together
    // At max negative (-3): characters are far apart

    const min = CFG.scoreToLose;    // -3
    const max = CFG.scoreToWin;      // 8
    const range = max - min;         // 11

    // Normalize score to 0-1 range, where:
    // 0 = max negative (far apart)
    // 0.5 = neutral (medium distance)
    // 1 = max positive (close together)
    const normalizedScore = (score - min) / range; // 0 to 1

    // Define movement range for characters
    // Boy moves from left (0%) toward center
    // Girl moves from right (100%) toward center
    const maxSeparation = 42; // Maximum distance from their respective sides (%)
    const minSeparation = 5;  // Minimum distance when they're closest

    // Calculate positions based on score
    // Positive score → move closer (decrease separation)
    // Negative score → move apart (increase separation)
    const boyPosition = minSeparation + (maxSeparation - minSeparation) * (1 - normalizedScore);
    const girlPosition = minSeparation + (maxSeparation - minSeparation) * (1 - normalizedScore);

    // Apply positions
    this.characterBoy.style.left = `${boyPosition}%`;
    this.characterGirl.style.right = `${girlPosition}%`;

    // Update character images based on score sentiment
    if (score > 0) {
      this.characterBoy.src = 'assets/boy_positive.png';
      this.characterGirl.src = 'assets/girl_positive.png';
    } else if (score < 0) {
      this.characterBoy.src = 'assets/boy_negative.png';
      this.characterGirl.src = 'assets/girl_negative.png';
    } else {
      // Neutral - use positive images
      this.characterBoy.src = 'assets/boy_positive.png';
      this.characterGirl.src = 'assets/girl_positive.png';
    }
  }

  // ── Win / Lose ────────────────────────────────────────────────────

  showWin(score) {
    this.winScoreEl.textContent = score;
    this.showScreen('win');
    this._launchConfetti();
    this._triggerFireworks();
  }

  showLose(score) {
    this.loseScoreEl.textContent = score;
    this.showScreen('lose');
    this._screenShake();
  }

  _launchConfetti() {
    const container = document.getElementById('confetti-container');
    container.innerHTML = '';
    const colors = ['#ffe03d', '#00e87a', '#ff3b5c', '#7c6af7', '#6af7c8', '#f76a8f'];
    for (let i = 0; i < 80; i++) {
      const el = document.createElement('div');
      el.className = 'confetti-piece';
      el.style.cssText = `
        left: ${Math.random() * 100}%;
        background: ${colors[Math.floor(Math.random() * colors.length)]};
        width: ${6 + Math.random() * 8}px;
        height: ${6 + Math.random() * 8}px;
        border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
        animation-duration: ${1.5 + Math.random() * 2}s;
        animation-delay: ${Math.random() * 0.8}s;
      `;
      container.appendChild(el);
    }
  }

  _triggerFireworks() {
    ['fw1', 'fw2'].forEach((id, i) => {
      const el = document.getElementById(id);
      if (!el) return;
      setTimeout(() => {
        el.classList.remove('pop');
        void el.offsetWidth;
        el.classList.add('pop');
      }, i * 300);
    });
  }

  _screenShake() {
    const el = document.getElementById('screen-lose');
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = 'screenShake 0.4s ease';
    if (!document.getElementById('shake-style')) {
      const s = document.createElement('style');
      s.id = 'shake-style';
      s.textContent = `@keyframes screenShake {
        0%,100% { transform: translateX(0); }
        20%      { transform: translateX(-8px); }
        40%      { transform: translateX(8px); }
        60%      { transform: translateX(-6px); }
        80%      { transform: translateX(6px); }
      }`;
      document.head.appendChild(s);
    }
  }
}


