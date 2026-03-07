import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

// --- 1. CONFIGURATION ---
// 🔴 PASTE YOUR REAL FIREBASE KEYS HERE
const firebaseConfig = {
  apiKey: "AIzaSyCXwXtgSsTBysXkht0uN4wvK2qUl5tpC_I",
  authDomain: "interview-ai-platform-e7564.firebaseapp.com",
  projectId: "interview-ai-platform-e7564",
  storageBucket: "interview-ai-platform-e7564.firebasestorage.app",
  messagingSenderId: "45267312949",
  appId: "1:45267312949:web:5d77aa0643095733ef2c7c"
};

// 🔴 PASTE YOUR REAL GEMINI KEY HERE FOR LOCAL TESTING
// (Change this back to "REPLACE_ME_WITH_GEMINI_KEY" right before pushing to GitHub/Vercel)
const GEMINI_API_KEY = "REPLACE_ME_WITH_GEMINI_KEY";";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// --- 2. AUTHENTICATION LOGIC ---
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
                    authMessage.textContent = "Account created! Check your email to verify.";
                    authMessage.style.color = "#a855f7";
                }
            }).catch(err => { 
                if(authMessage) {
                    authMessage.style.display = 'block';
                    authMessage.textContent = err.message; 
                    authMessage.style.color = "#ef4444";
                }
            });
    });
}

if (loginBtn) {
    loginBtn.addEventListener('click', () => {
        signInWithEmailAndPassword(auth, emailInput.value, passwordInput.value)
            .catch(err => { 
                if(authMessage) {
                    authMessage.style.display = 'block';
                    authMessage.textContent = "Invalid email or password."; 
                    authMessage.style.color = "#ef4444";
                }
            });
    });
}

if (logoutBtn) {
    logoutBtn.addEventListener('click', () => signOut(auth));
}

onAuthStateChanged(auth, (user) => {
    const isLoginPage = window.location.pathname.includes('login.html');
    if (user) {
        if (isLoginPage) window.location.href = 'index.html';
        else if (userInfo) userInfo.textContent = user.email;
    } else {
        if (!isLoginPage) window.location.href = 'login.html';
    }
});

// --- 3. GEMINI API LOGIC ---
async function askGemini(prompt) {
    const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent";

    try {
        const res = await fetch(url, {
            method: "POST",
            headers: { 
                "Content-Type": "application/json",
                "X-goog-api-key": GEMINI_API_KEY 
            },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        });

        const data = await res.json();

        if (data.candidates && data.candidates[0].content && data.candidates[0].content.parts) {
            return data.candidates[0].content.parts[0].text;
        } else {
            console.error("Gemini API Error details:", data);
            return `AI Error: ${data.error ? data.error.message : "Response format unexpected"}`;
        }
    } catch (error) {
        console.error("Fetch Error:", error);
        return "Connection Error: Failed to reach Gemini. Check console.";
    }
}

// Helper to format text lines from the AI
function formatAIResponse(text) {
    return text.replace(/\n/g, '<br>');
}

// --- 4. APP MODULES (WITH MEMORY) ---

// A. Mock Interview Mode
const setupSection = document.getElementById('setup-section');
const chatSection = document.getElementById('chat-section');
const startInterviewBtn = document.getElementById('start-interview-btn');
const companyInput = document.getElementById('company-input');
const roleInput = document.getElementById('role-input');

const sendBtn = document.getElementById('send-btn');
const chatLog = document.getElementById('chat-log');
const uInput = document.getElementById('user-input');

let mockMemory = "";

// 1. Handle Setup & Start
if (startInterviewBtn) {
    startInterviewBtn.addEventListener('click', async () => {
        const company = companyInput.value.trim();
        const role = roleInput.value.trim();
        if(!company || !role) return;

        // Hide setup, show chat
        setupSection.style.display = "none";
        chatSection.style.display = "flex";

        mockMemory = `System: You are a strict technical interviewer at ${company}. The user is interviewing for a ${role} position. Start the interview by introducing yourself and asking the first technical question. Ask ONE question at a time. Wait for the user to answer. Briefly evaluate, then ask the next question.\n\n`;

        const loadingId = "loading-start";
        chatLog.innerHTML += `<div id="${loadingId}" style="color: #666; margin-bottom: 15px;"><i>Interviewer is preparing your first question...</i></div>`;

        const reply = await askGemini(mockMemory);
        mockMemory += `Interviewer: ${reply}\n`;

        document.getElementById(loadingId)?.remove();
        chatLog.innerHTML += `<div style="margin-bottom: 25px;"><b>Interviewer:</b> ${formatAIResponse(reply)}</div>`;
    });
}

