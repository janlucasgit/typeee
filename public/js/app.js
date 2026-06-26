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
  journalPanel: $('#journal-panel'),
  jTests: $('#j-tests'),
  jBest: $('#j-best'),
  jTrend: $('#j-trend'),
  jStreak: $('#j-streak'),
  journalWpmChart: $('#journal-wpm-chart'),
  journalAccChart: $('#journal-acc-chart'),
  journalAnalysis: $('#journal-analysis'),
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
    if (currentUser) { loadAnalysis(); loadJournal(); }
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
    const badge = currentUser.verified
      ? `<span class="user-badge">@${currentUser.username}</span>`
      : `<span class="user-badge unverified">@${currentUser.username} ⚠ unverified</span>`;
    els.authArea.innerHTML = `
      ${badge}
      ${!currentUser.verified ? '<button id="verify-btn" class="btn-small">Verify email</button>' : ''}
      <button id="logout-btn" class="btn-small">Logout</button>`;
    if (!currentUser.verified) {
      $('#verify-btn').addEventListener('click', () => openVerifyForm());
    }
    $('#logout-btn').addEventListener('click', async () => {
      await api.logout();
      currentUser = null;
      renderAuth();
      els.analysisPanel.classList.add('hidden');
      els.journalPanel.classList.add('hidden');
    });
  } else {
    els.authArea.innerHTML = `
      <button id="show-login" class="btn-small">Login</button>
      <button id="show-register" class="btn-small">Register</button>`;
    $('#show-login').addEventListener('click', () => openAuthForm('login'));
    $('#show-register').addEventListener('click', () => openAuthForm('register'));
  }
}

function openVerifyForm() {
  els.authArea.innerHTML = `
    <form id="verify-form" class="auth-form">
      <input name="code" placeholder="6-digit code" maxlength="6" required style="width:110px;letter-spacing:4px;text-align:center">
      <button class="btn-small" type="submit">Verify</button>
      <button type="button" id="resend-btn" class="btn-small">Resend</button>
      <span id="verify-err" class="auth-err"></span>
    </form>`;
  $('#verify-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = new FormData(e.target).get('code');
    try {
      await api.verify(code);
      currentUser = { ...currentUser, verified: true };
      renderAuth();
    } catch (err) {
      $('#verify-err').textContent = err.message;
    }
  });
  $('#resend-btn').addEventListener('click', async () => {
    try {
      await api.resendVerification();
      $('#verify-err').style.color = 'var(--correct)';
      $('#verify-err').textContent = 'New code sent!';
    } catch (err) {
      $('#verify-err').textContent = err.message;
    }
  });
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
        const result = await api.register({
          username: fd.get('username'),
          email: fd.get('id'),
          password: fd.get('password'),
        });
        currentUser = { ...result, verified: false };
        renderAuth();
        if (result.needsVerification) openVerifyForm();
      } else {
        currentUser = await api.login({
          emailOrUsername: fd.get('id'),
          password: fd.get('password'),
        });
        renderAuth();
        loadAnalysis();
        loadJournal();
      }
    } catch (err) {
      $('#auth-err').textContent = err.message;
    }
  });
}

