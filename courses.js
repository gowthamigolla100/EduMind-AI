// Departments & Parallel Course Catalog Logic
let ALL_COURSES = [];

async function loadCourses() {
  try {
    const res = await fetch('/api/courses');
    const data = await res.json();
    if (data.success) {
      ALL_COURSES = data.courses;
      renderCourseCards(ALL_COURSES);
    }
  } catch (e) {
    console.error('Error fetching courses:', e);
  }
}

function renderCourseCards(courses) {
  const container = document.getElementById('courseCardsGrid');
  if (!container) return;

  if (courses.length === 0) {
    container.innerHTML = `<p class="col-span-full text-xs text-slate-500 text-center py-8">No courses found in this department.</p>`;
    return;
  }

  container.innerHTML = courses.map(c => `
    <div class="glass-panel glass-panel-hover flex flex-col overflow-hidden border border-slate-800">
      <div class="relative h-44 overflow-hidden">
        <img src="${c.image}" alt="${c.title}" class="w-full h-full object-cover transition-transform duration-500 hover:scale-105">
        <div class="absolute top-3 left-3">
          <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-900/80 backdrop-blur text-indigo-300 border border-indigo-500/30">
            ${c.category}
          </span>
        </div>
        <div class="absolute top-3 right-3">
          <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
            <i data-lucide="star" class="w-3 h-3 fill-amber-400"></i> ${c.rating}
          </span>
        </div>
      </div>

      <div class="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div class="space-y-2">
          <h4 class="text-base font-bold text-white leading-snug">${c.title}</h4>
          <p class="text-xs text-slate-400 line-clamp-2">${c.description}</p>
        </div>

        <div class="space-y-3 pt-3 border-t border-slate-800">
          <div class="flex items-center justify-between text-xs text-slate-400">
            <span class="flex items-center gap-1"><i data-lucide="clock" class="w-3.5 h-3.5 text-slate-500"></i> ${c.duration}</span>
            <span class="flex items-center gap-1"><i data-lucide="layers" class="w-3.5 h-3.5 text-slate-500"></i> ${c.totalLessons} Lessons</span>
          </div>

          <div class="flex items-center justify-between gap-3">
            <button onclick="openCourseViewer('${c.id}')" class="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow transition">
              Explore Course
            </button>
            <button onclick="claimCertificateForCourse('${c.title.replace(/'/g, "\\'")}')" class="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300" title="Claim Parallel Certificate">
              <i data-lucide="award" class="w-4 h-4"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  `).join('');

  lucide.createIcons();
}

function filterCoursesByDept(deptId) {
  document.querySelectorAll('.dept-filter-btn').forEach(btn => {
    btn.classList.remove('bg-indigo-600', 'text-white');
    btn.classList.add('bg-slate-800', 'text-slate-300');
  });
  if (event && event.target) {
    event.target.classList.remove('bg-slate-800', 'text-slate-300');
    event.target.classList.add('bg-indigo-600', 'text-white');
  }

  if (deptId === 'All') {
    renderCourseCards(ALL_COURSES);
  } else {
    const filtered = ALL_COURSES.filter(c => c.departmentId === deptId || c.category.toLowerCase().includes(deptId));
    renderCourseCards(filtered);
  }
}

