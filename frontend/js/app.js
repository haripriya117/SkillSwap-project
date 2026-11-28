const API = '/api';
let token = localStorage.getItem('skillswap_token') || '';
let currentUser = null;
let topicsData = {};
let mentorsCache = [];

const $ = (id) => document.getElementById(id);
const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials = name => (name || 'Student').trim().split(/\s+/).slice(0,2).map(p => p[0] || '').join('').toUpperCase();
const moneyDate = date => new Date(date).toLocaleString([], { dateStyle:'medium', timeStyle:'short' });

async function api(path, options = {}) {
  const headers = { 'Content-Type':'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  return data;
}
function toast(message) {
  const el = $('toast'); el.textContent = message; el.classList.add('show');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 3200);
}
function setAuthTab(tab) {
  document.querySelectorAll('[data-auth]').forEach(b => b.classList.toggle('active', b.dataset.auth === tab));
  $('loginForm').classList.toggle('hidden', tab !== 'login');
  $('registerForm').classList.toggle('hidden', tab !== 'register');
}
function showApp() { $('authScreen').classList.add('hidden'); $('app').classList.remove('hidden'); }
function showAuth() { $('app').classList.add('hidden'); $('authScreen').classList.remove('hidden'); }
function saveToken(value) { token = value; localStorage.setItem('skillswap_token', value); }
function clearAuth() { token = ''; currentUser = null; localStorage.removeItem('skillswap_token'); showAuth(); }

function updateUserUI() {
  if (!currentUser) return;
  const name = currentUser.name || 'Student';
  $('welcomeTitle').textContent = `Hey ${name.split(' ')[0]}, ready to grow? ✳`;
  $('sideName').textContent = name; $('sideInitials').textContent = initials(name);
  $('sideCourse').textContent = currentUser.course || 'Student';
  $('topUser').textContent = name;
  $('sideCredits').textContent = currentUser.credits;
  $('homeCredits').textContent = `${currentUser.credits} cr`;
  $('walletCredits').textContent = `${currentUser.credits} credits`;
  $('profileCredits').textContent = `${currentUser.credits} cr`;
  $('profileEmail').textContent = currentUser.email;
  $('profileName').value = currentUser.name || '';
  $('profileCourse').value = currentUser.course || '';
  $('profileYear').value = currentUser.year || '1st year';
  $('profileBio').value = currentUser.bio || '';
  $('profileTeach').value = (currentUser.teachSkills || []).join(', ');
  $('profileLearn').value = (currentUser.learnSkills || []).join(', ');
  $('profileAvailability').value = currentUser.availability || 'Flexible';
}
async function loadMe() {
  const data = await api('/auth/me'); currentUser = data.user; updateUserUI();
  showApp(); await refreshDashboard();
}
async function refreshDashboard() {
  await Promise.all([loadStats(), loadSessions(), loadWallet(), loadMentors(), loadProjects()]);
}
async function loadStats() {
  const data = await api('/users/me/stats');
  $('upcomingCount').textContent = data.upcoming;
  $('completedCount').textContent = data.completed;
  $('skillCount').textContent = data.skills;
}
function nav(view) {
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('active', s.id === view));
  document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  const labels = {home:'Overview',discover:'Discover skills',sessions:'My sessions',wallet:'Credit wallet',teams:'Project teams',profile:'My profile'};
  $('crumb').textContent = labels[view] || 'Overview';
  if (view === 'discover') loadMentors();
  if (view === 'sessions') loadSessions();
  if (view === 'wallet') loadWallet();
  if (view === 'teams') loadProjects();
}
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); nav(b.dataset.view); }));
document.querySelectorAll('[data-auth]').forEach(b => b.addEventListener('click', () => setAuthTab(b.dataset.auth)));

$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    const data = await api('/auth/login', { method:'POST', body:JSON.stringify({ email:$('loginEmail').value, password:$('loginPassword').value }) });
    saveToken(data.token); currentUser = data.user; updateUserUI(); showApp(); await refreshDashboard(); toast('Welcome back!');
  } catch (err) { toast(err.message); }
});
$('registerForm').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    const data = await api('/auth/register', { method:'POST', body:JSON.stringify({
      name:$('regName').value, email:$('regEmail').value, password:$('regPassword').value,
      course:$('regCourse').value, year:$('regYear').value
    }) });
    saveToken(data.token); currentUser = data.user; updateUserUI(); showApp(); await refreshDashboard(); toast('Account created! You received 120 credits.');
  } catch (err) { toast(err.message); }
});
$('logoutBtn').addEventListener('click', clearAuth);

