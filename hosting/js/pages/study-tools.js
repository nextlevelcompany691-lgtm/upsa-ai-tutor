// =====================================================
// STUDY TOOLS PAGE — Flashcards & Summaries
// =====================================================
let FLASHCARDS = [
  { front: "What is Opportunity Cost?", back: "The value of the next best alternative forgone when making a decision." },
  { front: "Define the Law of Demand", back: "As price increases, quantity demanded decreases, ceteris paribus (all else equal)." }
];

let currentFlashcard = 0;
let flashcardFlipped = false;
let activeStudyTab = 'flashcards';
let studyDocId = null;
let isGenerating = false;

function renderStudyTools() {
  return `
    <div class="page-title">📚 Study Tools</div>

    <div class="study-tabs">
      <button class="study-tab ${activeStudyTab === 'flashcards' ? 'active' : ''}" onclick="switchStudyTab('flashcards')">🃏 Flashcards</button>
      <button class="study-tab ${activeStudyTab === 'summary' ? 'active' : ''}" onclick="switchStudyTab('summary')">📋 AI Summary</button>
      <button class="study-tab ${activeStudyTab === 'weak' ? 'active' : ''}" onclick="switchStudyTab('weak')">🎯 Weak Topics</button>
    </div>

    <div id="study-tab-content">
      ${renderStudyTabContent()}
    </div>
  `;
}

function switchStudyTab(tab) {
  activeStudyTab = tab;
  const el = document.getElementById('study-tab-content');
  if (el) el.innerHTML = renderStudyTabContent();
  document.querySelectorAll('.study-tab').forEach((t, i) => {
    const tabs = ['flashcards', 'summary', 'weak'];
    const tabBtn = t;
    if (tabBtn && tabs[i]) {
        tabBtn.classList.toggle('active', tabs[i] === tab);
    }
  });
}

function renderStudyTabContent() {
  if (activeStudyTab === 'flashcards') return renderFlashcards();
  if (activeStudyTab === 'summary') return renderSummary();
  if (activeStudyTab === 'weak') return renderWeakTopics();
}

// --- FLASHCARDS ---
function renderFlashcards() {
  const hasCards = FLASHCARDS.length > 0;
  const card = hasCards ? FLASHCARDS[currentFlashcard] : null;

  return `
    <div style="max-width:680px;margin:0 auto">
      <div class="card" style="margin-bottom:20px; border:2px dashed var(--border); background:var(--surface-1)">
        <div class="card-body" style="text-align:center">
          <div style="font-size:32px;margin-bottom:10px">📤</div>
          <h4 style="margin-bottom:8px">Generate Flashcards from Slides</h4>
          <p style="font-size:13px;color:var(--text-muted);margin-bottom:16px">Upload your course booklet or PowerPoint slides (up to 400 pages)</p>
          
          <div style="display:flex;justify-content:center;gap:10px;margin-bottom:16px;flex-wrap:wrap">
            <select id="flashcard-count" class="form-input" style="max-width:180px">
              <option value="10">10 Flashcards</option>
              <option value="25">25 Flashcards</option>
              <option value="50" selected>50 Flashcards</option>
              <option value="70">70 Flashcards</option>
            </select>
            <input type="file" id="study-file-input" style="display:none" onchange="handleStudyUpload('flashcards')">
            <button class="btn-primary" onclick="document.getElementById('study-file-input').click()" ${isGenerating ? 'disabled' : ''}>
              ${isGenerating ? '⌛ Generating...' : '✨ Upload & Generate'}
            </button>
          </div>
        </div>
      </div>

      ${hasCards ? `
        <div class="flashcard-wrap">
          <div class="flashcard ${flashcardFlipped ? 'flipped' : ''}" onclick="flipCard()">
            <div class="flashcard-face flashcard-front">
              <div>
                <div style="font-size:12px;color:var(--primary);font-weight:700;margin-bottom:10px">QUESTION</div>
                <h3>${card.front}</h3>
                <div class="flashcard-hint">Tap to reveal answer</div>
              </div>
            </div>
            <div class="flashcard-face flashcard-back">
              <div>
                <div style="font-size:12px;color:#059669;font-weight:700;margin-bottom:10px">CORRECT ANSWER</div>
                <h3 style="font-size:18px">${card.back}</h3>
                <div class="flashcard-hint" style="color:#059669">Great! Next one?</div>
              </div>
            </div>
          </div>
        </div>

        <div class="flashcard-nav">
          <button class="btn-secondary" onclick="prevCard()">← Prev</button>
          <span class="card-counter">${currentFlashcard + 1} / ${FLASHCARDS.length}</span>
          <button class="btn-secondary" onclick="nextCard()">Next →</button>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-top:16px">
          <button onclick="markCard('easy')" style="padding:10px;border-radius:10px;border:1.5px solid #10b981;background:#d1fae5;color:#065f46;font-weight:700;cursor:pointer">😊 Easy</button>
          <button onclick="markCard('medium')" style="padding:10px;border-radius:10px;border:1.5px solid #f59e0b;background:#fef3c7;color:#92400e;font-weight:700;cursor:pointer">🤔 Medium</button>
          <button onclick="markCard('hard')" style="padding:10px;border-radius:10px;border:1.5px solid #ef4444;background:#fee2e2;color:#991b1b;font-weight:700;cursor:pointer">😅 Hard</button>
        </div>
      ` : `
        <div style="text-align:center;padding:40px;color:var(--text-muted)">
          Upload slides above to start your review session.
        </div>
      `}
    </div>
  `;
}

