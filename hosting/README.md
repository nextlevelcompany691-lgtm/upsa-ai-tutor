# 🚀 UPSA AI Smart Tutor - Deployment Guide

This folder contains the **Production-Ready** version of your site, optimized for Netlify and PythonAnywhere.

## 🏁 Prerequisites
1.  **GitHub Account**: [Create one here](https://github.com/join)
2.  **Netlify Account**: [Create one here](https://app.netlify.com/signup)
3.  **PythonAnywhere Account**: [Create one here](https://www.pythonanywhere.com/registration/register/free/)

---

## 🏗️ Step 1: Prepare the Code
1.  **Open `js/api.js`**:
    *   Find the line: `const PRODUCTION_USERNAME = "YOUR_USERNAME";`
    *   Change `"YOUR_USERNAME"` to your actual PythonAnywhere username.
2.  **Push to GitHub**:
    *   Create a new repository on GitHub called `upsa-ai-tutor`.
    *   Upload the **contents of this `hosting/` folder** to that repository.

---

## 🌐 Step 2: Deploy Frontend (Netlify)
1.  In Netlify, click **"Add new site"** -> **"Import from existing project"**.
2.  Connect your GitHub and select the `upsa-ai-tutor` repo.
3.  Click **"Deploy"**.
4.  Once deployed, you will get a URL like `https://funny-cat-12345.netlify.app`. 
5.  **🚨 IMPORTANT**: Go to Site Settings and change the name if you want a custom link.

---

## 🧠 Step 3: Deploy Backend (PythonAnywhere)
1.  Log in to PythonAnywhere.
2.  **Consoles Tab**: Open a **Bash Console**.
3.  Clone your repo: `git clone https://github.com/YOUR_GITHUB_USER/upsa-ai-tutor.git`
4.  Install dependencies: `pip install -r backend/requirements.txt`
5.  **Web Tab**:
    *   Click **"Add a new web app"**.
    *   Select **"Manual Configuration"** and **Python 3.10** (or higher).
    *   **Code Section**: Set "Source code" path to `/home/YOUR_USER/upsa-ai-tutor/backend`.
    *   **WSGI configuration file**: Click the link to edit the file. 
    *   **Delete everything** in that file and paste this:
        ```python
        import os
        import sys
        path = '/home/YOUR_USER/upsa-ai-tutor/backend'
        if path not in sys.path:
            sys.path.insert(0, path)
        from wsgi import application
        ```
    *   **Replace `YOUR_USER`** with your actual username in the code above.
6.  **Environment Variables**:
    *   Scroll down to "Env Vars" (or use a `.env` file in the folder).
    *   Add your `OPENAI_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY`, and `DATABASE_URL`.
7.  **Reload**: Click the big green button at the top to reload the site.

---

## ✅ Step 4: Final Test
1.  Visit your Netlify URL.
2.  Try to log in or upload a small PDF.
3.  If it works, your AI tutor is officially live for your students! 🎓✨
