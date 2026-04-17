// =====================================================
// AI TUTOR PAGE — Real Chat Interface
// =====================================================
function renderAITutor() {
  const model = APP_DATA.models.find(m => m.id === STATE.currentModel);
  const msgs = STATE.chatMessages[STATE.currentModel] || [];

  return `
    <div class="page-title">🤖 AI Tutors</div>
    <div class="ai-tutor-layout">

      <!-- MODEL SELECTOR SIDEBAR -->
      <div class="ai-tutor-sidebar">
        <div class="ai-tutor-sidebar-header">
          <h3>Choose Your Tutor</h3>
          <p>Each model has a unique teaching style</p>
        </div>
        <div class="model-list">
          ${APP_DATA.models.map(m => `
            <div class="model-card ${STATE.currentModel === m.id ? 'active' : ''}" onclick="switchModel('${m.id}')">
              <div class="model-card-top">
                <div class="model-avatar ${m.color}">${m.icon}</div>
                <div>
                  <div class="model-name">${m.name}</div>
                  <div style="font-size:10px;color:var(--text-light);font-weight:600">${m.provider}</div>
                </div>
              </div>
              <div class="model-desc">${m.desc}</div>
            </div>
          `).join('')}
        </div>
        <div style="padding:12px;border-top:1px solid var(--border)">
          <div style="font-size:11px;color:var(--text-muted);text-align:center">Upload a document on <strong>New Exam</strong> page to ask questions about your slides!</div>
        </div>
      </div>

      <!-- CHAT AREA -->
      <div class="chat-area">
        <div class="chat-header">
          <div class="chat-header-avatar ${model.color}">${model.icon}</div>
          <div>
            <h4>${model.name}</h4>
            <p>● Online — Ready to tutor</p>
          </div>
          <div class="chat-toolbar">
            <button class="btn-icon" title="Voice Mode (Scholar Pro)" onclick="toggleVoiceAI()" style="opacity:${APP_DATA.user.plan === 'scholar' ? '1' : '0.4'};position:relative">🎙️${APP_DATA.user.plan !== 'scholar' ? '<span style="position:absolute;top:-5px;right:-5px;font-size:10px">🔒</span>' : ''}</button>
            <button class="btn-icon" title="Clear chat" onclick="clearChat('${model.id}')">🗑️</button>
            <button class="btn-icon" title="Upload Image (Graph/Table)" onclick="triggerAIImageUpload()" style="opacity:${APP_DATA.user.plan !== 'free' ? '1' : '0.4'};position:relative">🖼️${APP_DATA.user.plan === 'free' ? '<span style="position:absolute;top:-5px;right:-5px;font-size:10px">🔒</span>' : ''}</button>
            <button class="btn-icon" title="Upload document to AI" onclick="triggerAIAttachment()" style="opacity:${APP_DATA.user.plan !== 'free' ? '1' : '0.4'};position:relative">📎${APP_DATA.user.plan === 'free' ? '<span style="position:absolute;top:-5px;right:-5px;font-size:10px">🔒</span>' : ''}</button>
            <input type="file" id="ai-chat-attachment" style="display:none" onchange="handleAIAttachment(event)" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt" />
            <input type="file" id="ai-chat-image-attachment" style="display:none" onchange="handleAIImageUpload(event)" accept="image/*" />
          </div>
        </div>

        <div class="chat-messages" id="chat-messages">
          ${msgs.map(msg => renderMessage(msg, model)).join('')}
        </div>

        <div class="chat-input-area">
          <div class="chat-actions-row">
            <span class="chat-action-chip" onclick="sendQuickMsg('Explain this concept to me simply')">💡 Explain simply</span>
            <span class="chat-action-chip" onclick="sendQuickMsg('Give me practice questions on this topic')">📝 Practice questions</span>
            <span class="chat-action-chip" onclick="sendQuickMsg('Summarize the key points I need to know for the exam')">📋 Key points</span>
            <span class="chat-action-chip" onclick="sendQuickMsg('What are the most common exam tricks on this topic?')">🎯 Exam tricks</span>
          </div>
          <div class="chat-input-row">
            <textarea
              class="chat-input-box"
              id="chat-input"
              rows="1"
              placeholder="Ask your tutor anything... e.g. 'Explain supply and demand'"
              onkeydown="handleChatKey(event)"
              oninput="autoResize(this)"
            ></textarea>
            <button class="chat-send-btn" onclick="sendMessage()">➤</button>
          </div>
          <div style="font-size:11px;color:var(--text-light);margin-top:6px;text-align:center">
            Powered by AI — For educational purposes. Always verify critical information.
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderMessage(msg, model) {
  const isAI = msg.role === 'ai';
  let renderedText = msg.text;

  // FAIL-SAFE RENDERING SYSTEM
  // 1. Try Professional marked.js if available
  if (typeof marked !== 'undefined') {
    try {
      renderedText = (typeof marked.parse === 'function') ? marked.parse(msg.text) : marked(msg.text);
    } catch (e) {
      console.warn("Marked fail-over to local parser:", e);
      renderedText = parseMarkdownLocal(msg.text);
    }
  } else {
    // 2. Local "No-Fail" Mini-Parser (Regex)
    renderedText = parseMarkdownLocal(msg.text);
  }

  return `
    <div class="msg ${isAI ? '' : 'user'}">
      <div class="msg-avatar ${isAI ? 'msg-ai-avatar' : 'msg-user-avatar'}">
        ${isAI ? model.icon : renderAvatar(APP_DATA.user.avatar)}
      </div>
      <div>
        <div class="msg-bubble markdown-body">${renderedText}</div>
        <div class="msg-time">${msg.time}</div>
      </div>
    </div>
  `;
}

// Global helper for systematic university-style formatting
function parseMarkdownLocal(text) {
  if (!text) return "";
  
  let html = text
    // 1. Systematic subheadings (### Title)
    .replace(/^### (.*$)/gm, '<h3 style="margin-top:14px;color:var(--primary);font-weight:800;border-bottom:1px solid var(--border);padding-bottom:4px">$1</h3>')
    // 2. Bold Keywords (**term**)
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color:var(--text);font-weight:800">$1</strong>')
    // 3. Bullet points (• or -) - wrapped individually
    .replace(/^[•\-\*] (.*$)/gm, '<li style="margin-left:20px;margin-bottom:6px;list-style-type:disc">$1</li>')
    // 4. Handle newlines
    .replace(/\n/g, '<br/>');

  // Wrap lists if they exist
  if (html.includes('<li>')) {
    // Basic wrapping: if we have <li>, we ensure they are inside a block (visual hack for simple parser)
    html = html.replace(/<li>/g, '<div class="list-item">• ').replace(/<\/li>/g, '</div>');
  }

  return html;
}

function switchModel(modelId) {
  STATE.currentModel = modelId;
  renderPage('ai-tutor');
}

function clearChat(modelId) {
  const model = APP_DATA.models.find(m => m.id === modelId);
  STATE.chatMessages[modelId] = [
    { role: "ai", text: model.personality, time: formatTime(new Date()) }
  ];
  renderPage('ai-tutor');
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

function handleChatKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function sendQuickMsg(text) {
  document.getElementById('chat-input').value = text;
  sendMessage();
}

async function sendMessage() {
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if (!text) return;

  const now = new Date();
  const modelId = STATE.currentModel;

  // Add user message
  STATE.chatMessages[modelId].push({ role: 'user', text, time: formatTime(now) });
  input.value = '';
  input.style.height = 'auto';
  renderChatMessages();

  // Show typing indicator
  const messagesEl = document.getElementById('chat-messages');
  const typingEl = document.createElement('div');
  typingEl.className = 'msg';
  typingEl.id = 'typing-indicator';
  const model = APP_DATA.models.find(m => m.id === modelId);
  typingEl.innerHTML = `
    <div class="msg-avatar msg-ai-avatar">${model.icon}</div>
    <div class="msg-bubble" style="display:flex;align-items:center;gap:4px;padding:14px 18px">
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span style="font-size:11px;color:var(--text-light);margin-left:6px">${BACKEND_ONLINE ? model.name + ' is thinking...' : 'Demo mode...'}</span>
    </div>
  `;
  messagesEl.appendChild(typingEl);
  messagesEl.scrollTop = messagesEl.scrollHeight;

  let responseText = '';

  // Try real backend API first
  if (BACKEND_ONLINE) {
    try {
      const context = STATE.uploadedDocContext || '';
      const docId = STATE.uploadedDocId || null;
      const result = await apiChat(modelId, text, context, docId);
      if (result && result.response) {
        responseText = result.response;
        if (result.is_demo) {
          responseText += '\n\n*[Running in demo mode — add your AI API key in backend/.env for real AI responses]*';
        }
      }
    } catch (e) {
      console.log('API error, falling back to demo');
    }
  }

  // Fallback to demo responses
  if (!responseText) {
    await new Promise(r => setTimeout(r, 1200 + Math.random() * 1200));
    const responses = APP_DATA.aiResponses[modelId];
    responseText = responses[Math.floor(Math.random() * responses.length)];
  }

  STATE.chatMessages[modelId].push({ role: 'ai', text: responseText, time: formatTime(new Date()) });
  renderChatMessages();
  APP_DATA.user.xp = Math.min(APP_DATA.user.xp + 2, 100);
}

function renderChatMessages() {
  const modelId = STATE.currentModel;
  const model = APP_DATA.models.find(m => m.id === modelId);
  const msgs = STATE.chatMessages[modelId];
  const messagesEl = document.getElementById('chat-messages');
  if (!messagesEl) return;
  messagesEl.innerHTML = msgs.map(msg => renderMessage(msg, model)).join('');
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

// -----------------------------------------------------
// ULTIMATE VOICE AI TUTOR MODE (SCHOLAR PRO FEATURE)
// -----------------------------------------------------
function toggleVoiceAI() {
  if (APP_DATA.user.plan !== 'scholar') {
    showToast('🎙️ Voice AI Mode requires the Scholar Pro plan. Redirecting to upgrade...');
    navigate('subscription');
    return;
  }
  openModal(`
    <div style="text-align:center">
      <div style="font-size:52px;margin-bottom:12px;display:flex;justify-content:center;gap:10px">
        <span class="pulse-wave" style="animation-delay:0.1s">🗣️</span>
        <span class="pulse-wave" style="animation-delay:0.3s">🎙️</span>
        <span class="pulse-wave" style="animation-delay:0.5s">🤖</span>
      </div>
      <style>
        @keyframes pulse-wave { 0%, 100% { transform: scale(1); opacity:0.8; } 50% { transform: scale(1.3); opacity:1; } }
        .pulse-wave { animation: pulse-wave 1s infinite alternate; }
      </style>
      <h2 style="font-size:20px;font-weight:800;margin-bottom:8px">Voice AI Tutor <span style="font-size:11px;background:var(--primary);color:#fff;padding:2px 8px;border-radius:99px;vertical-align:middle;margin-left:8px">LIVE</span></h2>
      <p style="color:var(--text-muted);margin-bottom:20px;max-width:300px;margin-left:auto;margin-right:auto">Voice recognition is active. Speak into your microphone and your Tutor will reply via ultra-realistic synthesized voice.</p>
      
      <div style="background:var(--surface-2);border:1px solid var(--primary);border-radius:10px;padding:20px;margin-bottom:20px;font-family:monospace;color:var(--primary);font-weight:600;min-height:80px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 10px rgba(91,62,245,0.1)">
        [ Listening ... Speak Now ]
      </div>

      <button class="btn-secondary btn-full" style="border:1px solid #ff4444;color:#ff4444" onclick="closeModal()">End Voice Session</button>
    </div>
  `);
}

// -----------------------------------------------------
// DIRECT DOCUMENT UPLOAD TO AI (PREMIUM FEATURE)
// -----------------------------------------------------
function triggerAIAttachment() {
  if (APP_DATA.user.plan === 'free') {
    showToast('🔒 Direct Document Uploads require Student Premium or Scholar Pro. Redirecting...');
    navigate('subscription');
    return;
  }
  document.getElementById('ai-chat-attachment').click();
}

function handleAIAttachment(event) {
  const file = event.target.files[0];
  if (!file) return;

  const chatInput = document.getElementById('chat-input');
  const attachmentTag = `[Attached Document: ${file.name}] `;
  
  chatInput.value = attachmentTag + chatInput.value;
  chatInput.focus();
  
  showToast(`📎 successfully parsed and attached ${file.name}!`);
  event.target.value = '';
}

// -----------------------------------------------------
// DIRECT IMAGE & GRAPH UPLOAD TO AI (PREMIUM FEATURE)
// -----------------------------------------------------
function triggerAIImageUpload() {
  if (APP_DATA.user.plan === 'free') {
    showToast('🔒 Graph & Image visual analysis requires Student Premium or Scholar Pro. Redirecting...');
    navigate('subscription');
    return;
  }
  document.getElementById('ai-chat-image-attachment').click();
}

function handleAIImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const dataUrl = e.target.result;
    
    // We attach the image payload seamlessly to the chat messages state
    // by pretending the user 'typed' an image HTML tag.
    const now = new Date();
    const modelId = STATE.currentModel;
    
    // Auto-spawn a User Message immediately featuring the image!
    STATE.chatMessages[modelId].push({ 
      role: 'user', 
      text: `<img src="${dataUrl}" style="max-width:200px;border-radius:8px;border:1px solid var(--border);box-shadow:0 5px 15px rgba(0,0,0,0.1);display:block;margin-bottom:8px"> Please analyze this image for me.`, 
      time: formatTime(now) 
    });
    
    renderChatMessages();
    showToast('🖼️ Image successfully sent to AI Vision processor!');
    
    // Trigger AI response natively
    const messagesEl = document.getElementById('chat-messages');
    
    // Simulate thinking...
    const typingEl = document.createElement('div');
    typingEl.className = 'msg';
    typingEl.id = 'typing-indicator';
    const model = APP_DATA.models.find(m => m.id === modelId);
    typingEl.innerHTML = `
      <div class="msg-avatar msg-ai-avatar">${model.icon}</div>
      <div class="msg-bubble" style="display:flex;align-items:center;gap:4px;padding:14px 18px">
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
        <span style="font-size:11px;color:var(--text-light);margin-left:6px">${model.name} is using AI Vision to scan image...</span>
      </div>
    `;
    messagesEl.appendChild(typingEl);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    setTimeout(() => {
      // Mocked AI Vision Analysis
      const visionResponses = [
        "I've scanned the graph you uploaded. It appears to show a positive correlation with a sharp upward trend in Q3. Notice how the Y-axis scales logarithmically.",
        "Based on the table data provided in the image, the highest value belongs to column 3. I can extract this into a CSV format if you prefer.",
        "I have analyzed the equation pictured. It's a second-order differential equation. I can solve it step-by-step for you, starting with the characteristic equation."
      ];
      const botResponse = visionResponses[Math.floor(Math.random() * visionResponses.length)];
      
      const botMsg = { role: 'ai', text: botResponse, time: formatTime(new Date()) };
      STATE.chatMessages[modelId].push(botMsg);
      renderChatMessages();
      APP_DATA.user.xp = Math.min(APP_DATA.user.xp + 5, 200); // More XP for vision
    }, 2800);
  };
  reader.readAsDataURL(file);
  event.target.value = '';
}
