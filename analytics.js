// Student Performance Analytics & Dynamic Visualizations
let masteryChartInstance = null;
let scoreTrendChartInstance = null;

function renderAnalyticsCharts() {
  renderWeakAreasBanner();
  renderRadarChart();
  renderScoreTrendChart();
}

function renderWeakAreasBanner() {
  const container = document.getElementById('weakAreasBannerContainer');
  if (!container) return;

  if (!STATE.weakAreas || STATE.weakAreas.length === 0) {
    container.innerHTML = `
      <div class="col-span-full p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
        <p class="text-xs text-slate-300">🎉 <strong>No weak areas detected!</strong> You are performing well on taken quizzes.</p>
        <p class="text-[11px] text-slate-400">Take custom quizzes on difficult topics to diagnose areas for improvement.</p>
        <button onclick="switchTab('quizzes')" class="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold shadow">
          Take AI Quiz
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = STATE.weakAreas.map((area) => `
    <div class="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold text-rose-400 uppercase">Diagnosed Weak Spot</span>
        <span class="text-xs text-slate-400">Needs Review</span>
      </div>
      <h4 class="text-sm font-bold text-white">${area}</h4>
      <p class="text-xs text-slate-400">Identified from previous quiz attempts or assignment feedback.</p>
      <div class="pt-2 flex gap-2">
        <button onclick="quickAskTutor('Explain ${area.replace(/'/g, "\\'")} step by step with examples')" class="px-3 py-1 rounded bg-indigo-600/30 text-indigo-300 text-xs font-semibold hover:bg-indigo-600/50">
          Ask AI Tutor
        </button>
        <button onclick="quickGenerateQuiz('${area.replace(/'/g, "\\'")}')" class="px-3 py-1 rounded bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700">
          Remedial Quiz
        </button>
      </div>
    </div>
  `).join('');

  lucide.createIcons();
}

function renderRadarChart() {
  const ctx = document.getElementById('masteryRadarChart')?.getContext('2d');
  if (!ctx) return;

  if (masteryChartInstance) {
    masteryChartInstance.destroy();
  }

  // Calculate scores per topic or default to balanced layout
  const topics = ['Python & AI', 'Data Structures', 'Calculus & Math', 'Web Dev', 'Logic & Algorithms', 'System Design'];
  const scores = topics.map(t => {
    const attempts = STATE.quizHistory.filter(q => q.topic && q.topic.toLowerCase().includes(t.toLowerCase().split(' ')[0]));
    if (attempts.length > 0) {
      const avg = attempts.reduce((sum, a) => sum + a.accuracy, 0) / attempts.length;
      return Math.round(avg);
    }
    return 70; // baseline neutral
  });

  masteryChartInstance = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: topics,
      datasets: [{
        label: 'Subject Mastery %',
        data: scores,
        backgroundColor: 'rgba(99, 102, 241, 0.25)',
        borderColor: '#6366f1',
        pointBackgroundColor: '#818cf8',
        pointBorderColor: '#fff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          angleLines: { color: 'rgba(255, 255, 255, 0.1)' },
          grid: { color: 'rgba(255, 255, 255, 0.1)' },
          pointLabels: { color: '#94a3b8', font: { size: 10, family: 'Plus Jakarta Sans' } },
          ticks: { backdropColor: 'transparent', color: '#64748b', stepSize: 20 },
          min: 0,
          max: 100
        }
      },
      plugins: { legend: { display: false } }
    }
  });
}

function renderScoreTrendChart() {
  const ctx = document.getElementById('scoreTrendChart')?.getContext('2d');
  if (!ctx) return;

  if (scoreTrendChartInstance) {
    scoreTrendChartInstance.destroy();
  }

  let labels = ['Attempt 1', 'Attempt 2', 'Attempt 3', 'Attempt 4', 'Attempt 5'];
  let dataPoints = [70, 75, 80, 85, 90];

  if (STATE.quizHistory.length > 0) {
    labels = STATE.quizHistory.slice(-10).map((q, idx) => `Quiz #${idx+1} (${q.topic || 'Gen'})`);
    dataPoints = STATE.quizHistory.slice(-10).map(q => q.accuracy);
  }

  scoreTrendChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Quiz Score %',
          data: dataPoints,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.15)',
          fill: true,
          tension: 0.3
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } },
        y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' }, min: 0, max: 100 }
      },
      plugins: {
        legend: { labels: { color: '#cbd5e1', font: { size: 11 } } }
      }
    }
  });
}

async function fetchAIRecommendations() {
  const container = document.getElementById('aiRecsContainer');
  if (!container) return;

  container.innerHTML = `
    <div class="py-4 flex items-center justify-center text-indigo-400 gap-2">
      <i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i>
      <span class="text-xs">Generating fresh recommendations...</span>
    </div>
  `;
  lucide.createIcons();

  try {
    const res = await fetch('/api/groq/recommendations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        interests: STATE.userGoal ? [STATE.userGoal] : ['Computer Science'],
        weakAreas: STATE.weakAreas,
        completedCourses: STATE.completedCourses,
        apiKey: STATE.apiKey
      })
    });

    const data = await res.json();
    if (data.success && data.recommendations) {
      container.innerHTML = data.recommendations.map(r => `
        <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition">
          <div class="flex items-center justify-between text-xs mb-1">
            <span class="font-bold text-indigo-400">${r.matchScore || '95% Match'}</span>
            <span class="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 font-medium">${r.tag || 'Recommended'}</span>
          </div>
          <h4 class="text-xs font-bold text-white">${r.title}</h4>
          <p class="text-[11px] text-slate-400 mt-1">${r.reason}</p>
        </div>
      `).join('');
      lucide.createIcons();
    }
  } catch (err) {
    console.error('Error fetching recommendations:', err);
  }
}
