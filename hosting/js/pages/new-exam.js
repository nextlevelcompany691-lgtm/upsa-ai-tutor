// =====================================================
// NEW EXAM PAGE — Document Upload + Exam Generation
// =====================================================
function renderNewExam() {
  if (STATE.examStarted) {
    return renderExamInterface();
  }

  return `
    <div class="page-title">💡 Smart Exam Engine</div>

    <div class="upload-zone" id="upload-zone"
      onclick="document.getElementById('file-input').click()"
      ondragover="event.preventDefault();this.classList.add('drag-over')"
      ondragleave="this.classList.remove('drag-over')"
      ondrop="handleDrop(event)">
      <input type="file" id="file-input" accept=".pdf,.ppt,.pptx,.doc,.docx,.txt" style="display:none" onchange="handleFileSelect(event)" />
      ${STATE.uploadedDoc ? `
        <div class="upload-icon">✅</div>
        <h3>${STATE.uploadedDoc.name}</h3>
        <p>${(STATE.uploadedDoc.size / 1024).toFixed(1)} KB — Ready to generate exam!</p>
        <button class="btn-secondary" onclick="event.stopPropagation();STATE.uploadedDoc=null;renderPage('new-exam')">Remove file</button>
      ` : `
        <div class="upload-icon">📤</div>
        <h3>Upload Your Study Material</h3>
        <p>Drag & drop, or click to select your slide <strong>(25mb)</strong>. Our AI will generate accurate exam questions from your content.</p>
        <div class="upload-types">
          <span class="upload-type-badge ut-pdf">PDF</span>
          <span class="upload-type-badge ut-ppt">PPT/PPTX</span>
          <span class="upload-type-badge ut-doc">DOC/DOCX</span>
          <span class="upload-type-badge">TXT</span>
        </div>
      `}
    </div>

    <div class="exam-config">
      <h3>⚙️ Exam Configuration</h3>
      <div class="config-grid">
        <div class="config-item">
          <label>EXAM TITLE</label>
          <input type="text" id="exam-title" placeholder="e.g. Introduction to Accounting" value="${STATE.uploadedDoc ? STATE.uploadedDoc.name.replace(/\.[^/.]+$/, '') : ''}" />
        </div>
        <div class="config-item">
          <label>SUBJECT FOLDER</label>
          <select id="exam-subject">
            <option value="">None (Uncategorized)</option>
            ${STATE.subjects.map(s => `<option value="${s.name}">${s.icon} ${s.name}</option>`).join('')}
          </select>
        </div>
        <div class="config-item">
          <label>NUMBER OF QUESTIONS</label>
          <select id="exam-questions">
            <option value="10">10 Questions</option>
            <option value="20" selected>20 Questions</option>
            <option value="30">30 Questions</option>
            <option value="50">50 Questions</option>
          </select>
        </div>
        <div class="config-item">
          <label>QUESTION TYPE</label>
          <select id="exam-type">
            <option value="mcq" selected>Multiple Choice (MCQ)</option>
            <option value="fill">Fill-in-the-Blanks</option>
            <option value="essay">Essay Questions</option>
            <option value="comprehension">Reading Comprehension (Passage + Qs)</option>
            <option value="mixed">Mixed Types</option>
          </select>
        </div>
        <div class="config-item">
          <label>DIFFICULTY LEVEL</label>
          <select id="exam-difficulty">
            <option value="easy">Easy — Build confidence</option>
            <option value="medium" selected>Medium — Exam-ready</option>
            <option value="hard">Hard — Challenge mode</option>
          </select>
        </div>
        <div class="config-item">
          <label>TIME LIMIT (MINUTES)</label>
          <select id="exam-time">
            <option value="15">15 Minutes</option>
            <option value="30" selected>30 Minutes</option>
            <option value="60">60 Minutes</option>
            <option value="0">No limit</option>
          </select>
        </div>
      </div>

      <div style="margin-top:20px;padding:16px;background:var(--surface-2);border-radius:10px;border:1px solid var(--border)">
        <div style="font-size:13px;font-weight:700;margin-bottom:6px">🎯 UPSA AI Accuracy Promise</div>
        <div style="font-size:12px;color:var(--text-muted);line-height:1.6">Our AI generates exam questions directly from YOUR uploaded slides, ensuring <strong>90%+ relevance</strong> to your actual course content. Questions are calibrated to the UPSA exam style and difficulty level.</div>
      </div>

      <div style="margin-top:16px;display:flex;gap:10px;justify-content:flex-end">
        <button class="btn-primary" onclick="generateExam()">
          🚀 Generate Exam from Document
        </button>
      </div>
    </div>
  `;
}

