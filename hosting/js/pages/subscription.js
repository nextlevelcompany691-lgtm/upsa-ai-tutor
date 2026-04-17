// =====================================================
// SUBSCRIPTION PAGE — Paystack Integration
// =====================================================
function renderSubscription() {
  const u = APP_DATA.user;
  return `
    <div class="page-title">💎 Upgrade Your Plan</div>

    <div style="text-align:center;margin-bottom:28px">
      <h2 style="font-size:26px;font-weight:800;letter-spacing:-0.5px">Choose Your Plan</h2>
      <p style="color:var(--text-muted);font-size:15px;margin-top:6px">Unlock the full power of UPSA AI Smart Tutor</p>
    </div>

    <div class="pricing-grid">
      <!-- FREE -->
      <div class="pricing-card">
        <div class="pricing-plan">Free</div>
        <div class="pricing-price">GH₵ 0 <span>/ month</span></div>
        <div class="pricing-desc">Get started with the basics</div>
        <ul class="pricing-features">
          <li>50 AI-generated exam questions</li>
          <li>2 AI Tutor models</li>
          <li>Basic flashcards</li>
          <li>GPA Calculator</li>
          <li class="off">Unlimited exams</li>
          <li class="off">All 4 AI models</li>
          <li class="off">PDF/PPT uploads</li>
          <li class="off">Study Planner</li>
          <li class="off">Priority support</li>
        </ul>
        <button class="btn-secondary btn-full" style="opacity:${u.plan === 'free' ? '1' : '0.6'};cursor:default;${u.plan === 'free' ? 'background:var(--primary);color:#fff;border:none' : ''}" disabled>
          ${u.plan === 'free' ? '✅ Active Plan' : 'Free Plan'}
        </button>
      </div>

      <!-- STUDENT PREMIUM -->
      <div class="pricing-card popular" style="${u.plan === 'student' ? 'border:2px solid var(--primary)' : ''}">
        <div class="popular-badge">⭐ Most Popular</div>
        <div class="pricing-plan">Student Premium</div>
        <div class="pricing-price">GH₵ 49 <span>/ month</span></div>
        <div class="pricing-desc">Everything you need to ace your exams</div>
        <ul class="pricing-features">
          <li>Unlimited AI exam generation</li>
          <li>All 4 AI Tutor models (GPT-4, Gemini, Claude, Llama)</li>
          <li>PDF, PPT & Word uploads</li>
          <li>Smart Study Planner + Reminders</li>
          <li>Pomodoro Timer + Micro-quizzes</li>
          <li>Weak Topics tracker</li>
          <li>Leaderboard & Badges</li>
          <li>GPA Calculator + Predictions</li>
          <li class="off">Study Group hosting</li>
        </ul>
        ${u.plan === 'student'
          ? '<button class="btn-secondary btn-full" style="background:var(--primary);color:#fff;border:none;cursor:default" disabled>✅ Active Plan</button>'
          : u.plan === 'scholar'
          ? '<button class="btn-secondary btn-full" disabled style="opacity:0.6;cursor:default">Included in Pro</button>'
          : '<button class="btn-primary btn-full" onclick="initiatePaystack(\'student\', 49, \'Student Premium\')">💳 Subscribe — GH₵ 49/mo</button>'
        }
      </div>

      <!-- SCHOLAR PRO -->
      <div class="pricing-card" style="${u.plan === 'scholar' ? 'border:2px solid var(--primary);box-shadow:0 10px 40px rgba(91,62,245,0.2)' : ''}">
        <div class="pricing-plan">Scholar Pro ${u.plan === 'scholar' ? '👑' : ''}</div>
        <div class="pricing-price">GH₵ 99 <span>/ month</span></div>
        <div class="pricing-desc">For serious top students & study groups</div>
        <ul class="pricing-features">
          <li>Everything in Student Premium</li>
          <li>Host live Study Group quizzes</li>
          <li>Multiplayer Quiz Battles</li>
          <li>AI Exam Prediction Score</li>
          <li>Priority AI response speed</li>
          <li>Export exams as PDF</li>
          <li>Certificates for completed courses</li>
          <li>Voice AI Tutor (speak to your AI)</li>
          <li>Dedicated support</li>
        </ul>
        ${u.plan === 'scholar'
          ? '<button class="btn-secondary btn-full" style="background:var(--gradient);color:#fff;border:none;cursor:default" disabled>👑 Ultimate Power Active</button>'
          : '<button class="btn-primary btn-full" onclick="initiatePaystack(\'scholar\', 99, \'Scholar Pro\')">💳 Subscribe — GH₵ 99/mo</button>'
        }
      </div>
    </div>

    <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius);padding:22px;margin-top:16px">
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
        <div style="font-size:28px">🔒</div>
        <div>
          <div style="font-size:15px;font-weight:700">Secure Payment via Paystack</div>
          <div style="font-size:13px;color:var(--text-muted)">All payments processed securely by Paystack — Ghana's leading payment platform. Card, Mobile Money, USSD supported.</div>
        </div>
        <div style="display:flex;gap:10px;margin-left:auto;flex-wrap:wrap">
          <span style="background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:6px 14px;font-size:12px;font-weight:700">💳 VISA</span>
          <span style="background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:6px 14px;font-size:12px;font-weight:700">🏧 MoMo</span>
          <span style="background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:6px 14px;font-size:12px;font-weight:700">📲 MTN</span>
        </div>
      </div>
    </div>
  `;
}

