// Top MNC Placement Preparation & AI Mock Interview Simulator
let MNC_QUESTIONS = [];
let ACTIVE_MOCK_QUESTIONS = [];
let ACTIVE_MOCK_INDEX = 0;
let ACTIVE_MOCK_COMPANY = 'Google';
let ACTIVE_MOCK_ROLE = 'Software Engineer';

async function loadMncQuestions() {
  try {
    const res = await fetch('/api/placement/mnc-questions');
    const data = await res.json();
    if (data.success) {
      MNC_QUESTIONS = data.questions;
      renderMncQuestions(MNC_QUESTIONS);
    }
  } catch (e) {
    console.error('Error fetching MNC questions:', e);
  }
}

function renderMncQuestions(questions) {
  const container = document.getElementById('mncQuestionsGrid');
  if (!container) return;

  if (questions.length === 0) {
    container.innerHTML = `<p class="col-span-full text-xs text-slate-500 text-center py-8">No interview questions found for this company filter.</p>`;
    return;
  }

  container.innerHTML = questions.map((q) => `
    <div class="glass-panel p-6 glass-panel-hover flex flex-col justify-between space-y-4 border border-slate-800">
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            🏢 ${q.company}
          </span>
          <span class="px-2.5 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 font-mono">
            ${q.difficulty}
          </span>
        </div>

        <div class="space-y-1">
          <span class="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">${q.role} • ${q.topic}</span>
          <h4 class="text-sm font-bold text-white leading-relaxed">${q.question}</h4>
        </div>
      </div>

      <div class="space-y-3 pt-3 border-t border-slate-800">
        <button onclick="toggleSolution('${q.id}')" class="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-indigo-300 font-bold text-xs border border-slate-700 flex items-center justify-center gap-1.5 transition">
          <i data-lucide="code" class="w-3.5 h-3.5"></i> View AI Detailed Solution
        </button>

        <div id="solutionBox-${q.id}" class="hidden p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 space-y-3">
          <div class="prose prose-invert max-w-none text-xs">
            ${typeof marked !== 'undefined' ? marked.parse(q.solution) : q.solution}
          </div>
          ${q.tips ? `
            <div class="p-2.5 rounded-lg bg-amber-950/40 border border-amber-500/30 text-amber-200 text-[11px]">
              <strong>💡 Interview Tip:</strong> ${q.tips}
            </div>
          ` : ''}
        </div>
      </div>
    </div>
  `).join('');

  lucide.createIcons();
}

function toggleSolution(id) {
  const box = document.getElementById(`solutionBox-${id}`);
  if (box) box.classList.toggle('hidden');
}

function filterMncQuestions(company) {
  document.querySelectorAll('.mnc-filter-btn').forEach(btn => {
    btn.classList.remove('bg-emerald-600', 'text-white');
    btn.classList.add('bg-slate-800', 'text-slate-300');
  });
  if (event && event.target) {
    event.target.classList.remove('bg-slate-800', 'text-slate-300');
    event.target.classList.add('bg-emerald-600', 'text-white');
  }

  if (company === 'All') {
    renderMncQuestions(MNC_QUESTIONS);
  } else {
    const filtered = MNC_QUESTIONS.filter(q => q.company.toLowerCase().includes(company.toLowerCase()));
    renderMncQuestions(filtered);
  }
}

// ----------------- AI MOCK INTERVIEW SIMULATOR -----------------

