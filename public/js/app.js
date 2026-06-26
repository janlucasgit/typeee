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
  modeWords: $('#mode-words'),
  result: $('#result-panel'),
  capsWarning: $('#caps-warning'),
  resWpm: $('#res-wpm'),
  resRaw: $('#res-raw'),
  resAcc: $('#res-acc'),
  resChars: $('#res-chars'),
  saveNote: $('#save-note'),
  // auth
  authArea: $('#auth-area'),
  // analysis
  analysisPanel: $('#analysis-panel'),
  heatmap: $('#heatmap'),
  fingerTable: $('#finger-table tbody'),
  tips: $('#tips-list'),
  summary: $('#summary-line'),
};

let test = null;
let currentUser = null;
let wordCount = 30;

// ---------- Typing ----------
function newTest() {
  const text = generateWords(wordCount);
  test = new TypingTest(text);
  renderText(text, 0);
  els.result.classList.add('hidden');
  els.wpm.textContent = '0';
  els.acc.textContent = '100%';
  els.time.textContent = '0.0s';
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

let liveTimer = null;
function startLiveTimer() {
  if (liveTimer) return;
  liveTimer = setInterval(() => {
    if (!test || test.finished) return;
    const m = test.metrics();
    els.wpm.textContent = Math.round(m.wpm);
    els.acc.textContent = `${Math.round(m.accuracy)}%`;
    els.time.textContent = `${(m.durationMs / 1000).toFixed(1)}s`;
  }, 200);
}

els.hiddenInput.addEventListener('input', (e) => {
  if (!test) return;
  const val = e.target.value;
  const prev = test.typed.length;

  if (val.length > prev) {
    // characters added
    for (let i = prev; i < val.length; i++) {
      startLiveTimer();
      const done = test.input(val[i]);
      if (done) { finishTest(); break; }
    }
  } else if (val.length < prev) {
    // backspace
    test.backspace();
  }
  renderText(test.text, test.typed.length, test.typed);
});

async function finishTest() {
  clearInterval(liveTimer);
  liveTimer = null;
  const m = test.metrics();
  els.resWpm.textContent = m.wpm;
  els.resRaw.textContent = m.rawWpm;
  els.resAcc.textContent = `${m.accuracy}%`;
  els.resChars.textContent = `${m.charCount} (${m.errorCount} errors)`;
  els.result.classList.remove('hidden');

  try {
    await api.submitTest({ ...m, mode: 'words', keyStats: test.keyStats() });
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

    // heatmap needs a char->stat map
    const keyMap = {};
    for (const k of data.byKey) keyMap[k.key_char] = k;
    renderHeatmap(els.heatmap, keyMap);

    // finger table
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

    // tips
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
