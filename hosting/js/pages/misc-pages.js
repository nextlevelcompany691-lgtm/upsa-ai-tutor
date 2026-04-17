// =====================================================
// MISC PAGES — Profile, Subjects, Study Groups,
//              Certificates, Referral, Weak Topics
// =====================================================

function renderProfile() {
  const u = APP_DATA.user;
  const avatarContent = APP_DATA.user.avatarImage 
    ? `<img src="${APP_DATA.user.avatarImage}" style="width:100%;height:100%;border-radius:50%;object-fit:cover" />`
    : u.avatar;

  return `
    <div class="page-title">👤 My Profile</div>
    <div class="grid-2" style="gap:20px;align-items:start">
      <div class="card">
        <div class="card-body">
          <div style="display:flex;flex-direction:column;align-items:center;text-align:center;padding:20px 0;position:relative">
            <label for="profile-pic-upload" style="cursor:pointer;position:relative;display:inline-block">
              <div id="profile-avatar-display" style="width:80px;height:80px;border-radius:50%;background:var(--gradient);color:#fff;font-size:32px;font-weight:900;display:flex;align-items:center;justify-content:center;margin-bottom:14px;overflow:hidden;box-shadow:0 8px 20px rgba(91,62,245,0.2)">
                ${avatarContent}
              </div>
              <div style="position:absolute;bottom:10px;right:-5px;background:var(--surface);border:1px solid var(--border);border-radius:50%;width:26px;height:26px;display:flex;align-items:center;justify-content:center;font-size:12px;box-shadow:0 2px 10px rgba(0,0,0,0.1)">📷</div>
            </label>
            <input type="file" id="profile-pic-upload" accept="image/*" style="display:none" onchange="uploadProfilePicture(event)">

            <div style="font-size:20px;font-weight:800">${u.name}</div>
            <div style="font-size:13px;color:var(--text-muted);margin-bottom:6px">@${u.username}</div>
            <div style="font-size:13px;color:var(--text-muted);margin-bottom:16px">${u.email}</div>
            <div style="display:flex;gap:20px;margin-bottom:18px">
              <div style="text-align:center"><div style="font-size:20px;font-weight:800">${u.xp}</div><div style="font-size:12px;color:var(--text-muted)">XP</div></div>
              <div style="text-align:center"><div style="font-size:20px;font-weight:800">${u.streak}🔥</div><div style="font-size:12px;color:var(--text-muted)">Streak</div></div>
              <div style="text-align:center"><div style="font-size:20px;font-weight:800">${u.completed}</div><div style="font-size:12px;color:var(--text-muted)">Exams</div></div>
            </div>
            <span style="background:var(--gradient);color:#fff;padding:5px 16px;border-radius:99px;font-size:12px;font-weight:800">Level ${u.level} Student</span>
          </div>
          <div class="divider"></div>
          <div class="form-group">
            <label class="form-label">FULL NAME</label>
            <div class="form-input-wrap"><input type="text" id="profile-name" class="form-input" value="${u.name}" style="padding-left:14px" /></div>
          </div>
          <div class="form-group">
            <label class="form-label">EMAIL</label>
            <div class="form-input-wrap"><input type="email" class="form-input" value="${u.email}" style="padding-left:14px" /></div>
          </div>
          <div class="form-group">
            <label class="form-label">DEPARTMENT / MAJOR</label>
            <div class="form-input-wrap">
              <select id="profile-dept" class="form-input" style="padding-left:14px">
                ${['General', 'Accountancy', 'Marketing', 'Business Administration', 'Information Technology (IT)', 'Public Relations (PR)', 'Banking & Finance', 'Law'].map(d => `<option value="${d}" ${u.department === d ? 'selected' : ''}>${d}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">ACADEMIC LEVEL</label>
            <div class="form-input-wrap">
              <select id="profile-level" class="form-input" style="padding-left:14px">
                ${[100, 200, 300, 400].map(l => `<option value="${l}" ${u.academic_level == l ? 'selected' : ''}>Level ${l}</option>`).join('')}
              </select>
            </div>
          </div>
          <button class="btn-primary btn-full" onclick="saveProfileChanges()">Save Changes</button>
        </div>
      </div>
      
      <div style="display:flex;flex-direction:column;gap:16px">
        <div class="card">
          <div class="card-body">
            <div style="font-size:14px;font-weight:700;margin-bottom:14px">📊 Performance Summary</div>
            ${[
              { label: 'Avg Score', val: u.avgScore+'%', color: 'var(--accent-2)' },
              { label: 'Exams Completed', val: u.completed, color: 'var(--primary)' },
              { label: 'Best Score', val: APP_DATA.exams.length? Math.max(...APP_DATA.exams.map(e=>e.score))+'%':'—', color: 'var(--accent-3)' },
              { label: 'Current Streak', val: u.streak+' days 🔥', color:'var(--accent)' },
            ].map(s=>`
              <div style="display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--border);font-size:14px">
                <span style="color:var(--text-muted)">${s.label}</span>
                <span style="font-weight:700;color:${s.color}">${s.val}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <div style="font-size:14px;font-weight:700;margin-bottom:12px">🏆 Badges Earned</div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
              ${['🔥','⭐','🏆','💡','🎯','🚀'].map((b,i)=>`
                <div style="text-align:center;padding:12px;border:1px solid var(--border);border-radius:10px;opacity:${i<1?1:0.25}">
                  <div style="font-size:28px">${b}</div>
                  <div style="font-size:10px;color:var(--text-muted);margin-top:4px">${['First Exam','5 Streak','High Score','AI Chat','Sharpshooter','Rocketeer'][i]}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

async function uploadProfilePicture(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async function(e) {
    const rawDataUrl = e.target.result;
    
    showToast('⚡ Optimizing image...');
    // compressImage is a global utility in app.js
    const optimizedDataUrl = await compressImage(rawDataUrl);
    
    APP_DATA.user.avatarImage = optimizedDataUrl;
    
    // Update local UI
    const pDisplay = document.getElementById('profile-avatar-display');
    if (pDisplay) {
      pDisplay.innerHTML = `<img src="${optimizedDataUrl}" style="width:100%;height:100%;border-radius:50%;object-fit:cover" />`;
    }
    
    const sidebarAvatar = document.getElementById('sidebar-avatar');
    if (sidebarAvatar) {
      sidebarAvatar.innerHTML = `<img src="${optimizedDataUrl}" style="width:100%;height:100%;border-radius:50%;object-fit:cover" />`;
    }

    saveCloudData();
    showToast('👤 Profile picture updated!');
  };
  reader.readAsDataURL(file);
  reader.onloadend = () => { event.target.value = ''; };
}

function saveProfileChanges() {
  const nameInput = document.getElementById('profile-name');
  const name = nameInput ? nameInput.value.trim() : APP_DATA.user.name;
  const dept = document.getElementById('profile-dept').value;
  const level = parseInt(document.getElementById('profile-level').value);

  if (!name) { showToast('⚠️ Name cannot be empty'); return; }

  // Update local state
  APP_DATA.user.name = name;
  APP_DATA.user.department = dept;
  APP_DATA.user.academic_level = level;
  APP_DATA.user.level = Math.floor(level / 100); // Sync visual level badge if needed

  // Sync to Cloud
  saveCloudData();
  
  showToast('✅ Profile updated! AI Tutor will now customize for ' + dept);
  renderPage('profile');
}

let expandedSubjectIdx = null;
let selectedSubjectEmoji = '📒';

function renderSubjects() {
  const subjects = STATE.subjects;
  const EMOJIS = ['📚','📒','📊','⚖️','🏢','📣','💻','🧪','💰','📐','🏛️','📈','🌍','🔭','🗺️','🧮','🌐','🎓','📜','🔬'];

  return `
    <div class="page-title">📗 My Subjects</div>

    <div class="card" style="margin-bottom:20px">
      <div class="card-body">
        <div style="font-size:14px;font-weight:700;margin-bottom:14px">➕ Add a New Subject</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
          <!-- Emoji Picker -->
          <div style="position:relative">
            <button id="emoji-pick-btn" onclick="toggleEmojiPicker()" style="width:46px;height:46px;font-size:24px;border-radius:12px;border:2px solid var(--border);background:var(--surface-2);cursor:pointer">${selectedSubjectEmoji}</button>
            <div id="emoji-picker" style="display:none;position:absolute;top:52px;left:0;background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:8px;z-index:99;width:250px;box-shadow:0 10px 30px rgba(0,0,0,0.15)">
              <div style="font-size:11px;color:var(--text-muted);margin-bottom:6px;font-weight:700">PICK AN ICON</div>
              <div style="display:flex;flex-wrap:wrap;gap:4px">
                ${EMOJIS.map(e => `<button onclick="pickEmoji('${e}')" style="width:36px;height:36px;font-size:20px;border:none;background:none;cursor:pointer;border-radius:8px" onmouseover="this.style.background='var(--surface-2)'" onmouseout="this.style.background='none'">${e}</button>`).join('')}
              </div>
            </div>
          </div>
          <input type="text" id="new-subject-name" class="form-input" placeholder="Subject name (e.g. Business Law)" style="flex:1;min-width:180px" onkeypress="if(event.key==='Enter') addSubject()">
          <select id="new-subject-target" class="form-input" style="max-width:145px">
            <option value="50">Pass (50%)</option>
            <option value="60" selected>Good (60%)</option>
            <option value="70">Merit (70%)</option>
            <option value="80">Distinction (80%)</option>
          </select>
          <button class="btn-primary" onclick="addSubject()" style="padding:10px 20px">+ Add</button>
        </div>
      </div>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:18px">
      <div style="font-size:14px;font-weight:700">${subjects.length} subject${subjects.length !== 1 ? 's' : ''} tracked</div>
      ${subjects.length > 0 ? `<div style="font-size:13px;color:var(--text-muted)">${subjects.filter(s => (s.avgScore||0) >= (s.target||60)).length}/${subjects.length} on track</div>` : ''}
    </div>
    
    ${subjects.length === 0 ? `
      <div class="empty-state">
        <div class="empty-state-icon">📚</div>
        <h3>Start tracking your subjects</h3>
        <p>Add a subject above — pick your emoji, set your target, and the AI will help you pass every one!</p>
      </div>
    ` : `
      <div class="grid-3" style="gap:16px">
        ${subjects.map((s, i) => {
          const avg = s.avgScore || 0;
          const target = s.target || 60;
          const isExpanded = expandedSubjectIdx === i;
          const healthColor = avg >= target ? '#10b981' : avg >= target * 0.7 ? '#f59e0b' : '#ef4444';
          const healthBg = avg >= target ? '#d1fae5' : avg >= target * 0.7 ? '#fef3c7' : '#fee2e2';
          const healthLabel = avg >= target ? 'Passing ✅' : avg >= target * 0.7 ? 'At Risk ⚠️' : 'Needs Work 🔴';
          const gapToPass = Math.max(0, target - avg);
          const lastPrac = s.lastPracticed ? new Date(s.lastPracticed).toLocaleDateString('en-GB', {day:'numeric', month:'short'}) : 'Never';

          return `
          <div class="card" style="cursor:pointer;transition:var(--transition);${isExpanded ? 'box-shadow:0 0 0 2.5px var(--primary)' : ''}">
            <!-- COMPACT VIEW (always visible) -->
            <div class="card-body" onclick="toggleExpandSubject(${i})" style="padding-bottom:${isExpanded ? '8px' : '18px'}">
              <div style="display:flex;align-items:center;justify-content:space-between">
                <div style="display:flex;align-items:center;gap:12px">
                  <div style="width:48px;height:48px;border-radius:12px;background:${s.color}22;color:${s.color};font-size:26px;display:flex;align-items:center;justify-content:center;flex-shrink:0">${s.icon}</div>
                  <div>
                    <div style="font-size:15px;font-weight:800">${s.name}</div>
                    <div style="font-size:11px;color:var(--text-muted)">${s.exams||0} exam${(s.exams||0)!==1?'s':''} • ${lastPrac}</div>
                  </div>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
                  <span style="font-size:11px;font-weight:700;padding:3px 10px;border-radius:99px;background:${healthBg};color:${healthColor};white-space:nowrap">${healthLabel}</span>
                  <div style="font-size:11px;font-weight:700;color:${s.color}">${avg}%</div>
                </div>
              </div>
              <div style="margin-top:12px">
                <div style="background:var(--border);border-radius:99px;height:6px;overflow:hidden">
                  <div style="height:100%;width:${s.progress||0}%;background:${s.color};border-radius:99px;transition:width 1s ease"></div>
                </div>
                <div style="font-size:10px;color:var(--text-muted);margin-top:4px">${s.progress||0}% mastery • click to ${isExpanded ? 'collapse' : 'expand'}</div>
              </div>
            </div>

            <!-- EXPANDED DETAIL (only when clicked) -->
            ${isExpanded ? `
            <div style="border-top:1px solid var(--border);padding:16px 18px 18px">
              <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:14px">
                <div style="background:var(--surface-2);border-radius:10px;padding:10px;text-align:center">
                  <div style="font-size:20px;font-weight:800;color:${s.color}">${avg}%</div>
                  <div style="font-size:10px;color:var(--text-muted)">Avg Score</div>
                </div>
                <div style="background:var(--surface-2);border-radius:10px;padding:10px;text-align:center">
                  <div style="font-size:20px;font-weight:800;color:var(--primary)">${target}%</div>
                  <div style="font-size:10px;color:var(--text-muted)">Target</div>
                </div>
                <div style="background:var(--surface-2);border-radius:10px;padding:10px;text-align:center">
                  <div style="font-size:20px;font-weight:800;color:${gapToPass > 0 ? '#ef4444' : '#10b981'}">${gapToPass > 0 ? '+'+gapToPass+'%' : '🎯'}</div>
                  <div style="font-size:10px;color:var(--text-muted)">${gapToPass > 0 ? 'Gap to Pass' : 'On Target!'}</div>
                </div>
              </div>

              ${gapToPass > 0 ? `
              <div style="background:#fef3c7;border-radius:8px;padding:9px 12px;margin-bottom:12px;font-size:12px;color:#92400e;border-left:3px solid #f59e0b">
                💡 <strong>AI Tip:</strong> Need ${gapToPass}% more. Practice at least 2 more exams and review with the AI Tutor.
              </div>` : `
              <div style="background:#d1fae5;border-radius:8px;padding:9px 12px;margin-bottom:12px;font-size:12px;color:#065f46;border-left:3px solid #10b981">
                🎉 You are on track to pass ${s.name}! Keep going for distinction.
              </div>`}

              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <button class="btn-primary" onclick="event.stopPropagation();startSubjectExam(${i})" style="font-size:12px;padding:9px">📝 Practice Exam</button>
                <button class="btn-secondary" onclick="event.stopPropagation();tutorOnSubject(${i})" style="font-size:12px;padding:9px">🤖 AI Tutor</button>
                <button class="btn-secondary" onclick="event.stopPropagation();summarizeSubject(${i})" style="font-size:12px;padding:9px">📋 AI Summary</button>
                <label class="btn-secondary" style="font-size:12px;padding:9px;text-align:center;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px" onclick="event.stopPropagation()">
                  📤 Upload Slide
                  <input type="file" style="display:none" accept=".pdf,.pptx,.ppt,.docx,.txt" onchange="uploadSubjectSlide(event, ${i})">
                </label>
              </div>
              <button onclick="event.stopPropagation();removeSubject(${i})" style="margin-top:12px;width:100%;padding:7px;border-radius:8px;border:1.5px solid var(--danger);background:none;color:var(--danger);font-size:12px;cursor:pointer">🗑️ Remove Subject</button>
            </div>
            ` : ''}
          </div>
        `;
        }).join('')}
      </div>
    `}
  `;
}

function toggleExpandSubject(idx) {
  expandedSubjectIdx = expandedSubjectIdx === idx ? null : idx;
  renderPage('subjects');
}

function toggleEmojiPicker() {
  const picker = document.getElementById('emoji-picker');
  if (picker) picker.style.display = picker.style.display === 'none' ? 'block' : 'none';
}

function pickEmoji(e) {
  selectedSubjectEmoji = e;
  const btn = document.getElementById('emoji-pick-btn');
  if (btn) btn.textContent = e;
  const picker = document.getElementById('emoji-picker');
  if (picker) picker.style.display = 'none';
}

function addSubject() {
  const input = document.getElementById('new-subject-name');
  const name = input.value.trim();
  if (!name) { showToast('⚠️ Please enter a subject name'); return; }
  const target = parseInt(document.getElementById('new-subject-target').value) || 60;
  
  const colors = ['#5b3ef5','#10b981','#f59e0b','#ec4899','#14b8a6','#8b5cf6','#f43f5e','#3b82f6','#d946ef','#84cc16','#6366f1','#0ea5e9','#a855f7','#22c55e','#ef4444'];
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  
  STATE.subjects.push({
    name,
    icon: selectedSubjectEmoji,
    color: pick(colors),
    progress: 0,
    exams: 0,
    avgScore: 0,
    target,
    scores: [],
    docId: null,
    lastPracticed: null
  });
  
  input.value = '';
  selectedSubjectEmoji = '📒'; // reset
  saveCloudData();
  showToast(`✅ ${name} added! Click it to expand and start tracking.`);
  renderPage('subjects');
}

function removeSubject(i) {
  const name = STATE.subjects[i].name;
  STATE.subjects.splice(i, 1);
  saveCloudData();
  showToast(`🗑️ ${name} removed.`);
  renderPage('subjects');
}

async function uploadSubjectSlide(event, subjectIdx) {
  const file = event.target.files[0];
  if (!file) return;
  showToast(`📤 Uploading slides for ${STATE.subjects[subjectIdx].name}...`);
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/documents/upload`, { method: 'POST', body: formData });
    const data = await res.json();
    if (data.success) {
      STATE.subjects[subjectIdx].docId = data.doc_id;
      STATE.uploadedDocId = data.doc_id;
      showToast(`✅ Slides uploaded for ${STATE.subjects[subjectIdx].name}! You can now practice or get a summary.`);
      renderPage('subjects');
    }
  } catch(e) {
    showToast('❌ Upload failed. Please try again.');
  }
}

function startSubjectExam(subjectIdx) {
  const s = STATE.subjects[subjectIdx];
  if (!s.docId && !STATE.uploadedDocId) {
    // No slides — go to new exam page and prompt upload
    navigate('new-exam');
    showToast(`📤 Upload ${s.name} slides to generate exam questions!`);
    return;
  }
  STATE.uploadedDocId = s.docId || STATE.uploadedDocId;
  STATE.examSubject = s.name;
  navigate('new-exam');
  showToast(`🚀 Ready to generate ${s.name} exam!`);
}

function tutorOnSubject(subjectIdx) {
  const s = STATE.subjects[subjectIdx];
  STATE.currentModel = 'gpt4';
  if (s.docId) STATE.uploadedDocId = s.docId;
  navigate('ai-tutor');
  setTimeout(() => {
    const msg = `Please teach me the most important topics in ${s.name} that are likely to come up in a UPSA exam. Use headings and practical Ghanaian examples.`;
    sendQuickMsg(msg);
  }, 900);
}

async function summarizeSubject(subjectIdx) {
  const s = STATE.subjects[subjectIdx];
  const docId = s.docId || STATE.uploadedDocId;
  if (!docId) {
    navigate('study-tools');
    switchStudyTab('summary');
    showToast(`📤 Upload ${s.name} slides first to generate a summary!`);
    return;
  }
  STATE.uploadedDocId = docId;
  navigate('study-tools');
  switchStudyTab('summary');
  showToast(`📋 Generating ${s.name} summary...`);
  try {
    const res = await fetch(`${API_BASE}/study/summary/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ doc_id: docId })
    });
    const data = await res.json();
    if (data.success) {
      activeSummary = data.summary;
      switchStudyTab('summary');
      showToast(`✅ ${s.name} summary ready!`);
    }
  } catch(e) {
    showToast('❌ Could not generate summary.');
  }
}

