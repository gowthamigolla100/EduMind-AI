// 24/7 AI Doubt Solver Chat Logic (Supports Complex Data)
let CHAT_HISTORY = [];

async function handleTutorSubmit(e) {
  if (e) e.preventDefault();

  const input = document.getElementById('tutorInput');
  const message = input.value.trim();
  if (!message) return;

  const topic = document.getElementById('tutorTopicSelect')?.value || 'General Learning';

  appendChatMessage('user', message);
  input.value = '';

  CHAT_HISTORY.push({ role: 'user', content: message });
  const typingId = appendTypingIndicator();

  try {
    const response = await fetch('/api/groq/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: message,
        topic: topic,
        history: CHAT_HISTORY,
        apiKey: STATE.apiKey
      })
    });

    const data = await response.json();
    removeTypingIndicator(typingId);

    if (data.success && data.reply) {
      const replyText = data.reply;
      CHAT_HISTORY.push({ role: 'assistant', content: replyText });
      appendChatMessage('ai', replyText);
    } else {
      appendChatMessage('ai', `⚠️ Unable to reach Groq AI. Details: ${data.error || 'Unknown error'}`);
    }
  } catch (err) {
    removeTypingIndicator(typingId);
    appendChatMessage('ai', `⚠️ Network error connecting to AI service.`);
  }
}

function appendChatMessage(sender, content) {
  const container = document.getElementById('tutorMessages');
  if (!container) return;

  const msgDiv = document.createElement('div');
  msgDiv.className = `flex items-start gap-3 ${sender === 'user' ? 'justify-end' : ''}`;

  if (sender === 'ai') {
    let formattedContent = content;
    if (typeof marked !== 'undefined') {
      formattedContent = marked.parse(content);
    }

    msgDiv.innerHTML = `
      <div class="w-8 h-8 rounded-lg bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shrink-0 mt-1">
        <i data-lucide="bot" class="w-4 h-4"></i>
      </div>
      <div class="chat-bubble-ai p-4 max-w-2xl text-xs md:text-sm text-slate-200 space-y-3 shadow-lg">
        <div class="prose prose-invert max-w-none space-y-2 text-xs md:text-sm leading-relaxed overflow-x-auto">
          ${formattedContent}
        </div>
        <div class="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span class="flex items-center gap-1"><i data-lucide="zap" class="w-3 h-3 text-indigo-400"></i> Complex Data Engine</span>
          <button onclick="navigator.clipboard.writeText(\`${content.replace(/`/g, '\\`').replace(/"/g, '&quot;')}\`); showToast('Copied to clipboard!', 'success');" class="hover:text-white flex items-center gap-1">
            <i data-lucide="copy" class="w-3 h-3"></i> Copy
          </button>
        </div>
      </div>
    `;
  } else {
    msgDiv.innerHTML = `
      <div class="chat-bubble-user p-4 max-w-xl text-xs md:text-sm text-white font-medium shadow-lg">
        ${escapeHtml(content)}
      </div>
      <div class="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center font-bold text-white shrink-0 mt-1 text-xs">
        US
      </div>
    `;
  }

  container.appendChild(msgDiv);
  container.scrollTop = container.scrollHeight;
  lucide.createIcons();

  renderMathInContainer(msgDiv);
}

function appendTypingIndicator() {
  const container = document.getElementById('tutorMessages');
  if (!container) return null;

  const id = 'typing-' + Date.now();
  const div = document.createElement('div');
  div.id = id;
  div.className = 'flex items-start gap-3';
  div.innerHTML = `
    <div class="w-8 h-8 rounded-lg bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shrink-0 mt-1">
      <i data-lucide="bot" class="w-4 h-4"></i>
    </div>
    <div class="chat-bubble-ai px-4 py-3 text-xs text-slate-400 flex items-center gap-2">
      <span class="w-2 h-2 rounded-full bg-indigo-400 animate-ping"></span>
      <span>EduMind AI processing complex data query...</span>
    </div>
  `;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
  return id;
}

function removeTypingIndicator(id) {
  if (!id) return;
  const el = document.getElementById(id);
  if (el) el.remove();
}

function quickAskTutor(text) {
  switchTab('tutor');
  const input = document.getElementById('tutorInput');
  if (input) {
    input.value = text;
    handleTutorSubmit();
  }
}

function clearTutorChat() {
  CHAT_HISTORY = [];
  const container = document.getElementById('tutorMessages');
  if (container) {
    container.innerHTML = `
      <div class="flex items-start gap-3">
        <div class="w-8 h-8 rounded-lg bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shrink-0 mt-1">
          <i data-lucide="bot" class="w-4 h-4"></i>
        </div>
        <div class="chat-bubble-ai p-4 max-w-2xl text-xs md:text-sm text-slate-200 space-y-2">
          <p>Chat history cleared. Ready for your complex data or doubt query!</p>
        </div>
      </div>
    `;
  }
  lucide.createIcons();
}

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function renderMathInContainer(container) {
  if (typeof katex === 'undefined') return;
  const elements = container.querySelectorAll('.prose p, .prose li');
  elements.forEach(el => {
    if (el.innerHTML.includes('$')) {
      try {
        el.innerHTML = el.innerHTML.replace(/\$([^$]+)\$/g, (match, math) => {
          return katex.renderToString(math, { throwOnError: false });
        });
      } catch (e) {
        console.warn('KaTeX error:', e);
      }
    }
  });
}