// ---------- Journal ----------
function drawJournalChart(canvas, data, color) {
  if (data.length < 2) return;
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const pad = { top: 12, right: 12, bottom: 12, left: 40 };
  const cw = w - pad.left - pad.right;
  const ch = h - pad.top - pad.bottom;

  const max = Math.ceil(Math.max(...data) / 5) * 5;
  const min = Math.floor(Math.min(...data) / 5) * 5;
  const range = max - min || 5;

  const xFor = (i) => pad.left + (i / (data.length - 1)) * cw;
  const yFor = (v) => pad.top + (1 - (v - min) / range) * ch;

  ctx.clearRect(0, 0, w, h);

  // grid lines + y labels
  ctx.textAlign = 'right';
  ctx.font = '11px Segoe UI, sans-serif';
  ctx.fillStyle = '#565f89';
  [min, (min + max) / 2, max].forEach(v => {
    const y = yFor(v);
    ctx.fillText(Math.round(v), pad.left - 6, y + 4);
    ctx.strokeStyle = '#2f3449';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + cw, y);
    ctx.stroke();
  });

  // gradient fill
  const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + ch);
  grad.addColorStop(0, color + '55');
  grad.addColorStop(1, color + '00');
  ctx.fillStyle = grad;
  ctx.beginPath();
  data.forEach((v, i) => i === 0 ? ctx.moveTo(xFor(i), yFor(v)) : ctx.lineTo(xFor(i), yFor(v)));
  ctx.lineTo(xFor(data.length - 1), pad.top + ch);
  ctx.lineTo(xFor(0), pad.top + ch);
  ctx.closePath();
  ctx.fill();

  // line
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  data.forEach((v, i) => i === 0 ? ctx.moveTo(xFor(i), yFor(v)) : ctx.lineTo(xFor(i), yFor(v)));
  ctx.stroke();

  // dots — only show every nth + last when many points
  const step = data.length > 20 ? 5 : 1;
  data.forEach((v, i) => {
    if (i % step !== 0 && i !== data.length - 1) return;
    ctx.beginPath();
    ctx.arc(xFor(i), yFor(v), i === data.length - 1 ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fillStyle = i === data.length - 1 ? '#fff' : color;
    ctx.fill();
  });
}

function calcStreak(tests) {
  if (!tests.length) return 0;
  const days = new Set(tests.map(t => t.created_at.slice(0, 10)));
  const sorted = [...days].sort().reverse();
  const today = new Date().toISOString().slice(0, 10);
  if (sorted[0] !== today && sorted[0] !== new Date(Date.now() - 86400000).toISOString().slice(0, 10)) return 0;
  let streak = 1;
  for (let i = 1; i < sorted.length; i++) {
    const diff = (new Date(sorted[i - 1]) - new Date(sorted[i])) / 86400000;
    if (diff === 1) streak++;
    else break;
  }
  return streak;
}

function buildJournalText(tests, byFinger, byKey) {
  const paragraphs = [];
  const avgOf = (arr) => arr.reduce((s, v) => s + v, 0) / arr.length;

  // Progress paragraph
  const recent = tests.slice(0, 10).map(t => parseFloat(t.wpm));
  const older  = tests.slice(10, 20).map(t => parseFloat(t.wpm));
  const recentAvg = Math.round(avgOf(recent));

  if (tests.length < 5) {
    paragraphs.push({ text: `You've completed ${tests.length} test${tests.length === 1 ? '' : 's'} so far. Complete at least 10 to unlock full trend analysis. Even 5 minutes of daily practice leads to noticeable improvement within a week.`, type: '' });
  } else if (older.length >= 5) {
    const diff = recentAvg - Math.round(avgOf(older));
    if (diff >= 4) {
      paragraphs.push({ text: `Your WPM has improved by ${diff} over your recent sessions — great progress! You're currently averaging ${recentAvg} WPM. Keep up the consistency to maintain this upward trend.`, type: 'tip-good' });
    } else if (diff <= -4) {
      paragraphs.push({ text: `Your recent average (${recentAvg} WPM) is ${Math.abs(diff)} below your earlier sessions. Plateaus and dips are normal — try shorter focused sessions and prioritize accuracy over raw speed for a while.`, type: 'tip-warning' });
    } else {
      paragraphs.push({ text: `Your WPM has been steady around ${recentAvg}. To break through a plateau, try the 60-second time mode and push 5–10 WPM beyond your comfort zone — discomfort is where improvement happens.`, type: '' });
    }
  } else {
    paragraphs.push({ text: `You're averaging ${recentAvg} WPM across your last ${tests.length} tests. Keep going — trends become visible after about 20 tests.`, type: '' });
  }

  // Accuracy paragraph
  const accAvg = Math.round(avgOf(tests.slice(0, 10).map(t => parseFloat(t.accuracy))));
  if (accAvg < 90) {
    paragraphs.push({ text: `Your accuracy is at ${accAvg}%, which has room to grow. Try slowing down by 10–15 WPM until you consistently hit 95%+. Speed built on accuracy sticks; speed built on guessing doesn't.`, type: 'tip-warning' });
  } else if (accAvg >= 97) {
    paragraphs.push({ text: `Excellent accuracy at ${accAvg}%! You're typing cleanly. This means you can safely push your speed — try increasing your target WPM by 5–10 and see how your accuracy holds.`, type: 'tip-good' });
  } else {
    paragraphs.push({ text: `Your accuracy is solid at ${accAvg}%. Staying above 95% while increasing speed is the sweet spot — you're in it. Focus on the harder modes (punctuation, numbers) to keep challenging yourself.`, type: '' });
  }

  // Finger/key paragraph
  if (byFinger.length > 0) {
    const worst = byFinger.filter(f => f.total_presses > 10).sort((a, b) => (b.error_rate || 0) - (a.error_rate || 0))[0];
    if (worst && worst.error_rate > 5) {
      const badKeys = byKey.filter(k => k.finger === worst.finger && k.error_rate > 8).map(k => `"${k.key_char}"`).slice(0, 4);
      const keyStr = badKeys.length ? ` The worst offenders are: ${badKeys.join(', ')}.` : '';
      paragraphs.push({ text: `Your ${worst.finger.replace('-', ' ')} finger has the highest error rate at ${worst.error_rate}%.${keyStr} Drill these keys in isolation — type them slowly and deliberately rather than just doing full tests.`, type: 'tip-warning' });
    } else if (byFinger.length > 0) {
      paragraphs.push({ text: `Your finger accuracy is well-balanced — no single finger stands out as a weak point. This is a sign of good foundational technique. Focus now on reducing the time between keystrokes to increase your overall speed.`, type: 'tip-good' });
    }
  }

  return paragraphs;
}