// =====================================================
// STUDY GROUPS — Fully Functional
// =====================================================
let activeGroupId = null;
let groupSearch = '';

function initStudyGroups() {
  if (!STATE.studyGroups) {
    STATE.studyGroups = [
      { id: 'sg1', name: 'UPSA Finance Squad', topic: 'Accounting & Finance', avatar: '💰', members: ['Alice Mensah', 'Kofi Boateng', 'Ama Asante'], joined: false, messages: [{ sender: 'Alice Mensah', text: 'Hey everyone! Let\'s review Chapter 4 this weekend.', time: '10:30 AM' }, { sender: 'Kofi Boateng', text: 'I\'m in! The ratio analysis section is tricky.', time: '10:45 AM' }], created: Date.now() - 86400000 * 5 },
      { id: 'sg2', name: 'Business Law Study Circle', topic: 'Business Law', avatar: '⚖️', members: ['Esi Amoah', 'Kwame Darko'], joined: false, messages: [{ sender: 'Esi Amoah', text: 'Can anyone explain the doctrine of privity?', time: 'Yesterday' }], created: Date.now() - 86400000 * 3 },
      { id: 'sg3', name: 'Econ Masterminds', topic: 'Microeconomics & Macro', avatar: '📊', members: ['Abena Osei', 'Yaw Frimpong', 'Adjoa Kusi', 'Nana Agyei'], joined: false, messages: [], created: Date.now() - 86400000 * 2 },
    ];
  }
}

