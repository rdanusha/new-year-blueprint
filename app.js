// ── Data ──────────────────────────────────────────────────────────────────────
const PILLARS = [
  { id: 'career',   name: 'Career',    icon: '💼', color: '#7c6fdf' },
  { id: 'finance',  name: 'Finance',   icon: '📈', color: '#5fbfff' },
  { id: 'travel',   name: 'Travel',    icon: '✈️',  color: '#38e09f' },
  { id: 'health',   name: 'Health',    icon: '🏃', color: '#f5c842' },
  { id: 'learning', name: 'Learning',  icon: '🧠', color: '#e06eb0' },
  { id: 'personal', name: 'Personal',  icon: '🌱', color: '#f0794c' },
];

const PILLAR_COLORS = {
  career:   { bg: 'rgba(124,111,223,0.14)', text: '#7c6fdf' },
  finance:  { bg: 'rgba(95,191,255,0.14)',  text: '#5fbfff' },
  travel:   { bg: 'rgba(56,224,159,0.14)',  text: '#38e09f' },
  health:   { bg: 'rgba(245,200,66,0.14)',  text: '#f5c842' },
  learning: { bg: 'rgba(224,110,176,0.14)', text: '#e06eb0' },
  personal: { bg: 'rgba(240,121,76,0.14)',  text: '#f0794c' },
};

const Q_COLORS = {
  Q1: { bg: 'rgba(95,191,255,0.14)',  text: '#5fbfff' },
  Q2: { bg: 'rgba(56,224,159,0.14)',  text: '#38e09f' },
  Q3: { bg: 'rgba(245,200,66,0.14)',  text: '#f5c842' },
  Q4: { bg: 'rgba(240,121,76,0.14)',  text: '#f0794c' },
};

let state = {
  word: '',
  goals: []  // { id, pillar, text, quarter, priority, done }
};

let modalPillar = null;

const MAX_FILE = 512 * 1024;
const MAX_GOALS = 500;
let storageWritable = true;
function parseBlueprint(raw) {
  if (typeof raw !== 'string' || raw.length > MAX_FILE) throw Error('Blueprint too large');
  const data = JSON.parse(raw);
  if (!data || typeof data.word !== 'string' || data.word.length > 30 || !Array.isArray(data.goals) || data.goals.length > MAX_GOALS) throw Error('Invalid blueprint');
  const ids = new Set();
  return {word:data.word, goals:data.goals.map(g => {
    if (!g || typeof g.id !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(g.id) || ids.has(g.id) || !PILLARS.some(p => p.id === g.pillar) || typeof g.text !== 'string' || !g.text.trim() || g.text.length > 140 || !['Q1','Q2','Q3','Q4'].includes(g.quarter) || !['P1','P2','P3'].includes(g.priority) || typeof g.done !== 'boolean') throw Error('Invalid goal');
    ids.add(g.id);
    return {id:g.id,pillar:g.pillar,text:g.text,quarter:g.quarter,priority:g.priority,done:g.done};
  })};
}
function loadState() {
  try { const s = localStorage.getItem('blueprint-2027'); if (s) state = parseBlueprint(s); }
  catch { storageWritable = false; showToast('Saved data could not be loaded. Changes are temporary; export to keep them.'); }
}
function saveState() {
  if (!storageWritable) return;
  try { localStorage.setItem('blueprint-2027', JSON.stringify(state)); }
  catch { storageWritable = false; showToast('Browser storage is unavailable. Export to keep your plan.'); }
}

function uid() {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
}

// ── Countdown ─────────────────────────────────────────────────────────────────
function updateCountdown() {
  const now = new Date();
  const year = now.getFullYear();
  const day = Date.UTC(year, now.getMonth(), now.getDate());
  const next = year < 2027 ? Date.UTC(2027, 0, 1) : Date.UTC(2028, 0, 1);
  const days = (next - day) / 86400000;
  document.getElementById('days-left').textContent = year > 2027 ? '2027 planning archive' : year === 2027 ? `${days} ${days === 1 ? 'day' : 'days'} left in 2027` : `${days} ${days === 1 ? 'day' : 'days'} until 2027 begins`;
}

