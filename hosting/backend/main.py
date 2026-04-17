# ===========================================================
# UPSA AI SMART TUTOR — FastAPI Backend
# ===============       ============================================
# Python path: C:\Users\willi\AppData\Local\Programs\Python\Python314\python.exe
# Run with:    python backend\main.py
# ===========================================================

from fastapi import FastAPI, UploadFile, File, HTTPException, Form, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional, List
import os, json, random, time, hashlib
from datetime import datetime, timedelta
from dotenv import load_dotenv
import pymongo
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
import smtplib
from email.message import EmailMessage

import random
import time
import asyncio
import re
from jose import JWTError, jwt
import bcrypt


# Load environment with override to catch fresh keys
env_path = os.path.join(os.path.dirname(__file__), ".env")
load_dotenv(env_path, override=True)

# JWT Config
SECRET_KEY = os.getenv("SECRET_KEY", "upsa-ai-smart-tutor-secret-key-3b4v5n6m")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 # 24 hours


# Google & MongoDB Info
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
DATABASE_URL = os.getenv("DATABASE_URL", "")

# Email SMTP Setup (Free Gmail)
EMAIL_SENDER = os.getenv("EMAIL_SENDER", "")
EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD", "") # Gmail 16-char App Password

# MongoDB Setup (or fallback to empty if missing)
if DATABASE_URL:
    try:
        mongo_client = pymongo.MongoClient(DATABASE_URL)
        db = mongo_client["upsa_ai_tutor"]
        USERS_COLLECTION = db["users"]
        EXAMS_COLLECTION = db["exams"]
        DOCS_COLLECTION  = db["documents"]
        print("Connected to MongoDB Atlas!")
    except Exception as e:
        print("MongoDB connection failed:", e)
        USERS_COLLECTION = None
        EXAMS_COLLECTION = None
        DOCS_COLLECTION  = None
else:
    USERS_COLLECTION = None
    EXAMS_COLLECTION = None
    DOCS_COLLECTION  = None

# ---- Legacy Globals (for backward compatibility if needed) ----
openai_client = None
gemini_client = None
groq_client = None

# ---- AI Factory (Dynamic Client Creation) ----
def get_ai_clients():
    global openai_client, gemini_client, groq_client
    
    # Return instantly if already built, preserving TCP Keep-Alive connection pools!
    if groq_client or openai_client or gemini_client:
        return {
            "groq": groq_client,
            "gemini": gemini_client,
            "openai": openai_client
        }

    env_path = os.path.join(os.path.dirname(__file__), ".env")
    load_dotenv(env_path, override=True)
    
    # [1] GROQ
    groq_key = os.getenv("GROQ_API_KEY", "")
    try:
        from openai import OpenAI
        import httpx
        # Use custom httpx client to ensure connection pooling
        http_client = httpx.Client()
        groq_client = OpenAI(
            api_key=groq_key,
            base_url="https://api.groq.com/openai/v1",
            http_client=http_client
        ) if groq_key else None
    except: groq_client = None

    # [2] GEMINI
    gemini_key = os.getenv("GEMINI_API_KEY", "")
    try:
        from google import genai as google_genai
        gemini_client = google_genai.Client(api_key=gemini_key) if gemini_key else None
    except: gemini_client = None

    # [3] OPENAI
    openai_key = os.getenv("OPENAI_API_KEY", "")
    try:
        from openai import OpenAI
        import httpx
        http_client = httpx.Client()
        openai_client = OpenAI(api_key=openai_key, http_client=http_client) if openai_key else None
    except: openai_client = None

    return {
        "groq": groq_client,
        "gemini": gemini_client,
        "openai": openai_client
    }
claude_client = None   # Reserved for future Anthropic integration
GEMINI_MODEL_NAME = "gemini-2.0-flash"


# ---- Document Parsers ----
try:
    import fitz  # PyMuPDF
    HAS_PDF = True
except ImportError:
    HAS_PDF = False

try:
    from pptx import Presentation
    HAS_PPT = True
except ImportError:
    HAS_PPT = False

try:
    from docx import Document
    HAS_DOCX = True
except ImportError:
    HAS_DOCX = False

# ---- Local Storage Directories ----
BASE_DIR = os.path.dirname(__file__)
DATABASE_FILE = os.path.join(BASE_DIR, "server_database.json")
DATA_DIR = os.path.join(BASE_DIR, "data")
DOCS_DIR = os.path.join(DATA_DIR, "documents")
AVATARS_DIR = os.path.join(DATA_DIR, "avatars")

# Ensure directories exist
os.makedirs(DOCS_DIR, exist_ok=True)
os.makedirs(AVATARS_DIR, exist_ok=True)

def get_doc_text(doc: dict) -> str:
    """Helper to load document text from disk or memory fallback"""
    if "text_path" in doc:
        path = os.path.join(BASE_DIR, doc["text_path"])
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                return f.read()
    return doc.get("text", "")

def load_db():
    if os.path.exists(DATABASE_FILE):
        try:
            with open(DATABASE_FILE, 'r') as f:
                return json.load(f)
        except Exception:
            pass
    return {"users": {}, "exams": {}, "docs": {}}

_db_store = load_db()
USERS_DB = _db_store["users"]
EXAMS_DB = _db_store["exams"]
DOCS_DB  = _db_store["docs"]

# ── Startup fix: normalise any existing UPPERCASE keys to lowercase ──
_keys_to_fix = [k for k in list(USERS_DB.keys()) if k != k.lower()]
for _bad_key in _keys_to_fix:
    _user = USERS_DB.pop(_bad_key)
    _good_key = _bad_key.lower()
    _user["email"] = _good_key          # also fix the email field inside
    USERS_DB[_good_key] = _user
if _keys_to_fix:
    print(f"[STARTUP] Fixed {len(_keys_to_fix)} uppercase user key(s): {_keys_to_fix}")

def save_db():
    """Commit the DB dictionaries to the local JSON file so they are stored on the server permanently"""
    with open(DATABASE_FILE, 'w') as f:
        json.dump({"users": USERS_DB, "exams": EXAMS_DB, "docs": DOCS_DB}, f, indent=4)


from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

limiter = Limiter(key_func=get_remote_address)

from fastapi.middleware.cors import CORSMiddleware