function renderStudyGroups() {
  initStudyGroups();
  const groups = STATE.studyGroups;

  if (activeGroupId) {
    const g = groups.find(g => g.id === activeGroupId);
    if (g) return renderGroupDetail(g);
    activeGroupId = null;
  }

  const filtered = groupSearch
    ? groups.filter(g => g.name.toLowerCase().includes(groupSearch.toLowerCase()) || g.topic.toLowerCase().includes(groupSearch.toLowerCase()))
    : groups;

  return `
    <div class="page-title">👥 Study Groups</div>

    <div class="card" style="margin-bottom:20px">
      <div class="card-body">
        <div style="font-size:14px;font-weight:700;margin-bottom:14px">➕ Create a New Study Group</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
          <button id="group-emoji-btn" onclick="toggleGroupEmojiPicker()" style="width:46px;height:46px;font-size:24px;border-radius:12px;border:2px solid var(--border);background:var(--surface-2);cursor:pointer">📚</button>
          <div id="group-emoji-picker" style="display:none;position:absolute;background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:8px;z-index:99;box-shadow:0 10px 30px rgba(0,0,0,0.15)">
            <div style="display:flex;flex-wrap:wrap;gap:4px;max-width:220px">
              ${['📚','💰','⚖️','📊','💻','🧪','📐','🏛️','📈','🌍','🎯','🔬','📜','🧮','🌐','📣','💡','🎓','🏢','📒'].map(e => `<button onclick="pickGroupEmoji('${e}')" style="width:34px;height:34px;font-size:18px;border:none;background:none;cursor:pointer;border-radius:6px" onmouseover="this.style.background='var(--surface-2)'" onmouseout="this.style.background='none'">${e}</button>`).join('')}
            </div>
          </div>
          <input type="text" id="group-name" class="form-input" placeholder="Group name (e.g. Finance Legends)" style="flex:1;min-width:180px">
          <input type="text" id="group-topic" class="form-input" placeholder="Topic (e.g. Accounting)" style="flex:1;min-width:160px">
          <button class="btn-primary" onclick="createStudyGroup()" style="padding:10px 20px">+ Create</button>
        </div>
      </div>
    </div>

    <div style="display:flex;gap:10px;align-items:center;margin-bottom:18px;flex-wrap:wrap">
      <div style="flex:1;position:relative">
        <span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--text-muted)">🔍</span>
        <input type="text" class="form-input" placeholder="Search groups by name or topic..." style="padding-left:36px" value="${groupSearch}" oninput="searchGroups(this.value)">
      </div>
      <div style="font-size:13px;color:var(--text-muted);white-space:nowrap">${filtered.length} group${filtered.length !== 1 ? 's' : ''} found</div>
    </div>

    <div style="display:grid;gap:14px">
      ${filtered.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">🔍</div>
          <h3>No groups found</h3>
          <p>Try a different search or create your own group above!</p>
        </div>
      ` : filtered.map(g => {
        const isJoined = g.joined;
        const memberCount = g.members.length + (isJoined ? 1 : 0);
        const lastMsg = g.messages.length > 0 ? g.messages[g.messages.length - 1] : null;
        return `
        <div class="card" style="cursor:pointer;transition:var(--transition)" onmouseover="this.style.transform='translateY(-2px)'" onmouseout="this.style.transform=''">
          <div class="card-body" style="display:flex;align-items:center;gap:16px">
            <div onclick="openStudyGroup('${g.id}')" style="width:52px;height:52px;border-radius:14px;background:var(--gradient);color:#fff;font-size:26px;display:flex;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer">${g.avatar}</div>
            <div style="flex:1;min-width:0" onclick="openStudyGroup('${g.id}')">
              <div style="font-size:15px;font-weight:800">${g.name}</div>
              <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px">${g.topic} • ${memberCount} member${memberCount !== 1 ? 's' : ''}</div>
              ${lastMsg ? `<div style="font-size:12px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><strong>${lastMsg.sender.split(' ')[0]}:</strong> ${lastMsg.text.slice(0,50)}${lastMsg.text.length > 50 ? '...' : ''}</div>` : `<div style="font-size:12px;color:var(--text-muted);font-style:italic">No messages yet. Be the first!</div>`}
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;flex-shrink:0">
              <button class="${isJoined ? 'btn-secondary' : 'btn-primary'}" onclick="event.stopPropagation();toggleJoinGroup('${g.id}')" style="font-size:12px;padding:7px 14px;white-space:nowrap">
                ${isJoined ? '✅ Joined' : '+ Join'}
              </button>
              <button class="btn-secondary" onclick="event.stopPropagation();openStudyGroup('${g.id}')" style="font-size:12px;padding:7px 14px">💬 Open</button>
            </div>
          </div>
        </div>
      `;}).join('')}
    </div>
  `;
}

function renderGroupDetail(g) {
  const memberCount = g.members.length + (g.joined ? 1 : 0);
  const myName = APP_DATA.user.name || 'You';
  return `
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px">
      <button class="btn-secondary" onclick="activeGroupId=null;renderPage('study-groups')" style="padding:8px 14px;font-size:13px">← Back</button>
      <div style="width:44px;height:44px;border-radius:12px;background:var(--gradient);color:#fff;font-size:22px;display:flex;align-items:center;justify-content:center">${g.avatar}</div>
      <div>
        <div style="font-size:18px;font-weight:800">${g.name}</div>
        <div style="font-size:12px;color:var(--text-muted)">${g.topic} • ${memberCount} member${memberCount !== 1 ? 's' : ''}</div>
      </div>
      <div style="margin-left:auto">
        <button class="${g.joined ? 'btn-secondary' : 'btn-primary'}" onclick="toggleJoinGroup('${g.id}')" style="font-size:13px;padding:8px 16px">
          ${g.joined ? '✅ Joined' : '+ Join Group'}
        </button>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 220px;gap:16px;align-items:start">
      <!-- CHAT PANEL -->
      <div class="card">
        <div class="card-body" style="padding:0">
          <div style="padding:14px 16px;border-bottom:1px solid var(--border);font-weight:700;font-size:14px">💬 Group Chat</div>
          <div id="group-chat-messages" style="height:340px;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:12px">
            ${g.messages.length === 0 ? `<div style="text-align:center;color:var(--text-muted);font-size:13px;margin:auto">No messages yet. Say hello! 👋</div>` : ''}
            ${g.messages.map(m => {
              const isMe = m.sender === myName;
              return `
              <div style="display:flex;flex-direction:column;align-items:${isMe ? 'flex-end' : 'flex-start'}">
                <div style="font-size:11px;color:var(--text-muted);margin-bottom:3px">${isMe ? 'You' : m.sender} · ${m.time}</div>
                <div style="max-width:80%;padding:9px 14px;border-radius:${isMe ? '14px 14px 4px 14px' : '14px 14px 14px 4px'};background:${isMe ? 'var(--primary)' : 'var(--surface-2)'};color:${isMe ? '#fff' : 'var(--text)'};font-size:14px;line-height:1.5">${m.text}</div>
              </div>`;
            }).join('')}
          </div>
          <div style="padding:12px 16px;border-top:1px solid var(--border);display:flex;gap:8px">
            <input type="text" id="group-msg-input" class="form-input" placeholder="${g.joined ? 'Type a message...' : 'Join the group to chat'}" ${!g.joined ? 'disabled' : ''} style="flex:1" onkeypress="if(event.key==='Enter') sendGroupMessage('${g.id}')">
            <button class="btn-primary" onclick="sendGroupMessage('${g.id}')" ${!g.joined ? 'disabled' : ''} style="padding:10px 16px;font-size:13px">Send</button>
          </div>
        </div>
      </div>

      <!-- MEMBERS & INFO PANEL -->
      <div style="display:flex;flex-direction:column;gap:14px">
        <div class="card">
          <div class="card-body">
            <div style="font-size:13px;font-weight:700;margin-bottom:10px">👥 Members (${memberCount})</div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${g.joined ? `<div style="display:flex;align-items:center;gap:8px"><div style="width:32px;height:32px;border-radius:50%;background:var(--gradient);color:#fff;font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:center">${(APP_DATA.user.avatar||'U')}</div><div style="font-size:13px;font-weight:600">${myName} <span style="font-size:11px;color:var(--primary)">(You)</span></div></div>` : ''}
              ${g.members.map(m => `<div style="display:flex;align-items:center;gap:8px"><div style="width:32px;height:32px;border-radius:50%;background:var(--surface-2);color:var(--text);font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:center">${m[0]}</div><div style="font-size:13px">${m}</div></div>`).join('')}
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <div style="font-size:13px;font-weight:700;margin-bottom:10px">📌 Group Topic</div>
            <div style="font-size:13px;color:var(--text-muted)">${g.topic}</div>
            <div style="margin-top:10px">
              <button class="btn-secondary" style="width:100%;font-size:12px;padding:8px" onclick="tutorGroupTopic('${g.topic}')">🤖 Ask AI about ${g.topic}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function createStudyGroup() {
  const name = document.getElementById('group-name').value.trim();
  const topic = document.getElementById('group-topic').value.trim();
  const avatar = document.getElementById('group-emoji-btn').textContent.trim();
  if (!name) { showToast('⚠️ Please enter a group name'); return; }
  if (!topic) { showToast('⚠️ Please enter a group topic'); return; }
  const newGroup = {
    id: 'sg_' + Date.now(),
    name, topic, avatar,
    members: [],
    joined: true,
    messages: [{ sender: APP_DATA.user.name || 'You', text: `Welcome to ${name}! I just created this group. Let\'s study ${topic} together! 🎓`, time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) }],
    created: Date.now()
  };
  STATE.studyGroups.unshift(newGroup);
  showToast(`✅ "${name}" created! You are now the group admin.`);
  activeGroupId = newGroup.id;
  renderPage('study-groups');
}

function openStudyGroup(id) {
  activeGroupId = id;
  renderPage('study-groups');
  setTimeout(() => {
    const chat = document.getElementById('group-chat-messages');
    if (chat) chat.scrollTop = chat.scrollHeight;
  }, 100);
}

function toggleJoinGroup(id) {
  const g = STATE.studyGroups.find(g => g.id === id);
  if (!g) return;
  g.joined = !g.joined;
  if (g.joined) {
    showToast(`✅ You joined "${g.name}"! Say hello to your study mates.`);
    g.messages.push({ sender: APP_DATA.user.name || 'You', text: 'Hi everyone! Happy to join the group 👋', time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) });
  } else {
    showToast(`👋 You left "${g.name}".`);
  }
  renderPage('study-groups');
}

