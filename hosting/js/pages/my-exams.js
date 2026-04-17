// =====================================================
// MY EXAMS PAGE
// =====================================================
function renderMyExams() {
  const exams = APP_DATA.exams;
  return `
    <div class="page-title">📝 My Exams</div>

    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;flex-wrap:wrap;gap:10px">
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <span class="tag tag-purple" style="cursor:pointer">All (${exams.length})</span>
        <span class="tag" style="background:var(--surface);border:1px solid var(--border);cursor:pointer">Passed</span>
        <span class="tag" style="background:var(--surface);border:1px solid var(--border);cursor:pointer">Failed</span>
      </div>
      <button class="btn-primary" onclick="navigate('new-exam')" style="padding:9px 18px;font-size:13px">+ New Exam</button>
    </div>

    ${exams.length === 0 ? `
      <div class="empty-state">
        <div class="empty-state-icon">📄</div>
        <h3>No exams yet</h3>
        <p>Upload any document and UPSA AI generates your exam in seconds.</p>
        <button class="btn-primary" onclick="navigate('new-exam')">+ Create First Exam</button>
      </div>
    ` : `
      <div style="display:grid;gap:14px">
        ${exams.map(e => `
          <div class="exam-card">
            <div class="exam-card-top">
              <div>
                <div class="exam-card-title">${e.title}</div>
                <div class="exam-card-date">${new Date(e.date).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'})}</div>
              </div>
              <div style="text-align:right">
                <div class="exam-score-txt" style="color:${e.score>=80?'var(--accent-2)':e.score>=60?'var(--accent-3)':'var(--danger)'}">${e.score}%</div>
                <div style="font-size:11px;color:var(--text-muted)">${e.questions} questions</div>
              </div>
            </div>
            <div class="exam-card-meta">
              ${e.tags.map(t=>`<span class="tag tag-purple">${t}</span>`).join('')}
              <span class="tag ${e.score>=60 ? 'tag-green' : ''}" style="${e.score<60?'background:#fee2e2;color:#991b1b':''}">${e.score>=80?'🏆 Excellent':e.score>=60?'✅ Passed':'❌ Review needed'}</span>
            </div>
            <div class="exam-card-score-bar"><div class="exam-card-score-fill ${e.color}" style="width:${e.score}%"></div></div>
            <div class="exam-card-footer">
              <div style="display:flex;gap:8px">
                <button class="btn-secondary" onclick="replayExam(${e.id})" style="font-size:12px;padding:7px 12px">🔄 Retry</button>
                <button class="btn-secondary" onclick="navigate('ai-tutor')" style="font-size:12px;padding:7px 12px">🤖 Review with AI</button>
              </div>
              <span style="font-size:12px;color:var(--text-muted)">Score: ${e.score}%</span>
            </div>
          </div>
        `).join('')}
      </div>
    `}
  `;
}

function replayExam(id) {
  STATE.examStarted = true;
  STATE.currentQuestion = 0;
  STATE.examAnswers = new Array(APP_DATA.sampleQuestions.length).fill(-1);
  STATE.examTimeLeft = 30 * 60;
  const exam = APP_DATA.exams.find(e => e.id === id);
  STATE.examTitle = exam ? exam.title : 'UPSA Practice Exam';
  navigate('new-exam');
  startExamTimer();
}
