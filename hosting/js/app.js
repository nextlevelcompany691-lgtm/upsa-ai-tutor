// NOTE: compressImage is defined below with maxWidth + maxHeight support

function renderAvatar(avatar, style = "") {
  if (!avatar) return "👤";
  const isUrl = avatar.startsWith("http") || avatar.startsWith("data:");
  if (isUrl) {
    return `<img src="${avatar}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;${style}">`;
  }
  return avatar;
}

// NOTE: toggleTheme is defined below with no-transition animation support

// On load set correct icons
window.addEventListener('DOMContentLoaded', () => {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const iconHtml = current === 'dark' ? '☀️' : '🌙';
  const mainBtn = document.getElementById('theme-toggle-btn');
  const lpBtn = document.getElementById('theme-toggle-lp');
  if (mainBtn) mainBtn.innerHTML = iconHtml;
  if (lpBtn) lpBtn.innerHTML = iconHtml;
});

// ---- AUTH ----
async function handleGoogleResponse(response) {
  showToast('🔐 Verifying Google login...');
  const res = await apiGoogleLogin(response.credential);
  if (res && res.success) {
    if (res.token) localStorage.setItem("auth_token", res.token);
    const user = res.user;
    loginUser(user);
    showToast(`👋 Welcome back, ${capitalizeWords(user.name.split(' ')[0])}!`);
  } else {
    showToast('⚠️ Google login failed: ' + (res?.message || 'Unauthorized'));
  }
}

function loginUser(user) {
  // Persist user data for session restore
  localStorage.setItem("user_data", JSON.stringify(user));

  // 1. Basic Profile Hydration
  APP_DATA.user.username = user.username;
  APP_DATA.user.name = user.name;
  APP_DATA.user.email = user.email || APP_DATA.user.email;
  APP_DATA.user.avatar = user.avatar || user.name[0].toUpperCase();
  APP_DATA.user.plan = user.plan || "free";
  
  // 2. Workspace Hydration (Subjects & Exams)
  if (user.app_data) {
    if (user.app_data.APP_DATA) {
      Object.assign(APP_DATA.user, user.app_data.APP_DATA.user || {});
      APP_DATA.exams = user.app_data.APP_DATA.exams || [];
    }
    if (user.app_data.STATE && user.app_data.STATE.subjects) {
      STATE.subjects = user.app_data.STATE.subjects;
    }
    console.log("☁️ Premium Sync: Workspace Hydrated from Login Response.");
  }

  // 3. Unlock the Cloud Locker
  STATE.syncInitialized = true;

  const sidebarUser = document.getElementById('sidebar-username');
  const sidebarAvatar = document.getElementById('sidebar-avatar');
  
  if (sidebarUser) sidebarUser.textContent = user.username;
  if (sidebarAvatar) sidebarAvatar.innerHTML = renderAvatar(user.avatar);
  
  document.getElementById('landing-page').classList.add('hidden');
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  navigate('dashboard');
}


function showAuth(mode = 'login') {
  document.getElementById('landing-page').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
  if (mode === 'register') showRegister();
  else showLogin();
  window.scrollTo(0, 0);
}

function showLanding() {
  document.getElementById('app').classList.add('hidden');
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('landing-page').classList.remove('hidden');
  window.scrollTo(0, 0);
}

async function initGoogleAuth() {
  const container = document.getElementById("google-btn-container");
  
  // 1. Wait for Google library
  if (!window.google || !window.google.accounts) {
    console.log("⏳ waiting for google library...");
    setTimeout(initGoogleAuth, 400);
    return;
  }

  // 2. Wait for Backend status
  if (!BACKEND_ONLINE) {
    console.log("⏳ waiting for backend...");
    setTimeout(initGoogleAuth, 400);
    return;
  }

  const config = await apiGetConfig();
  if (config && config.google_client_id) {
    console.log("🎯 Initializing Google With ID:", config.google_client_id);
    google.accounts.id.initialize({
      client_id: config.google_client_id,
      callback: handleGoogleResponse,
      auto_select: false
    });
    
    if(container) {
      container.innerHTML = "";
      google.accounts.id.renderButton(
        container,
        { theme: document.documentElement.getAttribute("data-theme") === "dark" ? "filled_black" : "outline", size: "large", width: "350" }
      );
    }
  } else {
    console.error("❌ GOOGLE_CLIENT_ID missing from config");
    if(container) container.innerHTML = `<div style="padding:10px;background:rgba(255,0,0,0.1);color:red;border-radius:8px;font-size:0.9rem">⚠️ Client ID missing in .env</div>`;
  }
}

