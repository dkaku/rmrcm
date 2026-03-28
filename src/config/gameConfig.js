/**
 * config/gameConfig.js
 * Central configuration for Sort Drop game.
 * Edit this file to add new words, change speeds, bins, or scoring.
 */

export const GAME_CONFIG = {
  // ── Scoring thresholds ──────────────────────────────────────────
  scoreToWin:  8,
  scoreToLose: -3,

  // ── Ball physics ─────────────────────────────────────────────────
  ball: {
    radius: 24,           // px — visual radius of each ball
    baseSpeed: 1.2,       // px per frame at score 0
    maxSpeed:  3.8,       // px per frame cap
    spawnIntervalMs: 2200,// ms between ball spawns (decreases with score)
    minIntervalMs:   900, // minimum spawn interval
  },

  // ── Bins ─────────────────────────────────────────────────────────
  bins: {
    left:  { id: 'left',  label: 'Keep', color: '#00e87a' },
    right: { id: 'right', label: 'Discard',   color: '#ff3b5c' },
  },

  // ── Word mappings ─────────────────────────────────────────────────
  // Each entry: { text, bin }
  // 'bin' must match a key in bins above ('left' or 'right')
  words: [
/*     // — Nature —
    { text: 'Forest',   bin: 'left'  },
    { text: 'Volcano',  bin: 'right' },
    { text: 'River',    bin: 'left'  },
    { text: 'Desert',   bin: 'right' },
    { text: 'Ocean',    bin: 'left'  },
    { text: 'Storm',    bin: 'right' }, */
    // — Emotions —
    { text: 'Calm',     bin: 'left'  },
    { text: 'Rage',     bin: 'right' },
    { text: 'Peace',    bin: 'left'  },
    { text: 'Fury',     bin: 'right' },
    { text: 'Joy',      bin: 'left'  },
    { text: 'Chaos',    bin: 'right' },
/*     // — Concepts —
    { text: 'Growth',   bin: 'left'  },
    { text: 'Decay',    bin: 'right' },
    { text: 'Light',    bin: 'left'  },
    { text: 'Shadow',   bin: 'right' },
    { text: 'Hope',     bin: 'left'  },
    { text: 'Dread',    bin: 'right' },
    // — Tech —
    { text: 'Signal',   bin: 'left'  },
    { text: 'Noise',    bin: 'right' },
    { text: 'Code',     bin: 'left'  },
    { text: 'Crash',    bin: 'right' },
    { text: 'Build',    bin: 'left'  },
    { text: 'Break',    bin: 'right' }, */
  ],

  // ── Ball color palette ───────────────────────────────────────────
  ballColors: ['#7c6af7', '#f76a8f', '#6af7c8', '#f7b96a', '#6acff7', '#e86af7'],

  // ── Milestone messages (shown at certain score values) ───────────
  milestones: {
    3:  '🔥 On Fire!',
    5:  '⚡ Unstoppable!',
    7:  '🚀 One More!',
    '-2': '😬 Careful...',
  },

  // ── Score bar mapping: score range is [scoreToLose, scoreToWin] ──
  // Used to compute bar fill %
  get totalRange() {
    return this.scoreToWin - this.scoreToLose;
  },
};
