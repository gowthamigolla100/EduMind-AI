// Smart AI Study Planner Logic

function loadDefaultStudyPlan() {
  const grid = document.getElementById('studyPlanGrid');
  if (!grid) return;

  if (grid.children.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full p-8 rounded-xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
        <i data-lucide="calendar" class="w-10 h-10 text-rose-400 mx-auto"></i>
        <h4 class="text-sm font-bold text-white">No Active Study Timetable</h4>
        <p class="text-xs text-slate-400">Input your exam or target goal above and click <strong>Generate AI Plan</strong> to create a custom study timetable!</p>
      </div>
    `;
    lucide.createIcons();
  }
}

async function generateAIStudyPlan() {
  const goal = document.getElementById('planGoalInput')?.value.trim() || STATE.userGoal || 'AI & Computer Science Prep';
  const timeframe = document.getElementById('planTimeframe')?.value || '7 Days';
  const hours = document.getElementById('planDailyHours')?.value || '2.5';
  const grid = document.getElementById('studyPlanGrid');
  const btn = document.getElementById('planGenBtn');

  if (!goal) {
    showToast('Please enter your exam or study goal!', 'info');
    return;
  }

  if (grid) {
    grid.innerHTML = `
      <div class="col-span-full py-12 flex flex-col items-center justify-center text-rose-400 space-y-3">
        <i data-lucide="loader-2" class="w-8 h-8 animate-spin"></i>
        <p class="text-xs font-semibold">Generating customized ${timeframe} schedule tailored for '${goal}'...</p>
      </div>
    `;
    lucide.createIcons();
  }

  if (btn) btn.disabled = true;

  try {
    const res = await fetch('/api/groq/study-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        goal: goal,
        timeframe: timeframe,
        dailyHours: hours,
        weakAreas: STATE.weakAreas,
        apiKey: STATE.apiKey
      })
    });

    const data = await res.json();
    if (btn) btn.disabled = false;

    if (data.success && data.plan) {
      renderStudyPlanCards(data.plan);
      showToast('AI Study Plan generated successfully!', 'success');
    }
  } catch (err) {
    if (btn) btn.disabled = false;
    if (grid) {
      grid.innerHTML = `<p class="col-span-full text-rose-400 text-xs text-center py-4">Failed to generate study plan.</p>`;
    }
  }
}

function renderStudyPlanCards(planArray) {
  const grid = document.getElementById('studyPlanGrid');
  if (!grid) return;

  grid.innerHTML = planArray.map((p) => `
    <div class="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3 flex flex-col justify-between">
      <div class="space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span class="font-bold text-rose-400 uppercase tracking-wider">${p.day}</span>
          <span class="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-mono">${p.timeAllocation || '2h'}</span>
        </div>
        <h4 class="text-sm font-bold text-white">${p.focusTopic}</h4>

        <div class="space-y-1.5 pt-2">
          ${p.tasks.map((t) => `
            <label class="flex items-start gap-2 text-xs text-slate-300 cursor-pointer hover:text-white transition">
              <input type="checkbox" onchange="toggleTaskCheck(this)" class="mt-0.5 rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500">
              <span>${t}</span>
            </label>
          `).join('')}
        </div>
      </div>

      <div class="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px]">
        <span class="text-slate-500">Rec: ${p.recommendedResource || 'Practice Quiz'}</span>
        <button onclick="quickAskTutor('Guide me on how to complete: ${p.focusTopic.replace(/'/g, "\\'")}')" class="text-indigo-400 hover:underline flex items-center gap-1">
          <i data-lucide="bot" class="w-3 h-3"></i> Ask AI
        </button>
      </div>
    </div>
  `).join('');

  lucide.createIcons();
}

function toggleTaskCheck(checkbox) {
  const span = checkbox.nextElementSibling;
  if (span) {
    if (checkbox.checked) {
      span.classList.add('line-through', 'text-slate-500');
      showToast('Task completed! Great progress.', 'success');
    } else {
      span.classList.remove('line-through', 'text-slate-500');
    }
  }
}