async function loadMentors() {
  try {
    const q = $('mentorSearch').value.trim();
    const data = await api(`/mentors${q ? `?q=${encodeURIComponent(q)}` : ''}`);
    mentorsCache = data.mentors || [];
    renderMentors(mentorsCache);
    renderMentors(mentorsCache.slice(0,3), 'homeMentors');
  } catch (err) { $('mentorGrid').innerHTML = `<div class="empty">${escapeHTML(err.message)}</div>`; }
}
function renderMentors(list, target = 'mentorGrid') {
  const grid = $(target); if (!grid) return;
  if (!list.length) { grid.innerHTML = '<div class="empty">No mentors found yet. Add teaching skills to your profile or try another search.</div>'; return; }
  grid.innerHTML = list.map(m => {
    const skills = (m.teachSkills || []).map(s => `<span class="tag">${escapeHTML(s)}</span>`).join('');
    return `<article class="person-card"><div class="person-top"><div class="big-avatar">${escapeHTML(initials(m.name))}</div><div><div class="person-name">${escapeHTML(m.name)}</div><div class="person-meta">${escapeHTML(m.course || m.year || 'Student')}</div></div><div class="rating">★ ${Number(m.rating || 5).toFixed(1)}</div></div><div class="skill-label">Can teach</div><div class="tags">${skills}</div><div class="person-foot"><small>◈ 15 credits / session<br>${Number(m.sessionsTaught || 0)} sessions taught</small><button class="btn primary" data-book="${m._id}">Book session ↗</button></div></article>`;
  }).join('');
  grid.querySelectorAll('[data-book]').forEach(btn => btn.addEventListener('click', () => openBooking(btn.dataset.book)));
}
$('searchMentors').addEventListener('click', loadMentors);
$('mentorSearch').addEventListener('keydown', e => { if (e.key === 'Enter') loadMentors(); });

async function openBooking(mentorId) {
  const mentor = mentorsCache.find(m => m._id === mentorId);
  if (!mentor) return toast('Mentor details not found. Refresh and try again.');
  $('bookingMentorId').value = mentorId;
  $('bookingMentorLabel').textContent = `Booking with ${mentor.name}`;
  $('bookingCost').value = 15;
  $('bookingCostLabel').textContent = `Session cost: 15 credits · Your balance: ${currentUser.credits} credits`;
  try {
    const data = await api('/mentors/topics');
    topicsData = data.topics;
    const available = Object.entries(topicsData).filter(([topic, subs]) => subs.some(s => mentor.teachSkills.includes(s)));
    $('bookingTopic').innerHTML = '<option value="">Select a main topic</option>' + available.map(([topic]) => `<option value="${escapeHTML(topic)}">${escapeHTML(topic)}</option>`).join('');
    $('bookingSubtopic').innerHTML = '<option value="">Choose a main topic first</option>';
    populateSubtopics(mentor);
    $('bookingTopic').onchange = () => populateSubtopics(mentor);
    const now = new Date(Date.now() + 86400000); now.setMinutes(0,0,0);
    $('bookingDate').min = new Date(Date.now() + 3600000).toISOString().slice(0,16);
    $('bookingDate').value = now.toISOString().slice(0,16);
    $('bookingModal').classList.add('open');
  } catch (err) { toast(err.message); }
}
function populateSubtopics(mentor) {
  const topic = $('bookingTopic').value;
  const available = (topicsData[topic] || []).filter(s => mentor.teachSkills.includes(s));
  $('bookingSubtopic').innerHTML = available.length
    ? '<option value="">Select a subtopic</option>' + available.map(s => `<option value="${escapeHTML(s)}">${escapeHTML(s)}</option>`).join('')
    : '<option value="">Select a main topic first</option>';
}
$('bookingForm').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    const data = await api('/sessions', { method:'POST', body:JSON.stringify({
      mentorId:$('bookingMentorId').value, topic:$('bookingTopic').value,
      subtopic:$('bookingSubtopic').value, scheduledAt:new Date($('bookingDate').value).toISOString(),
      credits:Number($('bookingCost').value), mode:$('bookingMode').value, location:$('bookingLocation').value
    })});
    $('bookingModal').classList.remove('open');
    await loadMe(); await loadSessions(); await loadWallet(); nav('sessions');
    toast(data.message || 'Session booked successfully.');
  } catch (err) { toast(err.message); }
});

