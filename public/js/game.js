// Dudu's Run — type the word above each obstacle to jump!

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const wordProgressEl = document.getElementById('word-progress');

const W = 800, H = 320;
const GROUND = H - 50;
const DUDU_X = 110;
const GRAVITY = 0.58;
const JUMP_FORCE = -13;

const WORDS = [
  'go','up','hi',
  'cat','dog','box','run','hop','fly','zip','fox','jam','key',
  'jump','type','fast','word','code','move','rush','play',
  'quick','speed','chase','dodge','climb',
  'typing','sprint','bounce',
];

// Stars drawn once
const STARS = Array.from({ length: 50 }, () => ({
  x: Math.random() * W,
  y: Math.random() * (GROUND - 30),
  r: Math.random() * 1.5 + 0.3,
  phase: Math.random() * Math.PI * 2,
}));

// ─── State ────────────────────────────────────────────────────────────
let state = 'waiting'; // waiting | playing | gameover
let score = 0;
let lives = 3;
let gameSpeed = 4;
let frameCount = 0;
let nextObstacleIn = 90;
let obstacles = [];
let particles = [];
let typedSoFar = '';
let highScore = parseInt(localStorage.getItem('dudu_hs') || '0', 10);

// ─── Dudu ─────────────────────────────────────────────────────────────
const dudu = {
  x: DUDU_X, y: GROUND, vy: 0,
  onGround: true,
  frame: 0,
  squish: 0,   // +squish / -stretch
  hitTimer: 0,

  jump() {
    if (!this.onGround || state !== 'playing') return;
    this.vy = JUMP_FORCE;
    this.onGround = false;
    this.squish = -0.28;
    spawnParticles(this.x, this.y, '#7aa2f7', 6);
  },

  update() {
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND) {
        this.y = GROUND;
        this.vy = 0;
        this.onGround = true;
        this.squish = 0.32;
      }
    }
    this.squish += (0 - this.squish) * 0.18;
    if (this.hitTimer > 0) this.hitTimer--;
    this.frame++;
  },

  draw() {
    const x = this.x, y = this.y;
    const r = 21;
    const sx = 1 + this.squish * 0.55;
    const sy = 1 - this.squish * 0.45;
    const flash = this.hitTimer > 0 && Math.floor(this.hitTimer / 5) % 2 === 0;

    ctx.save();
    ctx.translate(x, y - r);
    ctx.scale(sx, sy);

    // shadow
    ctx.save();
    ctx.scale(1, 0.25);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, r * 1.05 / 0.25, r * 0.85 * sx, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // body
    ctx.fillStyle = flash ? '#f7768e' : '#7aa2f7';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // cheeks
    ctx.fillStyle = 'rgba(255,180,180,0.28)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.52, r * 0.22, 5, 3.5, 0, 0, Math.PI * 2);
    ctx.ellipse( r * 0.52, r * 0.22, 5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // eyes
    const eyeUp = this.onGround ? 0 : 2;
    const pupilRight = this.onGround ? 1.5 : 0;
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.ellipse(-r * 0.33, -r * 0.18 - eyeUp, r * 0.26, r * 0.28, 0, 0, Math.PI * 2);
    ctx.ellipse( r * 0.33, -r * 0.18 - eyeUp, r * 0.26, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1a1b26';
    ctx.beginPath();
    ctx.arc(-r * 0.28 + pupilRight, -r * 0.17 - eyeUp, r * 0.12, 0, Math.PI * 2);
    ctx.arc( r * 0.28 + pupilRight, -r * 0.17 - eyeUp, r * 0.12, 0, Math.PI * 2);
    ctx.fill();

    // eye shine
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(-r * 0.24 + pupilRight, -r * 0.22 - eyeUp, r * 0.055, 0, Math.PI * 2);
    ctx.arc( r * 0.32 + pupilRight, -r * 0.22 - eyeUp, r * 0.055, 0, Math.PI * 2);
    ctx.fill();

    // legs (only on ground)
    if (this.onGround) {
      const swing = Math.sin(this.frame * 0.3) * 0.45;
      ctx.fillStyle = '#5a82d7';
      for (const [lx, dir] of [[-r * 0.35, 1], [r * 0.35, -1]]) {
        ctx.save();
        ctx.translate(lx, r - 3);
        ctx.rotate(swing * dir);
        ctx.beginPath();
        ctx.roundRect(-5, 0, 10, 13, 4);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();
  },

  hitbox() {
    return { x: this.x - 15, y: this.y - 40, w: 30, h: 40 };
  },
};

// ─── Obstacle ─────────────────────────────────────────────────────────
class Obstacle {
  constructor(word) {
    this.x = W + 40;
    this.word = word;
    this.w = 26;
    this.h = 44 + Math.floor(Math.random() * 3) * 10;
    this.color = ['#f7768e', '#ff9e64', '#e0af68'][Math.floor(Math.random() * 3)];
    this.passed = false;
  }

  update() { this.x -= gameSpeed; }

  draw(isTarget) {
    const x = this.x, g = GROUND;
    ctx.shadowColor = isTarget ? '#7aa2f7' : 'transparent';
    ctx.shadowBlur = isTarget ? 14 : 0;

    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.roundRect(x - this.w / 2, g - this.h, this.w, this.h, [3, 3, 0, 0]);
    ctx.fill();

    // spike top
    ctx.beginPath();
    ctx.moveTo(x - this.w / 2, g - this.h);
    ctx.lineTo(x, g - this.h - 16);
    ctx.lineTo(x + this.w / 2, g - this.h);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;

    if (isTarget) this.drawBubble();
  }

  drawBubble() {
    const x = this.x;
    const tipY = GROUND - this.h - 16;
    const typed = typedSoFar;
    const word = this.word;

    ctx.font = 'bold 15px Courier New, monospace';
    const tw = ctx.measureText(word).width;
    const pad = 10, bh = 28, bw = tw + pad * 2;
    const bx = x - bw / 2, by = tipY - bh - 10;

    // bubble
    ctx.fillStyle = '#1e2030';
    ctx.strokeStyle = '#7aa2f7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 6);
    ctx.fill();
    ctx.stroke();

    // arrow
    ctx.fillStyle = '#1e2030';
    ctx.beginPath();
    ctx.moveTo(x - 5, tipY - 10);
    ctx.lineTo(x + 5, tipY - 10);
    ctx.lineTo(x, tipY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7aa2f7';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // typed (green) + remaining (dim)
    const startX = bx + pad;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    ctx.fillStyle = '#9ece6a';
    ctx.fillText(typed, startX, by + bh / 2);
    const typedW = ctx.measureText(typed).width;

    ctx.fillStyle = '#565f89';
    ctx.fillText(word.slice(typed.length), startX + typedW, by + bh / 2);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
  }

  hitbox() {
    return {
      x: this.x - this.w / 2,
      y: GROUND - this.h - 16,
      w: this.w,
      h: this.h + 16,
    };
  }
}

// ─── Particles ────────────────────────────────────────────────────────
function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 5,
      vy: -Math.random() * 4 - 0.5,
      life: 20 + Math.random() * 15,
      maxLife: 35,
      r: 3 + Math.random() * 3,
      color,
    });
  }
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy;
    p.vy += 0.2; p.life--;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = p.life / p.maxLife;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ─── Background ───────────────────────────────────────────────────────
function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND);
  grad.addColorStop(0, '#1a1b26');
  grad.addColorStop(1, '#24283b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  for (const s of STARS) {
    const alpha = 0.3 + Math.sin(s.phase + frameCount * 0.018) * 0.25;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#c0caf5';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#2f3449';
  ctx.fillRect(0, GROUND, W, H - GROUND);

  ctx.strokeStyle = '#3d4466';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND);
  ctx.stroke();
}