// ── Render ────────────────────────────────────────────────────────────────────
function render() {
  renderRings();
  renderPillars();
  renderTimeline();
  saveState();
}

function renderRings() {
  const container = document.getElementById('summary-rings');
  container.innerHTML = '';
  const circumference = 2 * Math.PI * 29; // r=29

  PILLARS.forEach(p => {
    const goals = state.goals.filter(g => g.pillar === p.id);
    const done  = goals.filter(g => g.done).length;
    const total = goals.length;
    const pct   = total === 0 ? 0 : Math.round((done / total) * 100);
    const offset = circumference - (pct / 100) * circumference;

    const card = document.createElement('div');
    card.className = 'ring-card';
    card.onclick = () => openModal(p.id);
    card.innerHTML = `
      <div class="ring-wrap">
        <svg viewBox="0 0 68 68">
          <circle class="ring-bg" cx="34" cy="34" r="29"/>
          <circle class="ring-fill" cx="34" cy="34" r="29"
            stroke="${p.color}"
            stroke-dasharray="${circumference}"
            stroke-dashoffset="${offset}"
          />
        </svg>
        <div class="ring-pct" style="color:${p.color}">${pct}%</div>
      </div>
      <div class="ring-name">${p.icon} ${p.name}</div>
      <div class="ring-count">${done}/${total} goals</div>
    `;
    container.appendChild(card);
  });
}

function renderPillars() {
  const container = document.getElementById('pillar-grid');
  container.innerHTML = '';

  PILLARS.forEach(p => {
    const goals = state.goals.filter(g => g.pillar === p.id);
    const pc = PILLAR_COLORS[p.id];

    const card = document.createElement('div');
    card.className = 'pillar-card';

    let goalsHTML = '';
    if (goals.length === 0) {
      goalsHTML = `<div class="goals-empty">✦ No goals yet — click + Add Goal</div>`;
    } else {
      goalsHTML = goals.map(g => `
        <div class="goal-item">
          <div class="goal-check ${g.done ? 'done' : ''}" onclick="toggleGoal('${g.id}')"></div>
          <div class="goal-body">
            <div class="goal-text ${g.done ? 'done' : ''}">${escHtml(g.text)}</div>
            <div class="goal-meta">
              <span class="goal-tag tag-${g.quarter.toLowerCase()}">${g.quarter}</span>
              <span class="goal-tag tag-${g.priority.toLowerCase()}">${g.priority}</span>
            </div>
          </div>
          <button class="goal-delete" onclick="deleteGoal('${g.id}')" title="Remove">×</button>
        </div>
      `).join('');
    }

    card.innerHTML = `
      <div class="pillar-header">
        <div class="pillar-icon" style="background:${pc.bg}; font-size:1.1rem">${p.icon}</div>
        <div class="pillar-name">${p.name}</div>
        <button class="add-goal-btn" onclick="openModal('${p.id}')">+ Add Goal</button>
      </div>
      <div class="goals-list">${goalsHTML}</div>
    `;
    container.appendChild(card);
  });
}