async function doLogin() {
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;

  if (!username) { showToast('⚠️ Please enter your username'); return; }

  showToast('🔐 Signing in...');
  const res = await apiLogin(username, password);
  
  if (res && res.success) {
    if (res.token) localStorage.setItem("auth_token", res.token);
    loginUser(res.user);
    showToast(`👋 Welcome back, ${capitalizeWords(res.user.name.split(' ')[0])}!`);
  } else {
    // Reveal true network/connection errors instead of squashing them
    if (!res) {
      showToast('❌ Backend Offline or Network Error. Check console.');
      return;
    }
    const msg = res?.detail || res?.message || 'Invalid credentials';
    if (msg.toLowerCase().includes('verify')) {
      showToast('📧 Please verify your email first. Check your inbox for the OTP.');
      showVerify();
    } else {
      showToast('❌ ' + msg);
    }
  }
}

async function doRegister() {
  const name     = document.getElementById('reg-name').value.trim();
  const email    = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;

  if (!name || !email || !password) { showToast('\u26a0\ufe0f Please fill in all fields'); return; }
  if (password.length < 6) { showToast('\u26a0\ufe0f Password must be at least 6 characters'); return; }

  showToast('\u23f3 Creating account...');
  const res = await apiRegister(name, email, password);
  
  if (res && res.success) {
    APP_DATA.user.email = email;
    if (res.requires_verification === false) {
      // Auto-verified mode: log in immediately and go to dashboard
      showToast('\ud83c\udf89 Account created! Taking you to your dashboard...');
      const loginRes = await apiLogin(email, password);
      if (loginRes && loginRes.success) {
        if (loginRes.token) localStorage.setItem('auth_token', loginRes.token);
        loginUser(loginRes.user);
        showToast(`\ud83d\udc4b Welcome, ${capitalizeWords(loginRes.user.name.split(' ')[0])}!`);
      } else {
        // Fallback: if auto-login fails, go to login screen
        showToast('\u2705 Account created! Please sign in.');
        showLogin();
      }
    } else {
      // SMTP configured — need OTP verification
      showToast('\u2709\ufe0f ' + res.message);
      showVerify();
    }
  } else {
    const msg = res?.detail || res?.message || 'Email already exists';
    showToast('\u274c Registration failed: ' + msg);
  }
}

async function doVerifyEmail() {
  const email = APP_DATA.user.email;
  const otp = document.getElementById('verify-otp').value.trim();
  
  if (!otp) { showToast('🔢 Please enter the 6-digit code'); return; }
  
  showToast('🔐 Verifying...');
  const res = await apiVerifyEmail(email, otp);
  
  if (res && res.success) {
    showToast('🎉 Verified! You can now sign in.');
    showLogin();
  } else {
    showToast('❌ Error: ' + (res?.message || 'Invalid code'));
  }
}

function showLogin() {
  document.getElementById('login-card').classList.remove('hidden');
  document.getElementById('register-card').classList.add('hidden');
  document.getElementById('forgot-card').classList.add('hidden');
  document.getElementById('reset-card').classList.add('hidden');
}
function showRegister() {
  document.getElementById('login-card').classList.add('hidden');
  document.getElementById('forgot-card').classList.add('hidden');
  document.getElementById('reset-card').classList.add('hidden');
  document.getElementById('register-card').classList.remove('hidden');
}
function showForgot() {
  document.getElementById('login-card').classList.add('hidden');
  document.getElementById('register-card').classList.add('hidden');
  document.getElementById('reset-card').classList.add('hidden');
  document.getElementById('forgot-card').classList.remove('hidden');
}
function showReset() {
  document.getElementById('login-card').classList.add('hidden');
  document.getElementById('register-card').classList.add('hidden');
  document.getElementById('forgot-card').classList.add('hidden');
  document.getElementById('verify-card').classList.add('hidden');
  document.getElementById('reset-card').classList.remove('hidden');
}
function showVerify() {
  document.getElementById('login-card').classList.add('hidden');
  document.getElementById('register-card').classList.add('hidden');
  document.getElementById('forgot-card').classList.add('hidden');
  document.getElementById('reset-card').classList.add('hidden');
  document.getElementById('verify-card').classList.remove('hidden');
}

/** 
 * Profile Image Compression Utility 
 * Keeps Cloud Database light by shrinking avatars to 200x200
 */
