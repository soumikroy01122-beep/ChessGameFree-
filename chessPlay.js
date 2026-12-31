/* ============================================================================
 * chessPlay.js — Complete UI, Audio, Settings, SVG Pieces & Stockfish/AI controller
 * ============================================================================ */

'use strict';

/* ---------------- Crisp Inline SVG Chess Pieces (Staunton-inspired) ---------------- */
const PIECE_SVGS = {
  wK: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#fff" stroke="#1b1d24" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" fill="none"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M12.5 37c5.5 3.5 14.5 3.5 20 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-2.5-7.5-12-10.5-16-4-3 6 6 10.5 6 10.5v7"/><path d="M12.5 30c5.5-3 14.5-3 20 0M12.5 33.5c5.5-3 14.5-3 20 0M12.5 37c5.5-3 14.5-3 20 0" fill="none"/></g></svg>`,
  wQ: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#fff" stroke="#1b1d24" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none"/><circle cx="6" cy="12" r="2"/><circle cx="14" cy="9" r="2"/><circle cx="22.5" cy="8" r="2"/><circle cx="31" cy="9" r="2"/><circle cx="39" cy="12" r="2"/></g></svg>`,
  wR: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#fff" stroke="#1b1d24" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23" fill="none"/></g></svg>`,
  wB: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#fff" stroke="#1b1d24" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none"/></g></svg>`,
  wN: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#fff" stroke="#1b1d24" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/><circle cx="9.5" cy="25.5" r=".7" fill="#1b1d24"/><path d="M14.933 15.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z" fill="#1b1d24"/></g></svg>`,
  wP: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#fff" stroke="#1b1d24" stroke-width="1.6" stroke-linecap="round"/></svg>`,

  bK: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#1f232d" stroke="#111319" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6" fill="none"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" stroke-linecap="butt"/><path d="M12.5 37c5.5 3.5 14.5 3.5 20 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-2.5-7.5-12-10.5-16-4-3 6 6 10.5 6 10.5v7"/><path d="M20 8h5" fill="none"/><path d="M32 29.5s8.5-4 6.03-9.65C34.15 14 25 18 22.5 24.5l.01 2.1-.01-2.1C20 18 9.906 14 6.997 19.85c-2.497 5.65 4.853 9 4.853 9" fill="none" stroke="#eceff6"/><path d="M12.5 30c5.5-3 14.5-3 20 0m-20 3.5c5.5-3 14.5-3 20 0m-20 3.5c5.5-3 14.5-3 20 0" fill="none" stroke="#eceff6"/></g></svg>`,
  bQ: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#1f232d" stroke="#111319" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><g fill="#1f232d" stroke="#111319"><circle cx="6" cy="12" r="2"/><circle cx="14" cy="9" r="2"/><circle cx="22.5" cy="8" r="2"/><circle cx="31" cy="9" r="2"/><circle cx="39" cy="12" r="2"/></g><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/><path d="M11 38.5a35 35 1 0 0 23 0" fill="none" stroke="#111319"/><path d="M11 29a35 35 1 0 1 23 0M12.5 31.5h20M11.5 34.5a35 35 1 0 0 22 0M10.5 37.5a35 35 1 0 0 24 0" fill="none" stroke="#eceff6"/></g></svg>`,
  bR: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#1f232d" stroke="#111319" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z"/><path d="M14 29.5v-13h17v13H14z" stroke-linecap="butt"/><path d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z"/><path d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23" fill="none" stroke="#eceff6" stroke-width="1.1"/></g></svg>`,
  bB: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#1f232d" stroke="#111319" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none" stroke="#eceff6"/></g></svg>`,
  bN: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#1f232d" stroke="#111319" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/><circle cx="9.5" cy="25.5" r=".7" fill="#eceff6" stroke="#eceff6"/><path d="M14.933 15.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z" fill="#eceff6" stroke="#eceff6"/><path d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z" fill="#eceff6" stroke="none"/></g></svg>`,
  bP: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#1f232d" stroke="#111319" stroke-width="1.6" stroke-linecap="round"/></svg>`
};