function renderTimeline() {
  const grid = document.getElementById('timeline-grid');
  grid.innerHTML = '';

  // Headers
  grid.innerHTML += `<div class="tl-label"></div>
    <div class="tl-q-header q1-h">Q1<br/><span style="font-size:0.6rem;opacity:0.7">Jan–Mar</span></div>
    <div class="tl-q-header q2-h">Q2<br/><span style="font-size:0.6rem;opacity:0.7">Apr–Jun</span></div>
    <div class="tl-q-header q3-h">Q3<br/><span style="font-size:0.6rem;opacity:0.7">Jul–Sep</span></div>
    <div class="tl-q-header q4-h">Q4<br/><span style="font-size:0.6rem;opacity:0.7">Oct–Dec</span></div>`;

  PILLARS.forEach(p => {
    const pc = PILLAR_COLORS[p.id];
    grid.innerHTML += `<div class="tl-label" style="color:${pc.text}">${p.icon} ${p.name}</div>`;
    ['Q1','Q2','Q3','Q4'].forEach(q => {
      const goals = state.goals.filter(g => g.pillar === p.id && g.quarter === q);
      const qc = Q_COLORS[q];
      let pills = goals.map(g =>
        `<div class="tl-pill" style="background:${pc.bg};color:${pc.text}" title="${escHtml(g.text)}">${g.done?'✓ ':''} ${escHtml(truncate(g.text, 22))}</div>`
      ).join('');
      grid.innerHTML += `<div class="tl-cell">${pills}</div>`;
    });
  });
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function openModal(pillarId) {
  modalPillar = pillarId;
  const p = PILLARS.find(x => x.id === pillarId);
  document.getElementById('modal-title').textContent = `Add Goal — ${p.icon} ${p.name}`;
  document.getElementById('goal-text').value = '';
  document.getElementById('goal-quarter').value = 'Q1';
  document.getElementById('goal-priority').value = 'P2';
  document.getElementById('modal').classList.remove('hidden');
  setTimeout(() => document.getElementById('goal-text').focus(), 50);
}

function closeModal() {
  document.getElementById('modal').classList.add('hidden');
  modalPillar = null;
}

function saveGoal() {
  const text = document.getElementById('goal-text').value.trim();
  if (!text) { document.getElementById('goal-text').focus(); return; }
  const quarter  = document.getElementById('goal-quarter').value;
  const priority = document.getElementById('goal-priority').value;
  if (state.goals.length >= MAX_GOALS) { showToast('Goal limit reached.'); return; }
  state.goals.push({ id: uid(), pillar: modalPillar, text, quarter, priority, done: false });
  closeModal();
  render();
  showToast('✦ Goal added!');
}

// ── Goal Actions ──────────────────────────────────────────────────────────────
function toggleGoal(id) {
  const g = state.goals.find(x => x.id === id);
  if (g) { g.done = !g.done; render(); }
}

function deleteGoal(id) {
  state.goals = state.goals.filter(x => x.id !== id);
  render();
  showToast('Goal removed.');
}

// ── Word of Year ──────────────────────────────────────────────────────────────
document.getElementById('word-input').addEventListener('input', function() {
  state.word = this.value;
  const preview = document.getElementById('word-preview');
  if (this.value.trim()) {
    preview.textContent = this.value.trim();
    preview.style.display = 'block';
  } else {
    preview.style.display = 'none';
  }
  saveState();
});

// ── Export ────────────────────────────────────────────────────────────────────
function exportText() {
  const lines = [`2027 Year Blueprint\n${'='.repeat(40)}`];
  if (state.word) lines.push(`Word of the Year: ${state.word}\n`);
  PILLARS.forEach(p => {
    const goals = state.goals.filter(g => g.pillar === p.id);
    if (goals.length === 0) return;
    lines.push(`\n${p.name.toUpperCase()} (${p.icon})`);
    goals.forEach(g => {
      lines.push(`  [${g.done ? 'x' : ' '}] ${g.text}  |  ${g.quarter} · ${g.priority}`);
    });
  });
  const total = state.goals.length;
  const done  = state.goals.filter(g => g.done).length;
  lines.push(`\nProgress: ${done}/${total} goals complete`);
  if (!navigator.clipboard) { showToast('Clipboard unavailable. Use Save Blueprint instead.'); return; }
  navigator.clipboard.writeText(lines.join('\n')).then(() => showToast('📋 Copied to clipboard!')).catch(() => showToast('Could not copy. Use Save Blueprint instead.'));
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = '2027-blueprint.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  showToast('💾 Blueprint saved!');
}

function importJSON() {
  document.getElementById('file-input').click();
}

function handleFileLoad(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  if (file.size > MAX_FILE) { showToast('Blueprint file exceeds 512 KB.'); return; }
  const reader = new FileReader();
  reader.onload = ev => {
    let next;
    try { next = parseBlueprint(ev.target.result); }
    catch { showToast('Invalid blueprint. Your plan was not changed.'); return; }
    if ((state.word || state.goals.length) && !window.confirm('Replace this blueprint? Export a backup first if you want to keep it.')) return;
    state = next;
    document.getElementById('word-input').value = state.word;
    const preview = document.getElementById('word-preview');
    preview.textContent = state.word.trim();
    preview.style.display = state.word.trim() ? 'block' : 'none';
    render();
    if (storageWritable) showToast('📂 Blueprint loaded!');
  };
  reader.onerror = () => showToast('Could not read the blueprint. Your plan was not changed.');
  reader.readAsText(file);
}

// ── Toast ─────────────────────────────────────────────────────────────────────
let toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

// ── Keyboard ──────────────────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if (e.key === 'Enter' && !document.getElementById('modal').classList.contains('hidden')) saveGoal();
});
document.getElementById('modal').addEventListener('click', e => {
  if (e.target === document.getElementById('modal')) closeModal();
});