// --- SUMMARIES ---
let activeSummary = "";
function renderSummary() {
  return `
    <div style="max-width:800px;margin:0 auto">
      <div class="card" style="margin-bottom:20px; border:2px dashed var(--border); background:var(--surface-1)">
        <div class="card-body" style="text-align:center">
          <div style="font-size:32px;margin-bottom:10px">📋</div>
          <h4 style="margin-bottom:8px">Master Summarizer (Up to 400 Pages)</h4>
          <p style="font-size:13px;color:var(--text-muted);margin-bottom:16px">The AI will analyze your booklet and focus on Likely Exam Questions</p>
          <input type="file" id="summary-file-input" style="display:none" onchange="handleStudyUpload('summary')">
          <button class="btn-primary" onclick="document.getElementById('summary-file-input').click()" ${isGenerating ? 'disabled' : ''}>
            ${isGenerating ? '⌛ Processing Booklet...' : '📖 Upload Booklet'}
          </button>
        </div>
      </div>

      ${activeSummary ? `
        <div class="card">
          <div class="card-body">
            <h3 style="margin-bottom:16px;color:var(--primary)">📋 Systematic Exam Summary</h3>
            <div style="line-height:1.7; font-size:15px; background:var(--surface-2); padding:24px; border-radius:12px; border:1px solid var(--border)">
              ${(typeof parseMarkdownLocal === 'function') ? parseMarkdownLocal(activeSummary) : activeSummary.replace(/\n/g, '<br>')}
            </div>
            <div style="margin-top:20px;display:flex;gap:10px">
                <button class="btn-primary" onclick="window.print()">📥 Download PDF</button>
                <button class="btn-secondary" onclick="navigate('ai-tutor')">🤖 Tutor deep-dive</button>
            </div>
          </div>
        </div>
      ` : `
        <div style="text-align:center;padding:40px;color:var(--text-muted)">
          Upload your course booklet to generate a systematic summary.
        </div>
      `}
    </div>
  `;
}

// --- WEAK TOPICS ---
function renderWeakTopics() {
  return `
    <div style="max-width:800px;margin:0 auto">
        <div class="card" style="margin-bottom:24px; border:2px dashed var(--border); background:var(--surface-1)">
            <div class="card-body" style="text-align:center">
                <div style="font-size:32px;margin-bottom:10px">🎯</div>
                <h4 style="margin-bottom:8px">Explain My Weak Topics</h4>
                <p style="font-size:13px;color:var(--text-muted);margin-bottom:16px">Upload slides of a topic you find difficult for a breakdown</p>
                <input type="file" id="weak-file-input" style="display:none" onchange="handleStudyUpload('weak')">
                <button class="btn-primary" onclick="document.getElementById('weak-file-input').click()" ${isGenerating ? 'disabled' : ''}>
                    ${isGenerating ? '⌛ Analyzing...' : '🤖 Explain from Slides'}
                </button>
            </div>
        </div>

        <div style="display:grid;gap:14px">
            ${APP_DATA.weakTopics.map(wt => `
            <div class="card">
                <div class="card-body">
                <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:10px">
                    <div>
                    <div style="font-size:15px;font-weight:700">${wt.topic}</div>
                    <div style="font-size:12px;color:var(--text-muted)">${wt.subject} • ${wt.attempts} attempts</div>
                    </div>
                    <div style="font-size:22px;font-weight:800;color:${wt.score < 60 ? 'var(--danger)' : 'var(--accent-3)'}">${wt.score}%</div>
                </div>
                <div class="progress-bar" style="margin-bottom:10px">
                    <div class="progress-fill" style="width:${wt.score}%;background:${wt.score < 60 ? 'var(--danger)' : 'var(--accent-3)'}"></div>
                </div>
                <div style="display:flex;gap:8px">
                    <button class="btn-secondary" onclick="navigate('ai-tutor')" style="font-size:12px;padding:7px 12px">🤖 Get tutored</button>
                    <button class="btn-primary" onclick="showSampleExam()" style="font-size:12px;padding:7px 12px">📝 Practice now</button>
                </div>
                </div>
            </div>
            `).join('')}
        </div>
    </div>
  `;
}

// --- LOGIC ---

