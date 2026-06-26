import { TypingTest } from './typingEngine.js';
import { generateWords } from './words.js';
import { api } from './api.js';
import { renderHeatmap } from './heatmap.js';

const $ = (sel) => document.querySelector(sel);

const els = {
  textDisplay: $('#text-display'),
  hiddenInput: $('#hidden-input'),
  wpm: $('#stat-wpm'),
  acc: $('#stat-acc'),
  time: $('#stat-time'),
  restart: $('#restart-btn'),
  modeBtnWords: $('#mode-btn-words'),
  modeBtnTime: $('#mode-btn-time'),
  modeWords: $('#mode-words'),
  modeTime: $('#mode-time'),
  wordsOptions: $('#words-options'),
  timeOptions: $('#time-options'),
  optPunct: $('#opt-punct'),
  optNums: $('#opt-nums'),
  result: $('#result-panel'),
  capsWarning: $('#caps-warning'),
  resWpm: $('#res-wpm'),
  resRaw: $('#res-raw'),
  resAcc: $('#res-acc'),
  resChars: $('#res-chars'),
  resPb: $('#res-pb'),
  saveNote: $('#save-note'),
  wpmChart: $('#wpm-chart'),
  authArea: $('#auth-area'),
  analysisPanel: $('#analysis-panel'),
  heatmap: $('#heatmap'),
  fingerTable: $('#finger-table tbody'),
  tips: $('#tips-list'),
  summary: $('#summary-line'),
};

let test = null;
let currentUser = null;
let wordCount = 30;
let testMode = 'words';
let timeLimitSecs = 30;
let liveTimer = null;
let timeCountdown = null;

// ---------- Mode switching ----------
els.modeBtnWords.addEventListener('click', () => {
  testMode = 'words';
  els.modeBtnWords.classList.add('active');
  els.modeBtnTime.classList.remove('active');
  els.wordsOptions.classList.remove('hidden');
  els.timeOptions.classList.add('hidden');
  newTest();
});

els.modeBtnTime.addEventListener('click', () => {
  testMode = 'time';
  els.modeBtnTime.classList.add('active');
  els.modeBtnWords.classList.remove('active');
  els.timeOptions.classList.remove('hidden');
  els.wordsOptions.classList.add('hidden');
  newTest();
});

els.modeTime.addEventListener('change', (e) => {
  timeLimitSecs = Number(e.target.value);
  newTest();
});

// ---------- Typing ----------
function newTest() {
  clearInterval(liveTimer);
  clearInterval(timeCountdown);
  liveTimer = null;
  timeCountdown = null;

  const count = testMode === 'time' ? 200 : wordCount;
  const text = generateWords(count, {
    punct: els.optPunct.checked,
    numbers: els.optNums.checked,
  });
  test = new TypingTest(text);
  renderText(text, 0);
  els.result.classList.add('hidden');
  els.wpm.textContent = '0';
  els.acc.textContent = '100%';
  els.time.textContent = testMode === 'time' ? `${timeLimitSecs}s` : '0.0s';
  els.hiddenInput.value = '';
  els.hiddenInput.focus();
}

function renderText(text, cursorPos, typed = '') {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < text.length; i++) {
    const span = document.createElement('span');
    span.textContent = text[i];
    if (i < typed.length) {
      span.className = typed[i] === text[i] ? 'char-correct' : 'char-wrong';
    } else if (i === cursorPos) {
      span.className = 'char-cursor';
    }
    frag.appendChild(span);
  }
  els.textDisplay.innerHTML = '';
  els.textDisplay.appendChild(frag);
}

function startLiveUpdates() {
  if (liveTimer) return;
  liveTimer = setInterval(() => {
    if (!test || test.finished) return;
    const m = test.metrics();
    els.wpm.textContent = Math.round(m.wpm);
    els.acc.textContent = `${Math.round(m.accuracy)}%`;
    if (testMode !== 'time') {
      els.time.textContent = `${(m.durationMs / 1000).toFixed(1)}s`;
    }
  }, 200);

  if (testMode === 'time') {
    const endAt = performance.now() + timeLimitSecs * 1000;
    timeCountdown = setInterval(() => {
      const remaining = (endAt - performance.now()) / 1000;
      if (remaining <= 0) {
        clearInterval(timeCountdown);
        timeCountdown = null;
        els.time.textContent = '0s';
        test.endTime = endAt;
        test.finished = true;
        finishTest();
      } else {
        els.time.textContent = `${Math.ceil(remaining)}s`;
      }
    }, 100);
  }
}

els.hiddenInput.addEventListener('input', (e) => {
  if (!test || test.finished) return;
  const val = e.target.value;
  const prev = test.typed.length;

  if (val.length > prev) {
    for (let i = prev; i < val.length; i++) {
      startLiveUpdates();
      const done = test.input(val[i]);
      if (done) { finishTest(); break; }
    }
  } else if (val.length < prev) {
    test.backspace();
  }
  renderText(test.text, test.typed.length, test.typed);
});

// ---------- Personal best ----------
function checkPb(wpm) {
  const pb = parseFloat(localStorage.getItem('typeee_pb') || '0');
  if (wpm > pb) {
    localStorage.setItem('typeee_pb', String(wpm));
    return true;
  }
  return false;
}

// ---------- WPM history chart ----------
function addToHistory(wpm) {
  const history = JSON.parse(localStorage.getItem('typeee_history') || '[]');
  history.push(wpm);
  if (history.length > 20) history.shift();
  localStorage.setItem('typeee_history', JSON.stringify(history));
  return history;
}