async function loadSessions() {
  try {
    const data = await api('/sessions');
    const sessions = data.sessions || [];
    const render = s => {
      const isLearner = s.learner?._id === currentUser._id;
      const other = isLearner ? s.mentor?.name : s.learner?.name;
      const date = new Date(s.scheduledAt);
      const canComplete = !isLearner && s.status === 'booked';
      const canCancel = isLearner && s.status === 'booked';
      return `<div class="session-row"><div class="datebox">${date.toLocaleDateString([], {day:'2-digit',month:'short'})}</div><div class="row-info"><b>${escapeHTML(s.subtopic)} · ${escapeHTML(s.topic)}</b><small>${isLearner?'Mentor':'Learner'}: ${escapeHTML(other || 'Student')} · ${moneyDate(s.scheduledAt)} · ${escapeHTML(s.mode)}</small></div><span class="pill ${s.status==='booked'?'orange':''}">${escapeHTML(s.status)}</span>${canComplete?`<button class="btn primary small" data-complete="${s._id}">Complete</button>`:''}${canCancel?`<button class="btn small danger" data-cancel="${s._id}">Cancel</button>`:''}<small>${s.credits} cr</small></div>`;
    };
    $('sessionList').innerHTML = sessions.length ? sessions.map(render).join('') : '<div class="empty">No sessions yet. Your newly created account correctly starts with zero bookings.</div>';
    const upcoming = sessions.filter(s => s.status === 'booked' && new Date(s.scheduledAt) >= new Date()).slice(0,3);
    $('homeSessions').innerHTML = upcoming.length ? upcoming.map(render).join('') : '<div class="empty">No booked sessions yet. Discover a mentor to get started.</div>';
    document.querySelectorAll('[data-complete]').forEach(b => b.addEventListener('click', async () => {
      try { await api(`/sessions/${b.dataset.complete}/complete`, {method:'PATCH'}); await loadMe(); await loadSessions(); await loadWallet(); toast('Session completed. Credits awarded to your wallet.'); }
      catch (err) { toast(err.message); }
    }));
    document.querySelectorAll('[data-cancel]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm('Cancel this session? Your credits will be refunded.')) return;
      try { const result = await api(`/sessions/${b.dataset.cancel}/cancel`, {method:'PATCH'}); await loadMe(); await loadSessions(); await loadWallet(); toast(result.message || 'Session cancelled and credits refunded.'); }
      catch (err) { toast(err.message); }
    }));
  } catch (err) { $('sessionList').innerHTML = `<div class="empty">${escapeHTML(err.message)}</div>`; }
}

async function loadWallet() {
  try {
    const data = await api('/wallet');
    $('walletCredits').textContent = `${data.credits} credits`;
    $('sideCredits').textContent = data.credits; $('homeCredits').textContent = `${data.credits} cr`; $('profileCredits').textContent = `${data.credits} cr`;
    $('transactions').innerHTML = data.transactions.length ? data.transactions.map(t => `<div class="transaction-row"><div class="trans-icon">${t.kind==='earned'?'↗':'↘'}</div><div class="row-info"><b>${escapeHTML(t.description)}</b><small>${moneyDate(t.createdAt)}</small></div><span class="amount ${t.kind==='earned'?'plus':'minus'}">${t.kind==='earned'?'+':'−'}${t.amount} cr</span></div>`).join('') : '<div class="empty">No transactions yet. Booking or teaching a session will appear here.</div>';
  } catch (err) { $('transactions').innerHTML = `<div class="empty">${escapeHTML(err.message)}</div>`; }
}

$('profileForm').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    const split = id => $(id).value.split(',').map(s => s.trim()).filter(Boolean);
    const data = await api('/users/me', {method:'PATCH', body:JSON.stringify({
      name:$('profileName').value, course:$('profileCourse').value, year:$('profileYear').value,
      bio:$('profileBio').value, teachSkills:split('profileTeach'), learnSkills:split('profileLearn'),
      availability:$('profileAvailability').value
    })});
    currentUser = data.user; updateUserUI(); await loadMentors(); await loadStats(); toast('Profile saved successfully.');
  } catch (err) { toast(err.message); }
});

async function loadProjects() {
  try {
    const data = await api('/projects');
    $('projectGrid').innerHTML = data.projects.length ? data.projects.map(p => {
      const joined = p.members.some(m => m._id === currentUser._id);
      return `<article class="team-card"><span class="pill">${escapeHTML(p.category)}</span><h3>${escapeHTML(p.title)}</h3><p>${escapeHTML(p.description)}</p><div class="tags">${p.skills.map(s=>`<span class="tag">${escapeHTML(s)}</span>`).join('')}</div><div class="team-bottom"><span>${p.members.length}/${p.capacity} teammates</span>${joined?'<b>Joined ✓</b>':`<button class="text-btn" data-join="${p._id}">Join team ↗</button>`}</div></article>`;
    }).join('') : '<div class="empty">No projects yet. Post the first idea!</div>';
    document.querySelectorAll('[data-join]').forEach(b => b.addEventListener('click', async () => {
      try { await api(`/projects/${b.dataset.join}/join`, {method:'POST'}); await loadProjects(); toast('You joined the project team!'); }
      catch (err) { toast(err.message); }
    }));
  } catch (err) { $('projectGrid').innerHTML = `<div class="empty">${escapeHTML(err.message)}</div>`; }
}
$('openProject').addEventListener('click', () => $('projectModal').classList.add('open'));
$('projectForm').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    await api('/projects', {method:'POST', body:JSON.stringify({
      title:$('projectTitle').value, description:$('projectDescription').value,
      skills:$('projectSkills').value.split(',').map(s=>s.trim()).filter(Boolean),
      capacity:Number($('projectCapacity').value)
    })});
    $('projectModal').classList.remove('open'); $('projectForm').reset(); await loadProjects(); toast('Project published!');
  } catch (err) { toast(err.message); }
});
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => $(b.dataset.close).classList.remove('open')));
document.querySelectorAll('.modal-backdrop').forEach(backdrop => backdrop.addEventListener('click', e => { if (e.target === backdrop) backdrop.classList.remove('open'); }));

(async function init() {
  if (!token) return showAuth();
  try { await loadMe(); } catch (err) { clearAuth(); }
})();