const PIECE_NAMES = { q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' };
const STORAGE_KEY = 'chessAI_settings_v1';
const STOCKFISH_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js';

const DEFAULT_SETTINGS = {
  darkMode: false,
  boardTheme: 'classic',
  showCoords: true,
  showLegal: true,
  highlightLastMove: true,
  sound: true,
  autoQueen: false,
  enginePref: 'builtin', // 'builtin' | 'auto'
  thinkTime: 650,
  elo: 1200,
  defaultMode: 'ha',
  playerColorPref: 'w'
};

/* ---------------- Global State ---------------- */
let settings = loadSettings();
let game = null;
let builtInAI = null;
let mode = 'ha';
let playerColor = 'w';
let orientation = 'w'; // color at the bottom
let selectedSq = null;
let legalTargets = [];
let pendingPromotion = null;
let resignedBy = null;
let gameOverDismissed = false;
let gameSeq = 0;
let aiReqSeq = 0;
let aiThinking = false;
let draggedFrom = null;
let toastTimer = null;

// Optional Stockfish worker state
let sfWorker = null;
let sfState = 'idle'; // 'idle' | 'loading' | 'ready' | 'failed'
let sfActiveReq = null;
let sfTimeoutId = null;

// Web Audio context (lazily initialized on user gesture)
let audioCtx = null;

/* ---------------- Settings Persistence ---------------- */
function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return Object.assign({}, DEFAULT_SETTINGS);
    return Object.assign({}, DEFAULT_SETTINGS, JSON.parse(raw));
  } catch {
    return Object.assign({}, DEFAULT_SETTINGS);
  }
}

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

function getEloTier(elo) {
  const n = Number(elo);
  if (n < 1000) return 'Beginner';
  if (n < 1250) return 'Casual';
  if (n < 1550) return 'Intermediate';
  if (n < 1850) return 'Club';
  if (n < 2150) return 'Advanced';
  return 'Master';
}

/* ---------------- Sound Effects (Web Audio API) ---------------- */
function playTone(freq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
  if (!settings.sound) return;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainVal, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  } catch {
    // Audio unavailable
  }
}

function playMoveSound(mv) {
  if (!mv) return;
  if (game && game.isCheckmate()) {
    playTone(523, 0.14, 'triangle', 0.1, 0);
    playTone(659, 0.16, 'triangle', 0.1, 0.1);
    playTone(784, 0.28, 'triangle', 0.1, 0.2);
  } else if (game && game.inCheck()) {
    playTone(620, 0.11, 'triangle', 0.09, 0);
    playTone(460, 0.14, 'triangle', 0.07, 0.09);
  } else if (mv.captured) {
    playTone(210, 0.09, 'triangle', 0.12, 0);
    playTone(135, 0.07, 'sine', 0.08, 0.03);
  } else if (mv.flags === 'k' || mv.flags === 'q') {
    playTone(300, 0.07, 'sine', 0.08, 0);
    playTone(380, 0.09, 'sine', 0.08, 0.07);
  } else {
    playTone(320, 0.065, 'sine', 0.07, 0);
  }
}

/* ---------------- Toast & Logging ---------------- */
function log(msg) {
  const el = document.getElementById('log');
  if (el) el.textContent = msg;
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------------- Navigation & Theme ---------------- */
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === id);
  });

  if (id === 'game' && !game) {
    startGame();
  }
}

function applyTheme() {
  document.documentElement.classList.toggle('dark-theme', !!settings.darkMode);
  const toggleBtn = document.getElementById('themeToggle');
  if (toggleBtn) {
    toggleBtn.textContent = settings.darkMode ? '☀ Light Mode' : '🌙 Dark Mode';
  }

  document.body.setAttribute('data-board-theme', settings.boardTheme);
  document.querySelectorAll('.swatch-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === settings.boardTheme);
  });
}

function setBoardTheme(theme) {
  settings.boardTheme = theme;
  saveSettings();
  applyTheme();
  renderBoard();
}

function toggleDarkMode() {
  settings.darkMode = !settings.darkMode;
  saveSettings();
  applyTheme();
}

/* ---------------- Settings UI Sync ---------------- */
function syncSettingsUI() {
  document.getElementById('mode').value = mode;
  document.getElementById('playerColorSelect').value = settings.playerColorPref;
  document.getElementById('elo').value = settings.elo;
  document.getElementById('eloVal').textContent = settings.elo;
  document.getElementById('eloTier').textContent = getEloTier(settings.elo);
  document.getElementById('settingsElo').value = settings.elo;
  document.getElementById('settingsEloVal').textContent = settings.elo;

  document.getElementById('optCoords').checked = settings.showCoords;
  document.getElementById('optLegal').checked = settings.showLegal;
  document.getElementById('optLastMove').checked = settings.highlightLastMove;
  document.getElementById('optSound').checked = settings.sound;
  document.getElementById('optAutoQueen').checked = settings.autoQueen;
  document.getElementById('optEngine').value = settings.enginePref;
  document.getElementById('optThinkTime').value = String(settings.thinkTime);

  toggleAiOptions();
  updateEngineBadge();
}