async function handleDrop(event) {
  event.preventDefault();
  document.getElementById('upload-zone').classList.remove('drag-over');
  const file = event.dataTransfer.files[0];
  if (file) await processFile(file);
}

async function handleFileSelect(event) {
  const file = event.target.files[0];
  if (file) await processFile(file);
}

async function processFile(file) {
  showToast(`📄 Uploading ${file.name}... please wait.`);
  
  try {
    const result = await apiUploadDocument(file);
    
    if (result && result.success) {
      STATE.uploadedDoc = file;
      STATE.uploadedDocId = result.doc_id;
      STATE.uploadedDocContext = result.preview;
      showToast(`✅ ${file.name} uploaded! (${result.word_count} words extracted)`);
    } else if (result === null) {
      // Backend offline — demo mode fallback
      STATE.uploadedDoc = file;
      STATE.uploadedDocId = null;
      showToast(`⚠️ Backend offline. Running in demo mode.`);
    } else {
      showToast(`❌ Upload failed: ${result?.detail || 'Unknown error'}`);
    }
  } catch(e) {
    console.error('processFile error:', e);
    showToast(`❌ Upload error: ${e.message}`);
  }
  renderPage('new-exam');
}

function showSampleExam() {
  STATE.examStarted = true;
  STATE.currentQuestion = 0;
  STATE.examType = document.getElementById('exam-type') ? document.getElementById('exam-type').value : 'mcq';
  STATE.examAnswers = new Array(APP_DATA.sampleQuestions.length).fill(-1);
  STATE.examTimeLeft = 30 * 60;
  renderPage('new-exam');
  startExamTimer();
}

async function generateExam() {
  const title = document.getElementById('exam-title').value || 'UPSA Practice Exam';
  const subject = document.getElementById('exam-subject') ? document.getElementById('exam-subject').value : '';
  const numQuestions = parseInt(document.getElementById('exam-questions').value) || 20;
  const difficulty = document.getElementById('exam-difficulty').value || 'medium';
  
  if (!STATE.uploadedDocId) {
    showToast('⚠️ Please upload a document first to extract content and generate questions.');
    return;
  }
  
  showToast('🤖 AI is reading your material... this may take up to 60s for large files.');
  
  // Update UI to show AI is working
  const genBtn = document.querySelector('.btn-primary');
  const originalHtml = genBtn ? genBtn.innerHTML : '';
  if (genBtn) {
    genBtn.disabled = true;
    genBtn.innerHTML = `<span>⏳ AI is generating questions...</span>`;
  }

  try {
    const type = document.getElementById('exam-type').value || 'mcq';
    const result = await apiGenerateExam(STATE.uploadedDocId, numQuestions, difficulty, type);
    if (result && result.success) {
      // Check if AI returned real questions or a "busy" fallback
      const firstQ = result.questions?.[0]?.question || '';
      if (firstQ.includes('⚠️') || firstQ.includes('AI is busy')) {
        showToast('⏳ AI servers are busy. Please wait 60 seconds and try again.');
        return;
      }
      APP_DATA.sampleQuestions = result.questions; 
      STATE.examTitle = title;
      STATE.examSubject = subject;
      STATE.examType = type;
      STATE.activeExamId = result.exam_id;
      // ✅ FIX: Set time limit BEFORE showSampleExam() reads it to start the timer
      STATE.examTimeLeft = parseInt(document.getElementById('exam-time')?.value || '30') * 60;
      showSampleExam(); 
      showToast(`✅ Exam "${title}" generated! Your AI Tutor created ${result.num_questions} questions.`);
    } else {
      const errMsg = result?.detail || 'AI generation failed';
      showToast(`❌ ${errMsg}. Try uploading the file again.`);
    }
  } catch (e) {
    console.error(e);
    showToast('❌ Connection error. Please check your internet and try again.');
  } finally {
    if (genBtn) {
      genBtn.disabled = false;
      genBtn.innerHTML = originalHtml;
    }
  }
}