function initiatePaystack(planId, amountGHS, planName) {
  const user = APP_DATA.user;
  
  if (user.plan === planId) {
    showToast(`You are already on the ${planName} plan!`);
    return;
  }

  // Use the test key provided in backend/.env
  let paystackKey = 'pk_test_9c8600de0602ad75c90eb6f0ad33f2683a6bd87b';

  if (typeof PaystackPop === 'undefined') {
    showToast('Error: Paystack SDK not loaded. Check internet connection.');
    return;
  }

  try {
    const handler = PaystackPop.setup({
      key: paystackKey,
      email: user.email,
      amount: amountGHS * 100, // Paystack operates in the lowest denomination (pesewas)
      currency: 'GHS',
      ref: 'UPSA_' + Math.floor(Math.random() * 1000000000),
      metadata: {
        custom_fields: [
          { display_name: "Student Name", variable_name: "student_name", value: user.name },
          { display_name: "Plan", variable_name: "plan", value: planName }
        ]
      },
      callback: function(response) {
        if (response.status === "success" || response.message.toLowerCase() === "approved") {
          processPaymentSuccess(planId, planName, response.reference);
        } else {
          showToast('Payment was not approved.');
        }
      },
      onClose: function() {
        showToast('Payment checkout closed.');
      }
    });

    handler.openIframe();
  } catch (err) {
    console.error(err);
    // Auto-fallback if the user types a garbage API key
    localStorage.removeItem('paystack_pub_key');
    alert("Paystack error: Invalid or corrupted API public key. The key has been reset. Please try again.");
  }
}

function processPaymentSuccess(planId, planName, reference) {
  // Upgrade the user in the global Data store
  APP_DATA.user.plan = planId;
  closeModal();

  // Show celebratory overlay
  openModal(`
    <div style="text-align:center">
      <div style="font-size:64px;margin-bottom:12px">🎉</div>
      <h2 style="font-size:22px;font-weight:800;margin-bottom:8px">Payment Successful!</h2>
      <div style="font-size:12px;color:var(--text-muted);font-family:monospace;margin-bottom:20px;background:var(--surface-2);border-radius:6px;padding:6px">Ref: ${reference}</div>
      <p style="color:var(--text-muted);margin-bottom:20px;font-size:14px">Your account has been officially upgraded to <strong>${planName}</strong>. You now possess the <span style="color:var(--primary);font-weight:800">ultimost power of the system!</span></p>
      
      <div style="background:var(--surface-2);border:1px solid var(--primary);border-radius:10px;padding:16px;text-align:left;margin-bottom:20px">
        <div style="font-size:13px;font-weight:800;color:var(--primary);margin-bottom:8px">💎 Unlocked Access:</div>
        <ul style="font-size:13px;color:var(--text-muted);margin:0;padding-left:14px">
          <li>Study Planner & Scheduler</li>
          <li>Voice AI Tutor Mode</li>
          <li>Social Study Groups</li>
          ${planId === 'scholar' ? '<li>Official Certificates</li>' : ''}
        </ul>
      </div>

      <button class="btn-primary btn-full" onclick="closeModal();navigate('dashboard')">🚀 Start Dominating!</button>
      <button onclick="closeModal();renderPage('subscription')" style="margin-top:14px;background:none;border:none;color:var(--text-muted);cursor:pointer;width:100%;font-size:13px">View Current Plan</button>
    </div>
  `);

  // Update UI Elements
  document.getElementById('sidebar-plan').textContent = planName;
  showToast(`Welcome to ${planName}!`);
  
  if (typeof syncPremiumUI === 'function') syncPremiumUI();

  // Rerender page to show ✅ Current Plan immediately
  if(STATE.currentPage === 'subscription') renderPage('subscription');
}