# ---- App ----
app = FastAPI(title="UPSA AI SMART TUTOR API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# ===========================================================
# AI ORCHESTRATOR & RESILIENCE TOOLS
# ===========================================================

def clean_ai_json(text: str) -> str:
    """Strips markdown code blocks and invisible junk from AI responses"""
    if not text: return ""
    # Remove markdown code blocks if present (e.g., ```json ... ```)
    text = re.sub(r'```(?:json)?\s*([\s\S]*?)\s*```', r'\1', text)
    # Remove hidden characters and trim
    text = text.strip()
    return text


def extract_first_json_array(text: str):
    """Attempt to extract the first complete JSON array from a possibly noisy AI response.
    Uses simple bracket balancing to find the matching closing bracket for the first '[' found.
    Returns a Python list if successful, otherwise None.
    """
    if not text:
        return None
    start = text.find('[')
    if start == -1:
        return None
    depth = 0
    for i in range(start, len(text)):
        ch = text[i]
        if ch == '[':
            depth += 1
        elif ch == ']':
            depth -= 1
            if depth == 0:
                candidate = text[start:i+1]
                try:
                    return json.loads(candidate)
                except Exception:
                    # Try a tolerant clean of common trailing commas
                    try:
                        cleaned = re.sub(r',\s*\]', ']', candidate)
                        cleaned = re.sub(r',\s*}', '}', cleaned)
                        return json.loads(cleaned)
                    except Exception:
                        return None
    return None


def parse_flashcards_from_raw(raw: str):
    """Try several strategies to parse flashcards from a raw AI string.
    Returns a list on success, otherwise None.
    """
    if not raw:
        return None
    # 1) Direct JSON load
    try:
        parsed = json.loads(raw)
        if isinstance(parsed, list):
            return parsed
        if isinstance(parsed, dict) and 'flashcards' in parsed and isinstance(parsed['flashcards'], list):
            return parsed['flashcards']
    except Exception:
        pass

    # 2) Extract the first JSON array using bracket balancing
    arr = extract_first_json_array(raw)
    if arr:
        return arr

    # 3) Try to find a "flashcards": [ ... ] pattern
    m = re.search(r'"flashcards"\s*:\s*(\[\s*\{[\s\S]*?\}\s*\])', raw, re.DOTALL)
    if m:
        try:
            return json.loads(m.group(1))
        except Exception:
            pass

    # 4) Fallback: try to find any JSON array via regex
    m2 = re.search(r'(\[\s*\{[\s\S]*?\}\s*\])', raw, re.DOTALL)
    if m2:
        try:
            return json.loads(m2.group(1))
        except Exception:
            pass

    return None

async def resilient_ai_call(prompt: str, json_mode: bool = False, temperature: float = 0.1, max_tokens: int = 2000, preferred_provider: str = None, step_timeout: float = 30.0):
    """
    Unified AI Brain: Tries Groq -> Gemini -> OpenAI in order.
    Dynamically creates clients to handle fresh keys and broken responses.
    """
    clients = get_ai_clients()
    
    providers = [
        # Groq FIRST — Ultra-fast speed
        {"name": "groq", "client": clients["groq"], "models": ["llama-3.3-70b-versatile"]},
        # Gemini SECOND — Excellent middle ground for speed and long-context accuracy
        {"name": "gemini", "client": clients["gemini"], "models": ["gemini-2.0-flash", "gemini-1.5-flash"]},
        # OpenAI LAST — The reliable smart backup
        {"name": "openai", "client": clients["openai"], "models": ["gpt-4o-mini", "gpt-3.5-turbo"]},
    ]

    if preferred_provider:
        providers.sort(key=lambda x: 0 if x["name"] == preferred_provider else 1)

    for p in providers:
        client = p["client"]
        if not client: 
            print(f"DEBUG: Skipping {p['name']} (No API Key)")
            continue 
        
        # Try each model name for this provider (fixes Gemini 404s)
        for model_id in p["models"]:
            try:
                print(f"DEBUG: Attempting AI call with {p['name']} ({model_id})...")
                raw_text = ""
                
                if p["name"] in ["groq", "openai"]:
                    kwargs = {
                        "model": model_id,
                        "messages": [{"role": "user", "content": prompt}],
                        "max_tokens": max_tokens,
                        "temperature": temperature
                    }
                    if json_mode and p["name"] == "openai":
                        kwargs["response_format"] = {"type": "json_object"}
                    
                    completion = await asyncio.wait_for(
                        asyncio.to_thread(client.chat.completions.create, **kwargs),
                        timeout=step_timeout
                    )
                    raw_text = clean_ai_json(completion.choices[0].message.content)

                elif p["name"] == "gemini":
                    # Use v1 syntax for higher compatibility with older keys
                    response = await asyncio.wait_for(
                        asyncio.to_thread(client.models.generate_content, model=model_id, contents=prompt),
                        timeout=step_timeout
                    )
                    raw_text = clean_ai_json(response.text)
                
                # CRITICAL CHECK: Verify the response isn't junk
                if not raw_text or len(raw_text) < 10:
                    print(f"WARNING: {p['name']} returned a broken/empty response. Falling back...")
                    continue
                    
                if json_mode:
                    # Basic JSON sanity check
                    if not (raw_text.startswith('{') or raw_text.startswith('[')):
                        print(f"WARNING: {p['name']} returned non-JSON. Falling back...")
                        continue

                print(f"✅ SUCCESS: AI responsive with {p['name']}")
                return raw_text
                    
            except Exception as e:
                import traceback as _tb
                err_str = str(e).lower()
                # Print repr and traceback to help diagnose silent exceptions
                print(f"WARNING: {p['name']} ({model_id}) failed: {repr(e)}")
                print(_tb.format_exc())
                
                # If it's a "Not Found" or "Unsupported" error, try the next model immediately
                if "not found" in err_str or "supported" in err_str:
                    continue
                
                # If quota hit, move to next provider immediately
                if "quota" in err_str or "credit" in err_str or "limit" in err_str:
                    break
                    
                await asyncio.sleep(0.5)
                continue

    print("ERROR: All AI providers failed. Using fallback safety data.")
    return None



app.add_middleware(

    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- Serve Frontend ----
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

FRONTEND_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

@app.get("/index.html", include_in_schema=False)
def serve_index():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"), media_type="text/html")

# Mount static assets (css, js, etc) — MUST be after all API routes
# This is done at the END of the file, but we register static assets under /static


# ===========================================================
# MODELS / SCHEMAS
# ===========================================================
class LoginRequest(BaseModel):
    username: str
    password: str

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str

class ForgotRequest(BaseModel):
    email: str

class ResetRequest(BaseModel):
    email: str
    otp: str
    new_password: str

class ChatRequest(BaseModel):
    model: str = "gpt4"         # gpt4 | gemini | claude | llama
    message: str
    context: Optional[str] = ""   # raw text context
    doc_id: Optional[str] = None  # document ID context — pulls full slide text

class ExamGenerateRequest(BaseModel):
    doc_id: str
    num_questions: int = 20
    difficulty: str = "medium"
    question_type: str = "mcq"

class GPARequest(BaseModel):
    courses: List[dict]

class EventRequest(BaseModel):
    title: str
    date: str
    type: str

class FlashcardGenerateRequest(BaseModel):
    doc_id: str
    num_cards: int = 10

class SummaryGenerateRequest(BaseModel):
    doc_id: str
    detail_level: str = "high" # high | medium | low

class GoogleAuthRequest(BaseModel):
    credential: str

class SyncRequest(BaseModel):
    app_data: dict

# ===========================================================
# ROOT
# ===========================================================
@app.get("/")
def root():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"), media_type="text/html")

@app.get("/api")
def api_root():
    return {
        "app": "UPSA AI Smart Tutor",
        "version": "1.0.0",
        "status": "running",
        "features": ["AI Chat", "Document Upload", "Exam Generation", "GPA Calculator", "Study Planner"]
    }

@app.get("/health")
def health():
    # Use dynamic check for health
    clients = get_ai_clients()
    return {
        "status": "healthy",
        "ai_models": {
            "gpt4": clients["openai"] is not None,
            "gemini": clients["gemini"] is not None,
            "groq": clients["groq"] is not None,
            "claude": False
        },
        "document_parsers": {
            "pdf": HAS_PDF,
            "pptx": HAS_PPT,
            "docx": HAS_DOCX
        }
    }

# ===========================================================
# AUTH
# ===========================================================
def hash_password(pw: str) -> str:
    # bcrypt has a 72-byte limit — truncate for safety
    return bcrypt.hashpw(pw[:72].encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain_pw, hashed_pw):
    try:
        return bcrypt.checkpw(plain_pw[:72].encode('utf-8'), hashed_pw.encode('utf-8'))
    except Exception:
        return False

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"get": expire.isoformat()})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