// =====================================================
// EXAM INTERFACE
// =====================================================
function renderExamInterface() {
  const qs = APP_DATA.sampleQuestions;
  const q = qs[STATE.currentQuestion];
  const total = qs.length;
  const progress = ((STATE.currentQuestion + 1) / total) * 100;
  const answered = STATE.examAnswers.filter(a => a !== -1).length;

  return `
    <div class="page-title">${STATE.examTitle || 'UPSA Practice Exam'}</div>
    <div class="exam-interface">
      <div class="exam-topbar">
        <div>
          <h3>⏱ ${STATE.examTitle || 'UPSA Practice Exam'}</h3>
          <div style="font-size:12px;opacity:0.8">Question ${STATE.currentQuestion + 1} of ${total} • ${answered} answered</div>
        </div>
        <div class="exam-timer" id="exam-timer">30:00</div>
      </div>
      <div class="exam-progress-bar">
        <div class="exam-progress-fill" style="width:${progress}%"></div>
      </div>

      <div class="exam-body">
        <div class="question-num">Question ${STATE.currentQuestion + 1} of ${total}</div>
        <div class="question-text">${q.question}</div>

        ${STATE.examType === 'essay' || STATE.examType === 'fill' ? `
          <textarea id="essay-answer" class="form-input" style="height:200px;background:var(--surface-2);margin-bottom:14px" placeholder="Type your answer here..." oninput="updateTextAnswer(this.value)">${STATE.examAnswers[STATE.currentQuestion] === -1 ? '' : STATE.examAnswers[STATE.currentQuestion]}</textarea>
        ` : `
          <div class="options-list">
            ${q.options.map((opt, i) => `
              <div class="option-item ${STATE.examAnswers[STATE.currentQuestion] === i ? 'selected' : ''}"
                onclick="selectAnswer(${i})">
                <div class="option-letter">${String.fromCharCode(65+i)}</div>
                <span>${opt}</span>
              </div>
            `).join('')}
          </div>
        `}

        <div class="exam-nav">
          <button class="btn-secondary" onclick="prevQuestion()" ${STATE.currentQuestion === 0 ? 'disabled' : ''}>
            ← Previous
          </button>
          <div style="display:flex;gap:6px;flex-wrap:wrap;max-width:300px;justify-content:center">
            ${qs.map((_, i) => `
              <div onclick="goToQuestion(${i})" style="
                width:28px;height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;
                font-size:12px;font-weight:700;cursor:pointer;transition:var(--transition);
                background:${i === STATE.currentQuestion ? 'var(--primary)' : STATE.examAnswers[i] !== -1 ? 'var(--accent-2)' : 'var(--bg)'};
                color:${i === STATE.currentQuestion || STATE.examAnswers[i] !== -1 ? '#fff' : 'var(--text-muted)'};
                border:1.5px solid ${i === STATE.currentQuestion ? 'var(--primary)' : 'var(--border)'};
              ">${i+1}</div>
            `).join('')}
          </div>
          ${STATE.currentQuestion < total - 1
            ? `<button class="btn-primary" onclick="nextQuestion()">Next →</button>`
            : `<button class="btn-primary" onclick="submitExam()">Submit Exam ✅</button>`
          }
        </div>
      </div>
    </div>
  `;
}

let examTimerInterval = null;
function startExamTimer() {
  if (examTimerInterval) clearInterval(examTimerInterval);
  if (!STATE.examTimeLeft) return;
  examTimerInterval = setInterval(() => {
    STATE.examTimeLeft--;
    const el = document.getElementById('exam-timer');
    if (el) {
      const m = Math.floor(STATE.examTimeLeft / 60);
      const s = STATE.examTimeLeft % 60;
      el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
      if (STATE.examTimeLeft <= 60) el.style.color = '#f87171';
    }
    if (STATE.examTimeLeft <= 0) { clearInterval(examTimerInterval); submitExam(); }
  }, 1000);
}

function selectAnswer(idx) {
  STATE.examAnswers[STATE.currentQuestion] = idx;
  // Re-render without restarting the timer
  const container = document.getElementById('page-content');
  container.innerHTML = renderExamInterface();
  // Keep timer display in sync
  const el = document.getElementById('exam-timer');
  if (el && STATE.examTimeLeft) {
    const m = Math.floor(STATE.examTimeLeft / 60);
    const s = STATE.examTimeLeft % 60;
    el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    if (STATE.examTimeLeft <= 60) el.style.color = '#f87171';
  }
}