function toggleAiOptions() {
  const aiOptions = document.getElementById('aiOptions');
  if (aiOptions) {
    aiOptions.hidden = document.getElementById('mode').value !== 'ha';
  }
}

function onModeChange() {
  mode = document.getElementById('mode').value;
  settings.defaultMode = mode;
  saveSettings();
  toggleAiOptions();
  startGame();
}

function onPlayerColorPrefChange() {
  settings.playerColorPref = document.getElementById('playerColorSelect').value;
  saveSettings();
  if (mode === 'ha') startGame();
}

function onEloInput(val) {
  const n = Math.max(800, Math.min(2500, parseInt(val, 10) || 1200));
  settings.elo = n;
  saveSettings();
  document.getElementById('elo').value = n;
  document.getElementById('eloVal').textContent = n;
  document.getElementById('eloTier').textContent = getEloTier(n);
  document.getElementById('settingsElo').value = n;
  document.getElementById('settingsEloVal').textContent = n;
}

function onSettingsChange() {
  settings.showCoords = document.getElementById('optCoords').checked;
  settings.showLegal = document.getElementById('optLegal').checked;
  settings.highlightLastMove = document.getElementById('optLastMove').checked;
  settings.sound = document.getElementById('optSound').checked;
  settings.autoQueen = document.getElementById('optAutoQueen').checked;
  settings.thinkTime = parseInt(document.getElementById('optThinkTime').value, 10) || 650;
  saveSettings();
  renderAll();
}

function onEnginePrefChange() {
  settings.enginePref = document.getElementById('optEngine').value;
  saveSettings();
  if (settings.enginePref === 'auto') {
    ensureStockfishWorker();
  }
  updateEngineBadge();
}

function resetSettings() {
  settings = Object.assign({}, DEFAULT_SETTINGS);
  mode = settings.defaultMode;
  saveSettings();
  applyTheme();
  syncSettingsUI();
  renderAll();
  showToast('Settings reset to defaults');
}

function updateEngineBadge() {
  const badge = document.getElementById('engineBadge');
  if (!badge) return;
  if (mode !== 'ha') {
    badge.textContent = '2 Player';
    badge.classList.remove('stockfish');
    return;
  }
  if (settings.enginePref === 'auto' && sfState === 'ready') {
    badge.textContent = 'Stockfish';
    badge.classList.add('stockfish');
  } else if (settings.enginePref === 'auto' && sfState === 'loading') {
    badge.textContent = 'Loading SF…';
    badge.classList.remove('stockfish');
  } else {
    badge.textContent = 'Built-in AI';
    badge.classList.remove('stockfish');
  }
}

/* ---------------- Optional Stockfish 10 Web Worker ---------------- */
function canTryStockfish() {
  return (
    settings.enginePref === 'auto' &&
    typeof Worker !== 'undefined' &&
    (location.protocol === 'http:' || location.protocol === 'https:')
  );
}

function ensureStockfishWorker() {
  if (!canTryStockfish()) {
    updateEngineBadge();
    return;
  }
  if (sfState === 'loading' || sfState === 'ready' || sfState === 'failed') return;

  sfState = 'loading';
  updateEngineBadge();

  try {
    const workerCode = `importScripts('${STOCKFISH_CDN}');`;
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const blobUrl = URL.createObjectURL(blob);
    sfWorker = new Worker(blobUrl);

    const loadTimer = setTimeout(() => {
      if (sfState === 'loading') {
        sfState = 'failed';
        teardownStockfish();
        updateEngineBadge();
        log('Stockfish unavailable — using Built-in AI.');
      }
    }, 6000);

    sfWorker.onmessage = e => {
      const line = typeof e.data === 'string' ? e.data : '';
      if (line.includes('uciok') && sfState === 'loading') {
        clearTimeout(loadTimer);
        sfState = 'ready';
        updateEngineBadge();
        log('Stockfish engine ready.');
      } else if (line.startsWith('bestmove') && sfActiveReq) {
        if (sfTimeoutId) {
          clearTimeout(sfTimeoutId);
          sfTimeoutId = null;
        }
        const cb = sfActiveReq.callback;
        sfActiveReq = null;
        const moveStr = line.split(' ')[1];
        if (moveStr && moveStr !== '(none)' && moveStr.length >= 4) {
          cb({
            from: moveStr.slice(0, 2),
            to: moveStr.slice(2, 4),
            promotion: moveStr.length >= 5 ? moveStr[4] : 'q'
          });
        } else {
          cb(null);
        }
      }
    };

    sfWorker.onerror = () => {
      clearTimeout(loadTimer);
      sfState = 'failed';
      teardownStockfish();
      updateEngineBadge();
      log('Could not load Stockfish — using Built-in AI.');
      if (sfActiveReq) {
        const fallbackCb = sfActiveReq.fallback;
        sfActiveReq = null;
        if (fallbackCb) fallbackCb();
      }
    };

    sfWorker.postMessage('uci');
    sfWorker.postMessage('isready');
  } catch {
    sfState = 'failed';
    teardownStockfish();
    updateEngineBadge();
    log('Using Built-in AI.');
  }
}