async function compressImage(dataUrl, maxWidth = 200, maxHeight = 200, quality = 0.7) {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = dataUrl;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width *= maxHeight / height;
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
  });
}


async function doForgotPassword() {
  const email = document.getElementById('forgot-email').value.trim();
  if (!email) { showToast('📧 Please enter your email'); return; }

  showToast('⏳ Sending OTP...');
  const res = await apiForgotPassword(email);
  if (res && res.success) {
    showToast('✅ ' + res.message);
    showReset();
  } else {
    showToast('⚠️ Error: ' + (res?.message || 'Email not found'));
  }
}

async function doResetPassword() {
  const email = document.getElementById('forgot-email').value.trim();
  const otp = document.getElementById('reset-otp').value.trim();
  const newPass = document.getElementById('reset-password').value;

  if (!otp || !newPass) { showToast('⚠️ Please fill in all fields'); return; }

  showToast('⏳ Updating password...');
  const res = await apiResetPassword(email, otp, newPass);
  if (res && res.success) {
    showToast('🎉 Password updated! Please login.');
    showLogin();
  } else {
    showToast('❌ Error: ' + (res?.message || 'Invalid code'));
  }
}

function togglePw(el) {
  const input = el.closest('.form-input-wrap').querySelector('input');
  input.type = input.type === 'password' ? 'text' : 'password';
}

function doSignOut() {
  localStorage.removeItem("auth_token");
  localStorage.removeItem("user_data");
  STATE.syncInitialized = false;
  showToast('👋 Signed out successfully');
  setTimeout(() => window.location.reload(), 800);
}

function capitalizeWords(str) {
  return str.replace(/\b\w/g, c => c.toUpperCase());
}

// ---- PREMIUM UI SYNC ----
function syncPremiumUI() {
  const plan = APP_DATA.user.plan;
  
  // Clean existing dynamic lock badges
  document.querySelectorAll('.premium-lock').forEach(e => e.remove());

  const addLock = (pageId) => {
    const nav = document.querySelector(`.nav-item[data-page="${pageId}"]`);
    if(nav && !nav.querySelector('.premium-lock')) {
      nav.innerHTML += '<span class="premium-lock" style="font-size:11px;margin-left:auto;opacity:0.8">🔒</span>';
    }
  };

  if (plan === 'free') {
    addLock('study-planner');
  }
  if (plan !== 'scholar') {
    addLock('study-groups');
    addLock('certificates');
  }
}

// ---- ROUTING ----
async function navigate(page) {
  const userPlan = APP_DATA.user.plan; // 'free', 'student', 'scholar'

  // PREMIUM GATING LOGIC
  const studentFeatures = ['study-planner'];
  const scholarFeatures = ['study-groups', 'certificates'];

  if (studentFeatures.includes(page) && userPlan === 'free') {
    showToast('🔒 The Study Planner requires Student Premium. Redirecting to upgrade...');
    page = 'subscription';
  }

  if (scholarFeatures.includes(page) && userPlan !== 'scholar') {
    showToast('🔒 This feature requires Scholar Pro. Redirecting to upgrade...');
    page = 'subscription';
  }

  STATE.currentPage = page;
  await renderPage(page);

  // Update nav active state
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });

  // Scroll to top
  window.scrollTo(0, 0);

  // Sync Global Sidebar UI
  syncPremiumUI();
}

async function renderPage(page) {
  const container = document.getElementById('page-content');
  if (!container) return;
  
  // Apply "WOW" factor transition
  container.classList.remove('fade-in');
  void container.offsetWidth; // trigger reflow
  container.classList.add('fade-in');

  let html = '';

  switch(page) {
    case 'dashboard':     html = renderDashboard(); break;
    case 'ai-tutor':      html = renderAITutor(); break;
    case 'new-exam':      html = renderNewExam(); break;
    case 'study-tools':   html = renderStudyTools(); break;
    case 'gpa-calculator':html = await renderGPACalculator(); break;
    case 'study-planner': html = renderStudyPlanner(); break;
    case 'my-exams':      html = renderMyExams(); break;
    case 'leaderboard':   html = renderLeaderboard(); break;
    case 'subscription':  html = renderSubscription(); break;
    case 'profile':       html = renderProfile(); break;
    case 'subjects':      html = renderSubjects(); break;
    case 'study-groups':  html = renderStudyGroups(); break;
    case 'certificates':  html = renderCertificates(); break;
    case 'referral':      html = renderReferral(); break;
    case 'weak-topics':   html = renderWeakTopicsPage(); break;
    default:              html = renderDashboard();
  }

  container.innerHTML = html;

  // Animate in
  container.style.opacity = '0';
  container.style.transform = 'translateY(12px)';
  requestAnimationFrame(() => {
    container.style.transition = 'opacity 0.28s ease, transform 0.28s ease';
    container.style.opacity = '1';
    container.style.transform = 'translateY(0)';
  });
}