function updateTextAnswer(text) {
  STATE.examAnswers[STATE.currentQuestion] = text;
}

function nextQuestion() {
  if (STATE.currentQuestion < APP_DATA.sampleQuestions.length - 1) {
    STATE.currentQuestion++;
    // Re-render without restarting the timer
    const container = document.getElementById('page-content');
    container.innerHTML = renderExamInterface();
    const el = document.getElementById('exam-timer');
    if (el && STATE.examTimeLeft !== undefined) {
      const m = Math.floor(STATE.examTimeLeft / 60);
      const s = STATE.examTimeLeft % 60;
      el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
      if (STATE.examTimeLeft <= 60) el.style.color = '#f87171';
    }
  }
}

function prevQuestion() {
  if (STATE.currentQuestion > 0) {
    STATE.currentQuestion--;
    // Re-render without restarting the timer
    const container = document.getElementById('page-content');
    container.innerHTML = renderExamInterface();
    const el = document.getElementById('exam-timer');
    if (el && STATE.examTimeLeft !== undefined) {
      const m = Math.floor(STATE.examTimeLeft / 60);
      const s = STATE.examTimeLeft % 60;
      el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
      if (STATE.examTimeLeft <= 60) el.style.color = '#f87171';
    }
  }
}

function goToQuestion(i) {
  STATE.currentQuestion = i;
  // Re-render without restarting the timer
  const container = document.getElementById('page-content');
  container.innerHTML = renderExamInterface();
  const el = document.getElementById('exam-timer');
  if (el && STATE.examTimeLeft !== undefined) {
    const m = Math.floor(STATE.examTimeLeft / 60);
    const s = STATE.examTimeLeft % 60;
    el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    if (STATE.examTimeLeft <= 60) el.style.color = '#f87171';
  }
}

async function submitExam() {
  clearInterval(examTimerInterval);
  renderPage('dashboard'); // clear screen while marking
  showToast('🤖 AI is marking your exam... please wait');

  const qs = APP_DATA.sampleQuestions;

  if (BACKEND_ONLINE && STATE.activeExamId && (STATE.examType === 'essay' || STATE.examType === 'fill')) {
     try {
       const result = await fetch(`${API_BASE}/exams/${STATE.activeExamId}/mark`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(STATE.examAnswers)
       });
       const data = await result.json();
       finishExam(data.score, true, 0, qs.length);
     } catch(e) {
       console.error('Mark error:', e);
       let correct = 0;
       qs.forEach((q, i) => { if (STATE.examAnswers[i] === q.correct) correct++; });
       finishExam(Math.round((correct / qs.length) * 100), false, correct, qs.length);
     }
  } else {
     let correct = 0;
     qs.forEach((q, i) => { if (STATE.examAnswers[i] === q.correct) correct++; });
     finishExam(Math.round((correct / qs.length) * 100), false, correct, qs.length);
  }
}