function teardownStockfish() {
  if (sfTimeoutId) {
    clearTimeout(sfTimeoutId);
    sfTimeoutId = null;
  }
  if (sfWorker) {
    try { sfWorker.terminate(); } catch {}
    sfWorker = null;
  }
}

function requestStockfishMove(fen, elo, thinkTimeMs, callback, fallback) {
  if (!sfWorker || sfState !== 'ready') {
    fallback();
    return;
  }
  // Map ELO 800..2500 to Stockfish 10 Skill Level 0..20
  const skill = Math.round(((Math.max(800, Math.min(2500, elo)) - 800) / 1700) * 20);
  sfActiveReq = { callback, fallback };

  if (sfTimeoutId) clearTimeout(sfTimeoutId);
  sfTimeoutId = setTimeout(() => {
    if (sfActiveReq) {
      sfActiveReq = null;
      fallback();
    }
  }, thinkTimeMs + 3000);

  sfWorker.postMessage(`setoption name Skill Level value ${skill}`);
  sfWorker.postMessage(`position fen ${fen}`);
  sfWorker.postMessage(`go movetime ${thinkTimeMs}`);
}

/* ---------------- Game Lifecycle ---------------- */
function ensureDeps() {
  if (typeof window.Chess === 'undefined' || typeof window.ChessAI === 'undefined') {
    log('ERROR: chessEngine.js failed to load.');
    return false;
  }
  return true;
}

function cancelPendingAI() {
  aiReqSeq++;
  aiThinking = false;
  sfActiveReq = null;
  if (sfTimeoutId) {
    clearTimeout(sfTimeoutId);
    sfTimeoutId = null;
  }
  if (sfWorker && sfState === 'ready') {
    try { sfWorker.postMessage('stop'); } catch {}
  }
}

function quickStart(chosenMode) {
  mode = chosenMode;
  settings.defaultMode = chosenMode;
  saveSettings();
  document.getElementById('mode').value = mode;
  toggleAiOptions();
  showPage('game');
  startGame();
}

function startGame() {
  if (!ensureDeps()) return;
  cancelPendingAI();
  gameSeq++;

  game = new window.Chess();
  if (!builtInAI) builtInAI = new window.ChessAI();
  mode = document.getElementById('mode').value;
  selectedSq = null;
  legalTargets = [];
  pendingPromotion = null;
  resignedBy = null;
  gameOverDismissed = false;
  closePromoModal();

  if (mode === 'ha') {
    const pref = settings.playerColorPref;
    playerColor = pref === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : pref;
    orientation = playerColor;
    if (settings.enginePref === 'auto') ensureStockfishWorker();
    log(`New game vs AI (ELO ${settings.elo}) — you play ${playerColor === 'w' ? 'White' : 'Black'}.`);
  } else {
    playerColor = 'w';
    orientation = 'w';
    log('New Human vs Human game started.');
  }

  updateEngineBadge();
  renderAll();
  maybeTriggerAI();
}

function challengeAI() {
  if (!ensureDeps()) return;
  cancelPendingAI();
  gameSeq++;

  game = new window.Chess();
  if (!builtInAI) builtInAI = new window.ChessAI();
  mode = 'ha';
  playerColor = 'b';
  orientation = 'b';
  selectedSq = null;
  legalTargets = [];
  pendingPromotion = null;
  resignedBy = null;
  gameOverDismissed = false;
  closePromoModal();

  // Keep UI controls in sync with challengeAI mode
  document.getElementById('mode').value = 'ha';
  document.getElementById('playerColorSelect').value = 'b';
  settings.defaultMode = 'ha';
  settings.playerColorPref = 'b';
  saveSettings();
  toggleAiOptions();
  if (settings.enginePref === 'auto') ensureStockfishWorker();
  updateEngineBadge();

  log(`Challenge AI started (ELO ${settings.elo}) — you play Black.`);
  renderAll();
  maybeTriggerAI();
}

