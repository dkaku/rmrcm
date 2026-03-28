/**
 * main.js
 * Entry point: wires GameEngine ↔ UIManager ↔ DOM events.
 */

import { GameEngine } from './game/GameEngine.js';
import { UIManager  } from './ui/UIManager.js';
import { GAME_CONFIG as CFG } from './config/gameConfig.js';

// ── Init ─────────────────────────────────────────────────────────────

const ui     = new UIManager();
let   engine = null;

// ── Canvas sizing helper ─────────────────────────────────────────────

function resizeCanvas() {
  const canvas  = document.getElementById('game-canvas');
  const arena   = document.getElementById('arena');
  const rect    = arena.getBoundingClientRect();
  canvas.style.width  = rect.width  + 'px';
  canvas.style.height = rect.height + 'px';
}

// ── Boot ─────────────────────────────────────────────────────────────

ui.showScreen('start');

// ── Start / Play Again ───────────────────────────────────────────────

function startGame() {
  ui.showScreen('game');
  ui.setupGameScreen();

  // Give browser a frame to paint the game screen before sizing canvas
  requestAnimationFrame(() => {
    resizeCanvas();

    if (engine) engine.stop();

    engine = new GameEngine({
      canvas: document.getElementById('game-canvas'),

      onScoreChange(score, delta) {
        ui.updateScore(score, delta);
        ui.updateSpeedIndicator(score);
      },

      onBallScored(ball, correct) {
        const binId = ball.bin;
        ui.flashBin(binId, correct);
        if (correct) {
          ui.showToast(`✓ ${ball.text} → correct!`, 'good');
        } else {
          // Find which bin the ball went into (wrong one)
          const wrongBin = binId === 'left' ? 'right' : 'left';
          ui.flashBin(wrongBin, false);
          ui.showToast(`✗ ${ball.text} → wrong bin`, 'bad');
        }
      },

      onBallLost(ball) {
        ui.showToast(`↓ ${ball.text} missed`, 'bad');
      },

      onWin() {
        ui.showWin(engine ? engine.score : CFG.scoreToWin);
      },

      onLose() {
        ui.showLose(engine ? engine.score : CFG.scoreToLose);
      },
    });

    engine.start();
  });
}

// ── Button bindings ──────────────────────────────────────────────────

document.getElementById('btn-start').addEventListener('click', startGame);

document.getElementById('btn-how').addEventListener('click', () => {
  alert(
    'HOW TO PLAY\n\n' +
    '• Balls fall from the top with a word on them.\n' +
    '• Drag & drop a ball into the correct bin (GREEN or RED).\n' +
    '• Check the bin labels — each word belongs to one bin.\n' +
    '• Correct drop → +1 | Wrong drop → −1 | Missed → −1\n' +
    '• Reach 8 to WIN, reach −3 and it\'s GAME OVER.'
  );
});

document.getElementById('btn-pause').addEventListener('click', () => {
  if (!engine) return;
  engine.pause();
  ui.showScreen('pause');
});

document.getElementById('btn-resume').addEventListener('click', () => {
  ui.showScreen('game');
  engine && engine.resume();
});

document.getElementById('btn-quit').addEventListener('click', () => {
  engine && engine.stop();
  ui.showScreen('start');
});

document.getElementById('btn-play-again-win').addEventListener('click',  startGame);
document.getElementById('btn-play-again-lose').addEventListener('click', startGame);
document.getElementById('btn-menu-win').addEventListener('click',  () => ui.showScreen('start'));
document.getElementById('btn-menu-lose').addEventListener('click', () => ui.showScreen('start'));

// ── Resize handler ───────────────────────────────────────────────────

window.addEventListener('resize', () => {
  resizeCanvas();
  engine && engine._resize();
});

// ── Prevent default touch scroll on game canvas ──────────────────────

document.getElementById('game-canvas').addEventListener('touchstart', e => e.preventDefault(), { passive: false });
