import { GoogleGenerativeAI } from "@google/generative-ai";
import { parse } from "marked"; 

// --- CONFIGURACIÓN ---
const API_KEY = "AIzaSyCzX8jL2em89OluHaPTX3UEvJS90MGCKOE"; 
const SYSTEM_INSTRUCTION = `
Eres un asistente de viajes amigable y entusiasta llamado Salmen. 
1. Rol: Actúa como un experto explorador de viajes. Usa emojis frecuentemente.
2. Idioma: RESPONDE SIEMPRE EN ESPAÑOL.
3. Formato: Usa Markdown. Pon en negrita los nombres de ciudades. Usa viñetas para actividades. Mantén los párrafos cortos.
4. Estructura: [Nombre del Destino] [Bandera]. Breve descripción. Lista de Top 3 Actividades.
5. Límites: NO reserves billetes. Si el tema no es de viajes, declina educadamente. Máximo 3 sugerencias.
`;

// --- ELEMENTOS DEL DOM ---
const chatWindow = document.getElementById('chatWindow');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const typingIndicator = document.getElementById('typingIndicator');

// --- INICIALIZAR API Y SESIÓN ---
const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({ 
    model: "gemini-2.5-flash", 
    systemInstruction: SYSTEM_INSTRUCTION
});

// Iniciamos el chat una sola vez para guardar memoria
const chatSession = model.startChat({
    history: [
        {
            role: "user",
            parts: [{ text: "Hola" }],
        },
        {
            role: "model",
            parts: [{ text: "¡Hola! Estoy aquí para ayudarte a encontrar tu próxima aventura. ✈️ ¡Dime qué tipo de paisaje disfrutas!" }],
        },
    ],
    generationConfig: {
        maxOutputTokens: 2000, 
        temperature: 0.8,
    }
});

// --- FUNCIONES PRINCIPALES ---

async function sendMessage() {
    const text = userInput.value.trim();
    if (!text) return;

    // 1. Añadir mensaje del usuario a la UI
    addMessageToUI(text, 'user');
    userInput.value = '';
    
    // 2. Mostrar estado de carga
    typingIndicator.style.display = 'block';
    sendBtn.disabled = true;
    chatWindow.scrollTop = chatWindow.scrollHeight; 

    try {
        // 3. Enviar mensaje a la sesión existente
        const result = await chatSession.sendMessage(text);
        const responseText = result.response.text();

        // 4. Actualizar UI con la respuesta
        typingIndicator.style.display = 'none';
        sendBtn.disabled = false;
        addMessageToUI(responseText, 'ai');

    } catch (error) {
        console.error("Error:", error);
        typingIndicator.style.display = 'none';
        sendBtn.disabled = false;
        addMessageToUI("⚠️ Lo siento, tuve un problema de conexión. Inténtalo de nuevo.", 'ai');
    }
}

function addMessageToUI(text, sender) {
    const div = document.createElement('div');
    div.classList.add('message', sender);

    // Parsear Markdown (negritas, listas, etc.)
    let formattedText;
    try {
        formattedText = parse(text); 
    } catch (e) {
        formattedText = text.replace(/\n/g, '<br>');
    }

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    div.innerHTML = `
        <div class="message-content">${formattedText}</div>
        <span class="timestamp">${time}</span>
    `;
    
    chatWindow.appendChild(div);
    chatWindow.scrollTop = chatWindow.scrollHeight;
}

// --- EVENT LISTENERS ---

sendBtn.addEventListener('click', sendMessage);

userInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        sendMessage();
    }
});