function flipBoard() {
  orientation = orientation === 'w' ? 'b' : 'w';
  renderBoard();
  renderPlayerBars();
}

function undoMove() {
  if (!game || game.history().length === 0) return;
  cancelPendingAI();
  resignedBy = null;
  gameOverDismissed = false;
  selectedSq = null;
  legalTargets = [];
  closePromoModal();

  if (mode === 'ha') {
    // Undo back to the human's turn cleanly
    if (game.turn() === playerColor && game.history().length >= 2) {
      game.undo();
      game.undo();
    } else {
      game.undo();
    }
  } else {
    game.undo();
  }

  log('Move undone.');
  showToast('Move undone');
  renderAll();
}

function resignGame() {
  if (!game || isGameFinished()) return;
  cancelPendingAI();
  closePromoModal();
  resignedBy = mode === 'ha' ? playerColor : game.turn();
  gameOverDismissed = false;
  playTone(220, 0.25, 'sine', 0.08, 0);
  playTone(170, 0.35, 'sine', 0.08, 0.14);
  log(`${resignedBy === 'w' ? 'White' : 'Black'} resigned.`);
  renderAll();
}

function dismissGameOver() {
  gameOverDismissed = true;
  document.getElementById('gameOverOverlay').hidden = true;
}

function copyPgn() {
  if (!game) return;
  const headers = {
    White: mode === 'ha' ? (playerColor === 'w' ? 'You' : `AI (${settings.elo})`) : 'White',
    Black: mode === 'ha' ? (playerColor === 'b' ? 'You' : `AI (${settings.elo})`) : 'Black'
  };
  if (resignedBy) {
    headers.Result = resignedBy === 'w' ? '0-1' : '1-0';
  }
  const pgn = game.pgn(headers);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(pgn).then(
      () => {
        showToast('PGN copied to clipboard!');
        log('Game PGN copied.');
      },
      () => fallbackCopy(pgn)
    );
  } else {
    fallbackCopy(pgn);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast('PGN copied to clipboard!');
    log('Game PGN copied.');
  } catch {
    showToast('Could not copy PGN');
  }
  document.body.removeChild(ta);
}

function isGameFinished() {
  return !game || game.isGameOver() || resignedBy !== null;
}

function isHumanTurn() {
  if (!game || isGameFinished() || aiThinking) return false;
  if (mode === 'ha') return game.turn() === playerColor;
  return true;
}

/* ---------------- Move Execution & Promotion ---------------- */
function attemptMove(from, to) {
  if (!isHumanTurn()) return false;
  const legal = game.moves({ square: from, verbose: true });
  const matches = legal.filter(m => m.to === to);
  if (matches.length === 0) return false;

  // Pawn promotion check
  if (matches.length > 1 || matches[0].promotion) {
    if (settings.autoQueen) {
      executeMove({ from, to, promotion: 'q' });
    } else {
      openPromoModal(from, to, game.turn());
    }
    return true;
  }

  executeMove({ from, to });
  return true;
}

function executeMove(moveObj) {
  const mv = game.move(moveObj);
  if (!mv) return false;
  selectedSq = null;
  legalTargets = [];
  playMoveSound(mv);
  renderAll();
  if (isGameFinished()) {
    log(getOutcomeSummary().title);
  } else {
    log(`Last move: ${mv.san}`);
    maybeTriggerAI();
  }
  return true;
}

function openPromoModal(from, to, color) {
  pendingPromotion = { from, to, color };
  const container = document.getElementById('promoChoices');
  container.innerHTML = '';
  ['q', 'r', 'b', 'n'].forEach(type => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'promo-btn';
    const key = color + type.toUpperCase();
    btn.innerHTML = `${PIECE_SVGS[key]}<span>${PIECE_NAMES[type]}</span>`;
    btn.onclick = () => {
      const choice = pendingPromotion;
      closePromoModal();
      if (choice) executeMove({ from: choice.from, to: choice.to, promotion: type });
    };
    container.appendChild(btn);
  });
  document.getElementById('promoModal').hidden = false;
}

function cancelPromotion() {
  closePromoModal();
  selectedSq = null;
  legalTargets = [];
  renderBoard();
}

function closePromoModal() {
  pendingPromotion = null;
  const modal = document.getElementById('promoModal');
  if (modal) modal.hidden = true;
}