function drawHUD() {
  // hearts
  ctx.font = '20px serif';
  ctx.textAlign = 'left';
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < lives ? '#f7768e' : '#3b4261';
    ctx.fillText('♥', 14 + i * 28, 30);
  }

  // score
  ctx.fillStyle = '#c0caf5';
  ctx.font = 'bold 15px Segoe UI, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`score: ${score}`, W - 14, 24);

  ctx.fillStyle = '#565f89';
  ctx.font = '12px Segoe UI, sans-serif';
  ctx.fillText(`best: ${highScore}`, W - 14, 42);

  ctx.textAlign = 'center';
}

// ─── Overlay screens ──────────────────────────────────────────────────
function drawOverlay(title, titleColor, lines) {
  ctx.fillStyle = 'rgba(26,27,38,0.78)';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = titleColor;
  ctx.font = 'bold 34px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, W / 2, H / 2 - 50);

  ctx.font = '15px Segoe UI, sans-serif';
  lines.forEach(({ text, color }, i) => {
    ctx.fillStyle = color || '#c0caf5';
    ctx.fillText(text, W / 2, H / 2 - 14 + i * 26);
  });
}

// ─── Word progress bar ───────────────────────────────────────────────
function updateWordBar() {
  const target = obstacles.find(o => !o.passed);
  if (!target) {
    wordProgressEl.innerHTML = '<span style="color:#3b4261">—</span>';
    return;
  }
  let html = '';
  for (let i = 0; i < target.word.length; i++) {
    const cls = i < typedSoFar.length ? 'typed-char' : 'untyped-char';
    html += `<span class="${cls}">${target.word[i]}</span>`;
  }
  wordProgressEl.innerHTML = html;
}