function openMockInterviewModal(defaultCompany = 'Google', defaultRole = 'Software Engineer') {
  const modal = document.getElementById('mockInterviewModal');
  if (modal) {
    document.getElementById('mockSetupStep').classList.remove('hidden');
    document.getElementById('mockSessionStep').classList.add('hidden');
    document.getElementById('mockCompanySelect').value = defaultCompany;
    document.getElementById('mockRoleInput').value = defaultRole;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeMockInterviewModal() {
  const modal = document.getElementById('mockInterviewModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

async function startMockInterviewSession() {
  ACTIVE_MOCK_COMPANY = document.getElementById('mockCompanySelect')?.value || 'Google';
  ACTIVE_MOCK_ROLE = document.getElementById('mockRoleInput')?.value || 'Software Engineer';

  showToast(`Generating ${ACTIVE_MOCK_COMPANY} mock interview...`, 'info');

  try {
    const res = await fetch('/api/placement/mock-interview/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        company: ACTIVE_MOCK_COMPANY,
        role: ACTIVE_MOCK_ROLE,
        apiKey: STATE.apiKey
      })
    });

    const data = await res.json();
    if (data.success && data.questions && data.questions.length > 0) {
      ACTIVE_MOCK_QUESTIONS = data.questions;
      ACTIVE_MOCK_INDEX = 0;

      document.getElementById('mockSetupStep').classList.add('hidden');
      document.getElementById('mockSessionStep').classList.remove('hidden');

      renderCurrentMockQuestion();
    }
  } catch (err) {
    showToast('Failed to start mock interview.', 'info');
  }
}

function renderCurrentMockQuestion() {
  const q = ACTIVE_MOCK_QUESTIONS[ACTIVE_MOCK_INDEX];
  if (!q) return;

  document.getElementById('mockSessionCompanyRole').textContent = `${ACTIVE_MOCK_COMPANY} • ${ACTIVE_MOCK_ROLE} (${q.type})`;
  document.getElementById('mockCurrentQuestion').textContent = `Q${ACTIVE_MOCK_INDEX + 1}. ${q.question}`;
  document.getElementById('mockUserResponse').value = '';
  document.getElementById('mockEvaluationResult').classList.add('hidden');
}

async function submitMockResponse() {
  const responseText = document.getElementById('mockUserResponse')?.value.trim();
  const q = ACTIVE_MOCK_QUESTIONS[ACTIVE_MOCK_INDEX];
  const evalBox = document.getElementById('mockEvaluationResult');
  const btn = document.getElementById('submitMockBtn');

  if (!responseText) {
    showToast('Please type or record your interview response!', 'info');
    return;
  }

  if (evalBox) {
    evalBox.classList.remove('hidden');
    evalBox.innerHTML = `
      <div class="py-6 flex flex-col items-center justify-center text-indigo-400 gap-2">
        <i data-lucide="loader-2" class="w-6 h-6 animate-spin"></i>
        <span class="text-xs font-semibold">AI Interviewer evaluating response against ${ACTIVE_MOCK_COMPANY} rubrics...</span>
      </div>
    `;
    lucide.createIcons();
  }

  if (btn) btn.disabled = true;

  try {
    const res = await fetch('/api/placement/mock-interview/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: q.question,
        response: responseText,
        company: ACTIVE_MOCK_COMPANY,
        apiKey: STATE.apiKey
      })
    });

    const data = await res.json();
    if (btn) btn.disabled = false;

    if (data.success && data.evaluation) {
      const ev = data.evaluation;
      evalBox.innerHTML = `
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h4 class="text-base font-bold text-white">Interview Scorecard</h4>
            <p class="text-xs text-emerald-400 font-semibold">Overall: ${ev.overallScore} / 100</p>
          </div>
          <div class="flex gap-2 text-xs">
            <span class="px-2 py-1 rounded bg-slate-800 text-indigo-300">Tech: ${ev.technicalAccuracyScore}%</span>
            <span class="px-2 py-1 rounded bg-slate-800 text-purple-300">Comm: ${ev.communicationScore}%</span>
          </div>
        </div>

        <div class="space-y-2 text-xs">
          <p class="text-slate-300"><strong>Strengths:</strong> ${ev.strengths?.join(', ') || 'Solid answer'}</p>
          <p class="text-amber-300"><strong>Areas to Improve:</strong> ${ev.areasToImprove?.join(', ') || 'Add specific metrics'}</p>
          <div class="p-3 rounded bg-slate-950 text-slate-300 space-y-1">
            <strong class="text-indigo-400">Model Exemplar Answer:</strong>
            <p class="text-[11px] leading-relaxed">${ev.modelAnswer}</p>
          </div>
        </div>
      `;
      lucide.createIcons();
      triggerConfetti();
    }
  } catch (err) {
    if (btn) btn.disabled = false;
    if (evalBox) evalBox.innerHTML = `<p class="text-rose-400 text-xs">Failed to evaluate response.</p>`;
  }
}

document.addEventListener('DOMContentLoaded', loadMncQuestions);