/* ---------------- AI Move Scheduling ---------------- */
function maybeTriggerAI() {
  if (!game || mode !== 'ha' || isGameFinished()) return;
  if (game.turn() === playerColor) return;

  const curGameSeq = gameSeq;
  const curReqSeq = ++aiReqSeq;
  aiThinking = true;
  renderPlayerBars();
  renderStatus();

  const applyAiResult = best => {
    if (curGameSeq !== gameSeq || curReqSeq !== aiReqSeq) return;
    aiThinking = false;
    if (!best || !game || isGameFinished() || game.turn() === playerColor) {
      renderAll();
      return;
    }
    const mv = game.move({ from: best.from, to: best.to, promotion: best.promotion || 'q' });
    if (mv) {
      playMoveSound(mv);
      log(`AI played: ${mv.san}`);
    }
    renderAll();
    if (isGameFinished()) {
      log(getOutcomeSummary().title);
    }
  };

  const runBuiltIn = () => {
    if (curGameSeq !== gameSeq || curReqSeq !== aiReqSeq) return;
    setTimeout(() => {
      if (curGameSeq !== gameSeq || curReqSeq !== aiReqSeq) return;
      const best = builtInAI.findBestMove(game, settings.elo, settings.thinkTime);
      applyAiResult(best);
    }, 120);
  };

  if (settings.enginePref === 'auto' && sfState === 'ready') {
    requestStockfishMove(game.fen(), settings.elo, settings.thinkTime, applyAiResult, runBuiltIn);
  } else {
    runBuiltIn();
  }
}

/* ---------------- Rendering ---------------- */
function getOutcomeSummary() {
  if (resignedBy) {
    const winner = resignedBy === 'w' ? 'Black' : 'White';
    return {
      icon: '🏳',
      title: `${winner} Wins`,
      subtitle: `${resignedBy === 'w' ? 'White' : 'Black'} resigned.`
    };
  }
  if (game.isCheckmate()) {
    const winner = game.turn() === 'w' ? 'Black' : 'White';
    return {
      icon: '🏆',
      title: 'Checkmate!',
      subtitle: `${winner} wins the game.`
    };
  }
  if (game.isStalemate()) {
    return { icon: '🤝', title: 'Stalemate', subtitle: 'Draw — no legal moves available.' };
  }
  if (game.isThreefoldRepetition()) {
    return { icon: '🔁', title: 'Draw', subtitle: 'Threefold repetition.' };
  }
  if (game.isFiftyMoveRule()) {
    return { icon: '⏱', title: 'Draw', subtitle: '50-move rule reached.' };
  }
  if (game.isInsufficientMaterial()) {
    return { icon: '🤝', title: 'Draw', subtitle: 'Insufficient material to checkmate.' };
  }
  return null;
}

function renderAll() {
  if (!game) return;
  renderBoard();
  renderPlayerBars();
  renderStatus();
  renderMoveHistory();
  renderButtons();
  renderGameOverOverlay();
}