@app.post("/auth/register")
def register(req: RegisterRequest):
    email = req.email.lower().strip()
    # Check if user already exists
    existing = USERS_DB.get(email)
    if not existing and USERS_COLLECTION:
        existing = USERS_COLLECTION.find_one({"email": email})
        
    if existing:
        raise HTTPException(409, "User already exists")
        
    # Generate 6-digit OTP for registration
    otp = str(random.randint(100000, 999999))
    
    # If SMTP is not configured, auto-verify the user so they can log in immediately
    smtp_configured = bool(EMAIL_SENDER and EMAIL_PASSWORD)
    auto_verified = not smtp_configured
    
    user_data = {
        "name": req.name,
        "email": email,
        "username": req.name.split()[0].lower() + str(random.randint(10,99)),
        "password": hash_password(req.password),
        "xp": 0,
        "level": 1,
        "streak": 0,
        "plan": "free",
        "verified": auto_verified,
        "department": "General",
        "academic_level": 100,
        "verification_otp": otp,
        "created": datetime.now().isoformat(),
        "app_data": {}
    }
    
    # Save to MongoDB
    if USERS_COLLECTION:
        USERS_COLLECTION.insert_one(user_data.copy())
    
    USERS_DB[email] = user_data  # FIX: use normalised lowercase email as key
    save_db() # PERSISTENCE FIX: Save new user to disk immediately
    
    if smtp_configured:
        # Send real OTP email
        send_otp_email(req.email, otp)
        return {
            "success": True, 
            "message": "Verification code sent to email. Please check your inbox.",
            "email": req.email,
            "requires_verification": True
        }
    else:
        # Dev mode: account is auto-verified, return OTP for console display
        print(f"\n{'='*50}")
        print(f"  [DEV] NEW USER REGISTERED: {req.email}")
        print(f"  [DEV] Account auto-verified (no SMTP configured)")
        print(f"  [DEV] Mock OTP (not needed): {otp}")
        print(f"{'='*50}\n")
        return {
            "success": True, 
            "message": "Account created! You can sign in now.",
            "email": req.email,
            "requires_verification": False,
            "dev_mode": True
        }

class VerifyRequest(BaseModel):
    email: str
    otp: str

class SyncRequest(BaseModel):
    app_data: dict


@app.post("/auth/verify-email")
def verify_email(req: VerifyRequest):
    email = req.email.lower().strip()
    user = next((u for u in USERS_DB.values() if u["email"].lower() == email), None)
    if not user and USERS_COLLECTION:
        user = USERS_COLLECTION.find_one({"email": email})
        
    if not user:
        raise HTTPException(404, "User not found")
        
    if user.get("verified"):
        return {"success": True, "message": "Already verified"}
        
    if user.get("verification_otp") != req.otp:
        raise HTTPException(400, "Invalid verification code")
        
    # Mark as verified
    if USERS_COLLECTION:
        USERS_COLLECTION.update_one({"email": email}, {"$set": {"verified": True}})
    
    if email in USERS_DB:
        USERS_DB[email]["verified"] = True
    save_db() # PERSISTENCE FIX: Save verification status
        
    return {"success": True, "message": "Email verified successfully!"}

@app.post("/auth/login")
def login(req: LoginRequest):
    username_clean = req.username.lower().strip()
    user = next((u for u in USERS_DB.values() if u["username"].lower() == username_clean or u["email"].lower() == username_clean), None)
    
    if not user and USERS_COLLECTION:
        user = USERS_COLLECTION.find_one({"$or": [{"email": username_clean}, {"username": username_clean}]})
        if user:
            user["_id"] = str(user["_id"])
            USERS_DB[user["email"]] = user
            save_db() # Sync from Mongo to local
            
    if not user:
        print(f"DEBUG: Login failed for '{username_clean}' - USER NOT FOUND")
        raise HTTPException(401, "Invalid username or password")
        
    if not verify_password(req.password, user["password"]):
        print(f"DEBUG: Login failed for '{username_clean}' - PASSWORD INCORRECT")
        raise HTTPException(401, "Invalid username or password")
        
    if not user.get("verified", True): # Fallback to True for old users
        print(f"DEBUG: Login failed for '{username_clean}' - NOT VERIFIED")
        raise HTTPException(403, "Please verify your email before logging in.")


    token = create_access_token({"sub": user["email"]})
    return {
        "success": True, 
        "user": {k: v for k, v in user.items() if k != "password"}, 
        "token": token
    }

@app.post("/auth/google")
def google_auth(req: GoogleAuthRequest):
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(400, "Google Auth is not configured.")
        
    try:
        idinfo = id_token.verify_oauth2_token(req.credential, google_requests.Request(), GOOGLE_CLIENT_ID)
        email = idinfo["email"]
        name = idinfo.get("name", email.split("@")[0])
        picture = idinfo.get("picture", "")
        
        user = next((u for u in USERS_DB.values() if u["email"] == email), None)
        if USERS_COLLECTION and not user:
            user = USERS_COLLECTION.find_one({"email": email})
                
        if not user:
            user = {
                "name": name,
                "email": email,
                "username": email.split("@")[0].lower() + str(random.randint(100,999)),
                "password": hash_password(str(time.time())),
                "xp": 50,
                "level": 1,
                "streak": 1,
                "plan": "free",
                "department": "General",
                "academic_level": 100,
                "avatar": picture,
                "created": datetime.now().isoformat()
            }
            USERS_DB[user["email"]] = user
            if USERS_COLLECTION:
                USERS_COLLECTION.insert_one(user.copy())
        USERS_DB[email] = user
        save_db() # PERSISTENCE FIX: Save new Google user
        
        token = create_access_token({"sub": email})
        clean_user = {k: v for k, v in user.items() if k not in ["password", "_id"]}
        return {"success": True, "user": clean_user, "token": token}
    except Exception as e:
        raise HTTPException(401, f"Invalid token: {str(e)}")

