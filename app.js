// Global State Management & Tab History Navigation for EduMind AI

const STATE = {
apiKey: '',
  userName: localStorage.getItem('EDUMIND_USER_NAME') || '',
  userEmailOrPhone: localStorage.getItem('EDUMIND_USER_IDENTIFIER') || '',
  collegeName: localStorage.getItem('EDUMIND_COLLEGE') || '',
  degree: localStorage.getItem('EDUMIND_DEGREE') || '',
  gradYear: localStorage.getItem('EDUMIND_GRAD_YEAR') || '',
  skills: JSON.parse(localStorage.getItem('EDUMIND_SKILLS') || '[]'),
  careerGoal: localStorage.getItem('EDUMIND_CAREER_GOAL') || '',
  streakDays: parseInt(localStorage.getItem('EDUMIND_STREAK') || '1'),
  completedCourses: JSON.parse(localStorage.getItem('EDUMIND_COMPLETED_COURSES') || '[]'),
  enrolledCourses: JSON.parse(localStorage.getItem('EDUMIND_ENROLLED_COURSES') || '[]'),
  earnedCertificates: JSON.parse(localStorage.getItem('EDUMIND_CERTIFICATES') || '[]'),
  weakAreas: JSON.parse(localStorage.getItem('EDUMIND_WEAK_AREAS') || '[]'),
  quizHistory: JSON.parse(localStorage.getItem('EDUMIND_QUIZ_HISTORY') || '[]'),
    isAuthenticated: false,
  currentTab: 'dashboard'
};

// TAB NAVIGATION HISTORY STACK FOR BACK SWIPE / BACK BUTTON
const TAB_HISTORY = ['dashboard'];

// Switch Tab Navigation with History Tracking
function switchTab(tabId, isBackNavigation = false) {
  if (!tabId) return;

  if (!isBackNavigation && STATE.currentTab !== tabId) {
    TAB_HISTORY.push(tabId);
    try {
      window.history.pushState({ tabId: tabId }, '', '#' + tabId);
    } catch (e) {}
  }

  STATE.currentTab = tabId;
  if (tabId === 'dashboard') {
  loadLeaderboardRank();
}
  
  document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
  
  const targetTab = document.getElementById(`tab-${tabId}`);
  if (targetTab) targetTab.classList.remove('hidden');

  document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));
  const activeNav = document.getElementById(`nav-${tabId}`);
  if (activeNav) activeNav.classList.add('active');

  const titles = {
    'dashboard': 'Dashboard Overview',
    'placement': 'MNC Placement Preparation & Mock Interviews',
    'roadmap': 'Desired Career Roadmap Generator',
    'courses': 'Academic Departments & Courses',
    'quizzes': '5-Question Proctored Exam & Live Leaderboard',
    'tutor': '24/7 AI Doubt Solver',
    'summarizer': 'AI Text & Note Summarizer',
    'analytics': 'Weak-Area Diagnostics & Analytics',
    'certificates': 'My Digital Certificates'
  };

  const titleEl = document.getElementById('currentTabTitle');
  if (titleEl) titleEl.textContent = titles[tabId] || 'EduMind AI';

  if (tabId === 'placement' && typeof loadMncQuestions === 'function') loadMncQuestions();
  if (tabId === 'roadmap' && typeof generateCareerRoadmap === 'function') generateCareerRoadmap();
  if (tabId === 'analytics' && typeof renderAnalyticsCharts === 'function') renderAnalyticsCharts();
  if (tabId === 'certificates') renderCertificatesList();

  lucide.createIcons();
}

// BROWSER BACK BUTTON & SWIPE BACK GESTURE LISTENER
window.addEventListener('popstate', (event) => {
  if (event.state && event.state.tabId) {
    switchTab(event.state.tabId, true);
  } else if (TAB_HISTORY.length > 1) {
    TAB_HISTORY.pop(); // Remove current
    const prevTab = TAB_HISTORY[TAB_HISTORY.length - 1];
    if (prevTab) switchTab(prevTab, true);
  }
});

// TOUCH SWIPE BACK GESTURE DETECTION
let touchStartX = 0;
let touchStartY = 0;

document.addEventListener('touchstart', (e) => {
  touchStartX = e.changedTouches[0].screenX;
  touchStartY = e.changedTouches[0].screenY;
}, false);

document.addEventListener('touchend', (e) => {
  const touchEndX = e.changedTouches[0].screenX;
  const touchEndY = e.changedTouches[0].screenY;

  const deltaX = touchEndX - touchStartX;
  const deltaY = Math.abs(touchEndY - touchStartY);

  // Swipe right starting near left edge (back gesture)
  if (touchStartX < 60 && deltaX > 90 && deltaY < 80) {
    if (TAB_HISTORY.length > 1) {
      TAB_HISTORY.pop();
      const prevTab = TAB_HISTORY[TAB_HISTORY.length - 1];
      if (prevTab) {
        showToast('Swiped back to previous tab', 'info');
        switchTab(prevTab, true);
      }
    }
  }
}, false);