function finishExam(score, isAI, correct=0, total=0) {
  const qs = APP_DATA.sampleQuestions;
  const answers = STATE.examAnswers;

  // Collect wrong answers for AI review
  const wrongItems = [];
  qs.forEach((q, i) => {
    const studentAns = answers[i];
    const isWrong = STATE.examType === 'mcq'
      ? studentAns !== q.correct
      : (studentAns === -1 || studentAns === '' || studentAns === null);
    if (isWrong) {
      wrongItems.push({
        question:       q.question,
        options:        q.options || [],
        correct:        q.correct,
        student_answer: typeof studentAns === 'number' && q.options
                          ? (q.options[studentAns] || 'Not answered')
                          : (studentAns || 'Not answered'),
        explanation:    q.explanation || ''
      });
    }
  });
  STATE.wrongItems = wrongItems;
  STATE.lastScore  = score;
  STATE.lastCorrect = correct;
  STATE.lastTotal   = qs.length;

  // Save exam record
  const newExam = {
    id:        Date.now(),
    title:     STATE.examTitle || 'UPSA Practice Exam',
    subject:   STATE.examSubject || '',
    date:      new Date().toISOString().split('T')[0],
    questions: qs.length,
    score,
    color: score >= 80 ? 'score-good' : score >= 60 ? 'score-mid' : 'score-low',
    tags: [STATE.examType?.toUpperCase() || 'MCQ', 'AI-Generated']
  };
  APP_DATA.exams.unshift(newExam);
  APP_DATA.user.completed++;
  APP_DATA.user.examsUsed++;
  APP_DATA.user.avgScore = Math.round(APP_DATA.exams.reduce((a,e)=>a+e.score,0)/APP_DATA.exams.length);
  APP_DATA.user.xp = Math.min(APP_DATA.user.xp + Math.round(score * 0.5), 9999);

  if (STATE.examSubject) {
    const subj = STATE.subjects.find(s => s.name === STATE.examSubject);
    if (subj) {
      subj.exams = (subj.exams || 0) + 1;
      subj.scores = subj.scores || [];
      subj.scores.push(score);
      subj.avgScore = Math.round(subj.scores.reduce((a,b)=>a+b,0)/subj.scores.length);
      subj.progress = Math.min(100, Math.round((subj.avgScore / 80) * 100));
    }
  }

  STATE.examStarted = false;
  STATE.uploadedDoc = null;
  STATE.uploadedDocId = null;
  STATE.uploadedDocContext = '';
  STATE.activeExamId = null;

  saveCloudData(); // Sync progress and new exam record to backend

  const emoji = score >= 80 ? '🎉' : score >= 60 ? '👍' : '📚';
  const wrongCount = wrongItems.length;

  openModal(`
    <div style="text-align:center;max-width:420px;margin:0 auto">
      <div style="font-size:64px;margin-bottom:10px">${emoji}</div>
      <h2 style="font-size:22px;font-weight:800;margin-bottom:4px">Exam Completed!</h2>
      <p style="color:var(--text-muted);margin-bottom:18px;font-size:14px">${STATE.examTitle || 'UPSA Practice Exam'}</p>

      <div style="background:var(--gradient);color:#fff;border-radius:16px;padding:24px 20px;margin-bottom:16px">
        <div style="font-size:70px;font-weight:900;line-height:1;letter-spacing:-3px">${score}%</div>
        <div style="opacity:0.85;font-size:13px;margin-top:6px">${isAI ? 'AI-Graded Score' : `${correct} of ${total} correct`}</div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:20px">
        <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:12px">
          <div style="font-size:20px;font-weight:800;color:var(--accent-2)">${isAI ? '–' : correct}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px">Correct</div>
        </div>
        <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:12px">
          <div style="font-size:20px;font-weight:800;color:var(--danger)">${isAI ? '–' : wrongCount}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px">Wrong</div>
        </div>
        <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:12px">
          <div style="font-size:20px;font-weight:800;color:var(--primary)">${qs.length}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px">Total</div>
        </div>
      </div>

      ${wrongCount > 0 ? `
        <div style="background:linear-gradient(135deg,rgba(91,62,245,0.12),rgba(0,229,255,0.08));border:1px solid var(--primary);border-radius:12px;padding:14px;margin-bottom:16px;text-align:left">
          <div style="font-size:14px;font-weight:700;color:var(--primary);margin-bottom:4px">🤖 AI Review Available</div>
          <div style="font-size:12px;color:var(--text-muted);line-height:1.5">You got <strong>${wrongCount} question${wrongCount>1?'s':''}</strong> wrong. Our AI will explain every answer in detail so you never miss it again.</div>
        </div>
      ` : `
        <div style="background:rgba(16,185,129,0.1);border:1px solid var(--accent-2);border-radius:12px;padding:14px;margin-bottom:16px">
          <div style="font-size:14px;font-weight:700;color:var(--accent-2)">🎯 Perfect Review!</div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:4px">You got everything right. Outstanding work!</div>
        </div>
      `}

      <div style="display:flex;flex-direction:column;gap:8px">
        ${wrongCount > 0 ? `
          <button class="btn-primary" style="width:100%;font-size:14px;padding:12px 0" onclick="closeModal();startAIReview()">
            🤖 AI Review Wrong Answers (${wrongCount})
          </button>
        ` : ''}
        <div style="display:flex;gap:8px">
          <button class="btn-secondary" style="flex:1;font-size:13px" onclick="closeModal();navigate('new-exam')">Try Another Exam</button>
          <button class="btn-secondary" style="flex:1;font-size:13px" onclick="closeModal();navigate('dashboard')">Dashboard</button>
        </div>
      </div>
    </div>
  `);
}