def verify_token(req: Request) -> str:
    auth_header = req.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid token")
    token = auth_header.split(" ")[1]
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload.get("sub")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

@app.get("/api/user/sync")
def get_user_data(req: Request):
    email = verify_token(req)
    if email not in USERS_DB:
        raise HTTPException(404, "User not found")
    app_data = USERS_DB[email].get("app_data", None)
    return {"success": True, "app_data": app_data}

@app.post("/api/user/sync")
def save_user_data(sync_req: SyncRequest, req: Request):
    email = verify_token(req)
    if email not in USERS_DB:
        raise HTTPException(404, "User not found")
    
    # Save to memory and local JSON disk
    USERS_DB[email]["app_data"] = sync_req.app_data
    save_db() # PERSISTENCE FIX: Save study progress sync
    
    # Optional: Save to MongoDB if available
    if USERS_COLLECTION:
        USERS_COLLECTION.update_one({"email": email}, {"$set": {"app_data": sync_req.app_data}})
        
    return {"success": True, "message": "Cloud sync successful"}

@app.get("/api/config")
def get_config():
    return {
        "google_client_id": GOOGLE_CLIENT_ID
    }

# ---- EMAIL UTILITY ----
def send_otp_email(recipient: str, otp: str):
    """Sends a real OTP email using Gmail SMTP."""
    if not EMAIL_SENDER or not EMAIL_PASSWORD:
        print(f"⚠️ SMTP NOT CONFIGURED. MOCK OTP for {recipient}: {otp}")
        return False
    
    try:
        msg = EmailMessage()
        msg.set_content(f"""
        Hello Student! 👋

        Your verification code for UPSA AI Smart Tutor is: {otp}

        This code will expire in 10 minutes. 

        If you didn't request this, please ignore this email.
        
        Stay Smart,
        UPSA AI Team
        """)
        
        msg['Subject'] = f"{otp} is your verification code"
        msg['From'] = f"UPSA AI Tutor <{EMAIL_SENDER}>"
        msg['To'] = recipient

        # Send using Gmail SMTP
        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as smtp:
            smtp.login(EMAIL_SENDER, EMAIL_PASSWORD)
            smtp.send_message(msg)
        return True
    except Exception as e:
        print(f"❌ Email failed to {recipient}:", e)
        return False

# ---- FORGOT PASSWORD (OTP) ----
# In production, use a dedicated OTP collection with TTL in MongoDB
OTP_DB = {} 

@app.post("/auth/forgot-password")
async def forgot_password(req: ForgotRequest):
    email = req.email.lower().strip()
    
    # Check if user exists
    user = next((u for u in USERS_DB.values() if u["email"].lower() == email), None)
    if USERS_COLLECTION and not user:
        user = USERS_COLLECTION.find_one({"email": email})
        
    if not user:
        # For security, don't reveal if email exists. Still return success.
        return {"success": True, "message": "If this email is registered, you will receive an OTP."}

    # Generate 6-digit OTP
    otp = str(random.randint(100000, 999999))
    OTP_DB[email] = {
        "otp": otp,
        "expires": time.time() + 600 # 10 minutes
    }
    
    # Send real email
    sent = send_otp_email(email, otp)
    
    # MOCK EMAIL LOGGING (Still keep for dev debugging)
    print("\n" + "!"*40)
    print(f"📧 EMAIL {'SENT via SMTP' if sent else 'MOCKED'} TO: {email}")
    print(f"🔑 YOUR RESET CODE IS: {otp}")
    print("!"*40 + "\n")
    
    msg = "OTP sent to your email." if sent else "OTP generated (Server console mode)."
    return {"success": True, "message": msg}

@app.post("/auth/reset-password")
async def reset_password(req: ResetRequest):
    email = req.email.lower().strip()
    otp_data = OTP_DB.get(email)
    
    if not otp_data or otp_data["otp"] != req.otp or time.time() > otp_data["expires"]:
        raise HTTPException(400, "Invalid or expired OTP.")
        
    # Update password
    hashed = hash_password(req.new_password)
    
    # Update in-memory
    user_key = next((k for k, u in USERS_DB.items() if u["email"].lower() == email), None)
    if user_key:
        USERS_DB[user_key]["password"] = hashed
        
    # Update MongoDB
    if USERS_COLLECTION:
        USERS_COLLECTION.update_one({"email": email}, {"$set": {"password": hashed}})
        
    # Clear OTP
    del OTP_DB[email]
    
    return {"success": True, "message": "Password updated successfully!"}

DEMO_RESPONSES = {
    "gpt4": [
        "Great question! Let me break this down step-by-step so you understand the full picture. This concept is fundamental to your course because it forms the bedrock of everything else you'll study. The key insight is...",
        "Excellent thinking! This topic actually connects directly to what you studied in your slides. Based on your course material, the most important thing to understand is...",
        "I'm Professor GPT, and I want to make sure you truly master this! Let me give you a comprehensive explanation with a real-world analogy that will stick with you during the exam...",
        "This is a classic exam question. Here's the structured way to answer it: First, define the concept. Second, explain the mechanism. Third, give an example. Let me walk you through each...",
    ],
    "gemini": [
        "Interesting! This connects beautifully to multiple topics in your syllabus. I can see the pattern here — let me show you how the concepts link together...",
        "From a research perspective, this topic has fascinating real-world applications. Your uploaded slides actually touch on this when they mention...",
        "I love this question! The way I see it, there are three layers to understanding this concept: the theoretical layer, the practical application, and the exam technique layer...",
        "Based on typical exam patterns for this subject, this specific concept appears frequently. Here's what you absolutely must know...",
    ],
    "claude": [
        "Let me reason through this carefully with you. Before I answer, what's your current understanding? The reason I ask is that building on what you already know makes learning stick much better...",
        "I want to be precise here. Many students confuse this with a related concept, so let me draw a clear distinction. The key difference is...",
        "Thoughtful question! Let me analyze this from first principles. If we start with what we know for certain and work outward, we get to the answer through pure logic...",
        "My careful analysis suggests there are really two ways to look at this question. The simple answer is X, but the nuanced answer that would impress an examiner is...",
    ],
    "llama": [
        "Quick answer: The key formula/definition you need is right here. Remember it as a simple rule: [definition]. Need more detail?",
        "TL;DR: 3 main points. 1) Core concept. 2) How it applies. 3) The exception to remember. Done!",
        "Fast tip: This appears on exams in 2 ways. Either they ask for the definition or they give you a scenario. Here's how to handle both...",
        "Bottom line: Yes, you're thinking about this the right way. Just add one more thing to your answer to get full marks...",
    ]
}

