// Desired Career Roadmap Generator Logic (Supports Any Custom Target Role)

function onPresetRoleChange(val) {
  const customInput = document.getElementById('roadmapCustomRoleInput');
  if (val === 'CUSTOM') {
    if (customInput) {
      customInput.focus();
      customInput.placeholder = "Type your custom target role (e.g. Robotics Engineer, Cloud Architect)...";
    }
  } else {
    if (customInput) {
      customInput.value = '';
    }
  }
}

async function generateCareerRoadmap() {
  const selectVal = document.getElementById('roadmapRoleSelect')?.value || 'AI & ML Engineer';
  const customVal = document.getElementById('roadmapCustomRoleInput')?.value.trim();

  let targetRole = selectVal;
  if (customVal) {
    targetRole = customVal;
  } else if (selectVal === 'CUSTOM') {
    targetRole = STATE.careerGoal || 'AI & ML Engineer';
  }

  const container = document.getElementById('roadmapTimelineContainer');
  const btn = document.getElementById('genRoadmapBtn');

  if (container) {
    container.innerHTML = `
      <div class="py-12 flex flex-col items-center justify-center text-amber-400 space-y-3">
        <i data-lucide="loader-2" class="w-8 h-8 animate-spin"></i>
        <p class="text-xs font-semibold">Generating customized step-by-step career roadmap for '${targetRole}'...</p>
      </div>
    `;
    lucide.createIcons();
  }

  if (btn) btn.disabled = true;

  try {
    const res = await fetch('/api/career/roadmap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        careerRole: targetRole,
        apiKey: STATE.apiKey
      })
    });

    const data = await res.json();
    if (btn) btn.disabled = false;

    if (data.success && data.roadmap) {
      renderRoadmapTimeline(data.roadmap, targetRole);
    }
  } catch (err) {
    if (btn) btn.disabled = false;
    if (container) {
      container.innerHTML = `<p class="text-rose-400 text-xs text-center py-8">Failed to generate career roadmap.</p>`;
    }
  }
}

function renderRoadmapTimeline(phases, roleName) {
  const container = document.getElementById('roadmapTimelineContainer');
  if (!container) return;

  container.innerHTML = `
    <div class="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
      <div>
        <h4 class="text-base font-bold text-white flex items-center gap-2">
          Career Roadmap: <span class="gradient-text">${roleName}</span>
        </h4>
        <p class="text-xs text-slate-400">Complete milestones step-by-step to achieve high-demand industry readiness.</p>
      </div>
      <span class="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/30">
        ${phases.length} Phases
      </span>
    </div>

    <div class="relative border-l-2 border-slate-800 ml-4 space-y-8 pl-6">
      ${phases.map((p) => `
        <div class="relative space-y-3">
          <div class="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-indigo-600 border-2 border-slate-950 flex items-center justify-center">
            <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
          </div>

          <div class="glass-panel p-5 space-y-3 border border-slate-800">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-indigo-400 uppercase tracking-wider">${p.phase}</span>
              <span class="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-mono">${p.timeframe}</span>
            </div>

            <div class="flex flex-wrap gap-1.5">
              ${(p.keySkills || []).map(s => `
                <span class="px-2.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-semibold border border-indigo-500/30">
                  ${s}
                </span>
              `).join('')}
            </div>

            <div class="space-y-1.5 pt-2">
              <p class="text-[11px] font-bold text-slate-300">Milestone Tasks:</p>
              ${(p.milestoneTasks || []).map((t) => `
                <label class="flex items-start gap-2 text-xs text-slate-300 cursor-pointer hover:text-white transition">
                  <input type="checkbox" onchange="toggleTaskCheck(this)" class="mt-0.5 rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500">
                  <span>${t}</span>
                </label>
              `).join('')}
            </div>

            ${p.recommendedCourseTopic ? `
              <div class="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px]">
                <span class="text-slate-500">Target Course: <strong>${p.recommendedCourseTopic}</strong></span>
                <button onclick="switchTab('courses')" class="text-indigo-400 hover:underline flex items-center gap-1">
                  Explore Course <i data-lucide="arrow-right" class="w-3 h-3"></i>
                </button>
              </div>
            ` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  `;

  lucide.createIcons();
}

function toggleTaskCheck(checkbox) {
  const span = checkbox.nextElementSibling;
  if (span) {
    if (checkbox.checked) {
      span.classList.add('line-through', 'text-slate-500');
      showToast('Milestone task completed!', 'success');
    } else {
      span.classList.remove('line-through', 'text-slate-500');
    }
  }
}