// ----------------- PROFILE UI BINDINGS -----------------

function updateUIProfile() {
  
  const nameDisplay = document.getElementById('userNameDisplay');
  const collegeDisplay = document.getElementById('userCollegeDisplay');
  const avatarDisplay = document.getElementById('userAvatarDisplay');
  const welcomeSpan = document.getElementById('welcomeUserSpan');
  const welcomeCollegeSpan = document.getElementById('welcomeCollegeSpan');
  const welcomeCareerSpan = document.getElementById('welcomeCareerSpan');
  
  const kpiGoal = document.getElementById('kpiCareerGoal');
  const kpiSkills = document.getElementById('kpiSkillsCount');
  const kpiCollege = document.getElementById('kpiCollegeDisplay');
 const kpiStreak = document.getElementById('kpiStreakDisplay');

  const displayName = STATE.userName || 'Guest Student';
  const displayCollege = STATE.collegeName || 'Click to Set College';
  const displayGoal = STATE.careerGoal || 'Set Target Career Goal';

  if (nameDisplay) nameDisplay.textContent = displayName;
  if (collegeDisplay) collegeDisplay.textContent = displayCollege;
  if (welcomeSpan) welcomeSpan.textContent = displayName;
  if (welcomeCollegeSpan) welcomeCollegeSpan.textContent = displayCollege;
  if (welcomeCareerSpan) welcomeCareerSpan.textContent = displayGoal;

  if (avatarDisplay) {
    const initials = displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    avatarDisplay.textContent = initials || 'GS';
  }

  if (kpiGoal) kpiGoal.textContent = displayGoal;
  if (kpiSkills) kpiSkills.textContent = `${STATE.skills.length} Skills`;
  if (kpiCollege) kpiCollege.textContent = STATE.collegeName ? STATE.collegeName.split(' ')[0] : 'Set College';
if (kpiStreak) kpiStreak.textContent = `${STATE.streakDays} Days`;

  renderCertificatesList();
}
// ----------------- LEADERBOARD RANK -----------------

async function loadLeaderboardRank() {
  const rankDisplay = document.getElementById('kpiRankDisplay');

  if (!rankDisplay) return;

  // No profile name means there is no student rank yet
  if (!STATE.userName) {
    rankDisplay.textContent = 'Unranked';
    return;
  }

  try {
    const response = await fetch('/api/leaderboard');
    const data = await response.json();

    // Support the leaderboard response returned by the backend
    const leaderboard = data.leaderboard || data.data || [];

    const currentUser = leaderboard.find(entry => {
      const entryName = String(
        entry.name || entry.studentName || ''
      ).trim().toLowerCase();

      return entryName === STATE.userName.trim().toLowerCase();
    });

    if (currentUser && currentUser.rank) {
      rankDisplay.textContent = `#${currentUser.rank}`;
    } else {
      rankDisplay.textContent = 'Unranked';
    }

  } catch (error) {
    console.error('Failed to load leaderboard rank:', error);
    rankDisplay.textContent = 'Unranked';
  }
}

// ----------------- AUTHENTICATION, OTP & LOGOUT -----------------

// AUTHENTICATION & LOGOUT
// OTP authentication has been removed.
// Users can directly manage their profile.

async function logoutUser() {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST'
    });
  } catch (e) {
    console.warn('Logout request failed:', e);
  }

  // CLEAR USER PROFILE DATA
  localStorage.removeItem('EDUMIND_USER_NAME');
  localStorage.removeItem('EDUMIND_USER_IDENTIFIER');
  localStorage.removeItem('EDUMIND_COLLEGE');
  localStorage.removeItem('EDUMIND_DEGREE');
  localStorage.removeItem('EDUMIND_GRAD_YEAR');
  localStorage.removeItem('EDUMIND_SKILLS');
  localStorage.removeItem('EDUMIND_CAREER_GOAL');
  localStorage.removeItem('EDUMIND_QUIZ_HISTORY');
  localStorage.removeItem('EDUMIND_WEAK_AREAS');
  localStorage.removeItem('EDUMIND_CERTIFICATES');

  // RESET STATE
  STATE.userName = '';
  STATE.userEmailOrPhone = '';
  STATE.collegeName = '';
  STATE.degree = '';
  STATE.gradYear = '';
  STATE.skills = [];
  STATE.careerGoal = '';
  STATE.quizHistory = [];
  STATE.weakAreas = [];
  STATE.earnedCertificates = [];
  STATE.isAuthenticated = false;

  // RESET TAB HISTORY
  TAB_HISTORY.length = 0;
  TAB_HISTORY.push('dashboard');

  // REFRESH DASHBOARD
  updateUIProfile();

  showToast('Profile data cleared successfully.', 'info');
}
// ----------------- PROFILE & SKILLS CONTROLS -----------------