function renderBoard() {
  const boardEl = document.getElementById('board');
  if (!boardEl || !game) return;
  boardEl.innerHTML = '';

  const history = game.history({ verbose: true });
  const lastMove = history.length > 0 ? history[history.length - 1] : null;
  const checkedKingSq = game.inCheck() ? game.findKing(game.turn()) : null;

  const targetMap = Object.create(null);
  legalTargets.forEach(m => {
    targetMap[m.to] = !!m.captured;
  });

  const rows = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const cols = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  for (let ri = 0; ri < 8; ri++) {
    const r = rows[ri];
    for (let ci = 0; ci < 8; ci++) {
      const c = cols[ci];
      const sq = String.fromCharCode(97 + c) + (8 - r);
      const isDark = (r + c) % 2 === 1;

      const cell = document.createElement('div');
      cell.className = 'cell ' + (isDark ? 'dark' : 'light');
      cell.dataset.sq = sq;
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-label', sq);

      if (settings.highlightLastMove && lastMove && (lastMove.from === sq || lastMove.to === sq)) {
        cell.classList.add('last-move');
      }
      if (selectedSq === sq) {
        cell.classList.add('selected');
      }
      if (checkedKingSq === sq) {
        cell.classList.add('in-check');
      }
      if (settings.showLegal && Object.prototype.hasOwnProperty.call(targetMap, sq)) {
        cell.classList.add(targetMap[sq] ? 'legal-capture' : 'legal-move');
      }

      // Coordinates along left edge (ranks) and bottom edge (files)
      if (settings.showCoords) {
        if (ci === 0) {
          const rankEl = document.createElement('span');
          rankEl.className = 'coord coord-rank';
          rankEl.textContent = String(8 - r);
          cell.appendChild(rankEl);
        }
        if (ri === 7) {
          const fileEl = document.createElement('span');
          fileEl.className = 'coord coord-file';
          fileEl.textContent = String.fromCharCode(97 + c);
          cell.appendChild(fileEl);
        }
      }

      // Piece
      const piece = game.get(sq);
      if (piece) {
        const pieceEl = document.createElement('div');
        pieceEl.className = 'piece-el';
        const svgKey = piece.color + piece.type.toUpperCase();
        pieceEl.innerHTML = PIECE_SVGS[svgKey];

        const canDrag = isHumanTurn() && piece.color === game.turn();
        pieceEl.draggable = canDrag;
        if (canDrag) {
          pieceEl.addEventListener('dragstart', e => {
            draggedFrom = sq;
            selectedSq = sq;
            legalTargets = game.moves({ square: sq, verbose: true });
            if (e.dataTransfer) {
              e.dataTransfer.setData('text/plain', sq);
              e.dataTransfer.effectAllowed = 'move';
            }
            // Highlight legal destinations cleanly without destroying dragged node
            requestAnimationFrame(() => updateLegalHighlights());
          });
          pieceEl.addEventListener('dragend', () => {
            draggedFrom = null;
            document.querySelectorAll('.cell.drag-over').forEach(el => el.classList.remove('drag-over'));
          });
        }
        cell.appendChild(pieceEl);
      }

      // Click handler
      cell.addEventListener('click', () => handleCellClick(sq));

      // Drop target handlers
      cell.addEventListener('dragover', e => {
        if (!draggedFrom) return;
        e.preventDefault();
        cell.classList.add('drag-over');
      });
      cell.addEventListener('dragleave', () => {
        cell.classList.remove('drag-over');
      });
      cell.addEventListener('drop', e => {
        e.preventDefault();
        cell.classList.remove('drag-over');
        const from = draggedFrom || (e.dataTransfer && e.dataTransfer.getData('text/plain'));
        draggedFrom = null;
        if (!from || from === sq) {
          renderBoard();
          return;
        }
        const moved = attemptMove(from, sq);
        if (!moved) {
          selectedSq = null;
          legalTargets = [];
          renderBoard();
        }
      });

      boardEl.appendChild(cell);
    }
  }
}

function updateLegalHighlights() {
  const targetMap = Object.create(null);
  legalTargets.forEach(m => { targetMap[m.to] = !!m.captured; });

  document.querySelectorAll('#board .cell').forEach(cell => {
    const sq = cell.dataset.sq;
    cell.classList.toggle('selected', sq === selectedSq);
    cell.classList.remove('legal-move', 'legal-capture');
    if (settings.showLegal && Object.prototype.hasOwnProperty.call(targetMap, sq)) {
      cell.classList.add(targetMap[sq] ? 'legal-capture' : 'legal-move');
    }
  });
}

function handleCellClick(sq) {
  if (!isHumanTurn()) return;
  const clickedPiece = game.get(sq);

  if (selectedSq) {
    if (sq === selectedSq) {
      // Deselect
      selectedSq = null;
      legalTargets = [];
      renderBoard();
      return;
    }

    // Attempt move from selectedSq to sq
    if (attemptMove(selectedSq, sq)) return;

    // Switch selection if clicking another friendly piece
    if (clickedPiece && clickedPiece.color === game.turn()) {
      selectedSq = sq;
      legalTargets = game.moves({ square: sq, verbose: true });
      renderBoard();
      return;
    }

    // Invalid destination — clear selection cleanly
    selectedSq = null;
    legalTargets = [];
    renderBoard();
    return;
  }

  // Select a friendly piece
  if (clickedPiece && clickedPiece.color === game.turn()) {
    selectedSq = sq;
    legalTargets = game.moves({ square: sq, verbose: true });
    renderBoard();
  }
}

