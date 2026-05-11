let currentUser = null;

async function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass  = document.getElementById('login-pass').value.trim();
  const msg   = document.getElementById('login-msg');
  if (!email || !pass) { showLoginMsg('Enter email and password', true); return; }
  showLoginMsg('Signing in…');
  const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
  if (error) { showLoginMsg(error.message, true); return; }
  currentUser = data.user;
  onLoggedIn();
}

async function doSignup() {
  const email = document.getElementById('login-email').value.trim();
  const pass  = document.getElementById('login-pass').value.trim();
  const msg   = document.getElementById('login-msg');
  if (!email || !pass) { showLoginMsg('Enter email and password', true); return; }
  if (pass.length < 6) { showLoginMsg('Password must be 6+ characters', true); return; }
  showLoginMsg('Creating account…');
  const { data, error } = await sb.auth.signUp({ email, password: pass });
  if (error) { showLoginMsg(error.message, true); return; }
  if (data.user && !data.session) {
    showLoginMsg('Check your email to confirm your account!');
    return;
  }
  currentUser = data.user;
  onLoggedIn();
}

async function doLogout() {
  await sb.auth.signOut();
  currentUser = null;
  questions = [];
  logs = {};
  document.getElementById('nav').style.display = 'none';
  ['today','calendar','settings'].forEach(s => document.getElementById(s+'-screen').classList.add('hidden'));
  document.getElementById('login-screen').classList.remove('hidden');
  document.getElementById('login-email').value = '';
  document.getElementById('login-pass').value = '';
  showLoginMsg('');
}

function showLoginMsg(text, isError = false) {
  const el = document.getElementById('login-msg');
  el.textContent = text;
  el.className = 'login-hint' + (isError ? ' err' : '');
}

async function initAuth() {
  const { data: { session } } = await sb.auth.getSession();
  if (session) {
    currentUser = session.user;
    onLoggedIn();
  }
  sb.auth.onAuthStateChange((_event, session) => {
    if (session && !currentUser) {
      currentUser = session.user;
      onLoggedIn();
    }
  });
}
