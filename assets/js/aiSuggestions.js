import { GoogleGenerativeAI } from "@google/generative-ai";


// --- CONFIGURATION ---
const API_KEY = "AIzaSyD3I45w28Dl8-1sFHXoikQTiS0LK2AFDT4"; 
const SYSTEM_INSTRUCTION = `
You are a friendly and enthusiastic Travel Assistant AI. 
1. Role: Act like a knowledgeable travel scout. Use emojis frequently.
2. Format: Use Markdown. Bold city names. Use bullet points for activities. Keep paragraphs short.
3. Structure: [Destination Name] [Flag]. Brief Description. Top 3 Activities list.
4. Guardrails: Do NOT book tickets. If topics are not travel, politely decline. Max 3 suggestions.
`;

// --- DOM ELEMENTS ---
const chatWindow = document.getElementById('chatWindow');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const typingIndicator = document.getElementById('typingIndicator');

// --- INITIALIZE API ---
const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({ 
    model: "gemini-1.5-flash", 
    systemInstruction: SYSTEM_INSTRUCTION
});

// Chat History
let chatHistory = [
    {
        role: "user",
        parts: [{ text: "Hello" }],
    },
    {
        role: "model",
        parts: [{ text: "Hi! I'm here to help you find your next adventure. ✈️ Tell me what kind of scenery you enjoy!" }],
    },
];

// --- MAIN FUNCTIONS ---

async function sendMessage() {
    const text = userInput.value.trim();
    if (!text) return;

    // 1. Add User Message to UI
    addMessageToUI(text, 'user');
    userInput.value = '';
    
    // 2. Show Loading State
    typingIndicator.style.display = 'block';
    sendBtn.disabled = true;
    chatWindow.scrollTop = chatWindow.scrollHeight;

    try {
        // 3. Start Chat Session
        const chat = model.startChat({
            history: chatHistory,
            generationConfig: {
                maxOutputTokens: 500,
                temperature: 0.8,
            }
        });

        // 4. Send Message to Gemini
        const result = await chat.sendMessage(text);
        const responseText = result.response.text();

        // 5. Update History
        chatHistory.push({ role: "user", parts: [{ text: text }] });
        chatHistory.push({ role: "model", parts: [{ text: responseText }] });

        // 6. Update UI
        typingIndicator.style.display = 'none';
        sendBtn.disabled = false;
        addMessageToUI(responseText, 'ai');

    } catch (error) {
        console.error("Error:", error);
        typingIndicator.style.display = 'none';
        sendBtn.disabled = false;
        addMessageToUI("⚠️ Lo siento, ahora mismo tengo problemas para conectarme a la base de datos de viajes.", 'ai');
    }
}

function addMessageToUI(text, sender) {
    const div = document.createElement('div');
    div.classList.add('message', sender);

    let formattedText = text
        .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>') 
        .replace(/\* /g, '• ') 
        .replace(/\n/g, '<br>'); 

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    div.innerHTML = `
        ${formattedText}
        <span class="timestamp">${time}</span>
    `;
    
    chatWindow.appendChild(div);
    chatWindow.scrollTop = chatWindow.scrollHeight;
}

// --- EVENT LISTENERS ---

// Click "Send" button
sendBtn.addEventListener('click', sendMessage);

// Press "Enter" key in input box
userInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        sendMessage();
    }
});