function renderPlayerBars() {
  const topColor = orientation === 'w' ? 'b' : 'w';
  const bottomColor = orientation;
  const captured = game.getCapturedPieces();

  function labelFor(color) {
    const colorName = color === 'w' ? 'White' : 'Black';
    if (mode === 'ha') {
      return color === playerColor ? `You (${colorName})` : `AI · ${settings.elo} (${colorName})`;
    }
    return colorName;
  }

  function updateBar(prefix, color) {
    const bar = document.getElementById(prefix + 'PlayerBar');
    const swatch = document.getElementById(prefix + 'Swatch');
    const nameEl = document.getElementById(prefix + 'PlayerName');
    const thinkEl = document.getElementById(prefix + 'Thinking');
    const capEl = document.getElementById(prefix + 'Captured');
    const advEl = document.getElementById(prefix + 'Advantage');

    swatch.className = 'player-swatch ' + (color === 'w' ? 'white' : 'black');
    nameEl.textContent = labelFor(color);
    bar.classList.toggle('active-turn', !isGameFinished() && game.turn() === color);
    thinkEl.hidden = !(aiThinking && mode === 'ha' && color !== playerColor);

    const list = color === 'w' ? captured.byWhite : captured.byBlack;
    const oppColorChar = color === 'w' ? 'b' : 'w';
    capEl.innerHTML = list.map(t => PIECE_SVGS[oppColorChar + t.toUpperCase()]).join('');

    const adv = color === 'w' ? captured.advantage : -captured.advantage;
    advEl.textContent = adv > 0 ? `+${adv}` : '';
  }

  updateBar('top', topColor);
  updateBar('bottom', bottomColor);
}

function renderStatus() {
  const el = document.getElementById('status');
  if (!el || !game) return;
  el.classList.remove('check', 'gameover');

  const outcome = getOutcomeSummary();
  if (outcome) {
    el.textContent = `${outcome.title} — ${outcome.subtitle}`;
    el.classList.add('gameover');
    return;
  }

  const side = game.turn() === 'w' ? 'White' : 'Black';
  if (aiThinking) {
    el.textContent = `${side} (AI) is thinking…`;
  } else if (game.inCheck()) {
    el.textContent = `${side} to move — Check!`;
    el.classList.add('check');
  } else {
    el.textContent = `${side} to move`;
  }
}

function renderMoveHistory() {
  const histEl = document.getElementById('moveHistory');
  const countEl = document.getElementById('moveCount');
  if (!histEl || !game) return;

  const moves = game.history();
  countEl.textContent = `${Math.ceil(moves.length / 2)} ${Math.ceil(moves.length / 2) === 1 ? 'move' : 'moves'}`;

  if (moves.length === 0) {
    histEl.innerHTML = '<div class="empty-history">Moves will appear here once the game begins.</div>';
    return;
  }

  const table = document.createElement('table');
  table.className = 'moves-table';
  const tbody = document.createElement('tbody');

  for (let i = 0; i < moves.length; i += 2) {
    const tr = document.createElement('tr');
    const numTd = document.createElement('td');
    numTd.className = 'move-num';
    numTd.textContent = `${i / 2 + 1}.`;

    const wTd = document.createElement('td');
    wTd.className = 'move-san' + (i === moves.length - 1 ? ' latest' : '');
    wTd.textContent = moves[i];

    const bTd = document.createElement('td');
    bTd.className = 'move-san' + (i + 1 === moves.length - 1 ? ' latest' : '');
    bTd.textContent = moves[i + 1] || '';

    tr.appendChild(numTd);
    tr.appendChild(wTd);
    tr.appendChild(bTd);
    tbody.appendChild(tr);
  }

  table.appendChild(tbody);
  histEl.innerHTML = '';
  histEl.appendChild(table);
  histEl.scrollTop = histEl.scrollHeight;
}

function renderButtons() {
  const undoBtn = document.getElementById('undoBtn');
  const resignBtn = document.getElementById('resignBtn');
  if (undoBtn) undoBtn.disabled = !game || game.history().length === 0;
  if (resignBtn) resignBtn.disabled = isGameFinished();
}

function renderGameOverOverlay() {
  const overlay = document.getElementById('gameOverOverlay');
  if (!overlay) return;
  const outcome = getOutcomeSummary();
  if (!outcome || gameOverDismissed) {
    overlay.hidden = true;
    return;
  }
  document.getElementById('gameOverIcon').textContent = outcome.icon;
  document.getElementById('gameOverTitle').textContent = outcome.title;
  document.getElementById('gameOverSubtitle').textContent = outcome.subtitle;
  overlay.hidden = false;
}

/* ---------------- Initialization ---------------- */
document.addEventListener('DOMContentLoaded', () => {
  mode = settings.defaultMode || 'ha';
  applyTheme();
  syncSettingsUI();

  const toggleBtn = document.getElementById('themeToggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', toggleDarkMode);
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (pendingPromotion) {
        cancelPromotion();
      } else if (selectedSq) {
        selectedSq = null;
        legalTargets = [];
        renderBoard();
      }
    }
  });
});
