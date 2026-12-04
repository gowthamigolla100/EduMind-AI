// Proctored Exams (5 Questions), Anti-Cheating Engine & College Leaderboard Logic
let CURRENT_QUIZ = [];
let USER_ANSWERS = {};
let CURRENT_QUIZ_TOPIC = '';
let PROCTOR_WARNINGS = 0;
let IS_EXAM_ACTIVE = false;

function switchQuizSubTab(subTab) {
  const examTab = document.getElementById('quizSubTabExam');
  const lbTab = document.getElementById('quizSubTabLeaderboard');
  const btnExam = document.getElementById('subTabBtnExam');
  const btnLb = document.getElementById('subTabBtnLeaderboard');

  if (subTab === 'exam') {
    if (examTab) examTab.classList.remove('hidden');
    if (lbTab) lbTab.classList.add('hidden');
    if (btnExam) btnExam.className = 'text-base font-bold text-white border-b-2 border-indigo-500 pb-2 px-1';
    if (btnLb) btnLb.className = 'text-base font-bold text-slate-400 hover:text-white pb-2 px-1';
  } else {
    if (lbTab) lbTab.classList.remove('hidden');
    if (examTab) examTab.classList.add('hidden');
    if (btnLb) btnLb.className = 'text-base font-bold text-white border-b-2 border-indigo-500 pb-2 px-1';
    if (btnExam) btnExam.className = 'text-base font-bold text-slate-400 hover:text-white pb-2 px-1';
    loadLeaderboardData();
  }
}

// ----------------- STRICT ANTI-CHEATING PROCTORING SYSTEM -----------------

function activateExamProctoring() {
  IS_EXAM_ACTIVE = true;
  PROCTOR_WARNINGS = 0;
  hideProctoringBanner();
}

function deactivateExamProctoring() {
  IS_EXAM_ACTIVE = false;
  hideProctoringBanner();
}

function triggerProctoringViolation() {
  if (!IS_EXAM_ACTIVE) return;

  PROCTOR_WARNINGS++;
  const banner = document.getElementById('proctoringBanner');
  const countEl = document.getElementById('proctorWarningCountDisplay');

  if (countEl) countEl.textContent = `Warning: ${PROCTOR_WARNINGS}/3`;
  if (banner) banner.classList.remove('hidden');

  showToast(`⚠️ PROCTORING ALERT: Tab switch/minimization detected! Warning ${PROCTOR_WARNINGS}/3`, 'info');

  if (PROCTOR_WARNINGS >= 3) {
    showToast('❌ Exam automatically submitted due to 3 proctoring violations!', 'info');
    submitQuizAnswers(true);
  }
}

function hideProctoringBanner() {
  const banner = document.getElementById('proctoringBanner');
  if (banner) banner.classList.add('hidden');
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && IS_EXAM_ACTIVE) {
    triggerProctoringViolation();
  }
});

window.addEventListener('blur', () => {
  if (IS_EXAM_ACTIVE) {
    triggerProctoringViolation();
  }
});

// ----------------- 5-QUESTION QUIZ GENERATION & EVALUATION -----------------

async function generateCustomQuiz() {
  const topic = document.getElementById('quizTopicInput')?.value.trim() || 'General';
  const difficulty = document.getElementById('quizDifficultySelect')?.value || 'Medium';
  const container = document.getElementById('activeQuizContainer');
  const btn = document.getElementById('quizGenBtn');

  CURRENT_QUIZ_TOPIC = topic;

  if (container) {
    container.classList.remove('hidden');
    container.innerHTML = `
      <div class="py-12 flex flex-col items-center justify-center text-indigo-400 space-y-3">
        <i data-lucide="loader-2" class="w-8 h-8 animate-spin"></i>
        <p class="text-sm font-semibold">Generating customized proctored 5-question ${difficulty} exam on '${topic}'...</p>
      </div>
    `;
    lucide.createIcons();
  }

  if (btn) btn.disabled = true;

  try {
    const res = await fetch('/api/groq/quiz-generator', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: topic,
        difficulty: difficulty,
        numQuestions: 5, // Exactly 5 questions as requested
        apiKey: STATE.apiKey
      })
    });

    const data = await res.json();
    if (btn) btn.disabled = false;

    if (data.success && data.quiz) {
      CURRENT_QUIZ = data.quiz;
      USER_ANSWERS = {};
      activateExamProctoring();
      renderActiveQuiz(topic, difficulty);
    }
  } catch (err) {
    if (btn) btn.disabled = false;
    if (container) {
      container.innerHTML = `<p class="text-rose-400 text-xs">Error generating 5-question quiz. Please try again.</p>`;
    }
  }
}