// ── Helpers ───────────────────────────────────────────────────────────────────
function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function truncate(s, n) { return s.length > n ? s.slice(0, n) + '…' : s; }

// ── Starfield Canvas ──────────────────────────────────────────────────────────
(function() {
  const canvas = document.getElementById('canvas-bg');
  const ctx    = canvas.getContext('2d');
  if (!ctx) return;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, stars = [], meteors = [];
  const NUM_STARS = 160;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    stars = Array.from({ length: NUM_STARS }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.3 + 0.2,
      a: Math.random(),
      da: (Math.random() - 0.5) * 0.008,
    }));
  }

  function launchMeteor() {
    meteors.push({
      x: Math.random() * W * 0.7 + W * 0.1,
      y: Math.random() * H * 0.3,
      vx: 3 + Math.random() * 4,
      vy: 1.5 + Math.random() * 2,
      len: 100 + Math.random() * 100,
      alpha: 1,
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Gradient bg
    const gr = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, Math.max(W,H)*0.75);
    gr.addColorStop(0,   'rgba(20,18,45,0.55)');
    gr.addColorStop(0.5, 'rgba(14,16,30,0.35)');
    gr.addColorStop(1,   'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);

    // Stars
    stars.forEach(s => {
      s.a += s.da;
      if (s.a > 1) { s.a = 1; s.da = -s.da; }
      if (s.a < 0.1) { s.a = 0.1; s.da = -s.da; }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI*2);
      ctx.fillStyle = `rgba(200,210,255,${s.a * 0.6})`;
      ctx.fill();
    });

    // Meteors
    meteors = meteors.filter(m => m.alpha > 0.01);
    meteors.forEach(m => {
      ctx.save();
      const grd = ctx.createLinearGradient(m.x - m.vx*10, m.y - m.vy*10, m.x, m.y);
      grd.addColorStop(0, `rgba(160,180,255,0)`);
      grd.addColorStop(1, `rgba(200,220,255,${m.alpha * 0.7})`);
      ctx.strokeStyle = grd;
      ctx.lineWidth   = 1.5;
      ctx.beginPath();
      ctx.moveTo(m.x - m.vx * (m.len/8), m.y - m.vy * (m.len/8));
      ctx.lineTo(m.x, m.y);
      ctx.stroke();
      ctx.restore();
      m.x     += m.vx;
      m.y     += m.vy;
      m.alpha -= 0.016;
    });

    if (!reduceMotion) requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  resize();
  draw();

  // Occasional meteors
  if (!reduceMotion) { setInterval(launchMeteor, 4000); setTimeout(launchMeteor, 800); }
})();

// ── Init ──────────────────────────────────────────────────────────────────────
loadState();
updateCountdown();
setInterval(updateCountdown, 60000);

// Restore word
if (state.word) {
  document.getElementById('word-input').value = state.word;
  const preview = document.getElementById('word-preview');
  preview.textContent = state.word;
  preview.style.display = 'block';
}

render();