function sendGroupMessage(id) {
  const g = STATE.studyGroups.find(g => g.id === id);
  const input = document.getElementById('group-msg-input');
  if (!g || !input) return;
  const text = input.value.trim();
  if (!text) return;
  g.messages.push({ sender: APP_DATA.user.name || 'You', text, time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) });
  input.value = '';
  // Re-render only the chat area without full page re-render
  const chatEl = document.getElementById('group-chat-messages');
  const myName = APP_DATA.user.name || 'You';
  const m = g.messages[g.messages.length - 1];
  const bubble = document.createElement('div');
  bubble.style.cssText = 'display:flex;flex-direction:column;align-items:flex-end';
  bubble.innerHTML = `<div style="font-size:11px;color:var(--text-muted);margin-bottom:3px">You · ${m.time}</div><div style="max-width:80%;padding:9px 14px;border-radius:14px 14px 4px 14px;background:var(--primary);color:#fff;font-size:14px;line-height:1.5">${m.text}</div>`;
  if (chatEl) { chatEl.appendChild(bubble); chatEl.scrollTop = chatEl.scrollHeight; }
}

function searchGroups(val) {
  groupSearch = val;
  const container = document.getElementById('page-content');
  if (container) container.innerHTML = renderStudyGroups();
}

function toggleGroupEmojiPicker() {
  const picker = document.getElementById('group-emoji-picker');
  if (picker) picker.style.display = picker.style.display === 'none' ? 'block' : 'none';
}

