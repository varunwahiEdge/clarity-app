let calMonth = new Date();
let addingQ = false;

// ── BOOT ───────────────────────────────────────────────────────

async function onLoggedIn() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('nav').style.display = 'flex';

  // show loading state
  document.getElementById('today-screen').classList.remove('hidden');
  document.getElementById('today-body').innerHTML = '<div class="loading"><div class="spinner"></div> Loading…</div>';

  await loadQuestions();
  await loadLogs();

  calMonth = new Date();
  calMonth.setDate(1);
  showScreen('today');
}

// ── THEME ──────────────────────────────────────────────────────

function toggleTheme() {
  const isLight = document.documentElement.classList.toggle('light');
  document.getElementById('theme-toggle').textContent = isLight ? '☀️' : '🌙';
  localStorage.setItem('clarity_theme', isLight ? 'light' : 'dark');
}

// ── SCREENS ────────────────────────────────────────────────────

function showScreen(name) {
  ['today','calendar','settings'].forEach(s => {
    document.getElementById(s+'-screen').classList.add('hidden');
    document.getElementById('nav-'+s).classList.remove('active');
  });
  document.getElementById(name+'-screen').classList.remove('hidden');
  document.getElementById('nav-'+name).classList.add('active');
  if (name === 'today')    renderToday();
  if (name === 'calendar') renderCalendar();
  if (name === 'settings') renderSettings();
}

// ── TODAY ──────────────────────────────────────────────────────

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function renderToday() {
  const key = todayKey();
  if (!logs[key]) logs[key] = {};
  const dayLog = logs[key];

  const d = new Date();
  document.getElementById('today-date').textContent = d.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' });

  const sections = {};
  questions.forEach(q => {
    if (!sections[q.section]) sections[q.section] = [];
    sections[q.section].push(q);
  });

  let html = '';
  Object.entries(sections).forEach(([sec, qs]) => {
    const icon = SECTION_ICONS[sec] || '📌';
    html += `<div class="section-label">${icon} ${sec}</div>`;
    qs.forEach(q => {
      const yesActive = dayLog[q.id] === true  ? 'active' : '';
      const noActive  = dayLog[q.id] === false ? 'active' : '';
      const answered  = (dayLog[q.id] === true || dayLog[q.id] === false) ? 'answered' : '';
      html += `
        <div class="question-card ${answered}" id="qcard-${q.id}">
          <div>
            <div class="q-text">${q.text}</div>
            <div class="q-weight">Weight: ${q.weight}</div>
          </div>
          <div class="toggle-wrap">
            <button class="tog yes ${yesActive}" onclick="setAnswer('${q.id}', true)">Yes</button>
            <button class="tog no ${noActive}"  onclick="setAnswer('${q.id}', false)">No</button>
          </div>
        </div>`;
    });
  });

  document.getElementById('today-body').innerHTML = html;
  updateTodayScore();
}

async function setAnswer(qid, val) {
  const key = todayKey();
  if (!logs[key]) logs[key] = {};
  const cur = logs[key][qid];
  const newVal = (cur === val) ? null : val;

  // optimistic UI update
  logs[key][qid] = newVal;
  const card = document.getElementById('qcard-' + qid);
  if (card) {
    const [yBtn, nBtn] = card.querySelectorAll('.tog');
    yBtn.className = 'tog yes' + (newVal === true  ? ' active' : '');
    nBtn.className = 'tog no'  + (newVal === false ? ' active' : '');
    card.className = 'question-card' + ((newVal === true || newVal === false) ? ' answered' : '');
  }
  updateTodayScore();

  // persist
  await upsertLog(key, qid, newVal);
}

function updateTodayScore() {
  const key = todayKey();
  const dayLog = logs[key] || {};
  let earned = 0, total = 0, answered = 0;
  questions.forEach(q => {
    total += q.weight;
    if (dayLog[q.id] === true)  { earned += q.weight; answered++; }
    else if (dayLog[q.id] === false) answered++;
  });
  const pct = total > 0 ? Math.round((earned / total) * 100) : 0;
  const circumference = 138.2;
  const offset = circumference - (circumference * pct / 100);

  document.getElementById('ring-fill').style.strokeDashoffset = offset;
  document.getElementById('ring-fill').style.stroke = ringColor(pct);
  document.getElementById('ring-score').textContent = pct + '%';
  document.getElementById('summary-score').textContent = earned;
  document.getElementById('summary-total').textContent = total;
  document.getElementById('prog-fill').style.width = pct + '%';
  document.getElementById('prog-fill').style.background = ringColor(pct);
  document.getElementById('prog-label').textContent = `${answered} of ${questions.length} answered`;
}

