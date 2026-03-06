import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

// --- CONFIGURATION ---
const firebaseConfig = {
  apiKey: "AIzaSyCXwXtgSsTBysXkht0uN4wvK2qUl5tpC_I",
  authDomain: "interview-ai-platform-e7564.firebaseapp.com",
  projectId: "interview-ai-platform-e7564",
  storageBucket: "interview-ai-platform-e7564.firebasestorage.app",
  messagingSenderId: "45267312949",
  appId: "1:45267312949:web:5d77aa0643095733ef2c7c"
};

const GEMINI_API_KEY = ""; // Leave this empty!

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
                authMessage.style.display = 'block';
                authMessage.textContent = "Account created! Verification sent.";
                authMessage.style.color = "#a855f7";
            }).catch(err => { authMessage.style.display = 'block'; authMessage.textContent = err.message; });
    });
}

if (loginBtn) {
    loginBtn.addEventListener('click', () => {
        signInWithEmailAndPassword(auth, emailInput.value, passwordInput.value)
            .catch(err => { authMessage.style.display = 'block'; authMessage.textContent = "Invalid Login."; });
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
    const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });
    const data = await res.json();
    return data.candidates[0].content.parts[0].text;
}

// 1. Mock Interview Mode
const sendBtn = document.getElementById('send-btn');
const chatLog = document.getElementById('chat-log');
const uInput = document.getElementById('user-input');

if (sendBtn) {
    sendBtn.addEventListener('click', async () => {
        const val = uInput.value;
        chatLog.innerHTML += `<p style="color:#a855f7"><b>You:</b> ${val}</p>`;
        uInput.value = "";
        const reply = await askGemini(`Act as an interviewer. Context: ${val}. Ask one question.`);
        chatLog.innerHTML += `<p><b>AI:</b> ${reply}</p>`;
    });
}

// 2. Rejected Mode
const analyzeBtn = document.getElementById('analyze-btn');
const rejInput = document.getElementById('rejection-input');
const quizArea = document.getElementById('quiz-area');

if (analyzeBtn) {
    analyzeBtn.addEventListener('click', async () => {
        quizArea.textContent = "Analyzing weak points...";
        const quiz = await askGemini(`Analyze this rejection: "${rejInput.value}". Find the skill they missed and create a 3-question quiz for that skill.`);
        quizArea.innerText = quiz;
    });
}

// 3. Simulation Mode
const genBtn = document.getElementById('gen-scenario-btn');
const scenLog = document.getElementById('scenario-log');

if (genBtn) {
    genBtn.addEventListener('click', async () => {
        scenLog.textContent = "Generating scenario...";
        const scenario = await askGemini("Generate a high-stress workplace technical problem scenario and ask how I would solve it.");
        scenLog.innerText = scenario;
    });
}