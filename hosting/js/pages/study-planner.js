// =====================================================
// STUDY PLANNER PAGE — Calendar + Events + Pomodoro
// =====================================================
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];

const EVENT_CONFIG = {
  study:      { icon: '📗', color: '#5b3ef5', label: 'Study Session', bg: '#ede9fe' },
  exam:       { icon: '📝', color: '#ef4444', label: 'Exam',          bg: '#fee2e2' },
  assignment: { icon: '📋', color: '#f59e0b', label: 'Assignment',    bg: '#fef3c7' },
  reminder:   { icon: '⏰', color: '#10b981', label: 'Reminder',      bg: '#d1fae5' },
  revision:   { icon: '🔁', color: '#ec4899', label: 'Revision',      bg: '#fce7f3' },
};

let selectedCalDay = null;

function renderStudyPlanner() {
  const now    = STATE.calendarDate;
  const year   = now.getFullYear();
  const month  = now.getMonth();
  const today  = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;

  const firstDay      = new Date(year, month, 1).getDay();
  const daysInMonth   = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  // Build calendar days array
  const days = [];
  for (let i = firstDay - 1; i >= 0; i--) {
    days.push({ day: daysInPrevMonth - i, current: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const eventsOnDay = STATE.userEvents.filter(ev => ev.date === dateStr);
    const isToday = today.getFullYear()===year && today.getMonth()===month && today.getDate()===d;
    const isSelected = selectedCalDay === dateStr;
    days.push({ day: d, current: true, events: eventsOnDay, isToday, isSelected, dateStr });
  }
  while (days.length % 7 !== 0) {
    const n = days.length - daysInMonth - firstDay + 1;
    days.push({ day: n, current: false });
  }

  const upcomingEvents = STATE.userEvents
    .filter(ev => new Date(ev.date + 'T12:00') >= today)
    .sort((a,b) => new Date(a.date) - new Date(b.date));

  const todayEvents = STATE.userEvents.filter(ev => ev.date === todayStr);

  const selectedEvents = selectedCalDay
    ? STATE.userEvents.filter(ev => ev.date === selectedCalDay)
    : [];

  return `
    <div class="page-title">📅 Study Planner</div>

    <!-- TODAY'S SNAPSHOT -->
    ${todayEvents.length > 0 ? `
    <div style="background:var(--gradient);border-radius:var(--radius);padding:14px 18px;margin-bottom:20px;color:#fff;display:flex;align-items:center;gap:14px;flex-wrap:wrap">
      <div style="font-size:22px">📌</div>
      <div style="flex:1">
        <div style="font-size:13px;font-weight:800;opacity:0.85">TODAY — ${today.toLocaleDateString('en-US',{weekday:'long', month:'long', day:'numeric'})}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
          ${todayEvents.map(ev => {
            const cfg = EVENT_CONFIG[ev.type] || EVENT_CONFIG.study;
            return `<span style="font-size:12px;background:rgba(255,255,255,0.2);padding:3px 10px;border-radius:99px">${cfg.icon} ${ev.title}</span>`;
          }).join('')}
        </div>
      </div>
      <button class="btn-secondary" style="background:rgba(255,255,255,0.15);border-color:rgba(255,255,255,0.3);color:#fff;font-size:12px" onclick="requestAIPlan()">🤖 Get AI Study Plan</button>
    </div>
    ` : `
    <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius);padding:12px 18px;margin-bottom:20px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
      <div style="font-size:13px;color:var(--text-muted)">📅 ${today.toLocaleDateString('en-US',{weekday:'long', month:'long', day:'numeric'})} — Nothing scheduled today.</div>
      <button class="btn-secondary" style="font-size:12px;padding:7px 14px" onclick="requestAIPlan()">🤖 Generate AI Study Plan</button>
    </div>
    `}

    <div class="planner-grid">
      <!-- ===== CALENDAR ===== -->
      <div>
        <div class="calendar-wrap">
          <div class="calendar-head">
            <button class="cal-nav" onclick="changeMonth(-1)">←</button>
            <h3>${MONTH_NAMES[month]} ${year}</h3>
            <button class="cal-nav" onclick="changeMonth(1)">→</button>
          </div>
          <div class="calendar-grid-header">
            ${DAY_NAMES.map(d => `<span>${d}</span>`).join('')}
          </div>
          <div class="calendar-days">
            ${days.map(d => {
              const eventTypes = d.events ? [...new Set(d.events.map(e => e.type))] : [];
              return `
              <div class="cal-day
                ${!d.current ? 'other-month' : ''}
                ${d.isToday ? 'today' : ''}
                ${d.isSelected ? 'has-event' : ''}
                ${d.events && d.events.length > 0 ? 'has-event' : ''}
              " onclick="${d.current ? `selectCalDay('${d.dateStr}')` : ''}" style="position:relative;cursor:${d.current ? 'pointer' : 'default'}">
                ${d.day}
                ${eventTypes.length > 0 ? `
                  <div style="display:flex;justify-content:center;gap:2px;position:absolute;bottom:3px;left:0;right:0">
                    ${eventTypes.slice(0,3).map(t => `<div style="width:5px;height:5px;border-radius:50%;background:${(EVENT_CONFIG[t]||EVENT_CONFIG.study).color}"></div>`).join('')}
                  </div>` : ''}
              </div>`;
            }).join('')}
          </div>
        </div>

        <!-- SELECTED DAY EVENTS -->
        ${selectedCalDay ? `
        <div class="card" style="margin-top:16px">
          <div class="card-body">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
              <div style="font-size:14px;font-weight:700">📌 ${new Date(selectedCalDay+'T12:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</div>
              <button onclick="openAddEvent('${selectedCalDay}')" class="btn-primary" style="font-size:12px;padding:6px 12px">+ Add</button>
            </div>
            ${selectedEvents.length === 0 ? `<div style="font-size:13px;color:var(--text-muted);text-align:center;padding:12px 0">Nothing planned. Click + Add to schedule this day.</div>` : ''}
            ${selectedEvents.map(ev => {
              const cfg = EVENT_CONFIG[ev.type] || EVENT_CONFIG.study;
              return `
              <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:10px;background:${cfg.bg};margin-bottom:8px">
                <div style="font-size:20px">${cfg.icon}</div>
                <div style="flex:1">
                  <div style="font-size:14px;font-weight:700;color:${cfg.color}">${ev.title}</div>
                  ${ev.subject ? `<div style="font-size:11px;color:var(--text-muted)">${ev.subject}</div>` : ''}
                </div>
                <button onclick="removeEvent('${ev.date}','${ev.title}')" style="background:none;border:none;cursor:pointer;color:var(--danger);font-size:16px">✕</button>
              </div>`;
            }).join('')}
          </div>
        </div>
        ` : ''}
      </div>

      <!-- ===== SIDEBAR ===== -->
      <div class="planner-sidebar">
        <!-- ADD EVENT FORM -->
        <div class="add-event-card">
          <h4>➕ Add Study Event</h4>
          <div class="form-group">
            <label class="form-label">EVENT TITLE</label>
            <input type="text" class="form-input" id="new-event-title" placeholder="e.g. Economics Study Session" style="padding-left:14px" />
          </div>
          <div class="form-group">
            <label class="form-label">DATE</label>
            <input type="date" class="form-input" id="new-event-date" style="padding-left:14px" value="${selectedCalDay || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">TYPE</label>
            <select class="form-input" id="new-event-type" style="padding-left:14px">
              <option value="study">📗 Study Session</option>
              <option value="exam">📝 Exam</option>
              <option value="assignment">📋 Assignment</option>
              <option value="revision">🔁 Revision</option>
              <option value="reminder">⏰ Reminder</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">LINKED SUBJECT (optional)</label>
            <select class="form-input" id="new-event-subject" style="padding-left:14px">
              <option value="">None</option>
              ${STATE.subjects.map(s => `<option value="${s.name}">${s.icon} ${s.name}</option>`).join('')}
            </select>
          </div>
          <button class="btn-primary btn-full" onclick="addEvent()" style="margin-top:4px">Add to Planner</button>
        </div>

        <!-- UPCOMING EVENTS -->
        <div class="events-list">
          <h4>🗓️ Upcoming (${upcomingEvents.length})</h4>
          ${upcomingEvents.length === 0 ? `<div style="font-size:13px;color:var(--text-muted);text-align:center;padding:20px 0">No upcoming events. Add one!</div>` : ''}
          ${upcomingEvents.slice(0, 8).map(ev => {
            const cfg = EVENT_CONFIG[ev.type] || EVENT_CONFIG.study;
            return `
            <div class="event-item" style="background:${cfg.bg};border:1px solid ${cfg.color}33;cursor:pointer" onclick="selectCalDay('${ev.date}')">
              <div style="font-size:18px">${cfg.icon}</div>
              <div style="flex:1;min-width:0">
                <div class="event-title" style="color:${cfg.color}">${ev.title}</div>
                <div class="event-time">${formatEventDate(ev.date)}${ev.subject ? ` · ${ev.subject}` : ''}</div>
              </div>
              <button onclick="event.stopPropagation();removeEvent('${ev.date}','${ev.title}')" style="background:none;border:none;cursor:pointer;color:var(--danger);font-size:14px;flex-shrink:0">✕</button>
            </div>`;
          }).join('')}
        </div>

        <!-- POMODORO TIMER -->
        <div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:18px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <div style="font-size:14px;font-weight:700">🍅 Pomodoro Timer</div>
            <select id="pomo-mode" onchange="setPomoMode(this.value)" style="font-size:12px;padding:4px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface-2)">
              <option value="25">25 min focus</option>
              <option value="50">50 min deep</option>
              <option value="5">5 min break</option>
              <option value="15">15 min break</option>
            </select>
          </div>
          <div style="font-size:11px;color:var(--text-muted);margin-bottom:14px">Focus fully, then take a break 🧠</div>

          <!-- Ring visual -->
          <div style="position:relative;width:110px;height:110px;margin:0 auto 14px">
            <svg width="110" height="110" style="transform:rotate(-90deg)">
              <circle cx="55" cy="55" r="48" fill="none" stroke="var(--border)" stroke-width="7"/>
              <circle id="pomo-ring" cx="55" cy="55" r="48" fill="none" stroke="var(--primary)" stroke-width="7"
                stroke-dasharray="301.6" stroke-dashoffset="0" stroke-linecap="round" style="transition:stroke-dashoffset 0.5s ease"/>
            </svg>
            <div id="pomodoro-display" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:900;letter-spacing:-1px;color:var(--primary)">25:00</div>
          </div>

          <div style="display:flex;gap:8px;justify-content:center">
            <button class="btn-primary" id="pomo-start-btn" onclick="startPomodoro()" style="font-size:13px;padding:8px 20px">▶ Start</button>
            <button class="btn-secondary" onclick="resetPomodoro()" style="font-size:13px;padding:8px 14px">🔄</button>
          </div>
          <div id="pomo-status" style="text-align:center;font-size:11px;color:var(--text-muted);margin-top:8px">Ready to focus</div>
        </div>
      </div>
    </div>
  `;
}

function selectCalDay(dateStr) {
  selectedCalDay = selectedCalDay === dateStr ? null : dateStr;
  renderPage('study-planner');
}

function changeMonth(dir) {
  STATE.calendarDate = new Date(STATE.calendarDate.getFullYear(), STATE.calendarDate.getMonth() + dir, 1);
  selectedCalDay = null;
  renderPage('study-planner');
}

function formatEventDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const today = new Date();
  today.setHours(0,0,0,0);
  const diff = Math.round((d - today) / (1000*60*60*24));
  const label = diff === 0 ? '🟢 Today' : diff === 1 ? '🟡 Tomorrow' : diff <= 7 ? `🟠 In ${diff} days` : `📅 ${d.toLocaleDateString('en-US',{month:'short',day:'numeric'})}`;
  return label;
}

function openAddEvent(dateStr) {
  selectedCalDay = dateStr;
  renderPage('study-planner');
  setTimeout(() => {
    const el = document.getElementById('new-event-date');
    if (el) el.value = dateStr;
    const title = document.getElementById('new-event-title');
    if (title) title.focus();
  }, 100);
}

function addEvent() {
  const title   = document.getElementById('new-event-title').value.trim();
  const date    = document.getElementById('new-event-date').value;
  const type    = document.getElementById('new-event-type').value;
  const subject = document.getElementById('new-event-subject')?.value || '';
  if (!title || !date) { showToast('⚠️ Please enter a title and date'); return; }

  const cfg = EVENT_CONFIG[type] || EVENT_CONFIG.study;
  STATE.userEvents.push({ title, date, type, color: cfg.color, subject });

  showToast(`${cfg.icon} "${title}" added to your planner!`);
  selectedCalDay = date;
  renderPage('study-planner');
}

function removeEvent(date, title) {
  STATE.userEvents = STATE.userEvents.filter(ev => !(ev.date === date && ev.title === title));
  renderPage('study-planner');
  showToast('Event removed');
}

function requestAIPlan() {
  const subjects = STATE.subjects.map(s => s.name).join(', ') || 'my courses';
  const upcoming = STATE.userEvents
    .filter(ev => new Date(ev.date + 'T12:00') >= new Date())
    .slice(0, 5)
    .map(ev => `${ev.title} on ${ev.date}`)
    .join(', ');
  const prompt = `Please create a weekly study plan for a UPSA student. My subjects are: ${subjects}. ${upcoming ? `I have the following upcoming events: ${upcoming}.` : ''} Make it a systematic, exam-ready schedule with daily goals, revision tips, and advice on which topics to prioritise first.`;
  STATE.currentModel = 'gpt4';
  navigate('ai-tutor');
  setTimeout(() => sendQuickMsg(prompt), 900);
}

// ---- POMODORO TIMER ----
let pomodoroInterval = null;
let pomodoroSeconds  = 25 * 60;
let pomodoroTotal    = 25 * 60;
let pomodoroRunning  = false;

function setPomoMode(mins) {
  if (pomodoroRunning) { resetPomodoro(); }
  pomodoroSeconds = parseInt(mins) * 60;
  pomodoroTotal   = pomodoroSeconds;
  updatePomodoroDisplay();
}

function startPomodoro() {
  if (pomodoroRunning) {
    clearInterval(pomodoroInterval);
    pomodoroRunning = false;
    const btn = document.getElementById('pomo-start-btn');
    const status = document.getElementById('pomo-status');
    if (btn) btn.textContent = '▶ Start';
    if (status) status.textContent = 'Paused';
    return;
  }
  pomodoroRunning = true;
  const btn = document.getElementById('pomo-start-btn');
  const status = document.getElementById('pomo-status');
  if (btn) btn.textContent = '⏸ Pause';
  if (status) status.textContent = 'Focusing... 🔥';

  pomodoroInterval = setInterval(() => {
    pomodoroSeconds--;
    updatePomodoroDisplay();
    if (pomodoroSeconds <= 0) {
      clearInterval(pomodoroInterval);
      pomodoroRunning = false;
      showToast('🍅 Pomodoro done! Time for a well-deserved break!');
      const s = document.getElementById('pomo-status');
      const b = document.getElementById('pomo-start-btn');
      if (s) s.textContent = '✅ Session complete! Take a break.';
      if (b) b.textContent = '▶ Start';
      pomodoroSeconds = 5 * 60;
      pomodoroTotal = 5 * 60;
      if (document.getElementById('pomo-mode')) document.getElementById('pomo-mode').value = '5';
      updatePomodoroDisplay();
    }
  }, 1000);
}

function resetPomodoro() {
  clearInterval(pomodoroInterval);
  pomodoroRunning = false;
  const modeEl = document.getElementById('pomo-mode');
  const mins = modeEl ? parseInt(modeEl.value) : 25;
  pomodoroSeconds = mins * 60;
  pomodoroTotal   = pomodoroSeconds;
  updatePomodoroDisplay();
  const btn = document.getElementById('pomo-start-btn');
  const status = document.getElementById('pomo-status');
  if (btn) btn.textContent = '▶ Start';
  if (status) status.textContent = 'Ready to focus';
}

function updatePomodoroDisplay() {
  const el   = document.getElementById('pomodoro-display');
  const ring = document.getElementById('pomo-ring');
  if (!el) { clearInterval(pomodoroInterval); return; }
  const m = Math.floor(pomodoroSeconds / 60);
  const s = pomodoroSeconds % 60;
  el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  // Update SVG ring
  if (ring) {
    const circumference = 301.6;
    const progress = pomodoroSeconds / pomodoroTotal;
    ring.style.strokeDashoffset = circumference * (1 - progress);
    ring.style.stroke = pomodoroSeconds <= 60 ? '#ef4444' : 'var(--primary)';
  }
}
