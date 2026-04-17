// =====================================================
// DASHBOARD PAGE
// =====================================================
function renderDashboard() {
  const u = APP_DATA.user;
  const xpPct = Math.min((u.xp / 100) * 100, 100);

  return `
    <div class="page-title">Dashboard</div>

    <!-- WELCOME BANNER -->
    <div class="banner">
      <div class="banner-left">
        <div class="welcome-sub">GOOD DAY, WELCOME BACK</div>
        <h2>${u.name} 👋</h2>
        <p>You have ${u.completed} exams completed. Let's get started!</p>
        <button class="btn-banner" onclick="navigate('new-exam')">+ New Exam</button>
      </div>
      <div class="banner-right">
        <div class="xp-box">
          <div class="xp-top">
            <span class="xp-num">${u.xp} XP</span>
            <span class="lvl-badge">Lv.${u.level}</span>
          </div>
          <div class="xp-bar"><div class="xp-bar-fill" style="width:${xpPct}%"></div></div>
          <div class="xp-sub">${u.xp} / 100 to next level</div>
        </div>
        <div class="streak-box">
          <div class="streak-num">🔥 ${u.streak}</div>
          <div class="streak-label">DAY STREAK</div>
        </div>
      </div>
    </div>

    <!-- STATS -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-card-icon">⚡</div>
        <div class="stat-card-val">${u.examsUsed}<span style="font-size:14px;color:var(--text-muted)">/${u.examsTotal}</span></div>
        <div class="stat-card-sub">Exams Used</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">✅</div>
        <div class="stat-card-val">${u.completed}</div>
        <div class="stat-card-sub">Completed</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">📈</div>
        <div class="stat-card-val">${u.avgScore}<span style="font-size:14px;color:var(--text-muted)">%</span></div>
        <div class="stat-card-sub">Avg Score</div>
      </div>
      <div class="stat-card" onclick="navigate('gpa-calculator')" style="cursor:pointer">
        <div class="stat-card-icon">🏆</div>
        <div class="stat-card-val">${APP_DATA.user.currentGpa ? APP_DATA.user.currentGpa.toFixed(2) : '—'}</div>
        <div class="stat-card-sub">Current GPA</div>
      </div>
    </div>

    <!-- MAIN GRID -->
    <div class="dash-grid">
      <div class="dash-main">

        <!-- QUICK ACTIONS -->
        <div>
          <div class="section-header"><span class="section-title">Quick Actions</span></div>
          <div class="quick-actions">
            <div class="quick-card" onclick="navigate('new-exam')">
              <div class="quick-card-icon qc-purple">➕</div>
              <h4>New Exam</h4>
              <p>Generate from document</p>
            </div>
            <div class="quick-card" onclick="navigate('ai-tutor')">
              <div class="quick-card-icon qc-green">🤖</div>
              <h4>AI Tutors</h4>
              <p>Chat with your tutor</p>
            </div>
            <div class="quick-card" onclick="navigate('study-tools')">
              <div class="quick-card-icon qc-red">📚</div>
              <h4>Study Tools</h4>
              <p>Summaries & Flashcards</p>
            </div>
            <div class="quick-card" onclick="navigate('gpa-calculator')">
              <div class="quick-card-icon qc-yellow">📊</div>
              <h4>GPA Calculator</h4>
              <p>Track your grades</p>
            </div>
            <div class="quick-card" onclick="navigate('study-planner')">
              <div class="quick-card-icon qc-purple">📅</div>
              <h4>Study Planner</h4>
              <p>Exams road map</p>
            </div>
            <div class="quick-card" onclick="navigate('weak-topics')">
              <div class="quick-card-icon qc-green">🎯</div>
              <h4>Weak Topics</h4>
              <p>Practice what you miss</p>
            </div>
          </div>
        </div>

        <!-- RECENT EXAMS -->
        <div class="card">
          <div class="card-body">
            <div class="section-header">
              <span class="section-title">Recent Exams</span>
              <a class="view-all" onclick="navigate('my-exams')">View all</a>
            </div>
            ${APP_DATA.exams.length === 0 ? `
              <div class="empty-state">
                <div class="empty-state-icon">📄</div>
                <h3>No exams yet</h3>
                <p>Upload any document and UPSA AI generates your exam in seconds.</p>
                <button class="btn-primary" onclick="navigate('new-exam')">+ Create First Exam</button>
              </div>
            ` : `
              <div style="display:flex;flex-direction:column;gap:10px;">
                ${APP_DATA.exams.slice(0,3).map(e => `
                  <div class="exam-card" onclick="navigate('my-exams')">
                    <div class="exam-card-top">
                      <div>
                        <div class="exam-card-title">${e.title}</div>
                        <div class="exam-card-date">${new Date(e.date).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</div>
                      </div>
                      <div class="exam-score-txt" style="color:${e.score>=80?'var(--accent-2)':e.score>=60?'var(--accent-3)':'var(--danger)'}">${e.score}%</div>
                    </div>
                    <div class="exam-card-meta">
                      ${e.tags.map(t=>`<span class="tag tag-purple">${t}</span>`).join('')}
                    </div>
                    <div class="exam-card-score-bar"><div class="exam-card-score-fill ${e.color}" style="width:${e.score}%"></div></div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      </div>

      <!-- RIGHT PANEL -->
      <div class="dash-right">
        <div class="right-card">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <div class="right-card-title">My Tracked Subjects</div>
            <a class="view-all" onclick="navigate('subjects')">Manage</a>
          </div>
          ${STATE.subjects.length === 0 ? `
            <div class="right-card-sub" style="margin-top:6px;margin-bottom:12px;">You haven't added any subjects yet.</div>
            <button class="btn-secondary" style="width:100%;font-size:12px;padding:6px" onclick="navigate('subjects')">+ Add Subject</button>
          ` : `
            <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px;">
              ${STATE.subjects.slice(0,4).map(s => `
                <div>
                  <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:13px;font-weight:600">
                    <span>${s.icon} ${s.name}</span>
                    <span style="color:var(--text-muted)">${s.progress}%</span>
                  </div>
                  <div class="progress-bar" style="height:6px"><div style="height:100%;width:${s.progress}%;background:${s.color};border-radius:99px;"></div></div>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <div class="right-card">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <div class="right-card-title">My Badges</div>
            <span class="badges-earned">0 earned</span>
          </div>
          <div class="right-card-sub" style="margin-top:6px;">Complete exams to earn badges. They show up here as you progress!</div>
          <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
            ${['🔥','⭐','🏆','💡','🎯','🚀'].map(b=>`<span style="font-size:28px;opacity:0.2">${b}</span>`).join('')}
          </div>
        </div>

        <div class="right-card">
          <div class="right-card-title" style="margin-bottom:12px;">Explore</div>
          <div class="explore-item" onclick="navigate('study-groups')"><span class="explore-icon">👥</span><span class="explore-label">Study Groups</span></div>
          <div class="explore-item" onclick="navigate('certificates')"><span class="explore-icon">🏅</span><span class="explore-label">Certificates</span></div>
          <div class="explore-item" onclick="navigate('leaderboard')"><span class="explore-icon">🥇</span><span class="explore-label">Leaderboard</span></div>
          <div class="explore-item" onclick="navigate('referral')"><span class="explore-icon">🎁</span><span class="explore-label">Referral & Agents</span></div>
          <div class="explore-item" onclick="navigate('subscription')"><span class="explore-icon">👑</span><span class="explore-label">Upgrade Plan</span></div>
        </div>

        <div class="right-card">
          <div class="right-card-title" style="margin-bottom:10px;">📅 Upcoming Events</div>
          ${APP_DATA.events.slice(0,3).map(ev=>`
            <div style="display:flex;gap:8px;align-items:flex-start;padding:7px 0;border-bottom:1px solid var(--border)">
              <div style="width:8px;height:8px;border-radius:50%;background:${ev.color};margin-top:5px;flex-shrink:0"></div>
              <div>
                <div style="font-size:12px;font-weight:600">${ev.title}</div>
                <div style="font-size:11px;color:var(--text-muted)">${new Date(ev.date).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}