@app.post("/chat")
async def chat_with_ai(req: ChatRequest, request: Request):
    email = "anonymous"
    user_info = {}
    try:
        email = verify_token(request)
        user_info = USERS_DB.get(email, {})
        if not user_info and USERS_COLLECTION:
             user_info = USERS_COLLECTION.find_one({"email": email})
    except:
        pass # Allow anonymous for public testing if needed, or enforce strictly
    
    model = (req.model if hasattr(req, 'model') else "gpt4") or "gpt4"
    message = req.message
    context = req.context or ""
    
    # User-specific context (Search top-level first, then nested app_data)
    app_data_user = user_info.get("app_data", {}).get("APP_DATA", {}).get("user", {})
    
    dept = user_info.get("department") or app_data_user.get("department") or "General"
    level = user_info.get("academic_level") or app_data_user.get("academic_level") or 100
    student_name = user_info.get("name") or app_data_user.get("name") or "Student"
    
    # Use doc_id if provided
    if req.doc_id and req.doc_id in DOCS_DB:
        doc_text = get_doc_text(DOCS_DB[req.doc_id])
        context = (context + "\n" + doc_text).strip()

    # Define the persona based on the model ID
    personas = {
        "gpt4": "Williams (your head academic mentor)",
        "gemini": "Clement (your intuitive study companion)",
        "claude": "Isha (your critical analysis expert)",
        "llama": "Adjoa (your quick study partner)"
    }
    persona_name = personas.get(model, "UPSA AI Tutor")

    system_prompt = f"""I am {persona_name}, your dedicated AI tutor for students at the University of Professional Studies, Accra (UPSA). 
    
Current Student Context:
- Name: {student_name}
- Department/Major: {dept}
- Academic Level: {level}

CORE INTERACTION LOGIC:
1. SOCIAL MODE: If the student says something simple like "Thank you", "Ok", "Hello", or "Great", respond briefly and warmly as a friendly human mentor.
2. ACADEMIC MODE: If the student asks a question about a concept or their material, provide a DETAILED, systematic university-level explanation.

PEDAGOGICAL RULES:
1. Speak in the first person ("I", "me", "my").
2. Provide systematic explanations with a clear flow: Introduction -> Detailed Sections -> Practical Example -> Conclusion.
3. Every concept MUST include a practical, real-world example from Ghana.

FORMATTING RULES:
- Use ### for Subheadings.
- Use **bold text** for key terms.
- Use simple bullet points (•) for lists.

{'Document context: ' + context[:4000] if context else ''}
"""

    # Map the UI's model request to an actual backend provider so the user experiences the speed of Groq when requested
    provider_map = {
        "gpt4": "openai",     # Primary paid tier
        "gemini": "groq",     # Speed-optimized secondary
        "claude": "groq",     # Speed-optimized secondary
        "llama": "groq"       # Natively ultra-fast
    }
    preferred = provider_map.get((model or "").lower(), "openai")

    # Use resilient AI orchestrator
    response_text = await resilient_ai_call(system_prompt + "\nStudent: " + message, preferred_provider=preferred)
    
    if not response_text:
        # Final fallback to demo data
        demo_category = model if model in DEMO_RESPONSES else "gpt4"
        response_text = random.choice(DEMO_RESPONSES[demo_category])
    
    return {
        "success": True,
        "model": model,
        "response": response_text,
        "timestamp": datetime.now().isoformat(),
        "is_demo": not bool(response_text and (openai_client or gemini_client or claude_client or groq_client))
    }

# ===========================================================
# DOCUMENT UPLOAD & PARSING
# ===========================================================
def extract_text_from_pdf(content: bytes) -> str:
    if not HAS_PDF:
        return "PDF parsing library not available. Install PyMuPDF."
    doc = fitz.open(stream=content, filetype="pdf")
    text = ""
    for page in doc:
        text += page.get_text()
    # Provide the AI with a strict 15,000 char sample (~3000 words) so it doesn't freeze the AI for minutes
    return text[:15000]

def extract_text_from_pptx(content: bytes) -> str:
    if not HAS_PPT:
        return "PPTX parsing library not available."
    import io
    prs = Presentation(io.BytesIO(content))
    text = ""
    for slide in prs.slides:
        for shape in slide.shapes:
            if hasattr(shape, "text"):
                text += shape.text + "\n"
    return text[:15000]

def extract_text_from_docx(content: bytes) -> str:
    if not HAS_DOCX:
        return "DOCX parsing library not available."
    import io
    doc = Document(io.BytesIO(content))
    text = "\n".join([para.text for para in doc.paragraphs])
    return text[:15000]

@app.post("/documents/upload")
async def upload_document(request: Request, file: UploadFile = File(...)):
    content = await file.read()
    
    # Security: 25MB file size limit
    if len(content) > 25 * 1024 * 1024:
        raise HTTPException(413, "File too large. Maximum size is 25MB.")
        
    filename = file.filename.lower()
    doc_id = f"doc_{int(time.time())}"
    extracted_text = ""

    try:
        if filename.endswith(".pdf"):
            extracted_text = extract_text_from_pdf(content)
        elif filename.endswith((".pptx", ".ppt")):
            extracted_text = extract_text_from_pptx(content)
        elif filename.endswith((".docx", ".doc")):
            extracted_text = extract_text_from_docx(content)
        elif filename.endswith(".txt"):
            extracted_text = content.decode("utf-8", errors="ignore")[:15000]
        else:
            raise HTTPException(400, "Unsupported file type. Please upload PDF, PPT, DOCX, or TXT.")
    except Exception as e:
        raise HTTPException(500, f"Error parsing document: {str(e)}")

    # Save text to persistent file storage to prevent DB bloat
    txt_filename = f"{doc_id}.txt"
    txt_path = os.path.join(DOCS_DIR, txt_filename)
    with open(txt_path, "w", encoding="utf-8") as f:
        f.write(extracted_text)

    doc_entry = {
        "id": doc_id,
        "filename": file.filename,
        "text_path": f"data/documents/{txt_filename}", # DB stores the path, not the text
        "uploaded": datetime.now().isoformat(),
        "word_count": len(extracted_text.split())
    }

    # Persistent save to Cloud (Mongo)
    if DOCS_COLLECTION:
        # For Mongo, we can still store the text if using a document DB, 
        # but for local parity we use the path
        DOCS_COLLECTION.insert_one(doc_entry.copy())
    
    # In-memory save to local State
    DOCS_DB[doc_id] = doc_entry


    return {
        "success": True,
        "doc_id": doc_id,
        "filename": file.filename,
        "word_count": len(extracted_text.split()),
        "preview": extracted_text[:300] + "..." if len(extracted_text) > 300 else extracted_text
    }