// Add Custom Course Modal Controls
function openAddCourseModal() {
  const modal = document.getElementById('addCourseModal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeAddCourseModal() {
  const modal = document.getElementById('addCourseModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

async function submitNewCourse() {
  const title = document.getElementById('newCourseTitle')?.value.trim();
  const deptId = document.getElementById('newCourseDepartment')?.value || 'cse-ai';
  const level = document.getElementById('newCourseLevel')?.value || 'Beginner';
  const description = document.getElementById('newCourseDescription')?.value.trim();

  if (!title) {
    showToast('Please enter a course title!', 'info');
    return;
  }

  const payload = {
    title: title,
    category: deptId === 'cse-ai' ? 'Computer Science & AI' : 'Information Technology',
    departmentId: deptId,
    level: level,
    description: description || 'User-created custom course.',
    duration: '4 Hours',
    lessons: [
      {
        title: 'Lesson 1: Core Fundamentals',
        duration: '20 mins',
        content: 'Welcome to this lesson!'
      }
    ]
  };

  try {
    const res = await fetch('/api/courses/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (data.success && data.course) {
      ALL_COURSES.push(data.course);
      renderCourseCards(ALL_COURSES);
      closeAddCourseModal();
      showToast(`Course '${title}' added!`, 'success');
      triggerConfetti();
    }
  } catch (err) {
    showToast('Failed to save course.', 'info');
  }
}

function openCourseViewer(courseId) {
  const course = ALL_COURSES.find(c => c.id === courseId) || ALL_COURSES[0];
  if (!course) return;

  document.getElementById('modalCourseTitle').textContent = course.title;
  document.getElementById('modalCourseCategory').textContent = `${course.category} • ${course.level} Level`;

  const body = document.getElementById('modalCourseBody');
  body.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-2 space-y-4">
        <div class="aspect-video w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-800 relative">
          <iframe class="w-full h-full" src="${course.modules[0]?.lessons[0]?.videoUrl || 'https://www.youtube.com/embed/rfscVS0vtbw'}" title="Lesson Video" frameborder="0" allowfullscreen></iframe>
        </div>

        <div class="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
          <h4 id="activeLessonTitle" class="text-base font-bold text-white">${course.modules[0]?.lessons[0]?.title || 'Lesson Overview'}</h4>
          <p id="activeLessonContent" class="text-xs text-slate-300 leading-relaxed">
            ${course.modules[0]?.lessons[0]?.content || 'Lesson description and notes.'}
          </p>

          <div class="pt-3 border-t border-slate-800 flex items-center justify-between">
            <button onclick="markLessonComplete('${course.id}')" class="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow flex items-center gap-1.5">
              <i data-lucide="check-circle" class="w-4 h-4"></i> Mark Completed
            </button>
            <button onclick="claimCertificateForCourse('${course.title.replace(/'/g, "\\'")}')" class="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow flex items-center gap-1.5">
              <i data-lucide="award" class="w-4 h-4"></i> Claim Certificate
            </button>
          </div>
        </div>
      </div>

      <div class="space-y-3">
        <h4 class="text-sm font-bold text-white uppercase tracking-wider">Course Modules</h4>
        <div class="space-y-3">
          ${course.modules.map((mod) => `
            <div class="rounded-xl bg-slate-900/80 border border-slate-800 overflow-hidden">
              <div class="p-3 bg-slate-800/50 font-bold text-xs text-indigo-300 border-b border-slate-800/80 flex items-center justify-between">
                <span>${mod.title}</span>
              </div>
              <div class="p-2 space-y-1">
                ${mod.lessons.map(les => `
                  <button onclick="selectLesson('${les.title.replace(/'/g, "\\'")}', '${les.content.replace(/'/g, "\\'")}')" class="w-full text-left p-2 rounded-lg hover:bg-slate-800/80 text-xs text-slate-300 flex items-center justify-between transition">
                    <span class="truncate flex items-center gap-2">
                      <i data-lucide="play" class="w-3 h-3 text-indigo-400 shrink-0"></i>
                      ${les.title}
                    </span>
                    <span class="text-[10px] text-slate-500">${les.duration}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  document.getElementById('courseModal').classList.remove('hidden');
  document.getElementById('courseModal').classList.add('flex');
  lucide.createIcons();
}

function claimCertificateForCourse(courseTitle) {
  const existing = STATE.earnedCertificates.find(c => c.title === courseTitle);
  if (!existing) {
    const cert = {
      title: courseTitle,
      id: `EDU-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      date: 'Sept 2026'
    };
    STATE.earnedCertificates.push(cert);
    localStorage.setItem('EDUMIND_CERTIFICATES', JSON.stringify(STATE.earnedCertificates));
    updateUIProfile();
  }

  const certId = existing ? existing.id : STATE.earnedCertificates[STATE.earnedCertificates.length - 1].id;
  viewCertificateModal(courseTitle, certId);
}

function selectLesson(title, content) {
  const tEl = document.getElementById('activeLessonTitle');
  const cEl = document.getElementById('activeLessonContent');
  if (tEl) tEl.textContent = title;
  if (cEl) cEl.textContent = content;
}

function markLessonComplete() {
  showToast('Lesson completed!', 'success');
  triggerConfetti();
}

function closeCourseModal() {
  const modal = document.getElementById('courseModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

document.addEventListener('DOMContentLoaded', loadCourses);