function openProfileModal() {
  const modal = document.getElementById('profileModal');
  if (modal) {
    document.getElementById('profileNameInput').value = STATE.userName || '';
    document.getElementById('profileEmailInput').value = STATE.userEmailOrPhone || '';
    document.getElementById('profileCollegeInput').value = STATE.collegeName || '';
    document.getElementById('profileDegreeInput').value = STATE.degree || '';
    document.getElementById('profileGradYearInput').value = STATE.gradYear || '';
    document.getElementById('profileSkillsInput').value = STATE.skills.join(', ');
    document.getElementById('profileCareerGoalInput').value = STATE.careerGoal || '';

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeProfileModal() {
  const modal = document.getElementById('profileModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function saveUserProfile() {
  const name = document.getElementById('profileNameInput').value.trim();
  const email = document.getElementById('profileEmailInput').value.trim();
  const college = document.getElementById('profileCollegeInput').value.trim();
  const degree = document.getElementById('profileDegreeInput').value.trim();
  const year = document.getElementById('profileGradYearInput').value.trim();
  const skillsRaw = document.getElementById('profileSkillsInput').value.trim();
  const career = document.getElementById('profileCareerGoalInput').value.trim();

  STATE.userName = name;
  STATE.userEmailOrPhone = email;
  STATE.collegeName = college;
  STATE.degree = degree;
  STATE.gradYear = year;
  STATE.skills = skillsRaw ? skillsRaw.split(',').map(s => s.trim()).filter(Boolean) : [];
  STATE.careerGoal = career;

  localStorage.setItem('EDUMIND_USER_NAME', STATE.userName);
  localStorage.setItem('EDUMIND_USER_IDENTIFIER', STATE.userEmailOrPhone);
  localStorage.setItem('EDUMIND_COLLEGE', STATE.collegeName);
  localStorage.setItem('EDUMIND_DEGREE', STATE.degree);
  localStorage.setItem('EDUMIND_GRAD_YEAR', STATE.gradYear);
  localStorage.setItem('EDUMIND_SKILLS', JSON.stringify(STATE.skills));
  localStorage.setItem('EDUMIND_CAREER_GOAL', STATE.careerGoal);

  fetch('/api/user/profile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: STATE.userName,
      emailOrPhone: STATE.userEmailOrPhone,
      collegeName: STATE.collegeName,
      degree: STATE.degree,
      gradYear: STATE.gradYear,
      skills: STATE.skills,
      careerGoal: STATE.careerGoal
    })
  });

  updateUIProfile();
  closeProfileModal();
  showToast('College & Skills Profile saved!', 'success');
}

function renderCertificatesList() {
  const grid = document.getElementById('certificatesGrid');
  if (!grid) return;

  if (STATE.earnedCertificates.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full p-8 rounded-xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
        <i data-lucide="award" class="w-10 h-10 text-slate-600 mx-auto"></i>
        <h4 class="text-sm font-bold text-white">No Certificates Claimed Yet</h4>
        <p class="text-xs text-slate-400">Enroll in multiple courses across departments to claim parallel digital certifications!</p>
      </div>
    `;
  } else {
    grid.innerHTML = STATE.earnedCertificates.map(cert => `
      <div class="glass-panel p-6 glass-panel-hover flex flex-col justify-between space-y-4">
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30">Verified</span>
            <span class="text-xs text-slate-500">ID: ${cert.id}</span>
          </div>
          <h4 class="text-lg font-bold text-white">${cert.title}</h4>
          <p class="text-xs text-slate-400">Issued to <strong>${STATE.userName || 'Student'}</strong> (${STATE.collegeName || 'Institute'}).</p>
        </div>

        <div class="flex items-center justify-between pt-4 border-t border-slate-800">
          <span class="text-xs text-slate-500">Date: ${cert.date}</span>
          <button onclick="viewCertificateModal('${cert.title}', '${cert.id}')" class="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow flex items-center gap-2">
            <i data-lucide="award" class="w-4 h-4"></i> View Certificate
          </button>
        </div>
      </div>
    `).join('');
  }
  lucide.createIcons();
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-900 border ${
    type === 'success' ? 'border-emerald-500/50 text-emerald-300' : 'border-indigo-500/50 text-indigo-300'
  } shadow-xl text-xs font-medium transform transition-all duration-300 translate-y-2 opacity-0`;

  toast.innerHTML = `
    <i data-lucide="${type === 'success' ? 'check-circle' : 'info'}" class="w-4 h-4 shrink-0"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);
  lucide.createIcons();

  setTimeout(() => toast.classList.remove('translate-y-2', 'opacity-0'), 10);
  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function triggerConfetti() {
  if (typeof confetti === 'function') {
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  updateUIProfile();
  loadLeaderboardRank();
});