function drawChart(canvas, history) {
  if (history.length < 2) {
    canvas.classList.add('hidden');
    return;
  }
  canvas.classList.remove('hidden');
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const max = Math.max(...history);
  const min = Math.max(0, Math.min(...history) - 10);
  const range = max - min || 1;
  const pad = 10;

  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = '#7aa2f7';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  history.forEach((v, i) => {
    const x = pad + (i / (history.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (v - min) / range) * (h - pad * 2);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.stroke();

  history.forEach((v, i) => {
    const x = pad + (i / (history.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (v - min) / range) * (h - pad * 2);
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fillStyle = i === history.length - 1 ? '#9ece6a' : '#7aa2f7';
    ctx.fill();
  });
}

async function finishTest() {
  clearInterval(liveTimer);
  clearInterval(timeCountdown);
  liveTimer = null;
  timeCountdown = null;

  const m = test.metrics();
  els.resWpm.textContent = m.wpm;
  els.resRaw.textContent = m.rawWpm;
  els.resAcc.textContent = `${m.accuracy}%`;
  els.resChars.textContent = `${m.charCount} (${m.errorCount} errors)`;

  const isNewPb = checkPb(m.wpm);
  els.resPb.textContent = isNewPb ? '🏆 New personal best!' : '';
  els.resPb.classList.toggle('hidden', !isNewPb);

  const history = addToHistory(m.wpm);
  drawChart(els.wpmChart, history);

  els.result.classList.remove('hidden');

  try {
    const mode = testMode === 'time' ? `time-${timeLimitSecs}` : 'words';
    await api.submitTest({ ...m, mode, keyStats: test.keyStats() });
    els.saveNote.textContent = currentUser
      ? 'Saved to your profile.'
      : 'Saved anonymously. Log in to track progress & finger analysis.';
    if (currentUser) loadAnalysis();
  } catch (err) {
    els.saveNote.textContent = 'Could not save result.';
  }
}

els.restart.addEventListener('click', newTest);
els.modeWords.addEventListener('change', (e) => {
  wordCount = Number(e.target.value);
  newTest();
});
els.optPunct.addEventListener('change', newTest);
els.optNums.addEventListener('change', newTest);
els.textDisplay.addEventListener('click', () => els.hiddenInput.focus());

document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    newTest();
  }
  els.capsWarning.classList.toggle('hidden', !e.getModifierState('CapsLock'));
});
document.addEventListener('keyup', (e) => {
  els.capsWarning.classList.toggle('hidden', !e.getModifierState('CapsLock'));
});

// ---------- Auth UI ----------
function renderAuth() {
  if (currentUser) {
    els.authArea.innerHTML = `
      <span class="user-badge">@${currentUser.username}</span>
      <button id="logout-btn" class="btn-small">Logout</button>`;
    $('#logout-btn').addEventListener('click', async () => {
      await api.logout();
      currentUser = null;
      renderAuth();
      els.analysisPanel.classList.add('hidden');
    });
  } else {
    els.authArea.innerHTML = `
      <button id="show-login" class="btn-small">Login</button>
      <button id="show-register" class="btn-small">Register</button>`;
    $('#show-login').addEventListener('click', () => openAuthForm('login'));
    $('#show-register').addEventListener('click', () => openAuthForm('register'));
  }
}

function openAuthForm(mode) {
  const isReg = mode === 'register';
  els.authArea.innerHTML = `
    <form id="auth-form" class="auth-form">
      ${isReg ? '<input name="username" placeholder="username" required>' : ''}
      <input name="id" placeholder="${isReg ? 'email' : 'email or username'}" required>
      <input name="password" type="password" placeholder="password" required>
      <button class="btn-small" type="submit">${isReg ? 'Create' : 'Login'}</button>
      <span id="auth-err" class="auth-err"></span>
    </form>`;
  $('#auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      if (isReg) {
        currentUser = await api.register({
          username: fd.get('username'),
          email: fd.get('id'),
          password: fd.get('password'),
        });
      } else {
        currentUser = await api.login({
          emailOrUsername: fd.get('id'),
          password: fd.get('password'),
        });
      }
      renderAuth();
      loadAnalysis();
    } catch (err) {
      $('#auth-err').textContent = err.message;
    }
  });
}

// ---------- Analysis ----------
async function loadAnalysis() {
  if (!currentUser) return;
  try {
    const data = await api.analysis();
    els.analysisPanel.classList.remove('hidden');

    const s = data.summary;
    els.summary.textContent =
      `${s.test_count} tests · avg ${s.avg_wpm} wpm · best ${s.best_wpm} wpm · ${s.avg_accuracy}% accuracy`;

    const keyMap = {};
    for (const k of data.byKey) keyMap[k.key_char] = k;
    renderHeatmap(els.heatmap, keyMap);

    els.fingerTable.innerHTML = '';
    for (const f of data.byFinger) {
      const tr = document.createElement('tr');
      tr.innerHTML =
        `<td>${f.finger.replace('-', ' ')}</td>` +
        `<td>${f.total_presses}</td>` +
        `<td>${f.error_rate ?? 0}%</td>` +
        `<td>${f.avg_ms ?? 0}ms</td>`;
      els.fingerTable.appendChild(tr);
    }

    els.tips.innerHTML = '';
    for (const t of data.tips) {
      const li = document.createElement('li');
      li.textContent = t;
      els.tips.appendChild(li);
    }
  } catch (err) {
    console.error(err);
  }
}

// ---------- Boot ----------
(async function init() {
  try {
    const { user } = await api.me();
    currentUser = user;
  } catch { /* not logged in */ }
  renderAuth();
  if (currentUser) loadAnalysis();
  newTest();
})();