// 2. Handle ongoing chat
if (sendBtn) {
    sendBtn.addEventListener('click', async () => {
        const val = uInput.value.trim();
        if(!val) return;
        
        chatLog.innerHTML += `<div style="margin-bottom: 15px;"><b style="color:#a855f7">You:</b> ${val}</div>`;
        uInput.value = "";
        
        mockMemory += `User: ${val}\nInterviewer:`; 
        
        const loadingId = "loading-" + Date.now();
        chatLog.innerHTML += `<div id="${loadingId}" style="color: #666; margin-bottom: 15px;"><i>Interviewer is evaluating...</i></div>`;
        chatLog.scrollTop = chatLog.scrollHeight;

        const reply = await askGemini(mockMemory);
        mockMemory += ` ${reply}\n`; 

        document.getElementById(loadingId)?.remove();
        chatLog.innerHTML += `<div style="margin-bottom: 25px;"><b>Interviewer:</b> ${formatAIResponse(reply)}</div>`;
        chatLog.scrollTop = chatLog.scrollHeight;
    });
}

// B. Simulation Mode
const genBtn = document.getElementById('gen-scenario-btn');
const simSendBtn = document.getElementById('sim-send-btn');
const scenLog = document.getElementById('scenario-log');
const scenInput = document.getElementById('scenario-input');

let simMemory = "System: You are a senior manager. The user is a software developer. When the user asks for a scenario, generate a high-stress workplace technical emergency. Wait for them to explain how they solve it. Then evaluate their solution and give them a new complication.\n\n";

if (genBtn) {
    genBtn.addEventListener('click', async () => {
        scenLog.innerHTML += `<div style="margin-bottom: 15px; text-align: center;"><i style="color:#666;">-- Generating New Scenario --</i></div>`;
        
        const loadingId = "loading-" + Date.now();
        scenLog.innerHTML += `<div id="${loadingId}" style="color: #666; margin-bottom: 15px;"><i>Manager is typing...</i></div>`;
        scenLog.parentElement.scrollTop = scenLog.parentElement.scrollHeight;

        const prompt = "Give me a high-stress technical emergency to solve.";
        simMemory += `User: ${prompt}\nManager:`;

        const reply = await askGemini(simMemory);
        simMemory += ` ${reply}\n`;

        document.getElementById(loadingId)?.remove();
        scenLog.innerHTML += `<div style="margin-bottom: 25px;"><b>Manager:</b> ${formatAIResponse(reply)}</div>`;
        scenLog.parentElement.scrollTop = scenLog.parentElement.scrollHeight;
    });
}

if (simSendBtn) {
    simSendBtn.addEventListener('click', async () => {
        const val = scenInput.value.trim();
        if(!val) return;

        scenLog.innerHTML += `<div style="margin-bottom: 15px;"><b style="color:#3b82f6">You:</b> ${val}</div>`;
        scenInput.value = "";
        
        simMemory += `User: ${val}\nManager:`;

        const loadingId = "loading-" + Date.now();
        scenLog.innerHTML += `<div id="${loadingId}" style="color: #666; margin-bottom: 15px;"><i>Manager is evaluating...</i></div>`;
        scenLog.parentElement.scrollTop = scenLog.parentElement.scrollHeight;

        const reply = await askGemini(simMemory);
        simMemory += ` ${reply}\n`;

        document.getElementById(loadingId)?.remove();
        scenLog.innerHTML += `<div style="margin-bottom: 25px;"><b>Manager:</b> ${formatAIResponse(reply)}</div>`;
        scenLog.parentElement.scrollTop = scenLog.parentElement.scrollHeight;
    });
}

// C. Rejection Recovery Mode
const quizSendBtn = document.getElementById('quiz-send-btn');
const quizLog = document.getElementById('quiz-log');
const quizInput = document.getElementById('quiz-input');
const rejInput = document.getElementById('rejection-input');

let quizMemory = "System: You are a helpful career coach. The user will paste a rejection letter. Identify the technical weakness and ask a 3-question quiz to practice. Wait for their answers, then grade them.\n\n";

if (quizSendBtn) {
    quizSendBtn.addEventListener('click', async () => {
        let val = "";
        if (rejInput.value.trim() !== "") {
            val = "Rejection Letter: " + rejInput.value.trim();
            rejInput.value = ""; 
        } else {
            val = quizInput.value.trim();
            quizInput.value = "";
        }
        
        if(!val) return;

        quizLog.innerHTML += `<div style="margin-bottom: 15px;"><b style="color:#ef4444">You:</b> ${val}</div>`;
        quizMemory += `User: ${val}\nCoach:`;

        const loadingId = "loading-" + Date.now();
        quizLog.innerHTML += `<div id="${loadingId}" style="color: #666; margin-bottom: 15px;"><i>Coach is typing...</i></div>`;
        quizLog.parentElement.scrollTop = quizLog.parentElement.scrollHeight;

        const reply = await askGemini(quizMemory);
        quizMemory += ` ${reply}\n`;

        document.getElementById(loadingId)?.remove();
        quizLog.innerHTML += `<div style="margin-bottom: 25px;"><b>Coach:</b> ${formatAIResponse(reply)}</div>`;
        quizLog.parentElement.scrollTop = quizLog.parentElement.scrollHeight;
    });
}