async function loadJournal() {
  if (!currentUser) return;
  try {
    const [{ tests }, analysisData] = await Promise.all([api.history(), api.analysis()]);
    if (!tests.length) return;

    els.journalPanel.classList.remove('hidden');

    // summary stats
    const best = Math.max(...tests.map(t => parseFloat(t.wpm)));
    const recentAvg = tests.slice(0, 10).reduce((s, t) => s + parseFloat(t.wpm), 0) / Math.min(tests.length, 10);
    const olderAvg = tests.slice(10, 20).reduce((s, t) => s + parseFloat(t.wpm), 0) / Math.min(Math.max(tests.length - 10, 0), 10);
    const trend = tests.length > 10 ? Math.round(recentAvg - olderAvg) : null;

    els.jTests.textContent = tests.length;
    els.jBest.textContent = best;
    els.jTrend.textContent = trend === null ? '—' : (trend >= 0 ? `+${trend}` : `${trend}`);
    els.jTrend.style.color = trend === null ? '' : trend >= 0 ? 'var(--correct)' : 'var(--wrong)';
    els.jStreak.textContent = calcStreak(tests);

    // charts — reverse so oldest is on the left
    const chronoTests = [...tests].reverse();
    const wpmData = chronoTests.map(t => parseFloat(t.wpm));
    const accData = chronoTests.map(t => parseFloat(t.accuracy));

    requestAnimationFrame(() => {
      drawJournalChart(els.journalWpmChart, wpmData, '#7aa2f7');
      drawJournalChart(els.journalAccChart, accData, '#9ece6a');
    });

    // personal analysis text
    const paragraphs = buildJournalText(tests, analysisData.byFinger, analysisData.byKey);
    els.journalAnalysis.innerHTML = '';
    for (const { text, type } of paragraphs) {
      const p = document.createElement('p');
      p.textContent = text;
      if (type) p.classList.add(type);
      els.journalAnalysis.appendChild(p);
    }
  } catch (err) {
    console.error(err);
  }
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
  if (currentUser) { loadAnalysis(); loadJournal(); }
  newTest();
})();