// ---- SIDEBAR & THEME ----
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  
  const isOpen = sidebar.classList.toggle('open');
  if (overlay) {
    if (isOpen) {
      overlay.classList.add('active');
    } else {
      overlay.classList.remove('active');
    }
  }
}

function toggleTheme() {
  // Add no-transition class to prevent flash/lag
  document.documentElement.classList.add('no-transition');

  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const newTheme = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);

  const icon = document.querySelector('.theme-toggle');
  if (icon) icon.textContent = newTheme === 'dark' ? '☀️' : '🌙';

  // Re-enable transitions after one frame
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.remove('no-transition');
    });
  });
}

// ---- MODAL ----
function openModal(html) {
  document.getElementById('modal-content').innerHTML = html;
  document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

// ---- TOAST ----
let toastTimeout = null;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.add('hidden'), 3000);
}

// ---- KEYBOARD SHORTCUTS ----
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModal();
    const sidebar = document.getElementById('sidebar');
    if (sidebar.classList.contains('open')) sidebar.classList.remove('open');
  }
});

// ---- AUTH GUARD & CLOUD SYNC ----
async function checkAuth() {
  const token = localStorage.getItem("auth_token");
  
  if (!token) {
    console.log("🔒 No token found. Showing landing page.");
    showLanding();
    return;
  }

  showToast('🔐 Resuming session & fetching cloud records...');
  const cachedUser = JSON.parse(localStorage.getItem("user_data") || "{}");
  
  if (cachedUser.username) {
    // 1. Log the user in to unlock UI
    loginUser(cachedUser);
    
    // 2. Fetch their personalized data from the backend
    await syncCloudRecords();
  } else {
    // SECURITY RESCUE: If token exists but user_data is lost, fetch from server
    const success = await syncCloudRecords();
    if (!success) {
      localStorage.removeItem("auth_token");
      showLanding();
    }
  }
}

async function syncCloudRecords() {
    try {
      const res = await apiLoadCloudState();
      if (res && res.success && res.app_data) {
        // Deep merge into existing workspace
        if (res.app_data.APP_DATA) {
           Object.assign(APP_DATA.user, res.app_data.APP_DATA.user || {});
           APP_DATA.exams = res.app_data.APP_DATA.exams || [];
        }
        if (res.app_data.STATE && res.app_data.STATE.subjects) {
           STATE.subjects = res.app_data.STATE.subjects;
        }
        
        STATE.syncInitialized = true; 
        console.log("☁️ Cloud Sync: Background refresh successful.");
        
        // Refresh current page if on a data-driven view
        const dataPages = ['dashboard', 'subjects', 'my-exams'];
        if (dataPages.includes(STATE.currentPage)) {
           renderPage(STATE.currentPage);
        }
        return true;
      }
      STATE.syncInitialized = true;
      return true;
    } catch (e) {
      console.warn("Cloud Background Sync failed", e);
      STATE.syncInitialized = true;
    }
    return false;
}




// Fire-and-forget sync function to save workspace to cloud database
async function saveCloudData() {
  if (!BACKEND_ONLINE || !localStorage.getItem("auth_token")) return;
  if (!STATE.syncInitialized) {
    console.log("🛑 Sync Gate: Postponing save until cloud data is loaded.");
    return;
  }
  
  const payload = {
    APP_DATA: {
       user: APP_DATA.user,
       exams: APP_DATA.exams
    },
    STATE: { subjects: STATE.subjects }
  };
  await apiSyncCloudState(payload);
}






// ---- INIT ----
window.onload = function() {
  // Apply correct toggle icon based on stored theme
  const theme = document.documentElement.getAttribute('data-theme') || 'light';
  const btn = document.getElementById('theme-toggle-btn');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';

  // Check Session & Security
  checkAuth();

  // Initialize Google Auth
  initGoogleAuth();

  // Scroll Reveal for Landing Page
  const observerOptions = { threshold: 0.1 };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('reveal-active');
      }
    });
  }, observerOptions);

  document.querySelectorAll('.bento-item, .hero-content, .hero-visual').forEach(el => {
    el.classList.add('reveal-item');
    observer.observe(el);
  });
};