async function handleStudyUpload(type) {
  const inputId = type === 'flashcards' ? 'study-file-input' : (type === 'summary' ? 'summary-file-input' : 'weak-file-input');
  const inputEl = document.getElementById(inputId);
  if (!inputEl) return;
  const file = inputEl.files[0];
  if (!file) {
     console.log("No file selected.");
     return;
  }

  isGenerating = true;
  switchStudyTab(type);
  showToast('📤 Analysis started... (Estimated time: 5-8s)');

  try {
    const uploadData = await apiUploadDocument(file);
    if (!uploadData || !uploadData.success) {
       throw new Error('Server upload failed. Check file size (10MB limit).');
    }
    
    if (!uploadData.doc_id) {
        throw new Error('No document ID returned from server');
    }

    studyDocId = uploadData.doc_id;
    STATE.uploadedDocId = studyDocId;
    console.log(`File uploaded successfully. Doc ID: ${studyDocId}, Word Count: ${uploadData.word_count}`);
    
    // Phase 2: AI Generation
    showToast('🤖 AI Brain active! Analyzing course material...');

    if (type === 'flashcards') {
      showToast('🃏 Crafting academic flashcards in ~5s...');
      const count = document.getElementById('flashcard-count').value;
      const headers = { 'Content-Type': 'application/json' };
      const token = localStorage.getItem('auth_token');
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      try {
        const startTime = Date.now();
        const genRes = await fetch(`${API_BASE}/study/flashcards/generate`, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({ doc_id: studyDocId, num_cards: parseInt(count) })
        });
        
        if (!genRes.ok) {
            const errData = await genRes.json();
            throw new Error(errData.detail || `Server error: ${genRes.status}`);
        }
        
        const genData = await genRes.json();
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log(`Flashcard generation completed in ${elapsed}s`, genData);
        
        if (genData.success && genData.flashcards && genData.flashcards.length > 0) {
            FLASHCARDS = genData.flashcards;
            currentFlashcard = 0;
            showToast(`✅ Generated ${FLASHCARDS.length} flashcards in ${elapsed}s!`);
        } else {
            console.error('Invalid flashcard response:', genData);
            showToast(`❌ No flashcards generated. Please try again.`);
        }
      } catch (err) {
          console.error('Flashcard generation error:', err);
          showToast(`❌ Flashcard generation failed: ${err.message}`);
      }
    } else if (type === 'summary') {
      showToast('📖 Synthesizing your master summary... focusing on UPSA exam trends.');
      const headers = { 'Content-Type': 'application/json' };
      const token = localStorage.getItem('auth_token');
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      try {
        const genRes = await fetch(`${API_BASE}/study/summary/generate`, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({ doc_id: studyDocId })
        });
        
        if (!genRes.ok) {
            const errData = await genRes.json();
            throw new Error(errData.detail || `Server error: ${genRes.status}`);
        }
        
        const genData = await genRes.json();
        console.log('Summary Response:', genData);
        
        if (genData.success && genData.summary) {
            activeSummary = genData.summary;
            showToast('✅ Summary generation complete!');
        } else {
            console.error('Invalid summary response:', genData);
            showToast(`❌ Summary generation failed. Please try again.`);
        }
      } catch (err) {
          console.error('Summary generation error:', err);
          showToast(`❌ Summary generation failed: ${err.message}`);
      }
    } else if (type === 'weak') {
        // Navigate to AI Tutor and auto-trigger an explanation from the slides
        showToast('🎯 Slides uploaded! Williams will now explain your topic...');
        isGenerating = false;
        
        // Make sure uploaded doc is set globally so Williams has context
        STATE.uploadedDocId = studyDocId;
        STATE.currentModel = 'gpt4'; // Switch to Williams automatically
        
        // Navigate first, then auto-send message after UI renders
        setTimeout(() => {
            navigate('ai-tutor');
            // Give the chat UI time to fully render before auto-sending
            setTimeout(() => {
                const autoMsg = "Please explain all the key topics and concepts from my uploaded slides in detail. Use clear headings, bullet points, and practical Ghanaian examples so I can prepare well for my exam.";
                sendQuickMsg(autoMsg);
            }, 900);
        }, 1200);
    }

  } catch (err) {
    console.error("Study Upload Error:", err);
    showToast('❌ Error: ' + err.message);
  } finally {
    isGenerating = false;
    // Reset file inputs so onchange triggers again for same file
    if (inputEl) inputEl.value = '';
    renderPage('study-tools'); // Refresh entire view for state change
  }
}

function flipCard() {
  flashcardFlipped = !flashcardFlipped;
  const el = document.querySelector('.flashcard');
  if (el) el.classList.toggle('flipped', flashcardFlipped);
}
function nextCard() {
  if (FLASHCARDS.length === 0) return;
  currentFlashcard = (currentFlashcard + 1) % FLASHCARDS.length;
  flashcardFlipped = false;
  switchStudyTab('flashcards');
}
function prevCard() {
  if (FLASHCARDS.length === 0) return;
  currentFlashcard = (currentFlashcard - 1 + FLASHCARDS.length) % FLASHCARDS.length;
  flashcardFlipped = false;
  switchStudyTab('flashcards');
}
function markCard(level) {
  showToast(`Marked as ${level}`);
  nextCard();
}