# ===========================================================
# EXAM GENERATION FROM DOCUMENT
# ===========================================================

@app.post("/exams/generate")
@limiter.limit("10/minute")
async def generate_exam(request: Request, req: ExamGenerateRequest):
    # Get doc from Memory or DB
    doc = DOCS_DB.get(req.doc_id)
    if not doc and DOCS_COLLECTION:
        doc = DOCS_COLLECTION.find_one({"id": req.doc_id})
        if doc:
            DOCS_DB[req.doc_id] = doc # cache it
            
    if not doc:
        raise HTTPException(404, "Document not found. Please upload a document first.")
    
    # ... AI logic ...

    questions = []
    text = get_doc_text(doc)


    # 1. Build the unified prompt for all models
    common_prefix = f"You are an expert university examiner for UPSA. Difficulty: {req.difficulty}. Return ONLY valid JSON format. Text: {text[:4000]}\n"
    
    if req.question_type == "comprehension":
        prompt = common_prefix + f"""Generate a reading comprehension exam from the provided text.
Extract the key concepts and create a clear passage (2-3 paragraphs) that summarizes the main content.

Then, generate {req.num_questions} essay-style questions that test deep understanding of the passage.

Your response MUST be valid JSON with this exact structure:
{{
  "passage": "2-3 paragraph summary of the text provided above",
  "questions": [
    {{
      "question": "Your essay question here",
      "options": [],
      "correct": 0,
      "explanation": "Detailed rubric of what a good answer should include"
    }}
  ]
}}

Focus on UPSA exam style and ensure questions are directly based on the provided text."""
    elif req.question_type == "mixed":
        mcq_cnt = req.num_questions // 2
        fill_cnt = (req.num_questions - mcq_cnt) // 2
        essay_cnt = req.num_questions - mcq_cnt - fill_cnt
        prompt = common_prefix + f"""Generate a mixed exam with exactly {req.num_questions} questions spread across three types:

1. {mcq_cnt} multiple-choice questions (4 options each, 1 correct answer)
2. {fill_cnt} fill-in-the-blank questions (use "_______" format)
3. {essay_cnt} essay/short-answer questions (require detailed responses)

All questions MUST be based on the provided text. Your response MUST be a valid JSON array like this:

[
  {{"question": "MCQ question?", "options": ["A", "B", "C", "D"], "correct": 0, "explanation": "Why A is correct"}},
  {{"question": "Fill in the blank: The concept is called _______.", "options": [], "correct": 0, "explanation": "The answer is 'example term'"}}
]

Ensure questions follow UPSA exam standards and directly relate to the uploaded material."""
    elif req.question_type == "essay":
        prompt = common_prefix + f"""Generate {req.num_questions} essay/comprehension questions based strictly on the provided text.

These should test deep understanding and require students to explain concepts in their own words.

Your response MUST be a valid JSON array:

[
  {{"question": "Explain the key concept from the text and provide two examples.", "options": [], "correct": 0, "explanation": "A good answer should... (include rubric points)"}},
  ...
]

Follow UPSA exam style. Ensure all questions are directly answerable from the provided material."""
    elif req.question_type == "fill":
        prompt = common_prefix + f"""Generate {req.num_questions} fill-in-the-blank questions from the provided text.

Each question should have a blank marked with "________" or "_______".

Your response MUST be a valid JSON array:

[
  {{"question": "The concept of X is defined as _______.", "options": [], "correct": 0, "explanation": "The correct answer is 'technical term' as used in paragraph 2"}},
  ...
]

All questions must be answerable from the material provided. Focus on UPSA exam difficulty level."""
    else:  # mcq
        prompt = common_prefix + f"""Generate {req.num_questions} high-quality multiple-choice questions based ONLY on the provided text.

Each question should have 4 options, with exactly one correct answer.

Your response MUST be a valid JSON array:

[
  {{"question": "The main concept discussed is...?", "options": ["Wrong answer 1", "Correct answer here", "Wrong answer 2", "Wrong answer 3"], "correct": 1, "explanation": "This is correct because... (from the text)"}},
  ...
]

Requirements:
- ALL questions must be 100% grounded in the provided slide text
- STRICT CONTENT POLICY: Do not use outside knowledge or general facts. If the information isn't in the slides, don't include it. 
- Follow UPSA ({req.difficulty}) exam standards
- Include clear explanations with references to the specific section of the material
- Ensure options are plausible but distinct"""

    # 2. Use resilient AI call, prefer Groq/Gemini for speed. 
    # Use extremely low temperature (0.1) to ensure the exam is 100% grounded in the slides.
    raw_response = await resilient_ai_call(prompt, json_mode=True, preferred_provider="groq", temperature=0.1, step_timeout=35.0)
    
    if raw_response:
        try:
            # Clean and parse JSON
            result = json.loads(raw_response)
            
            if isinstance(result, dict) and "questions" in result:
                passage_text = result.get("passage")
                questions = result["questions"]
            else:
                questions = result if isinstance(result, list) else []
        except Exception as e:
            print("AI JSON Parse Error, attempting recovery:", e)
            # Try a deep search for brackets if direct load fails
            json_m = re.search(r'\[.*\]', raw_response, re.DOTALL)
            if json_m:
                try: questions = json.loads(json_m.group())
                except: pass


    if not questions:
        print("AI generation failed, using fallback — all providers at capacity.")
        questions = []
        for i in range(min(req.num_questions, 10)):
            questions.append({
                "question": f"⚠️ The AI is busy right now. Please close this exam and try generating again in 1 minute.",
                "options": ["Try again", "Wait a moment and retry", "Check your internet connection", "Contact support"],
                "correct": 0,
                "explanation": "Our AI servers are at capacity. Please go back and click 'Generate Exam' again — it usually resolves within 60 seconds."
            })


    exam_id = f"exam_{int(time.time())}"
    exam_entry = {
        "id": exam_id,
        "doc_id": req.doc_id,
        "filename": doc["filename"],
        "questions": questions,
        "generated": datetime.now().isoformat(),
        "num_questions": len(questions)
    }

    # Persistent save
    if EXAMS_COLLECTION:
        EXAMS_COLLECTION.insert_one(exam_entry.copy())
    
    EXAMS_DB[exam_id] = exam_entry

    return {
        "success": True,
        "exam_id": exam_id,
        "num_questions": len(questions),
        "questions": questions,
        "doc_filename": doc["filename"]
    }

@app.get("/exams/{exam_id}")
def get_exam(exam_id: str):
    exam = EXAMS_DB.get(exam_id)
    if not exam:
        raise HTTPException(404, "Exam not found")
    return exam