async function saveToday() {
  const btn = document.querySelector('.done-btn button');
  btn.textContent = 'Saving…';
  btn.disabled = true;
  // All answers already saved via upsertLog on each tap
  // Just show confirmation
  setTimeout(() => {
    btn.textContent = 'Saved! ✓';
    btn.style.background = '#1a5a30';
    setTimeout(() => {
      btn.textContent = 'Save Today ✓';
      btn.style.background = '';
      btn.disabled = false;
    }, 2000);
  }, 300);
  showToast('Today saved ✓');
}

// ── CALENDAR ──────────────────────────────────────────────────

function renderCalendar() {
  const dows = ['Su','Mo','Tu','We','Th','Fr','Sa'];
  document.getElementById('cal-dow').innerHTML = dows.map(d => `<div class="cal-dow">${d}</div>`).join('');

  const y = calMonth.getFullYear();
  const m = calMonth.getMonth();
  document.getElementById('cal-month-title').textContent =
    new Date(y, m, 1).toLocaleDateString('en-US', { month:'long', year:'numeric' });

  const firstDow = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m+1, 0).getDate();
  const todayStr = todayKey();
  const today = new Date();

  let html = '';
  for (let i = 0; i < firstDow; i++) html += `<div class="cal-day empty"></div>`;
  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = `${y}-${String(m+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const pct = scoreForDay(dateKey);
    const bg = scoreColor(pct);
    const isToday = dateKey === todayStr;
    const isFuture = new Date(y, m, day) > today;
    const textColor = pct !== null ? '#fff' : 'var(--muted)';
    html += `<div class="cal-day${isToday ? ' today' : ''}"
      style="background:${bg};color:${textColor};${isFuture ? 'opacity:0.25;pointer-events:none' : ''}"
      onclick="openDayModal('${dateKey}')">${day}</div>`;
  }
  document.getElementById('cal-grid').innerHTML = html;
}

function calPrev() { calMonth.setMonth(calMonth.getMonth() - 1); renderCalendar(); }
function calNext() {
  const next = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1);
  if (next <= new Date()) { calMonth.setMonth(calMonth.getMonth() + 1); renderCalendar(); }
}

// ── MODAL ─────────────────────────────────────────────────────

function openDayModal(dateKey) {
  if (!logs[dateKey]) logs[dateKey] = {};
  const dayLog = logs[dateKey];
  const [y, m, d] = dateKey.split('-');
  const dateObj = new Date(+y, +m-1, +d);
  const isToday = dateKey === todayKey();

  document.getElementById('modal-title').textContent = isToday
    ? 'Today'
    : dateObj.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric', year:'numeric' });

  const pct = scoreForDay(dateKey);
  document.getElementById('modal-date').textContent = pct !== null ? `Score: ${pct}%` : 'No entries yet — tap to log';

  let html = '';
  questions.forEach(q => {
    const yesActive = dayLog[q.id] === true  ? 'active' : '';
    const noActive  = dayLog[q.id] === false ? 'active' : '';
    html += `
      <div class="modal-q">
        <div class="modal-q-text">${q.text}</div>
        <div class="toggle-wrap">
          <button class="tog yes ${yesActive}" onclick="setModalAnswer('${dateKey}','${q.id}',true)">Y</button>
          <button class="tog no  ${noActive}"  onclick="setModalAnswer('${dateKey}','${q.id}',false)">N</button>
        </div>
      </div>`;
  });
  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('modal-backdrop').classList.add('open');
}

async function setModalAnswer(dateKey, qid, val) {
  if (!logs[dateKey]) logs[dateKey] = {};
  const cur = logs[dateKey][qid];
  const newVal = (cur === val) ? null : val;
  logs[dateKey][qid] = newVal;

  // refresh modal
  const pct = scoreForDay(dateKey);
  document.getElementById('modal-date').textContent = pct !== null ? `Score: ${pct}%` : 'No entries yet';
  const rows = document.querySelectorAll('.modal-q');
  questions.forEach((q, i) => {
    const row = rows[i];
    if (!row) return;
    const dLog = logs[dateKey];
    const [yBtn, nBtn] = row.querySelectorAll('.tog');
    yBtn.className = 'tog yes' + (dLog[q.id] === true  ? ' active' : '');
    nBtn.className = 'tog no'  + (dLog[q.id] === false ? ' active' : '');
  });

  if (dateKey === todayKey()) updateTodayScore();
  renderCalendar();

  await upsertLog(dateKey, qid, newVal);
}

function closeModal(e) {
  if (e.target === document.getElementById('modal-backdrop')) closeModalDirect();
}
function closeModalDirect() {
  document.getElementById('modal-backdrop').classList.remove('open');
  renderCalendar();
}

// ── SETTINGS ──────────────────────────────────────────────────

function renderSettings() {
  const sections = {};
  questions.forEach(q => {
    if (!sections[q.section]) sections[q.section] = [];
    sections[q.section].push(q);
  });

  let html = '';

  if (!addingQ) {
    html += `<div style="margin-bottom:16px">
      <button class="btn-primary" style="font-size:14px;padding:12px" onclick="showAddForm()">+ Add Question</button>
    </div>`;
  } else {
    html += `<div class="add-q-form">
      <div style="font-size:13px;color:var(--muted);margin-bottom:8px">New Question</div>
      <input id="new-q-text" placeholder="Question text…" />
      <select id="new-q-section">
        <option>Healthy Eating</option><option>Lifestyle</option>
        <option>Workout</option><option>Relationships</option><option>Other</option>
      </select>
      <div style="font-size:12px;color:var(--muted);margin-bottom:6px">Weight: <span id="new-q-wval">2</span></div>
      <input type="range" min="1" max="5" value="2" step="1"
        oninput="document.getElementById('new-q-wval').textContent=this.value"
        style="width:100%;accent-color:var(--accent);margin-bottom:12px"/>
      <div class="add-q-row">
        <button class="btn-sm btn-add" onclick="confirmAddQ()">Add</button>
        <button class="btn-sm btn-cancel" onclick="cancelAddQ()">Cancel</button>
      </div>
    </div>`;
  }

  Object.entries(sections).forEach(([sec, qs]) => {
    const icon = SECTION_ICONS[sec] || '📌';
    html += `<div class="section-label">${icon} ${sec}</div>`;
    qs.forEach(q => {
      html += `
        <div class="settings-q" id="sq-${q.id}">
          <div class="settings-q-row">
            <div class="settings-q-text">${q.text}</div>
            <div class="settings-actions">
              <button class="icon-btn" onclick="editQ('${q.id}')">✏️</button>
              <button class="icon-btn" onclick="deleteQ('${q.id}')" style="color:#e24b4a">✕</button>
            </div>
          </div>
          <div class="weight-row">
            <span style="font-size:11px;color:var(--muted)">Weight</span>
            <input type="range" min="1" max="5" value="${q.weight}" step="1"
              oninput="updateWeight('${q.id}',this.value);document.getElementById('wv-${q.id}').textContent=this.value"/>
            <span class="weight-val" id="wv-${q.id}">${q.weight}</span>
          </div>
        </div>`;
    });
  });

  document.getElementById('settings-body').innerHTML = html;
}

function showAddForm() { addingQ = true; renderSettings(); }
function cancelAddQ()  { addingQ = false; renderSettings(); }

async function confirmAddQ() {
  const text = document.getElementById('new-q-text').value.trim();
  const section = document.getElementById('new-q-section').value;
  const weight = parseInt(document.getElementById('new-q-wval').textContent);
  if (!text) return;
  await addQuestion(section, text, weight);
  addingQ = false;
  renderSettings();
  showToast('Question added');
}

async function updateWeight(qid, val) {
  await updateQuestion(qid, { weight: parseInt(val) });
}

async function deleteQ(qid) {
  if (!confirm('Delete this question?')) return;
  await deleteQuestion(qid);
  renderSettings();
  showToast('Question deleted');
}

function editQ(qid) {
  const q = questions.find(x => x.id == qid);
  if (!q) return;
  const card = document.getElementById('sq-' + qid);
  const textDiv = card.querySelector('.settings-q-text');
  const existing = card.querySelector('.settings-q-edit');
  if (existing) { existing.remove(); textDiv.style.display = ''; return; }
  textDiv.style.display = 'none';
  const wrap = document.createElement('div');
  wrap.className = 'settings-q-edit';
  wrap.innerHTML = `<input id="eq-${qid}" value="${q.text}" />
    <div class="add-q-row" style="margin-top:8px">
      <button class="btn-sm btn-add" onclick="saveEditQ('${qid}')">Save</button>
      <button class="btn-sm btn-cancel" onclick="renderSettings()">Cancel</button>
    </div>`;
  card.querySelector('.settings-q-row').after(wrap);
  document.getElementById('eq-' + qid).focus();
}

async function saveEditQ(qid) {
  const val = document.getElementById('eq-' + qid)?.value.trim();
  if (!val) return;
  await updateQuestion(qid, { text: val });
  renderSettings();
  showToast('Question updated');
}

// ── TOAST ─────────────────────────────────────────────────────

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

// ── INIT ──────────────────────────────────────────────────────

(function init() {
  const savedTheme = localStorage.getItem('clarity_theme') || 'dark';
  if (savedTheme === 'light') {
    document.documentElement.classList.add('light');
    document.getElementById('theme-toggle').textContent = '☀️';
  }
  initAuth();
})();