// ─── Input handling ───────────────────────────────────────────────────
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key.length !== 1) return;
  e.preventDefault();

  const ch = e.key.toLowerCase();

  if (state === 'waiting' || state === 'gameover') {
    startGame();
    return;
  }

  const target = obstacles.find(o => !o.passed);
  if (!target) return;

  if (ch === target.word[typedSoFar.length]) {
    typedSoFar += ch;
    if (typedSoFar === target.word) {
      dudu.jump();
      typedSoFar = '';
    }
  } else {
    typedSoFar = '';
  }
  updateWordBar();
});

// ─── Game lifecycle ───────────────────────────────────────────────────
function pickWord() {
  let pool;
  if (score < 5)       pool = WORDS.filter(w => w.length <= 2);
  else if (score < 12) pool = WORDS.filter(w => w.length <= 3);
  else if (score < 25) pool = WORDS.filter(w => w.length <= 4);
  else if (score < 40) pool = WORDS.filter(w => w.length <= 5);
  else                 pool = WORDS;
  return pool[Math.floor(Math.random() * pool.length)];
}

function startGame() {
  state = 'playing';
  score = 0;
  lives = 3;
  gameSpeed = 4;
  frameCount = 0;
  nextObstacleIn = 90;
  obstacles = [];
  particles = [];
  typedSoFar = '';
  dudu.y = GROUND; dudu.vy = 0; dudu.onGround = true;
  dudu.hitTimer = 0; dudu.squish = 0; dudu.frame = 0;
  updateWordBar();
}

// ─── Main loop ────────────────────────────────────────────────────────
function loop() {
  ctx.clearRect(0, 0, W, H);
  drawBackground();
  frameCount++;

  if (state === 'waiting') {
    dudu.update(); dudu.draw();
    drawOverlay('Dudu\'s Run 🐾', '#7aa2f7', [
      { text: 'Type the word above each obstacle to jump!' },
      { text: 'Wrong key? The word resets — be accurate.' },
      { text: 'Press any key to start', color: '#565f89' },
      ...(highScore > 0 ? [{ text: `Personal best: ${highScore}`, color: '#e0af68' }] : []),
    ]);
    requestAnimationFrame(loop);
    return;
  }

  if (state === 'gameover') {
    dudu.draw();
    const lines = [
      { text: `Score: ${score}`, color: '#7aa2f7' },
    ];
    if (score > 0 && score >= highScore) {
      lines.push({ text: '🏆 New personal best!', color: '#e0af68' });
    }
    lines.push({ text: 'Press any key to try again', color: '#565f89' });
    drawOverlay('Game Over', '#f7768e', lines);
    requestAnimationFrame(loop);
    return;
  }

  // ── Playing ──
  gameSpeed = 4 + Math.floor(score / 8) * 0.4;

  // spawn obstacles
  nextObstacleIn--;
  if (nextObstacleIn <= 0) {
    obstacles.push(new Obstacle(pickWord()));
    nextObstacleIn = Math.max(48, 100 - score * 1.5) + Math.floor(Math.random() * 25);
  }

  // update
  dudu.update();
  updateParticles();

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const obs = obstacles[i];
    obs.update();
    if (obs.x < -80) {
      obstacles.splice(i, 1);
      continue;
    }
    if (!obs.passed && obs.x < dudu.x - 25) {
      obs.passed = true;
      score++;
      if (score > highScore) {
        highScore = score;
        localStorage.setItem('dudu_hs', String(highScore));
      }
      typedSoFar = '';
      updateWordBar();
    }
  }

  // collision check
  const dh = dudu.hitbox();
  for (const obs of obstacles) {
    if (obs.passed || dudu.hitTimer > 0) continue;
    const oh = obs.hitbox();
    if (dh.x < oh.x + oh.w && dh.x + dh.w > oh.x &&
        dh.y < oh.y + oh.h && dh.y + dh.h > oh.y) {
      lives--;
      dudu.hitTimer = 55;
      spawnParticles(dudu.x, dudu.y - 20, '#f7768e', 10);
      obs.passed = true;
      typedSoFar = '';
      updateWordBar();
      if (lives <= 0) state = 'gameover';
      break;
    }
  }

  // draw
  const target = obstacles.find(o => !o.passed);
  for (const obs of obstacles) obs.draw(obs === target);

  drawParticles();
  dudu.draw();
  drawHUD();

  requestAnimationFrame(loop);
}

loop();