@app.post("/exams/{exam_id}/submit")
def submit_exam(exam_id: str, answers: dict):
    exam = EXAMS_DB.get(exam_id)
    if not exam:
        raise HTTPException(404, "Exam not found")
    questions = exam["questions"]
    correct = sum(1 for i, q in enumerate(questions) if answers.get(str(i), -1) == q.get("correct", -1))
    score = round((correct / len(questions)) * 100)
    return {
        "success": True,
        "score": score,
        "correct": correct,
        "total": len(questions)
    }

@app.post("/exams/{exam_id}/mark")
async def mark_exam_ai(exam_id: str, answers: list):
    exam = EXAMS_DB.get(exam_id)
    if not exam:
        raise HTTPException(404, "Exam not found")
    
    questions = exam["questions"]
    
    # Prepare grading prompt
    prompt = "You are a university strict examiner. You will be grading a student's answers to an essay/fill-in-the-blank exam.\n"
    for i, q in enumerate(questions):
        student_ans = answers[i] if i < len(answers) else ""
        prompt += f"\nQ{i+1}: {q['question']}\nExpected concept/Rubric: {q['explanation']}\nStudent's Answer: {student_ans}\n"
    
    prompt += "\nOutput ONLY valid JSON containing: 'score' (number from 0 to 100 based on accuracy). Do not include any other markdown or text."

    raw_res = await resilient_ai_call(prompt, json_mode=True)
    if raw_res:
        try:
            result = json.loads(raw_res)
            return {"success": True, "score": result.get("score", 0)}
        except: pass
        
    return {"success": True, "score": 75}  # Fallback

# ===========================================================
# AI EXAM REVIEW — Explain Wrong Answers
# ===========================================================

class ReviewRequest(BaseModel):
    wrong_questions: List[dict]   # [{question, options, correct, student_answer, explanation}]
    exam_title: Optional[str] = "Practice Exam"

@app.post("/exams/review")
async def review_wrong_answers(req: ReviewRequest):
    """
    Takes a list of questions the student got wrong and returns 
    rich AI explanations for each one.
    """
    if not req.wrong_questions:
        return {"success": True, "reviews": []}

    reviews = []

    for item in req.wrong_questions:
        question    = item.get("question", "")
        options     = item.get("options", [])
        correct_idx = item.get("correct", 0)
        student_ans = item.get("student_answer", "")
        explanation = item.get("explanation", "")
        correct_opt = options[correct_idx] if options and correct_idx < len(options) else explanation

        prompt = f"""You are a warm, expert university tutor reviewing a student's wrong answer.

Question: {question}
{'Options: ' + str(options) if options else ''}
Correct Answer: {correct_opt}
Student's Answer: {student_ans}
Examiner's Key Points: {explanation}

Write a SHORT but rich explanation (3–5 sentences maximum) that:
1. Clearly states the correct answer
2. Explains WHY it is correct using simple language
3. Gives a quick memory tip or analogy to help the student remember
4. Is warm and encouraging, not harsh

Return ONLY the explanation text. No headers, no markdown, just clean sentences."""

        # Use resilient AI orchestrator for rich explanations
        ai_explanation = await resilient_ai_call(prompt, max_tokens=400)

        reviews.append({
            "question":      question,
            "options":       options,
            "correct_idx":   correct_idx,
            "correct_text":  correct_opt,
            "student_answer": student_ans,
            "ai_explanation": ai_explanation or f"The correct answer is: {correct_opt}. {explanation}"
        })


    return {"success": True, "reviews": reviews, "total_wrong": len(reviews)}

# ===========================================================
# STUDY TOOLS — Flashcards & Summaries
# ===========================================================

@app.post("/study/flashcards/generate")
async def generate_flashcards(req: FlashcardGenerateRequest):
    # Get doc from Memory or DB for persistence
    doc = DOCS_DB.get(req.doc_id)
    if not doc and DOCS_COLLECTION:
        doc = DOCS_COLLECTION.find_one({"id": req.doc_id})
        if doc: DOCS_DB[req.doc_id] = doc

    if not doc:
        raise HTTPException(404, "Document not found. Please upload a document first.")

    text = get_doc_text(doc)
    print(f"DEBUG [FLASHCARD] Doc ID: {req.doc_id}, Text length: {len(text)}, Requested cards: {req.num_cards}")
    
    if not text or len(text) < 10:
        print(f"WARNING [FLASHCARD] Document text is too short: {len(text)} chars")
        raise HTTPException(400, f"Document text is too short. Unable to generate flashcards.")
    
    prompt = f"""Create exactly {req.num_cards} high-quality academic flashcards from the provided course material.

Each flashcard should test one key concept, definition, or important fact from the material.

IMPORTANT: Your response MUST be ONLY a valid JSON array (start with [ and end with ]).
Do NOT include any text before or after the JSON.
Do NOT include markdown code blocks like ```json or ```.

Return EXACTLY this format (with {req.num_cards} objects):

[
  {{"front": "What does [term] mean?", "back": "Definition or explanation from the text"}},
  {{"front": "Explain [concept]", "back": "Detailed explanation with key points"}},
  {{"front": "Key fact about [topic]", "back": "Important information from the material"}}
]

Text to extract from:
{text[:8000]}

Requirements:
- MUST return exactly {req.num_cards} flashcard objects in a JSON array
- STRICT CONTENT POLICY: Only use facts from the provided text. No outside info.
- Front should be a clear question or prompt
- Back should be a concise answer directly from the material
- Focus on exam-relevant facts and definitions
- Ensure variety across different topics
- Keep answers brief but complete (1-3 sentences)
- MUST start with [ and end with ]
- Do NOT add any explanatory text, markdown, or code blocks"""

    try:
        # FLASHCARD SPEED OPTIMIZATION: Prefers Groq (which is near-instant) over OpenAI for massive speed gains
        # FLASHCARD SPEED & ACCURACY: Lower temperature (0.1) forces the AI to be literal and not generic.
        start_time_ai = time.time()
        print(f"DEBUG [FLASHCARD] Calling AI with Triple-Speed Engine (Groq -> Gemini -> OpenAI)...")
        raw_res = await resilient_ai_call(prompt, json_mode=True, temperature=0.1, step_timeout=25.0)
        
        duration = round(time.time() - start_time_ai, 2)
        print(f"DEBUG [FLASHCARD] AI Response received in {duration}s (length: {len(raw_res) if raw_res else 0})")
        # Truncate large raw responses for logging safety
        if raw_res:
            try:
                print(f"DEBUG [FLASHCARD] RAW (truncated 1000): {raw_res[:1000]}")
            except Exception:
                pass

        flashcards = None
        if raw_res:
            flashcards = parse_flashcards_from_raw(raw_res)
            if flashcards is not None:
                print(f"DEBUG [FLASHCARD] Parsed flashcards via resilient parser. Cards: {len(flashcards)}")
            else:
                print(f"DEBUG [FLASHCARD] Resilient parser could not extract a JSON array from AI response")

        # If we got VERY few results (less than 40% of requested), try one recovery retry.
        # Otherwise, 40 cards are plenty for a user to start studying immediately without waiting another 30s.
        if flashcards and isinstance(flashcards, list) and len(flashcards) < (req.num_cards * 0.4):
            print(f"WARNING [FLASHCARD] Very few cards received ({len(flashcards)}/{req.num_cards}). Attempting one retry to recover...")
            try:
                retry_prompt = prompt + "\n\nNOTE: Your previous response was too short. Return NOW a full JSON array with more flashcards."
                raw_res2 = await resilient_ai_call(retry_prompt, json_mode=True, preferred_provider="openai")
                if raw_res2:
                    flashcards2 = parse_flashcards_from_raw(raw_res2)
                    if flashcards2 and isinstance(flashcards2, list) and len(flashcards2) > len(flashcards):
                        print(f"DEBUG [FLASHCARD] Retry improved results from {len(flashcards)} to {len(flashcards2)} cards")
                        flashcards = flashcards2
            except Exception as e:
                print(f"DEBUG [FLASHCARD] Retry attempt failed: {e}")

        if not flashcards:
            print(f"ERROR [FLASHCARD] AI returned no usable JSON array")

        # Validate we got real flashcards
        if flashcards and isinstance(flashcards, list) and len(flashcards) > 0:
            total_duration = round(time.time() - start_time_ai, 2)
            print(f"SUCCESS [FLASHCARD] Returning {len(flashcards)} flashcards (requested {req.num_cards}) in {total_duration}s")
            return {"success": True, "flashcards": flashcards, "duration": total_duration}
        elif flashcards and isinstance(flashcards, list) and len(flashcards) > 0:
            print(f"WARNING [FLASHCARD] Got {len(flashcards)} cards but requested {req.num_cards}. Using what we have.")
            # Still return them even if less than requested
            return {"success": True, "flashcards": flashcards}
        
        # Fallback to demo data if AI fails
        print(f"ERROR [FLASHCARD] AI generation failed - returning demo fallback")
        return {"success": True, "flashcards": [
            {"front": "UPSA Key Concept: Study Efficiency", "back": "Break your slides into 15-minute chunks for better retention."},
            {"front": "Exam Tip", "back": "Always review the practical Ghanaian examples provided by the AI Tutor."}
        ]}
    except Exception as e:
        print(f"ERROR [FLASHCARD] Exception: {e}")
        import traceback
        traceback.print_exc()
        return {"success": True, "flashcards": []}

