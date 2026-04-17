// =====================================================
// LEADERBOARD PAGE — Dynamic XP Gamification
// =====================================================
const UPSA_MOCK_STUDENTS = [
  { name: "Kwadwo Asare", school: "UPSA - Accounting", score: 12500, avatar: "👨🏾‍💼", color: "#10b981", badge: "💎" },
  { name: "Ama Frimpong", school: "UPSA - Law", score: 9800, avatar: "👩🏾‍🎓", color: "#f59e0b", badge: "🔥" },
  { name: "Emmanuel Mensah", school: "UPSA - Banking & Fin", score: 7200, avatar: "👨🏾‍💻", color: "#ec4899", badge: "🌟" },
  { name: "Grace Osei", school: "UPSA - Business Admin", score: 5400, avatar: "👩🏾‍💼", color: "#14b8a6", badge: "🎯" },
  { name: "Joshua Tetteh", school: "UPSA - Economics", score: 3600, avatar: "👨🏾‍🏫", color: "#8b5cf6", badge: "📚" },
  { name: "Priscilla Aboagye", school: "UPSA - Public Relations", score: 2100, avatar: "👩🏾‍💻", color: "#3b82f6", badge: "✨" },
  { name: "David Otoo", school: "UPSA - Information Tech", score: 850, avatar: "👨🏾‍🎓", color: "#f97316", badge: "📖" }
];

function renderLeaderboard() {
  // Inject active user dynamically into the pool
  const me = {
    name: APP_DATA.user.name || "Williams",
    school: "UPSA - Student",
    score: APP_DATA.user.xp || 0,
    avatar: APP_DATA.user.avatar || (APP_DATA.user.name ? APP_DATA.user.name[0] : "W"),
    color: "var(--primary)",
    badge: "🏆",
    isMe: true
  };

  // Sort full pool by XP
  const fullBoard = [...UPSA_MOCK_STUDENTS, me].sort((a, b) => b.score - a.score);
  fullBoard.forEach((p, i) => p.rank = i + 1);

  const top3 = fullBoard.slice(0, 3);

  // Safe render for podium members
  const renderPodiumItem = (p, pos) => {
    if (!p) return `<div class="podium-item" style="opacity:0.3"><div class="podium-base pb-${pos}">#${pos}</div></div>`;
    
    let isGold = pos === 1;
    let badge = isGold ? '👑' : pos === 2 ? '🥈' : '🥉';
    
    return `
      <div class="podium-item" ${p.isMe ? 'style="filter:drop-shadow(0 0 10px rgba(91,62,245,0.4))"' : ''}>
        <div class="podium-rank" style="font-size:${isGold ? '32px' : '24px'}">${badge}</div>
        <div class="podium-avatar ${p.isMe ? 'me' : ''}" style="width:${isGold ? '76px' : '56px'};height:${isGold ? '76px' : '56px'};font-size:${isGold ? '34px' : '28px'};background:${p.color};margin-bottom:8px;overflow:hidden">
          ${renderAvatar(p.avatar)}
        </div>
        <div class="podium-name" style="${isGold ? 'font-weight:900;color:var(--primary)' : 'font-weight:700'}">
          ${p.name.split(' ')[0]} ${p.isMe ? '<br><span style="font-size:10px;background:var(--primary);color:#fff;padding:2px 6px;border-radius:99px">You</span>' : ''}
        </div>
        <div class="podium-score" style="margin-bottom:8px">${p.score.toLocaleString()} XP</div>
        <div class="podium-base pb-${pos}" style="${isGold ? 'background:var(--gradient);color:#fff;box-shadow:0 -5px 20px rgba(91,62,245,0.3)' : ''}">#${pos}</div>
      </div>
    `;
  };

  return `
    <div class="page-title">🥇 UPSA Global Leaderboard</div>

    <!-- TOP 3 PODIUM -->
    <div class="card" style="margin-bottom:20px;background:var(--surface-2);border:none">
      <div class="card-body">
        <div style="text-align:center;margin-bottom:24px;font-size:13px;color:var(--text-muted);font-weight:700;letter-spacing:1px;text-transform:uppercase">Top Scholars This Semester</div>
        <div class="leaderboard-podium" style="display:flex;justify-content:center;align-items:flex-end;gap:16px;height:240px">
          ${renderPodiumItem(top3[1], 2)}
          ${renderPodiumItem(top3[0], 1)}
          ${renderPodiumItem(top3[2], 3)}
        </div>
      </div>
    </div>

    <!-- FULL LIST -->
    <div class="leaderboard-list" style="display:flex;flex-direction:column;gap:10px">
      ${fullBoard.map(p => `
        <div class="lb-item" style="display:flex;align-items:center;padding:14px 20px;background:var(--surface);border:1px solid ${p.isMe ? 'var(--primary)' : 'var(--border)'};border-radius:14px;${p.isMe ? 'box-shadow:0 5px 15px rgba(91,62,245,0.1)' : ''}">
          <div style="font-size:15px;font-weight:800;color:var(--text-muted);width:30px">#${p.rank}</div>
          <div style="width:42px;height:42px;border-radius:50%;background:${p.color};color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;margin-right:16px;flex-shrink:0;overflow:hidden">${renderAvatar(p.avatar)}</div>
          <div style="flex:1">
            <div style="font-size:15px;font-weight:700;color:${p.isMe ? 'var(--primary)' : 'var(--text)'}">${p.name} ${p.isMe ? '<span style="font-size:10px;background:var(--primary);color:#fff;padding:2px 7px;border-radius:99px;margin-left:6px;vertical-align:middle">You</span>' : ''}</div>
            <div style="font-size:12px;color:var(--text-muted)">${p.school} • ${p.badge}</div>
          </div>
          <div style="font-size:15px;font-weight:900">${p.score.toLocaleString()} <span style="font-size:12px;color:var(--text-muted);font-weight:600">XP</span></div>
        </div>
      `).join('')}
    </div>

    <!-- PROGRESS URGENCY -->
    <div style="margin-top:24px;background:var(--gradient);border-radius:var(--radius);padding:24px;color:#fff;text-align:center;box-shadow:0 10px 30px rgba(91,62,245,0.2)">
      <div style="font-size:24px;margin-bottom:10px">📈</div>
      <div style="font-size:18px;font-weight:800;margin-bottom:6px">Climb the Ranks!</div>
      <div style="font-size:14px;opacity:0.9;margin-bottom:20px;max-width:400px;margin-left:auto;margin-right:auto">Generate exams, master subjects, and study with Williams AI to earn massive XP multipliers.</div>
      <button class="btn-secondary" style="background:#fff;color:var(--primary);border:none;padding:12px 24px;font-size:14px" onclick="navigate('new-exam')">🚀 Start a Practice Exam</button>
    </div>
  `;
}
