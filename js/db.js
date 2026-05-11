let questions = [];
let logs = {}; // { 'YYYY-MM-DD': { question_id: true/false/null } }

// ── QUESTIONS ──────────────────────────────────────────────────

async function loadQuestions() {
  const { data, error } = await sb
    .from('questions')
    .select('*')
    .eq('user_id', currentUser.id)
    .order('sort_order', { ascending: true });

  if (error) { console.error('loadQuestions', error); return; }

  if (!data || data.length === 0) {
    await seedDefaultQuestions();
  } else {
    questions = data;
  }
}

async function seedDefaultQuestions() {
  const rows = DEFAULT_QUESTIONS.map((q, i) => ({
    user_id: currentUser.id,
    section: q.section,
    text: q.text,
    weight: q.weight,
    sort_order: i,
  }));
  const { data, error } = await sb.from('questions').insert(rows).select();
  if (error) { console.error('seedDefaultQuestions', error); return; }
  questions = data;
}

async function addQuestion(section, text, weight) {
  const maxOrder = questions.reduce((m, q) => Math.max(m, q.sort_order || 0), 0);
  const { data, error } = await sb.from('questions').insert({
    user_id: currentUser.id,
    section, text, weight,
    sort_order: maxOrder + 1,
  }).select().single();
  if (error) { console.error('addQuestion', error); return; }
  questions.push(data);
}

async function updateQuestion(id, fields) {
  const { error } = await sb.from('questions').update(fields).eq('id', id).eq('user_id', currentUser.id);
  if (error) { console.error('updateQuestion', error); return; }
  const q = questions.find(x => x.id === id);
  if (q) Object.assign(q, fields);
}

async function deleteQuestion(id) {
  const { error } = await sb.from('questions').delete().eq('id', id).eq('user_id', currentUser.id);
  if (error) { console.error('deleteQuestion', error); return; }
  questions = questions.filter(q => q.id !== id);
  // also remove from logs in memory
  Object.keys(logs).forEach(day => { delete logs[day][id]; });
}

// ── LOGS ───────────────────────────────────────────────────────

async function loadLogs() {
  const { data, error } = await sb
    .from('logs')
    .select('*')
    .eq('user_id', currentUser.id);
  if (error) { console.error('loadLogs', error); return; }
  logs = {};
  (data || []).forEach(row => {
    if (!logs[row.date]) logs[row.date] = {};
    logs[row.date][row.question_id] = row.answer;
  });
}

async function upsertLog(dateKey, questionId, answer) {
  if (!logs[dateKey]) logs[dateKey] = {};
  logs[dateKey][questionId] = answer;

  if (answer === null) {
    await sb.from('logs')
      .delete()
      .eq('user_id', currentUser.id)
      .eq('date', dateKey)
      .eq('question_id', questionId);
  } else {
    await sb.from('logs').upsert({
      user_id: currentUser.id,
      date: dateKey,
      question_id: questionId,
      answer: answer,
    }, { onConflict: 'user_id,date,question_id' });
  }
}

// ── SCORE HELPERS ──────────────────────────────────────────────

function scoreForDay(dateKey) {
  const dayLog = logs[dateKey];
  if (!dayLog) return null;
  const answered = Object.values(dayLog).filter(v => v !== null && v !== undefined);
  if (answered.length === 0) return null;
  let earned = 0, total = 0;
  questions.forEach(q => {
    total += q.weight;
    if (dayLog[q.id] === true) earned += q.weight;
  });
  return total > 0 ? Math.round((earned / total) * 100) : 0;
}

function scoreColor(pct) {
  if (pct === null) return 'var(--surface2)';
  if (pct < 25) return '#7a2020';
  if (pct < 50) return '#7a4010';
  if (pct < 70) return '#4a6a10';
  if (pct < 85) return '#1a5a30';
  return '#0f8a3f';
}

function ringColor(pct) {
  if (pct < 30) return '#e24b4a';
  if (pct < 60) return '#ef9f27';
  if (pct < 80) return '#97c459';
  return '#4ade80';
}