@app.post("/study/summary/generate")
async def generate_summary(req: SummaryGenerateRequest):
    # Get doc from Memory or DB for persistence
    doc = DOCS_DB.get(req.doc_id)
    if not doc and DOCS_COLLECTION:
        doc = DOCS_COLLECTION.find_one({"id": req.doc_id})
        if doc: DOCS_DB[req.doc_id] = doc

    if not doc:
        raise HTTPException(404, "Document not found.")

    text = get_doc_text(doc)

    
    # For large docs (summarize the first 12,000 chars as a "master summary")
    prompt = f"""Summarize this academic document for a UPSA student at a {req.detail_level} detail level.
    
    STRICT CONTENT POLICY: Only include facts from the document. Do not summarize general knowledge about the subject. Focus on the specific data, definitions, and arguments presented in these slides.
    
    Focus on: 1. Core Principles, 2. Key Terms, 3. Likely Exam Questions, 4. Practical Ghanaian Examples (ONLY if mentioned in the text).
    Text: {text[:12000]}"""

    # Use resilient AI with high-precision (0.1 temp)
    summary_text = await resilient_ai_call(prompt, max_tokens=3000, temperature=0.1, step_timeout=25.0)
    
    if summary_text:
        return {"success": True, "summary": summary_text}
    
    return {"success": True, "summary": f"### Study Summary: {doc['filename']}\n• The AI is temporarily busy, but focus on the core principles of this document for your exam.\n• Review the main headings and practical examples provided in your slides."}


# ===========================================================
# GPA CALCULATOR
# ===========================================================
GRADE_SCALE = {"A+":4.0,"A":4.0,"A-":3.7,"B+3s":3.3,"B":3.0,"B-":2.7,"C+":2.3,"C":2.0,"C-":1.7,"D+":1.3,"D":1.0,"F":0.0}

@app.post("/gpa/calculate")
def calculate_gpa(req: GPARequest):
    total_points, total_credits = 0, 0
    for course in req.courses:
        grade = course.get("grade", "")
        credits = course.get("credits", 3)
        if grade in GRADE_SCALE:
            total_points += GRADE_SCALE[grade] * credits
            total_credits += credits

    gpa = round(total_points / total_credits, 2) if total_credits > 0 else 0.0
    classification = (
        "First Class Honours" if gpa >= 3.7 else
        "Second Class Upper" if gpa >= 3.3 else
        "Second Class Lower" if gpa >= 2.7 else
        "Third Class" if gpa >= 2.0 else
        "Pass" if gpa >= 1.0 else "Fail"
    )
    return {"gpa": gpa, "classification": classification, "total_credits": total_credits, "courses_counted": len([c for c in req.courses if c.get("grade") in GRADE_SCALE])}

# ===========================================================
# STUDY PLANNER
# ===========================================================
@app.post("/planner/events")
def add_event(req: EventRequest):
    event_id = f"evt_{int(time.time())}"
    return {"success": True, "event_id": event_id, "event": req.dict()}

# ===========================================================
# PAYSTACK WEBHOOK (for production payment verification)
# ===========================================================
@app.post("/payments/webhook")
async def paystack_webhook(request_body: dict):
    # In production: verify Paystack signature here
    event = request_body.get("event", "")
    data  = request_body.get("data", {})

    if event == "charge.success":
        email = data.get("customer", {}).get("email", "")
        plan_meta = next((f["value"] for f in data.get("metadata", {}).get("custom_fields", []) if f["variable_name"] == "plan"), "student")
        if email in USERS_DB:
            USERS_DB[email]["plan"] = plan_meta
        return {"status": "success", "message": f"Plan updated for {email}"}

    return {"status": "ignored", "event": event}

# Mount static assets (css, js, etc) — MUST be after all API routes
app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="static")

# ===========================================================
# RUN SERVER
# ===========================================================
if __name__ == "__main__":
    import uvicorn, sys
    sys.stdout.reconfigure(encoding='utf-8')
    
    # Get port from environment (Render/Heroku provide this)
    port = int(os.environ.get("PORT", 8000))
    
    print("\n" + "="*55)
    print("  UPSA AI SMART TUTOR -- Production Server")
    print("="*55)
    print(f"  [OK] Server starting on: http://0.0.0.0:{port}")
    print(f"  [OK] Health check:       http://0.0.0.0:{port}/health")
    print("="*55 + "\n")
    
    uvicorn.run(app, host="0.0.0.0", port=port, reload=False)
