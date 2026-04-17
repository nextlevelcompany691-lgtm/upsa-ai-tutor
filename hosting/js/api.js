// =====================================================
// UPSA AI SMART TUTOR — API Client
// Connects frontend to Python FastAPI backend
// =====================================================

// Dynamic API Base: Use localhost for dev, and your PythonAnywhere URL for production
// 🚨 ACTION REQUIRED: Change 'YOUR_USERNAME' to your actual PythonAnywhere username after you create your account!
const PRODUCTION_USERNAME = "YOUR_USERNAME"; 

const API_BASE = (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" || window.location.protocol === "file:") 
  ? "http://localhost:8000" 
  : `https://${PRODUCTION_USERNAME}.pythonanywhere.com`; 

let BACKEND_ONLINE = false;
let resolveBackendReady;
const BACKEND_READY = new Promise(resolve => resolveBackendReady = resolve);

// Check if backend is running
async function checkBackend() {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(10000) });
    if (res.ok) {
      BACKEND_ONLINE = true;
      const data = await res.json();
      console.log("✅ Backend connected:", data);
      resolveBackendReady(true);
      return data;
    }
  } catch {
    BACKEND_ONLINE = false;
    console.log("⚠️ Backend offline — running in demo mode");
    resolveBackendReady(false);
  }
  return null;
}


// Generic API call with fallback
async function apiCall(endpoint, options = {}) {
  // Auth endpoints bypass the health gate — they must always work
  const isAuthEndpoint = endpoint.startsWith('/auth/');

  if (!isAuthEndpoint) {
    // Non-auth endpoints wait for backend check
    await BACKEND_READY;
    if (!BACKEND_ONLINE) return null;
  }

  const token = localStorage.getItem("auth_token");

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: { 
        "Content-Type": "application/json", 
        "Authorization": token ? `Bearer ${token}` : "",
        ...options.headers 
      },
      ...options
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        console.warn("🔐 Auth required or Session expired");
      }
      return await res.json();
    }
    return await res.json();
  } catch (e) {
    console.error("API error:", e);
    return null;
  }
}


// =====================================================
// AUTH API
// =====================================================
async function apiGetConfig() {
  return await apiCall("/api/config");
}

async function apiGoogleLogin(credential) {
  return await apiCall("/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential })
  });
}

async function apiForgotPassword(email) {
  return await apiCall("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email })
  });
}

async function apiResetPassword(email, otp, new_password) {
  return await apiCall("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ email, otp, new_password })
  });
}

async function apiLogin(username, password) {
  return await apiCall("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password })
  });
}

async function apiRegister(name, email, password) {
  return await apiCall("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password })
  });
}

// =====================================================
// CLOUD DATA SYNC
// =====================================================
async function apiLoadCloudState() {
  return await apiCall("/api/user/sync", { method: "GET" });
}

async function apiSyncCloudState(appData) {
  return await apiCall("/api/user/sync", {
    method: "POST",
    body: JSON.stringify({ app_data: appData })
  });
}


async function apiVerifyEmail(email, otp) {
  return await apiCall("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ email, otp })
  });
}

// =====================================================
// AI CHAT API
// =====================================================
async function apiChat(model, message, context = "", docId = null) {
  return await apiCall("/chat", {
    method: "POST",
    body: JSON.stringify({ model, message, context, doc_id: docId })
  });
}

// =====================================================
// DOCUMENT UPLOAD API
// =====================================================
async function apiUploadDocument(file) {
  if (!BACKEND_ONLINE) return null;
  try {
    const formData = new FormData();
    formData.append("file", file);
    const token = localStorage.getItem('auth_token');
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    
    const res = await fetch(`${API_BASE}/documents/upload`, {
      method: "POST",
      headers: headers,
      body: formData
    });
    return await res.json();
  } catch (e) {
    console.error("Upload error:", e);
    return null;
  }
}

// =====================================================
// EXAM GENERATION API
// =====================================================
async function apiGenerateExam(docId, numQuestions = 20, difficulty = "medium", type = "mcq") {
  return await apiCall("/exams/generate", {
    method: "POST",
    body: JSON.stringify({ doc_id: docId, num_questions: numQuestions, difficulty, question_type: type })
  });
}

async function apiSubmitExam(examId, answers) {
  return await apiCall(`/exams/${examId}/submit`, {
    method: "POST",
    body: JSON.stringify(answers)
  });
}

// =====================================================
// GPA CALCULATOR API
// =====================================================
async function apiCalculateGPA(courses) {
  return await apiCall("/gpa/calculate", {
    method: "POST",
    body: JSON.stringify({ courses })
  });
}

// Check backend on page load
window.addEventListener("load", () => checkBackend());
