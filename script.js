import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

// --- FIREBASE CONFIG ---
const firebaseConfig = {
  apiKey: "AIzaSyCXwXtgSsTBysXkht0uN4wvK2qUl5tpC_I",
  authDomain: "interview-ai-platform-e7564.firebaseapp.com",
  projectId: "interview-ai-platform-e7564",
  storageBucket: "interview-ai-platform-e7564.firebasestorage.app",
  messagingSenderId: "45267312949",
  appId: "1:45267312949:web:5d77aa0643095733ef2c7c"
};
// DO NOT paste your Gemini key here. Vercel will inject it.
const GEMINI_API_KEY = "REPLACE_ME_WITH_GEMINI_KEY";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// --- AUTH LOGIC ---
const emailInput = document.getElementById('email-input');
const passwordInput = document.getElementById('password-input');
const loginBtn = document.getElementById('login-btn');
const signupBtn = document.getElementById('signup-btn');
const logoutBtn = document.getElementById('logout-btn');
const authMessage = document.getElementById('auth-message');
const userInfo = document.getElementById('user-info');

if (signupBtn) {
    signupBtn.addEventListener('click', () => {
        createUserWithEmailAndPassword(auth, emailInput.value, passwordInput.value)
            .then((res) => {
                sendEmailVerification(res.user);
                if(authMessage) {
                    authMessage.style.display = 'block';
                    authMessage.textContent = "Account created! Check email.";
                }
            }).catch(err => { if(authMessage) authMessage.textContent = err.message; });
    });
}

if (loginBtn) {
    loginBtn.addEventListener('click', () => {
        signInWithEmailAndPassword(auth, emailInput.value, passwordInput.value)
            .catch(err => { if(authMessage) authMessage.textContent = "Invalid Login."; });
    });
}

if (logoutBtn) logoutBtn.addEventListener('click', () => signOut(auth));

onAuthStateChanged(auth, (user) => {
    const isLoginPage = window.location.pathname.includes('login.html');
    if (user) {
        if (isLoginPage) window.location.href = 'index.html';
        else if (userInfo) userInfo.textContent = user.email;
    } else {
        if (!isLoginPage) window.location.href = 'login.html';
    }
});

// --- GEMINI AI LOGIC ---
async function askGemini(prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;
    try {
        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });
        const data = await res.json();
        return data.candidates[0].content.parts[0].text;
    } catch (error) {
        return "AI Error: Check API Key in Vercel settings.";
    }
}

// Mock Interview Logic
const sendBtn = document.getElementById('send-btn');
const chatLog = document.getElementById('chat-log');
const uInput = document.getElementById('user-input');

if (sendBtn) {
    sendBtn.addEventListener('click', async () => {
        const val = uInput.value;
        if(!val) return;
        chatLog.innerHTML += `<p style="color:#a855f7"><b>You:</b> ${val}</p>`;
        uInput.value = "";
        const reply = await askGemini(`Interviewer role. Context: ${val}. Ask one question.`);
        chatLog.innerHTML += `<p><b>AI:</b> ${reply}</p>`;
    });
}