function renderActiveQuiz(topic, difficulty) {
  const container = document.getElementById('activeQuizContainer');
  if (!container) return;

  container.innerHTML = `
    <div class="flex items-center justify-between border-b border-slate-800 pb-4">
      <div>
        <h4 class="text-lg font-bold text-white flex items-center gap-2">
          ${topic} Exam (5 Questions)
          <span class="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold">${difficulty}</span>
        </h4>
        <p class="text-xs text-rose-400 font-semibold mt-1">⚠️ Anti-Cheating Active: Do not minimize window or switch tabs.</p>
      </div>
    </div>

    <div class="space-y-6">
      ${CURRENT_QUIZ.map((q, qIdx) => `
        <div class="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4">
          <div class="flex items-start justify-between gap-3">
            <h5 class="text-sm font-bold text-white">Q${qIdx + 1}. ${q.question}</h5>
            ${q.conceptTag ? `<span class="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400 font-mono">${q.conceptTag}</span>` : ''}
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${q.options.map((opt, oIdx) => `
              <button onclick="selectQuizOption(${qIdx}, ${oIdx})" id="optBtn-${qIdx}-${oIdx}" class="quiz-opt-btn p-3 rounded-lg bg-slate-950 border border-slate-800 hover:border-indigo-500/50 text-left text-xs text-slate-300 transition flex items-center gap-2">
                <span class="w-5 h-5 rounded-full border border-slate-700 flex items-center justify-center font-bold text-[10px] text-slate-400 shrink-0">
                  ${String.fromCharCode(65 + oIdx)}
                </span>
                <span>${opt}</span>
              </button>
            `).join('')}
          </div>

          <div id="explanation-${qIdx}" class="hidden p-3 rounded-lg bg-indigo-950/40 border border-indigo-500/30 text-xs text-indigo-200">
            <strong>AI Explanation:</strong> ${q.explanation}
          </div>
        </div>
      `).join('')}
    </div>

    <div class="pt-4 border-t border-slate-800 flex items-center justify-between">
      <button onclick="submitQuizAnswers(false)" class="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-indigo-600 hover:opacity-95 text-white font-bold text-xs shadow-lg flex items-center gap-2">
        <i data-lucide="check-circle" class="w-4 h-4"></i> Finalize 5-Q Exam & Submit
      </button>
    </div>
  `;

  lucide.createIcons();
}

function selectQuizOption(qIdx, oIdx) {
  USER_ANSWERS[qIdx] = oIdx;

  const buttons = document.querySelectorAll(`[id^="optBtn-${qIdx}-"]`);
  buttons.forEach(btn => {
    btn.classList.remove('border-indigo-500', 'bg-indigo-950/60');
    btn.classList.add('border-slate-800', 'bg-slate-950');
  });

  const selectedBtn = document.getElementById(`optBtn-${qIdx}-${oIdx}`);
  if (selectedBtn) {
    selectedBtn.classList.remove('border-slate-800', 'bg-slate-950');
    selectedBtn.classList.add('border-indigo-500', 'bg-indigo-950/60');
  }
}

async function submitQuizAnswers(forcedByProctor = false) {
  deactivateExamProctoring();

  let score = 0;
  const total = CURRENT_QUIZ.length || 5;
  const wrongConcepts = [];

  CURRENT_QUIZ.forEach((q, qIdx) => {
    const userChoice = USER_ANSWERS[qIdx];
    const expEl = document.getElementById(`explanation-${qIdx}`);
    if (expEl) expEl.classList.remove('hidden');

    if (userChoice === q.correctAnswerIndex) {
      score++;
      const btn = document.getElementById(`optBtn-${qIdx}-${userChoice}`);
      if (btn) btn.classList.add('border-emerald-500', 'bg-emerald-950/50', 'text-emerald-200');
    } else {
      if (q.conceptTag) wrongConcepts.push(q.conceptTag);
      else wrongConcepts.push(CURRENT_QUIZ_TOPIC);

      if (userChoice !== undefined) {
        const wrongBtn = document.getElementById(`optBtn-${qIdx}-${userChoice}`);
        if (wrongBtn) wrongBtn.classList.add('border-rose-500', 'bg-rose-950/50', 'text-rose-200');
      }
      
      const correctBtn = document.getElementById(`optBtn-${qIdx}-${q.correctAnswerIndex}`);
      if (correctBtn) correctBtn.classList.add('border-emerald-500', 'bg-emerald-950/50');
    }
  });

  const percentage = Math.round((score / total) * 100);

  try {
    const res = await fetch('/api/user/quiz-attempt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: CURRENT_QUIZ_TOPIC,
        score: score,
        total: total,
        wrongConcepts: wrongConcepts,
        proctorWarnings: PROCTOR_WARNINGS
      })
    });
    const data = await res.json();
    if (data.success && data.weakAreas) {
      STATE.weakAreas = data.weakAreas;
      localStorage.setItem('EDUMIND_WEAK_AREAS', JSON.stringify(STATE.weakAreas));
    }
  } catch (e) {
    console.error('Error logging quiz attempt:', e);
  }

  updateUIProfile();

  if (percentage >= 75 && !forcedByProctor) {
    triggerConfetti();
    showToast(`Exam Passed! Score: ${score}/${total} (${percentage}%)`, 'success');
  } else {
    showToast(`Exam Score: ${score}/${total} (${percentage}%). ${forcedByProctor ? 'Submitted due to proctor violations.' : 'Check explanations below.'}`, 'info');
  }
}

// ----------------- LIVE SCOREBOARD / LEADERBOARD -----------------

async function loadLeaderboardData() {
  const tbody = document.getElementById('leaderboardTbody');
  if (!tbody) return;

  try {
    const res = await fetch('/api/leaderboard');
    const data = await res.json();
    if (data.success && data.leaderboard) {
      tbody.innerHTML = data.leaderboard.map((row) => `
        <tr class="${row.name === STATE.userName ? 'bg-indigo-950/40 font-bold border-indigo-500/50' : 'hover:bg-slate-900/60'} transition">
          <td class="p-3 font-extrabold text-amber-400">#${row.rank}</td>
          <td class="p-3 font-semibold text-white flex items-center gap-2">
            ${row.name}
            ${row.name === STATE.userName ? '<span class="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px]">YOU</span>' : ''}
          </td>
          <td class="p-3 text-slate-300">${row.college || 'Engineering Institute'}</td>
          <td class="p-3 font-mono font-bold text-emerald-400">${row.score} pts</td>
          <td class="p-3 text-indigo-300 font-bold">${row.accuracy}%</td>
          <td class="p-3 text-amber-300 text-[11px]">${row.badges}</td>
        </tr>
      `).join('');
      lucide.createIcons();
    }
  } catch (err) {
    console.error('Error loading leaderboard:', err);
  }
}
