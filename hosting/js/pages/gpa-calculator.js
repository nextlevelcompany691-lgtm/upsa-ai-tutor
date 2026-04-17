// =====================================================
// UPSA CGPA & FGPA CALCULATOR PAGE
// =====================================================
const UPSA_GRADE_POINTS = {
  'A': 4.00, 'B+': 3.50, 'B': 3.00,
  'C+': 2.50, 'C': 2.00, 'D+': 1.50,
  'D': 1.00, 'F': 0.00
};

// No local state here — using STATE.pastCredits, etc. from data.js


function renderGPACalculator() {
  const rows = STATE.gpaRows;
  const { semesterGPA, semesterCredits, totalPoints } = calculateSemesterGPA(rows);
  
  // Calculate CGPA / FGPA
  const totalCumCredits = STATE.pastCredits + semesterCredits;
  const totalCumPoints  = (STATE.pastCGPA * STATE.pastCredits) + totalPoints;
  const cgpa = totalCumCredits > 0 ? (totalCumPoints / totalCumCredits) : 0;
  
  const classification = getUPSAClassification(cgpa);


  // Save to global app profile
  APP_DATA.user.currentGpa = cgpa;

  return `
    <div class="page-title">📊 UPSA CGPA & FGPA Calculator</div>

    <div class="gpa-grid">
      <!-- Left Column: Inputs -->
      <div>
        <div class="card" style="margin-bottom:16px">
          <div class="card-body">
            <div style="font-size:15px;font-weight:800;margin-bottom:12px;display:flex;align-items:center;gap:8px">
              <span>⏮️ Past Semesters (For CGPA/FGPA)</span>
            </div>
            <div style="display:flex;gap:12px">
              <div style="flex:1">
                <label class="form-label" style="font-size:11px">PREVIOUS CUMULATIVE CREDITS</label>
                <input type="number" class="form-input" placeholder="e.g. 60" value="${STATE.pastCredits || ''}" oninput="updatePastStats('credits', this.value)" style="padding-left:14px">
              </div>
              <div style="flex:1">
                <label class="form-label" style="font-size:11px">PREVIOUS CGPA</label>
                <input type="number" step="0.01" class="form-input" placeholder="e.g. 3.45" value="${STATE.pastCGPA || ''}" oninput="updatePastStats('cgpa', this.value)" style="padding-left:14px">
              </div>

            </div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:8px">Leave blank if you are a Level 100 first-semester student.</div>
          </div>
        </div>

        <div class="card" style="margin-bottom:16px">
          <div class="card-body">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
              <div style="font-size:15px;font-weight:800">📝 Current Semester Courses</div>
              <button class="btn-primary" onclick="addGPARow()" style="padding:8px 14px;font-size:12px;border-radius:8px">+ Add Course</button>
            </div>

            <table class="gpa-table" style="width:100%;text-align:left;border-collapse:collapse">
              <thead>
                <tr style="border-bottom:2px solid var(--border);font-size:12px;color:var(--text-muted)">
                  <th style="padding-bottom:8px;width:40%">Course Name</th>
                  <th style="padding-bottom:8px;width:20%">Credits</th>
                  <th style="padding-bottom:8px;width:25%">Grade</th>
                  <th style="padding-bottom:8px;width:10%">Pts</th>
                  <th style="padding-bottom:8px;width:5%"></th>
                </tr>
              </thead>
              <tbody id="gpa-tbody">
                ${rows.map((row, i) => `
                  <tr style="border-bottom:1px solid var(--border)">
                    <td style="padding:8px 0"><input type="text" class="form-input" style="padding:6px 12px;font-size:13px;border-radius:6px" value="${row.course}" placeholder="Course" oninput="STATE.gpaRows[${i}].course = this.value" /></td>
                    <td style="padding:8px 4px">
                      <select class="form-input" style="padding:6px 12px;font-size:13px;border-radius:6px" onchange="updateRowAndRefresh(${i}, 'credits', parseInt(this.value))">
                        ${[1,2,3,4,5,6].map(c => `<option value="${c}" ${row.credits === c ? 'selected' : ''}>${c}</option>`).join('')}
                      </select>
                    </td>
                    <td style="padding:8px 4px">
                      <select class="form-input" style="padding:6px 12px;font-size:13px;border-radius:6px" onchange="updateRowAndRefresh(${i}, 'grade', this.value)">
                        <option value="">--</option>
                        ${Object.keys(UPSA_GRADE_POINTS).map(g => `<option value="${g}" ${row.grade === g ? 'selected' : ''}>${g}</option>`).join('')}
                      </select>
                    </td>
                    <td id="row-pts-${i}" style="padding:8px 0;font-weight:800;color:var(--primary);font-size:13px;text-align:center">
                      ${row.grade ? UPSA_GRADE_POINTS[row.grade].toFixed(1) : '-'}
                    </td>
                    <td style="padding:8px 0;text-align:right">
                      <button onclick="removeGPARow(${i})" title="Remove" style="background:none;border:none;cursor:pointer;font-size:16px;color:var(--danger)">🗑️</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- TARGET HITTER FEATURE -->
        <div class="card" style="border:1px solid var(--primary);box-shadow:0 8px 24px rgba(91, 62, 245, 0.1)">
          <div class="card-body">
            <div style="font-size:15px;font-weight:800;margin-bottom:10px;display:flex;align-items:center;gap:8px;color:var(--primary)">
              <span>🎯 GPA Target Hitter</span>
            </div>
            <div style="display:flex;gap:12px;align-items:center">
              <div style="flex:1">
                <label class="form-label" style="font-size:11px">YOUR GOAL / TARGET CGPA</label>
                <input type="number" step="0.01" max="4.0" class="form-input" placeholder="e.g. 3.60 for First Class" value="${STATE.targetCGPA || ''}" oninput="updateTargetCGPA(this.value)" style="padding-left:14px;border-color:var(--primary)">
              </div>
            </div>
            <div id="target-hitter-result" style="margin-top:12px;font-size:13px;padding:14px;border-radius:8px;background:var(--surface-2);color:var(--text-muted);line-height:1.5">
              ${getTargetHitterMessage(semesterCredits)}
            </div>

          </div>
        </div>
      </div>

      <!-- Right Column: Results & Scale -->
      <div>
        <div class="gpa-result-card" style="background:var(--gradient);padding:24px;border-radius:16px;color:#fff;text-align:center;box-shadow:0 10px 30px rgba(91, 62, 245, 0.2)">
          <div style="font-size:12px;font-weight:700;letter-spacing:1px;opacity:0.9;margin-bottom:6px">YOUR CUMULATIVE GPA (CGPA)</div>
          <div id="gpa-result-num" style="font-size:56px;font-weight:900;line-height:1;margin-bottom:4px;text-shadow:0 2px 10px rgba(0,0,0,0.1)">${cgpa.toFixed(2)}</div>
          <div id="gpa-result-grade" style="font-size:16px;font-weight:800;background:rgba(255,255,255,0.2);display:inline-block;padding:6px 16px;border-radius:99px;margin-bottom:20px">${classification.label}</div>
          
          <div class="gpa-breakdown" style="display:flex;justify-content:space-between;background:rgba(0,0,0,0.15);padding:14px;border-radius:12px;text-align:left">
            <div>
              <div style="font-size:10px;opacity:0.8;font-weight:700">SEM GPA</div>
              <div id="gpa-sem-val" style="font-size:16px;font-weight:800">${semesterGPA.toFixed(2)}</div>
            </div>
            <div>
              <div style="font-size:10px;opacity:0.8;font-weight:700">CUM CREDITS</div>
              <div id="gpa-cum-cred-val" style="font-size:16px;font-weight:800">${totalCumCredits}</div>
            </div>
            <div>
              <div style="font-size:10px;opacity:0.8;font-weight:700">TOTAL PTS</div>
              <div id="gpa-cum-pts-val" style="font-size:16px;font-weight:800">${totalCumPoints.toFixed(1)}</div>
            </div>
          </div>
        </div>

        <div class="card" style="margin-top:16px">
          <div class="card-body">
            <div style="font-size:14px;font-weight:800;margin-bottom:12px;border-bottom:2px solid var(--border);padding-bottom:10px">🎓 UPSA Degree Classification (FGPA)</div>
            <div id="gpa-scale-list">
              ${renderScaleList(cgpa)}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function getTargetHitterMessage(semCredits) {
  if (!STATE.targetCGPA) {
    return 'Enter a target CGPA (e.g., 3.60 for First Class) to automatically calculate the Semester GPA you need to hit it.';
  }
  const target = parseFloat(STATE.targetCGPA);
  if (isNaN(target) || target <= 0) return 'Please enter a valid target CGPA.';

  const totalCumCredits = STATE.pastCredits + semCredits;
  if (totalCumCredits === 0) return 'Add some courses or past credits to calculate the target requirement.';

  // Formula: Target CGPA * Total Cum Credits = Total Required Points
  // Required Semester Points = Total Required Points - (Past CGPA * Past Credits)
  const totalRequiredPoints = target * totalCumCredits;
  const currentPastPoints = STATE.pastCGPA * STATE.pastCredits;
  const neededSemesterPoints = totalRequiredPoints - currentPastPoints;

  if (semCredits === 0) {
    return 'You need to add some Current Semester Courses (with credits) to see what you must score.';
  }

  const neededSemesterGPA = neededSemesterPoints / semCredits;

  if (neededSemesterGPA > 4.00) {
    return `<span style="color:var(--danger);font-weight:700">Impossible This Semester 😔</span><br/>You would need a Semester GPA of <strong>${neededSemesterGPA.toFixed(2)}</strong>, which is above 4.00. You need more semesters (credits) to pull your cumulative GPA up to ${target.toFixed(2)}.`;
  }
  if (neededSemesterGPA <= 0) {
    return `<span style="color:#10b981;font-weight:700">Guaranteed! 🎉</span><br/>Even if you fail this semester, your past CGPA is so high you'll still hit your target of ${target.toFixed(2)}.`;
  }

  return `To hit a CGPA of <strong>${target.toFixed(2)}</strong>, you need to score a Semester GPA of <strong style="color:var(--primary);font-size:16px">${neededSemesterGPA.toFixed(2)}</strong> in your current courses!`;
}


function renderScaleList(gpa) {
  return [
    { range: '3.60 – 4.00', label: 'First Class Honours', emoji: '🥇', min: 3.60 },
    { range: '3.00 – 3.59', label: 'Second Class Upper', emoji: '🥈', min: 3.00 },
    { range: '2.50 – 2.99', label: 'Second Class Lower', emoji: '🥉', min: 2.50 },
    { range: '2.00 – 2.49', label: 'Third Class', emoji: '🎓', min: 2.00 },
    { range: '1.00 – 1.99', label: 'Pass', emoji: '👏', min: 1.00 },
    { range: '0.00 – 0.99', label: 'Fail', emoji: '❌', min: 0.00 },
  ].map(s => {
    const isActive = gpa >= s.min && (s.min === 3.60 || gpa < s.min + 0.50);
    return `
    <div style="display:flex;align-items:center;justify-content:space-between;padding:10px;border-radius:8px;margin-bottom:4px;transition:var(--transition);${isActive ? 'background:var(--surface-2);border-left:3px solid var(--primary)' : 'opacity:0.7'}">
      <div style="display:flex;align-items:center;gap:10px">
        <span style="font-size:18px">${s.emoji}</span>
        <span style="font-weight:700;font-size:13px">${s.label}</span>
      </div>
      <span style="font-size:13px;font-weight:800;color:var(--primary)">${s.range}</span>
    </div>
  `}).join('');
}

function calculateSemesterGPA(rows) {
  let totalPoints = 0, semesterCredits = 0;
  rows.forEach(r => {
    // only count credits if there is a course/credit defined. target hitter needs semesterCredits even if grade is blank.
    if (r.credits > 0) semesterCredits += r.credits;
    if (r.grade && UPSA_GRADE_POINTS[r.grade] !== undefined) {
      totalPoints += UPSA_GRADE_POINTS[r.grade] * r.credits;
    }
  });
  // calculate semesterGPA based on *graded* credits, but total semesterCredits includes ungraded for target projection
  let gradedCredits = 0;
  let gradedPoints = 0;
  rows.forEach(r => {
    if (r.grade && UPSA_GRADE_POINTS[r.grade] !== undefined) {
      gradedCredits += r.credits;
      gradedPoints += UPSA_GRADE_POINTS[r.grade] * r.credits;
    }
  });
  
  const semesterGPA = gradedCredits > 0 ? (gradedPoints / gradedCredits) : 0;
  return { semesterGPA, semesterCredits, totalPoints: gradedPoints, gradedCredits };
}

function getUPSAClassification(gpa) {
  if (gpa >= 3.60) return { label: '🥇 First Class Honours' };
  if (gpa >= 3.00) return { label: '🥈 Second Class Upper' };
  if (gpa >= 2.50) return { label: '🥉 Second Class Lower' };
  if (gpa >= 2.00) return { label: '🎓 Third Class' };
  if (gpa >= 1.00) return { label: '👏 Pass' };
  if (gpa > 0)     return { label: '❌ Fail (Resit Required)' };
  return { label: '— No GPA Yet —' };
}

function updateTargetCGPA(val) {
  targetCGPA = val;
  refreshGPAVisuals();
}

function refreshGPAVisuals() {
  const { semesterGPA, semesterCredits, totalPoints, gradedCredits } = calculateSemesterGPA(STATE.gpaRows);
  const totalCumCredits = STATE.pastCredits + gradedCredits; // Current CGPA only accounts for Graded portions!
  const totalCumPoints  = (STATE.pastCGPA * STATE.pastCredits) + totalPoints;
  const cgpa = totalCumCredits > 0 ? (totalCumPoints / totalCumCredits) : 0;

  const classification = getUPSAClassification(cgpa);

  APP_DATA.user.currentGpa = cgpa;

  document.getElementById('gpa-result-num').textContent = cgpa.toFixed(2);
  document.getElementById('gpa-result-grade').textContent = classification.label;
  document.getElementById('gpa-sem-val').textContent = semesterGPA.toFixed(2);
  document.getElementById('gpa-cum-cred-val').textContent = totalCumCredits;
  document.getElementById('gpa-cum-pts-val').textContent = totalCumPoints.toFixed(1);

  // Update target hitter (uses total credits of SEMESTER regardless of graded status for projection)
  const targetMessageHolder = document.getElementById('target-hitter-result');
  if (targetMessageHolder) {
    targetMessageHolder.innerHTML = getTargetHitterMessage(semesterCredits);
  }

  // Update specific row point values
  STATE.gpaRows.forEach((row, i) => {
    const el = document.getElementById(`row-pts-${i}`);
    if (el) el.textContent = row.grade ? UPSA_GRADE_POINTS[row.grade].toFixed(1) : '-';
  });

  // Update the scale list highlighting
  document.getElementById('gpa-scale-list').innerHTML = renderScaleList(cgpa);
}

function updatePastStats(field, value) {
  if (field === 'credits') pastCredits = parseInt(value) || 0;
  if (field === 'cgpa') pastCGPA = parseFloat(value) || 0.0;
  refreshGPAVisuals();
}

function updateRowAndRefresh(i, field, value) {
  STATE.gpaRows[i][field] = value;
  refreshGPAVisuals();
}

function addGPARow() {
  STATE.gpaRows.push({ course: '', credits: 3, grade: '' });
  renderPage('gpa-calculator');
}

function removeGPARow(i) {
  if (STATE.gpaRows.length > 1) {
    STATE.gpaRows.splice(i, 1);
    renderPage('gpa-calculator');
  }
}