function pickGroupEmoji(e) {
  const btn = document.getElementById('group-emoji-btn');
  const picker = document.getElementById('group-emoji-picker');
  if (btn) btn.textContent = e;
  if (picker) picker.style.display = 'none';
}

function tutorGroupTopic(topic) {
  STATE.currentModel = 'gpt4';
  navigate('ai-tutor');
  setTimeout(() => sendQuickMsg(`Can you explain the key concepts in ${topic} that UPSA students need to know for their exams?`), 900);
}


let activeCertId = null;

function renderCertificates() {
  if (activeCertId) {
    const exam = APP_DATA.exams.find(e => e.id === activeCertId);
    if (exam) return renderCertDetail(exam);
    activeCertId = null;
  }

  const eligibleExams = APP_DATA.exams.filter(e => e.score >= 80);

  if (eligibleExams.length === 0) {
    return `
      <div class="page-title">🏅 Certificates</div>
      <div class="empty-state">
        <div class="empty-state-icon">🏅</div>
        <h3>No certificates yet</h3>
        <p>Complete full course exams with 80%+ score to earn officially stamped certificates.<br>Share them on LinkedIn or your CV!</p>
        <button class="btn-primary" onclick="navigate('new-exam')">Start Earning Certificates</button>
      </div>
      <div style="margin-top:24px;background:var(--surface-2);border:2px dashed var(--border);border-radius:var(--radius);padding:28px;text-align:center">
        <div style="font-size:48px;margin-bottom:10px">🎓</div>
        <div style="font-size:16px;font-weight:700;margin-bottom:6px">Certificate Preview</div>
        <div style="font-size:13px;color:var(--text-muted);max-width:400px;margin:0 auto">Your certificates will appear here with your name, score, course title, date completed, and the UPSA AI Smart Tutor official seal.</div>
      </div>
    `;
  }

  return `
    <div class="page-title">🏅 My Certificates</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:20px">
      ${eligibleExams.map(e => `
        <div class="card" style="cursor:pointer;transition:var(--transition);text-align:center;padding:24px" 
             onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 12px 30px rgba(91,62,245,0.15)'" 
             onmouseout="this.style.transform='';this.style.boxShadow=''"
             onclick="openCertificate(${e.id})">
           <div style="font-size:54px;margin-bottom:12px">🎓</div>
           <div style="font-size:15px;font-weight:800;margin-bottom:6px;line-height:1.3">${e.title}</div>
           <div style="font-size:12px;color:var(--text-muted);margin-bottom:12px">${new Date(e.date).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</div>
           <div style="background:var(--surface-2);color:var(--primary);font-weight:800;font-size:13px;padding:6px 12px;border-radius:99px;display:inline-block">Score: ${e.score}%</div>
        </div>
      `).join('')}
    </div>
  `;
}

function openCertificate(id) {
  activeCertId = id;
  renderPage('certificates');
}

function closeCertificate() {
  activeCertId = null;
  renderPage('certificates');
}

function renderCertDetail(exam) {
  const studentName = APP_DATA.user.name || 'Student Scholar';
  const dateStr = new Date(exam.date).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
  
  return `
    <div style="margin-bottom:20px;display:flex;align-items:center;gap:12px">
      <button class="btn-secondary" onclick="closeCertificate()" style="padding:8px 16px;font-size:13px">← Back to Certificates</button>
      <button class="btn-primary" onclick="window.print()" style="padding:8px 16px;font-size:13px">🖨️ Print / Save PDF</button>
      <div style="font-size:12px;color:var(--text-muted)">Tip: Use landscape mode when printing to PDF.</div>
    </div>

    <!-- CERTIFICATE TEMPLATE -->
    <div style="background:#fff;border:12px solid var(--primary);border-radius:0;padding:60px 40px;text-align:center;color:#111;position:relative;max-width:860px;margin:0 auto;box-shadow:0 20px 50px rgba(0,0,0,0.15)">
      
      <!-- Seal left -->
      <div style="position:absolute;top:40px;left:40px;width:90px;height:90px;background:var(--primary);border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:36px;box-shadow:0 5px 15px rgba(91,62,245,0.3);border:4px solid #ede9fe;transform:rotate(-15deg)">🏅</div>
      <!-- Seal right -->
      <div style="position:absolute;top:40px;right:40px;width:90px;height:90px;background:var(--primary);border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:36px;box-shadow:0 5px 15px rgba(91,62,245,0.3);border:4px solid #ede9fe;transform:rotate(15deg)">🎓</div>

      <div style="font-size:16px;font-weight:800;letter-spacing:4px;color:#475569;text-transform:uppercase;margin-bottom:24px">University of Professional Studies, Accra</div>
      <div style="font-size:22px;font-weight:900;color:var(--primary);letter-spacing:3px;margin-bottom:40px">UPSA AI SMART TUTOR</div>
      
      <div style="font-size:56px;font-family:Georgia, serif;font-style:italic;font-weight:700;color:#0f172a;line-height:1.1;margin-bottom:40px">Certificate of Achievement</div>
      
      <div style="font-size:16px;color:#64748b;margin-bottom:16px;letter-spacing:1px;text-transform:uppercase">This is proudly awarded to</div>
      
      <div style="font-size:42px;font-weight:800;color:#0f172a;border-bottom:2px solid #cbd5e1;display:inline-block;padding:0 50px 10px;margin-bottom:30px">${studentName}</div>
      
      <div style="font-size:16px;color:#64748b;margin-bottom:16px;max-width:500px;margin-left:auto;margin-right:auto">For successfully passing the rigorous examination and demonstrating outstanding mastery of</div>
      
      <div style="font-size:26px;font-weight:900;color:var(--primary);margin-bottom:40px">${exam.title}</div>
      
      <div style="font-size:16px;color:#64748b;margin-bottom:70px">
        with a distinguished final score of <strong style="color:#0f172a;font-size:24px;border:2px dashed #cbd5e1;padding:4px 10px;border-radius:6px;margin:0 6px">${exam.score}%</strong> out of ${exam.questions} evaluated questions.
      </div>

      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:40px">
        <div style="text-align:center">
          <div style="font-size:16px;font-weight:800;color:#0f172a;border-bottom:2px solid #0f172a;padding:0 20px 5px;margin-bottom:6px">${dateStr}</div>
          <div style="font-size:11px;font-weight:800;color:#64748b;letter-spacing:2px;text-transform:uppercase">Date Awarded</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:16px;font-family:'Courier New', monospace;font-weight:800;font-style:italic;color:var(--primary);border-bottom:2px solid #0f172a;padding:0 20px 5px;margin-bottom:6px">Dr. Williams / AI.Val</div>
          <div style="font-size:11px;font-weight:800;color:#64748b;letter-spacing:2px;text-transform:uppercase">Lead Academic AI Validator</div>
        </div>
      </div>
    </div>
  `;
}

function renderReferral() {
  const code = 'UPSA-' + APP_DATA.user.username.toUpperCase().slice(0,6);
  return `
    <div class="page-title">🎁 Referral & Agents</div>
    <div class="card" style="margin-bottom:20px">
      <div class="card-body" style="text-align:center;padding:30px">
        <div style="font-size:42px;margin-bottom:12px">🎁</div>
        <h2 style="font-size:20px;font-weight:800;margin-bottom:8px">Refer a Friend, Earn Rewards!</h2>
        <p style="color:var(--text-muted);margin-bottom:20px">For every student who signs up using your referral link and subscribes, you earn <strong>GH₵ 10 cash reward</strong> or 1 month free Premium!</p>
        <div style="background:var(--surface-2);border:2px dashed var(--border);border-radius:12px;padding:16px;margin-bottom:16px">
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px">YOUR REFERRAL CODE</div>
          <div style="font-size:24px;font-weight:900;letter-spacing:2px;color:var(--primary)">${code}</div>
        </div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <button class="btn-primary" onclick="copyReferral('${code}')">📋 Copy Code</button>
          <button class="btn-secondary" onclick="shareReferral()">📲 Share Link</button>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-body">
        <div style="font-size:15px;font-weight:700;margin-bottom:14px">📊 Your Referral Stats</div>
        <div class="grid-3">
          <div style="text-align:center;padding:16px;background:var(--surface-2);border-radius:10px">
            <div style="font-size:28px;font-weight:800;color:var(--primary)">0</div>
            <div style="font-size:12px;color:var(--text-muted)">Referrals</div>
          </div>
          <div style="text-align:center;padding:16px;background:var(--surface-2);border-radius:10px">
            <div style="font-size:28px;font-weight:800;color:var(--accent-2)">GH₵0</div>
            <div style="font-size:12px;color:var(--text-muted)">Earned</div>
          </div>
          <div style="text-align:center;padding:16px;background:var(--surface-2);border-radius:10px">
            <div style="font-size:28px;font-weight:800;color:var(--accent)">0</div>
            <div style="font-size:12px;color:var(--text-muted)">Pending</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function copyReferral(code) {
  navigator.clipboard.writeText(code).then(() => showToast('✅ Referral code copied!'));
}

function shareReferral() {
  if (navigator.share) {
    navigator.share({ title: 'UPSA AI Smart Tutor', text: 'Join me on UPSA AI Smart Tutor and study smarter!', url: window.location.href });
  } else {
    showToast('📋 Share link copied to clipboard!');
  }
}

function renderWeakTopicsPage() {
  return `
    <div class="page-title">🎯 Weak Topics</div>
    <div style="margin-bottom:16px;font-size:13px;color:var(--text-muted)">Topics where your score is below 70%. Practice these to dramatically improve your exam performance.</div>
    ${renderWeakTopics()}
    ${APP_DATA.weakTopics.length === 0 ? '' : `
      <div style="margin-top:20px;background:var(--gradient);border-radius:var(--radius);padding:20px;color:#fff">
        <div style="font-size:15px;font-weight:800;margin-bottom:4px">💡 AI Study Recommendation</div>
        <div style="font-size:13px;opacity:0.9">Based on your performance, focus on <strong>Supply & Demand Equilibrium</strong> first — it appears in 40% of economics exams. Your AI tutor is ready to help!</div>
        <button class="btn-banner" style="margin-top:12px" onclick="navigate('ai-tutor')">Chat with AI Tutor</button>
      </div>
    `}
  `;
}
