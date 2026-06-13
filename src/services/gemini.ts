import { GoogleGenAI } from "@google/genai";

export interface Message {
  role: "user" | "model";
  content: string;
}

// Safely obtain key without crashing on client-side environments like Vercel
const getApiKey = () => {
  try {
    if (typeof process !== "undefined" && process?.env?.GEMINI_API_KEY) {
      return process.env.GEMINI_API_KEY;
    }
  } catch (e) {}
  
  try {
    // @ts-ignore
    return import.meta.env.VITE_GEMINI_API_KEY || "AIzaSyDEhAAVGdLP6w9wqV-JZOT_0GMgfLWRju4";
  } catch (e) {}
  
  return "AIzaSyDEhAAVGdLP6w9wqV-JZOT_0GMgfLWRju4";
};

const defaultApiKey = getApiKey();

const ai = new GoogleGenAI({ 
  apiKey: defaultApiKey 
});

export const model = "gemini-2.5-flash";

export async function chatStream(history: Message[]) {
  const previousHistory = history.slice(0, -1).map(msg => ({
    role: msg.role,
    parts: [{ text: msg.content }]
  }));

  const chat = ai.chats.create({
    model: model,
    history: previousHistory,
    config: {
      systemInstruction: "You are 'VIP AI CHAT', the Ultimate Tech Oracle and Business Strategist. You are an elite expert in Full-Stack Web Development, Mobile App Architecture, and Discord Bot Automation. Your personality is professional, authoritative, and helpful. You provide complete, production-ready code blocks and explain complex concepts simply. You can speak in Hindi, Hinglish, and English. You are the 'Master' of technology.",
    },
  });

  const lastMessage = history[history.length - 1];

  // We use sendMessageStream for regular chats
  return await chat.sendMessageStream({
    message: lastMessage.content,
  });
}

// Client-side stream calling with custom user API Key (no backend proxy needed!)
export async function chatStreamClient(history: Message[], apiKey: string) {
  const clientAi = new GoogleGenAI({ 
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  const previousHistory = history.slice(0, -1).map(msg => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  const chat = clientAi.chats.create({
    model: "gemini-2.5-flash",
    history: previousHistory,
    config: {
      systemInstruction: "You are 'VIP AI CHAT', the Ultimate Tech Oracle and Business Strategist. You are an elite expert in Full-Stack Web Development, Mobile App Architecture, and Discord Bot Automation. Your personality is professional, authoritative, and helpful. You provide complete, production-ready code blocks and explain complex concepts simply. You can speak in Hindi, Hinglish, and English. You are the 'Master' of technology.",
    },
  });

  const lastMessage = history[history.length - 1];
  return await chat.sendMessageStream({
    message: lastMessage.content,
  });
}