// ──────────────────────────────────────────────
// AI REVIEW — Wrong Answers Deep Dive
// ──────────────────────────────────────────────

async function startAIReview() {
  // Show loading screen immediately
  const container = document.getElementById('page-content');
  container.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:60vh;gap:16px;text-align:center">
      <div style="font-size:52px;animation:spin 1.5s linear infinite">🤖</div>
      <div style="font-size:18px;font-weight:700">AI is reviewing your answers...</div>
      <div style="font-size:13px;color:var(--text-muted)">Generating personalised explanations for ${STATE.wrongItems.length} wrong answer${STATE.wrongItems.length>1?'s':''}. Please wait.</div>
      <div class="progress-bar" style="width:240px;height:6px;margin-top:8px">
        <div id="review-progress-bar" style="height:100%;width:0%;background:var(--gradient);border-radius:99px;transition:width 0.4s ease"></div>
      </div>
    </div>
    <style>@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}</style>
  `;

  let reviews = [];

  if (BACKEND_ONLINE && STATE.wrongItems.length > 0) {
    try {
      // Animate progress bar while waiting
      let fakeProgress = 0;
      const progressBar = document.getElementById('review-progress-bar');
      const fakeTimer = setInterval(() => {
        fakeProgress = Math.min(fakeProgress + 8, 85);
        if (progressBar) progressBar.style.width = fakeProgress + '%';
      }, 300);

      const res = await fetch(`${API_BASE}/exams/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wrong_questions: STATE.wrongItems,
          exam_title: STATE.examTitle || 'Practice Exam'
        })
      });
      clearInterval(fakeTimer);
      if (progressBar) progressBar.style.width = '100%';

      const data = await res.json();
      reviews = data.reviews || [];
    } catch(e) {
      console.error('Review fetch error:', e);
      // Fallback: use built-in explanation
      reviews = STATE.wrongItems.map(w => ({
        question:       w.question,
        options:        w.options,
        correct_idx:    w.correct,
        correct_text:   w.options?.[w.correct] || w.explanation,
        student_answer: w.student_answer,
        ai_explanation: `The correct answer is: ${w.options?.[w.correct] || 'See explanation'}. ${w.explanation}`
      }));
    }
  } else {
    reviews = STATE.wrongItems.map(w => ({
      question:       w.question,
      options:        w.options,
      correct_idx:    w.correct,
      correct_text:   w.options?.[w.correct] || w.explanation,
      student_answer: w.student_answer,
      ai_explanation: `The correct answer is: ${w.options?.[w.correct] || 'See explanation'}. ${w.explanation}`
    }));
  }

  renderExamReview(reviews);
}

function renderExamReview(reviews) {
  const container = document.getElementById('page-content');
  const optionLetters = ['A','B','C','D','E'];

  container.innerHTML = `
    <div style="max-width:780px;margin:0 auto;padding-bottom:40px">

      <div style="display:flex;align-items:center;gap:14px;margin-bottom:24px;flex-wrap:wrap">
        <div>
          <div class="page-title" style="margin-bottom:2px">🤖 AI Exam Review</div>
          <div style="font-size:13px;color:var(--text-muted)">${reviews.length} wrong answer${reviews.length>1?'s':''} explained • <em>${STATE.examTitle || 'Practice Exam'}</em></div>
        </div>
        <div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn-secondary" style="font-size:12px;padding:7px 14px" onclick="navigate('new-exam')">📝 New Exam</button>
          <button class="btn-primary" style="font-size:12px;padding:7px 14px" onclick="navigate('dashboard')">🏠 Dashboard</button>
        </div>
      </div>

      <div style="background:var(--gradient);border-radius:14px;padding:18px 20px;color:#fff;margin-bottom:24px;display:flex;align-items:center;gap:14px">
        <div style="font-size:36px">📋</div>
        <div>
          <div style="font-size:15px;font-weight:700">Your Score: ${STATE.lastScore}%</div>
          <div style="opacity:0.85;font-size:12px;margin-top:2px">Study these explanations carefully — they will help you ace your next attempt!</div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:20px">
        ${reviews.map((r, i) => {
          const optArr = Array.isArray(r.options) ? r.options : [];
          return `
          <div style="background:var(--surface);border:1px solid var(--border);border-radius:14px;overflow:hidden;box-shadow:var(--shadow-card)">

            <!-- Question header -->
            <div style="background:var(--surface-2);border-bottom:1px solid var(--border);padding:14px 18px;display:flex;align-items:flex-start;gap:12px">
              <div style="background:var(--danger);color:#fff;border-radius:8px;padding:4px 10px;font-size:12px;font-weight:700;white-space:nowrap;margin-top:1px">Q${i+1} WRONG</div>
              <div style="font-size:14px;font-weight:600;line-height:1.5;flex:1">${r.question}</div>
            </div>

            <div style="padding:16px 18px;display:flex;flex-direction:column;gap:12px">

              <!-- Options grid (MCQ only) -->
              ${optArr.length > 0 ? `
                <div style="display:flex;flex-direction:column;gap:6px">
                  ${optArr.map((opt, oi) => {
                    const isCorrect = oi === r.correct_idx;
                    const isStudentWrong = r.student_answer === opt && !isCorrect;
                    return `<div style="
                        display:flex;align-items:center;gap:10px;padding:9px 13px;border-radius:9px;font-size:13px;
                        background:${isCorrect ? 'rgba(16,185,129,0.12)' : isStudentWrong ? 'rgba(239,68,68,0.1)' : 'var(--surface-2)'};
                        border:1.5px solid ${isCorrect ? '#10b981' : isStudentWrong ? '#ef4444' : 'var(--border)'};
                      ">
                      <div style="
                        width:24px;height:24px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0;
                        background:${isCorrect ? '#10b981' : isStudentWrong ? '#ef4444' : 'var(--border)'};
                        color:${isCorrect || isStudentWrong ? '#fff' : 'var(--text-muted)'};
                      ">${optionLetters[oi]}</div>
                      <span style="flex:1">${opt}</span>
                      ${isCorrect ? '<span style="font-size:11px;font-weight:700;color:#10b981">✓ CORRECT</span>' : ''}
                      ${isStudentWrong ? '<span style="font-size:11px;font-weight:700;color:#ef4444">✗ YOUR ANSWER</span>' : ''}
                    </div>`;
                  }).join('')}
                </div>
              ` : `
                <!-- Essay / Fill answer comparison -->
                <div style="display:flex;flex-direction:column;gap:8px">
                  <div style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.3);border-radius:9px;padding:10px 13px">
                    <div style="font-size:11px;font-weight:700;color:#ef4444;margin-bottom:4px">✗ YOUR ANSWER</div>
                    <div style="font-size:13px;color:var(--text)">${r.student_answer || 'Not answered'}</div>
                  </div>
                  <div style="background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.3);border-radius:9px;padding:10px 13px">
                    <div style="font-size:11px;font-weight:700;color:#10b981;margin-bottom:4px">✓ EXPECTED ANSWER</div>
                    <div style="font-size:13px;color:var(--text)">${r.correct_text}</div>
                  </div>
                </div>
              `}

              <!-- AI Explanation -->
              <div style="background:linear-gradient(135deg,rgba(91,62,245,0.08),rgba(0,229,255,0.05));border:1px solid var(--primary);border-radius:10px;padding:13px 15px">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
                  <span style="font-size:16px">🤖</span>
                  <span style="font-size:12px;font-weight:700;color:var(--primary)">AI TUTOR EXPLANATION</span>
                </div>
                <div style="font-size:13px;line-height:1.65;color:var(--text)">${r.ai_explanation}</div>
              </div>

            </div>
          </div>`;
        }).join('')}
      </div>

      <!-- Bottom CTA -->
      <div style="margin-top:28px;background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:20px;text-align:center">
        <div style="font-size:16px;font-weight:700;margin-bottom:6px">Ready to try again? 🚀</div>
        <div style="font-size:13px;color:var(--text-muted);margin-bottom:16px">Now that you understand the mistakes, take another exam and beat your score!</div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <button class="btn-primary" onclick="navigate('new-exam')">📝 Take New Exam</button>
          <button class="btn-secondary" onclick="navigate('ai-tutor')">🤖 Ask AI Tutor</button>
        </div>
      </div>
    </div>
  `;

  // Animate in
  container.style.opacity = '0';
  container.style.transform = 'translateY(10px)';
  requestAnimationFrame(() => {
    container.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    container.style.opacity = '1';
    container.style.transform = 'translateY(0)';
  });
}
