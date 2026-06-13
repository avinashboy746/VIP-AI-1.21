/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from "react";
import { Send, User, Bot, Sparkles, Trash2, Command, ShieldCheck, Crown, Smartphone, MessageSquare, LogOut, Github, Mail, Lock, Key, ChevronRight, UserPlus, LogIn, Globe, Cpu, Sun, Moon, Copy, Shield, Activity, Database, Check, Eye } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import { cn } from "@/src/lib/utils";
import { chatStreamClient } from "@/src/services/gemini";
import { db } from "@/src/lib/firebase";
import { collection, doc, setDoc, getDocs, getDoc, updateDoc, deleteDoc, query, orderBy, limit, serverTimestamp } from "firebase/firestore";
export interface Message {
  role: "user" | "model";
  content: string;
}
const SUGGESTIONS = [
  "Build a premium React website for my luxury brand.",
  "Create a Python Discord bot with high-security features.",
  "Architect a scalable Mobile App for an e-commerce empire.",
  "Write me a professional landing page code in Tailwind CSS."
];

const FEATURES = [
  { id: 'web', name: 'Web Dev Oracle', icon: <Command className="w-4 h-4" />, desc: 'Custom Full-Stack Sites' },
  { id: 'app', name: 'Mobile Architect', icon: <Smartphone className="w-4 h-4" />, desc: 'iOS & Android Native' },
  { id: 'bot', name: 'Bot Master', icon: <MessageSquare className="w-4 h-4" />, desc: 'Discord & Telegram Automation' },
];

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'chat' | 'profile' | 'admin'>('chat');
  
  // Theme State
  const [theme, setTheme] = useState<'light' | 'black' | 'cyberpunk' | 'royal'>(() => {
    return (localStorage.getItem("vip_theme") as 'light' | 'black' | 'cyberpunk' | 'royal') || 'black';
  });

  const toggleTheme = () => {
    const list: ('light' | 'black' | 'cyberpunk' | 'royal')[] = ['light', 'black', 'cyberpunk', 'royal'];
    const idx = list.indexOf(theme);
    const nextTheme = list[(idx + 1) % list.length];
    setTheme(nextTheme);
    localStorage.setItem("vip_theme", nextTheme);
  };

  const selectTheme = (nextTheme: 'light' | 'black' | 'cyberpunk' | 'royal') => {
    setTheme(nextTheme);
    localStorage.setItem("vip_theme", nextTheme);
  };

  // Complex styles based on the active theme
  const getThemeStyles = () => {
    switch (theme) {
      case 'light':
        return {
          bgMain: "bg-slate-50 text-zinc-900",
          bgPanel: "bg-white border-zinc-200 text-zinc-900 shadow-sm",
          bgInner: "bg-zinc-50 border-zinc-200 text-zinc-900",
          bgSidebar: "bg-white border-zinc-200 shadow-sm",
          textTitle: "text-zinc-900",
          textDesc: "text-zinc-500",
          border: "border-zinc-200",
          borderFocus: "focus:border-brand-blue/50 focus-within:border-brand-blue/50",
          btnPrimary: "bg-brand-blue hover:bg-blue-600 text-white shadow-md",
          accentColor: "text-brand-blue",
          isDark: false
        };
      case 'cyberpunk':
        return {
          bgMain: "bg-zinc-950 text-emerald-400 font-mono",
          bgPanel: "bg-black border-emerald-500/20 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.05)]",
          bgInner: "bg-zinc-950 border-emerald-950 text-emerald-300",
          bgSidebar: "bg-black border-emerald-950",
          textTitle: "text-emerald-400 drop-shadow-[0_0_6px_rgba(52,211,153,0.3)] font-mono uppercase",
          textDesc: "text-emerald-600/80 font-mono",
          border: "border-emerald-500/20",
          borderFocus: "focus:border-emerald-400 focus-within:border-emerald-400 ring-1 ring-emerald-400/20",
          btnPrimary: "bg-emerald-500 text-black hover:bg-emerald-400 font-bold",
          accentColor: "text-emerald-400",
          isDark: true
        };
      case 'royal':
        return {
          bgMain: "bg-[#0b0c10] text-[#c5a059]",
          bgPanel: "bg-[#1f2833] border-[#c0a060]/30 text-[#f5ebd0] shadow-[0_4px_30px_rgba(0,0,0,0.3)]",
          bgInner: "bg-[#0b0c10]/80 border-[#c0a060]/20 text-[#ebdcae]",
          bgSidebar: "bg-[#111625] border-[#c0a060]/20",
          textTitle: "text-[#d4af37] drop-shadow-[0_0_4px_rgba(212,175,55,0.2)] font-serif italic",
          textDesc: "text-[#c5a059]/80",
          border: "border-[#c0a060]/20",
          borderFocus: "focus:border-[#d4af37] focus-within:border-[#d4af37]",
          btnPrimary: "bg-[#d4af37] text-slate-950 hover:bg-[#ebc54f] font-black shadow-lg",
          accentColor: "text-[#d4af37]",
          isDark: true
        };
      case 'black':
      default:
        return {
          bgMain: "bg-zinc-950 text-zinc-100",
          bgPanel: "bg-zinc-900 border-zinc-800 text-zinc-100",
          bgInner: "bg-zinc-950 border-zinc-850 text-zinc-100",
          bgSidebar: "bg-zinc-900 border-zinc-800",
          textTitle: "text-white",
          textDesc: "text-zinc-400",
          border: "border-zinc-800",
          borderFocus: "focus:border-brand-blue/50 focus-within:border-brand-blue/50",
          btnPrimary: "bg-brand-blue hover:bg-blue-600 text-white shadow-md",
          accentColor: "text-brand-blue",
          isDark: true
        };
    }
  };

  const s = getThemeStyles();

  // Profile Update State
  const [editUsername, setEditUsername] = useState("");
  const [editAvatar, setEditAvatar] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editIsVerified, setEditIsVerified] = useState(true);
  const [editEmail, setEditEmail] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [copiedVipCode, setCopiedVipCode] = useState(false);
  const [customGeminiKey, setCustomGeminiKey] = useState(() => {
    return localStorage.getItem("vip_custom_gemini_key") || "";
  });

  // Admin Terminal State
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [adminChats, setAdminChats] = useState<any[]>([]);
  const [selectedChatUser, setSelectedChatUser] = useState<string | null>(null);
  const [selectedUserChats, setSelectedUserChats] = useState<any[]>([]);
  const [isAdminSearchQuery, setIsAdminSearchQuery] = useState("");
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);

  const [isReady, setIsReady] = useState(false);
  
  // Direct Login/Register State
  const [isRegistering, setIsRegistering] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPassword, setGuestPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const toggleRegisterMode = () => {
    setIsRegistering(!isRegistering);
    setGuestName("");
    setGuestEmail("");
    setGuestPassword("");
    setAuthError(null);
  };

  const scrollRef = useRef<HTMLDivElement>(null);

  // VIP Code generator: VIP-[Number between 1 and 1000]
  const generateVipCode = () => {
    const num = Math.floor(Math.random() * 1000) + 1;
    return `VIP-${num}`;
  };

  // Helper to sync profiles to Firestore
  const saveUserProfileToFirestore = async (user: any) => {
    if (!user) return;
    try {
      await setDoc(doc(db, "users", user.id), {
        id: user.id || "",
        username: user.username || "",
        avatar_url: user.avatar_url || "",
        email: user.email || "",
        password: user.password || "",
        bio: user.bio || "",
        isVerified: user.isVerified !== false,
        vipCode: user.vipCode || "VIP-999",
        authType: user.authType || "direct",
        isAdmin: user.isAdmin || user.email?.toLowerCase() === "avinash08180@gmail.com" || user.username?.toLowerCase() === "avinashboy",
        lastActive: Date.now()
      });
    } catch (err) {
      console.warn("Firestore sync failed (using local session fallback):", err);
    }
  };

  const handleBypassLogin = async () => {
    const bypassUser = {
      id: "guest_" + Math.random().toString(36).substr(2, 9),
      username: "VIP Guest",
      avatar_url: `https://ui-avatars.com/api/?name=VIP+Guest&background=2563eb&color=fff`,
      email: "guest@vipchat.ai",
      password: "BypassPassword",
      bio: "Direct Bypass Authenticated Operator",
      authType: 'guest',
      isVerified: true,
      vipCode: generateVipCode(),
      isAdmin: false
    };
    setCurrentUser(bypassUser);
    localStorage.setItem("vip_session", JSON.stringify(bypassUser));
    await saveUserProfileToFirestore(bypassUser);
  };

  useEffect(() => {
    if (currentUser) {
      setEditUsername(currentUser.username || "");
      setEditAvatar(currentUser.avatar_url || "");
      setEditBio(currentUser.bio || "");
      setEditIsVerified(currentUser.isVerified !== false);
      setEditEmail(currentUser.email || "");
      setEditPassword(currentUser.password || "");
      setCustomGeminiKey(localStorage.getItem("vip_custom_gemini_key") || "");
      
      // Auto-assign VIP Code if not already present
      if (!currentUser.vipCode) {
        const withCode = { ...currentUser, vipCode: generateVipCode() };
        setCurrentUser(withCode);
        localStorage.setItem("vip_session", JSON.stringify(withCode));
        saveUserProfileToFirestore(withCode);
      }
    }
  }, [currentUser]);

  useEffect(() => {
    // Check local direct session first
    const savedSession = localStorage.getItem("vip_session");
    if (savedSession) {
      try {
        const parsed = JSON.parse(savedSession);
        setCurrentUser(parsed);
        setIsReady(true);
        return;
      } catch (err) {
        console.error("Failed to parse vip_session", err);
      }
    }

    // Check Discord Auth
    fetchUser();

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        fetchUser();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  const fetchUser = async () => {
    try {
      const res = await fetch("/api/user");
      const data = await res.json();
      if (data && !data.error) {
        data.authType = 'discord';
        data.bio = data.bio || "Elite Terminal Operator";
        data.isVerified = true;
        data.avatar_url = data.avatar_url || (data.avatar ? `https://cdn.discordapp.com/avatars/${data.id}/${data.avatar}.png` : `https://ui-avatars.com/api/?name=${data.username}&background=random`);
        setCurrentUser(data);
      }
    } catch (e) {
      console.error("Fetch user failed", e);
    } finally {
      setIsReady(true);
    }
  };

  const handleDirectLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    
    // Load existing registered users
    let registeredUsers: any[] = [];
    const savedUsers = localStorage.getItem("vip_users");
    if (savedUsers) {
      try {
        registeredUsers = JSON.parse(savedUsers);
      } catch (err) {
        console.error("Failed to parse vip_users", err);
      }
    }

    // Standardize lazy/empty values gracefully according to user request
    const finalEmail = guestEmail.trim() || `op_${Math.random().toString(36).substr(2, 5)}@vipchat.ai`;
    const finalName = guestName.trim() || finalEmail.split('@')[0] || "VIP Guest";
    const finalPassword = guestPassword || "123456";

    const isAdminEmail = finalEmail.toLowerCase() === "avinash08180@gmail.com";
    const isAdminUser = finalName.toLowerCase() === "avinashboy" || finalName.toLowerCase() === "avinash08180";
    const shouldBeAdmin = isAdminEmail || isAdminUser;

    if (isRegistering) {
      // Check if email is already taken
      const emailTaken = registeredUsers.some(
        (u: any) => u.email.toLowerCase() === finalEmail.toLowerCase()
      );

      if (emailTaken) {
        setAuthError("This email is already registered. Please login instead.");
        return;
      }

      // Create new user profile using default fallbacks for a zero-input register
      const newUser = {
        id: "user_" + Math.random().toString(36).substr(2, 9),
        username: finalName,
        avatar_url: `https://ui-avatars.com/api/?name=${encodeURIComponent(finalName)}&background=random`,
        email: finalEmail,
        password: finalPassword,
        bio: shouldBeAdmin ? "Supreme Overlord Admin" : "Registered VIP Member",
        authType: 'direct',
        vipCode: generateVipCode(),
        isVerified: shouldBeAdmin ? true : false,
        isAdmin: shouldBeAdmin
      };

      // Add to registry and save
      registeredUsers.push(newUser);
      localStorage.setItem("vip_users", JSON.stringify(registeredUsers));

      // Set active session
      setCurrentUser(newUser);
      localStorage.setItem("vip_session", JSON.stringify(newUser));
      await saveUserProfileToFirestore(newUser);
    } else {
      // For login, if email is empty we generate a fast session
      if (!guestEmail.trim()) {
        const randomEmail = `operator_${Math.random().toString(36).substr(2, 5)}@vipchat.ai`;
        const defaultName = randomEmail.split('@')[0];
        
        // Auto register/login instantly on blank login submit
        const newUser = {
          id: "user_login_" + Math.random().toString(36).substr(2, 9),
          username: defaultName,
          avatar_url: `https://ui-avatars.com/api/?name=${encodeURIComponent(defaultName)}&background=random`,
          email: randomEmail,
          password: guestPassword || "123456",
          bio: "Instant Access VIP Operative",
          authType: 'direct',
          vipCode: generateVipCode(),
          isVerified: false,
          isAdmin: false
        };

        registeredUsers.push(newUser);
        localStorage.setItem("vip_users", JSON.stringify(registeredUsers));

        setCurrentUser(newUser);
        localStorage.setItem("vip_session", JSON.stringify(newUser));
        await saveUserProfileToFirestore(newUser);
        return;
      }

      // Look for the user matching this email
      const matchedUser = registeredUsers.find(
        (u: any) => u.email.toLowerCase() === guestEmail.toLowerCase()
      );

      if (matchedUser) {
        const enteredPassword = guestPassword || "123456";
        // Confirm password
        if (matchedUser.password === enteredPassword || matchedUser.password === guestPassword) {
          const isUserAdmin = matchedUser.email.toLowerCase() === "avinash08180@gmail.com" || matchedUser.username.toLowerCase() === "avinashboy" || matchedUser.username.toLowerCase() === "avinash08180";
          
          const finalUser = {
            ...matchedUser,
            isAdmin: isUserAdmin,
            isVerified: isUserAdmin ? true : (matchedUser.isVerified !== false),
            vipCode: matchedUser.vipCode || generateVipCode()
          };
          
          setCurrentUser(finalUser);
          localStorage.setItem("vip_session", JSON.stringify(finalUser));
          await saveUserProfileToFirestore(finalUser);
        } else {
          setAuthError("Incorrect password. Please verify your credentials.");
        }
      } else {
        // Create user automatically for painless initial login with placeholder fallback "bekar" secrets
        const autoName = guestEmail.split('@')[0];
        const isUserAdmin = guestEmail.toLowerCase() === "avinash08180@gmail.com" || autoName.toLowerCase() === "avinashboy" || autoName.toLowerCase() === "avinash08180";
        const entryPassword = guestPassword || "123456";
        
        const newUser = {
          id: "user_login_" + Math.random().toString(36).substr(2, 9),
          username: autoName,
          avatar_url: `https://ui-avatars.com/api/?name=${encodeURIComponent(autoName)}&background=random`,
          email: guestEmail,
          password: entryPassword,
          bio: isUserAdmin ? "Supreme Overlord Admin" : "Authenticated VIP Operative",
          authType: 'direct',
          vipCode: generateVipCode(),
          isVerified: isUserAdmin ? true : false,
          isAdmin: isUserAdmin
        };

        registeredUsers.push(newUser);
        localStorage.setItem("vip_users", JSON.stringify(registeredUsers));

        setCurrentUser(newUser);
        localStorage.setItem("vip_session", JSON.stringify(newUser));
        await saveUserProfileToFirestore(newUser);
      }
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const isUserAdmin = editEmail.toLowerCase() === "avinash08180@gmail.com" || editUsername.toLowerCase() === "avinashboy" || editUsername.toLowerCase() === "avinash08180";
    
    const updatedUser = {
      ...currentUser,
      username: editUsername,
      avatar_url: editAvatar,
      bio: editBio,
      isVerified: editIsVerified,
      email: editEmail,
      password: editPassword,
      isAdmin: isUserAdmin
    };

    // Update in registeredUsers registry
    let registeredUsers: any[] = [];
    const savedUsers = localStorage.getItem("vip_users");
    if (savedUsers) {
      try {
        registeredUsers = JSON.parse(savedUsers);
      } catch (err) {}
    }
    
    const idx = registeredUsers.findIndex(u => u.id === currentUser.id);
    if (idx !== -1) {
      registeredUsers[idx] = { ...registeredUsers[idx], ...updatedUser };
    } else {
      registeredUsers.push(updatedUser);
    }
    localStorage.setItem("vip_users", JSON.stringify(registeredUsers));

    setCurrentUser(updatedUser);
    localStorage.setItem("vip_session", JSON.stringify(updatedUser));
    localStorage.setItem("vip_custom_gemini_key", customGeminiKey.trim());
    await saveUserProfileToFirestore(updatedUser);
    setActiveTab('chat');
  };

  const handleLogin = async () => {
    try {
      const res = await fetch("/api/auth/url");
      const data = await res.json();
      
      if (data.error) {
        alert("Sir, your DISCORD_CLIENT_ID is missing. Please add it to the environment variables.");
        return;
      }
      
      window.open(data.url, 'discord_auth', 'width=600,height=800');
    } catch (e) {
      console.error("Login failed", e);
      alert("System failure during authorization.");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    setCurrentUser(null);
  };

  const loadAdminData = async () => {
    if (!currentUser?.isAdmin) return;
    try {
      // Fetch users from Firestore
      const usersRef = collection(db, "users");
      const usersSnap = await getDocs(usersRef);
      const fetchedUsers: any[] = [];
      usersSnap.forEach((docSnap) => {
        fetchedUsers.push({ id: docSnap.id, ...docSnap.data() });
      });
      setAdminUsers(fetchedUsers);

      // Fetch chats from Firestore
      const chatsRef = collection(db, "chats");
      const chatsSnap = await getDocs(chatsRef);
      const fetchedChats: any[] = [];
      chatsSnap.forEach((docSnap) => {
        fetchedChats.push({ id: docSnap.id, ...docSnap.data() });
      });
      // Sort telemetry chats chronologically
      fetchedChats.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
      setAdminChats(fetchedChats);
    } catch (err) {
      console.warn("Failed to load global cloud administrative stores:", err);
    }
  };

  // Auto trigger admin content on tab load
  useEffect(() => {
    if (activeTab === 'admin' && currentUser?.isAdmin) {
      loadAdminData();
    }
  }, [activeTab, currentUser]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const saveChatMessage = async (role: "user" | "model", content: string) => {
    if (!currentUser) return;
    try {
      const msgId = `${currentUser.id}_${Date.now()}_${role}`;
      await setDoc(doc(db, "chats", msgId), {
        id: msgId,
        userId: currentUser.id,
        username: currentUser.username,
        vipCode: currentUser.vipCode || "VIP-Unknown",
        role: role,
        content: content,
        timestamp: Date.now()
      });
    } catch (err) {
      console.warn("Firestore saveChatMessage failed:", err);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const chatText = input;
    const userMessage: Message = { role: "user", content: chatText };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    // Save user query
    saveChatMessage("user", chatText);

    try {
      // 1. Safe Client-side stream fallback if a personal Gemini API Key is saved or configured on Vercel
      const defaultUserKey = "AIzaSyDEhAAVGdLP6w9wqV-JZOT_0GMgfLWRju4";
      const activeKey = customGeminiKey || localStorage.getItem("vip_custom_gemini_key") || ((import.meta as any).env?.VITE_GEMINI_API_KEY || defaultUserKey);
      if (activeKey) {
        let assistantContent = "";
        setMessages(prev => [...prev, { role: "model", content: "" }]);

        const responseStream = await chatStreamClient(newMessages, activeKey);

        for await (const chunk of responseStream) {
          if (chunk.text) {
            assistantContent += chunk.text;
            setMessages(prev => {
              const last = prev[prev.length - 1];
              if (last && last.role === "model") {
                return [...prev.slice(0, -1), { role: "model", content: assistantContent }];
              }
              return prev;
            });
          }
        }
        saveChatMessage("model", assistantContent);
        return;
      }

      // 2. Default Full-stack /api/chat call
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!response.ok) {
        throw new Error("Server returned an error status");
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Failed to read from the response stream");
      }

      let assistantContent = "";
      setMessages(prev => [...prev, { role: "model", content: "" }]);

      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        assistantContent += decoder.decode(value, { stream: true });
        
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last && last.role === "model") {
            return [...prev.slice(0, -1), { role: "model", content: assistantContent }];
          }
          return prev;
        });
      }
      saveChatMessage("model", assistantContent);
    } catch (error) {
      console.error("Chat error:", error);
      
      const errorMsg = `⚠️ **[SYSTEM ERROR]: VIP Terminal failed to establish connection with background server.**
      
Since you are hosting this application on a static platform like **Vercel** (${window.location.hostname}), the Node/Express background server is not running there. 

**HOW TO FIX / इसे कैसे ठीक करें:**
1. Click on the **"Operative Profile"** tab in the sidebar.
2. Enter your own personal **Gemini API Key** in the security config field.
3. Click **"Commit Changes"** / **"Commit Changes"** and resume chatting!

---

⚠️ **[सिस्टम त्रुटि]: VIP टर्मिनल बैकएंड सर्वर से कनेक्ट करने में विफल रहा।**
चूँकि आप इस वेबसाइट को **Vercel** पर चला रहे हैं, बैकएंड सक्रिय नहीं है।

**इसे कैसे ठीक करें:**
1. साइडबार में **"Operative Profile"** टैब पर क्लिक करें।
2. अपना स्वयं का **Gemini API Key** डालें।
3. **"Commit Changes"** पर क्लिक करें और फिर से चैटिंग शुरू करें!`;

      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last && last.role === "model" && last.content === "") {
          return [...prev.slice(0, -1), { role: "model", content: errorMsg }];
        }
        return [...prev, { role: "model", content: errorMsg }];
      });
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
  };

  if (!isReady) return null;

  if (!currentUser) {
    const isThemeDark = theme !== 'light';
    return (
      <div className={cn(
        "h-screen flex items-center justify-center relative overflow-hidden font-sans p-4 transition-colors duration-300",
        isThemeDark ? "bg-zinc-950 text-white" : "bg-slate-50 text-zinc-900"
      )}>
        {/* Advanced Background Layers */}
        <div className={cn(
          "absolute inset-0 transition-opacity duration-300",
          isThemeDark ? "bg-[radial-gradient(circle_at_50%_-20%,rgba(37,99,235,0.12),transparent)] opacity-100" : "bg-[radial-gradient(circle_at_50%_-20%,#2563eb05,transparent)] opacity-100"
        )} />
        <div className="absolute top-[-30%] left-[-10%] w-[80%] h-[80%] bg-brand-red/5 blur-[160px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-30%] right-[-10%] w-[80%] h-[80%] bg-brand-blue/5 blur-[160px] rounded-full animate-pulse [animation-delay:3s]" />
        
        {/* Theme Toggle on Login Screen */}
        <div className="absolute top-6 right-6 z-50">
          <button
            onClick={toggleTheme}
            className={cn(
              "py-3 px-4 rounded-2xl border transition-all shadow-lg flex items-center gap-2 font-black uppercase text-[10px] tracking-widest",
              isThemeDark ? "bg-zinc-900 border-zinc-800 text-zinc-100 hover:bg-zinc-800" : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50"
            )}
          >
            {isThemeDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-zinc-600" />}
            <span>{isThemeDark ? "Light View" : "Stealth View"}</span>
          </button>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "relative z-10 w-full max-w-[440px] border rounded-[48px] overflow-hidden transition-all duration-300 shadow-[0_40px_100px_rgba(0,0,0,0.15)]",
            isThemeDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-100"
          )}
        >
          {/* Elite Accent Line */}
          <div className="h-2 w-full bg-gradient-to-r from-brand-red via-brand-blue to-brand-red opacity-80" />
          
          <div className="p-10 flex flex-col items-center text-center">
            {/* VIP Icon */}
            <div className="mb-8 relative group">
              <div className="absolute inset-0 bg-brand-blue/10 blur-3xl rounded-full" />
              <img 
                src="/input_file_7.png" 
                alt="VIP Logo" 
                className={cn(
                  "w-28 h-28 relative z-10 rounded-[36px] border shadow-2xl transform hover:scale-105 transition-transform",
                  isThemeDark ? "border-zinc-800" : "border-zinc-50"
                )}
              />
            </div>
            
            <h1 className={cn(
              "text-3xl font-black tracking-tight mb-2 uppercase",
              isThemeDark ? "text-white" : "text-zinc-900"
            )}>
              VIP <span className="text-brand-blue">AI CHAT</span>
            </h1>
            <p className={cn(
              "text-[10px] mb-8 font-black uppercase tracking-[0.4em] leading-loose opacity-80",
              isThemeDark ? "text-zinc-400" : "text-zinc-500"
            )}>
              {isRegistering ? "Register New Identity" : "Elite Terminal Login"}
            </p>
            
            {authError && (
              <div className="w-full p-4 mb-4 text-xs font-bold text-red-500 bg-red-500/10 border border-red-500/20 rounded-2xl text-center">
                {authError}
              </div>
            )}

            <div className="w-full space-y-4">
              <form onSubmit={handleDirectLogin} className="space-y-4">
                <div className="space-y-3">
                  {isRegistering && (
                    <div className="relative group/input">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 group-focus-within/input:text-brand-blue transition-colors" />
                      <input 
                        type="text"
                        placeholder="Choose Username (Optional)"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        className={cn(
                          "w-full h-14 border rounded-2xl pl-12 pr-4 text-sm focus:outline-none focus:border-brand-blue/50 transition-all font-medium",
                          isThemeDark ? "bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600" : "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400"
                        )}
                      />
                    </div>
                  )}
                  <div className="relative group/input">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 group-focus-within/input:text-brand-blue transition-colors" />
                    <input 
                      type="email"
                      placeholder="Email Address (Optional)"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      className={cn(
                        "w-full h-14 border rounded-2xl pl-12 pr-4 text-sm focus:outline-none focus:border-brand-blue/50 transition-all font-medium",
                        isThemeDark ? "bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600" : "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400"
                      )}
                    />
                  </div>
                  <div className="relative group/input">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 group-focus-within/input:text-brand-blue transition-colors" />
                    <input 
                      type="password"
                      placeholder="Security Password (Optional)"
                      value={guestPassword}
                      onChange={(e) => setGuestPassword(e.target.value)}
                      className={cn(
                        "w-full h-14 border rounded-2xl pl-12 pr-4 text-sm focus:outline-none focus:border-brand-blue/50 transition-all font-medium",
                        isThemeDark ? "bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600" : "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400"
                      )}
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full h-14 bg-brand-red text-white font-black uppercase text-[11px] tracking-[0.3em] rounded-2xl hover:bg-brand-red-deep active:scale-[0.98] transition-all shadow-xl flex items-center justify-center gap-3"
                >
                  <Key className="w-4 h-4" />
                  {isRegistering ? "Create Account" : "Secure Login"}
                </button>

                <button 
                  type="button"
                  onClick={toggleRegisterMode}
                  className="w-full text-center text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 hover:text-brand-blue transition-colors pt-2"
                >
                  {isRegistering ? "Already have an identity? Login" : "New Operator? Register Identity"}
                </button>
              </form>

              {/* Instant & Discord Access */}
              <div className={cn("pt-6 border-t", isThemeDark ? "border-zinc-800" : "border-zinc-100")}>
                <div className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-3 text-center">
                  Skip System / Discord Connect
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    type="button"
                    onClick={handleBypassLogin}
                    className={cn(
                      "h-12 flex items-center justify-center gap-2 rounded-2xl text-[10px] font-black uppercase tracking-wider active:scale-[0.98] transition-all border",
                      isThemeDark ? "bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-white" : "bg-zinc-50 border-zinc-200 hover:bg-zinc-100 text-zinc-800"
                    )}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    Bypass Login
                  </button>

                  <button 
                    type="button"
                    onClick={handleLogin}
                    className="h-12 bg-brand-blue hover:bg-blue-600 text-white flex items-center justify-center gap-2 rounded-2xl text-[10px] font-black uppercase tracking-wider active:scale-[0.98] transition-all shadow-md"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Discord Bot
                  </button>
                </div>
              </div>
            </div>
            
            <p className="mt-8 text-zinc-400 text-[10px] font-black uppercase tracking-[0.5em] opacity-45">
              VIP TERMINAL PROTOCOL
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={cn(
      "flex h-screen overflow-hidden transition-colors duration-350",
      s.bgMain
    )}>
      {/* Sidebar - Desktop Only */}
      <aside className={cn(
        "hidden lg:flex w-80 flex-col border-r transition-colors duration-350",
        s.bgSidebar,
        s.border
      )}>
        <div className="p-10 flex flex-col h-full">
          <div className="flex items-center gap-4 mb-14">
            <div className="relative group">
              <div className="absolute inset-0 bg-brand-blue/10 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
              <img 
                src="/input_file_7.png" 
                alt="VIP" 
                className={cn(
                  "w-12 h-12 relative z-10 rounded-xl border shadow-lg",
                  s.border
                )}
              />
            </div>
            <div>
              <span className={cn(
                "block font-black tracking-tight text-xl uppercase leading-none mb-1",
                s.textTitle
              )}>VIP AI CHAT</span>
              <span className="block text-[9px] text-zinc-400 font-black uppercase tracking-[0.2em]">Alpha Engine</span>
            </div>
          </div>

          <div className="space-y-8">
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-widest text-zinc-400 font-black mb-4 px-2">Navigation</p>
              <button 
                onClick={() => setActiveTab('chat')}
                className={cn(
                  "w-full flex items-center gap-3 p-4 rounded-2xl transition-all font-black uppercase text-[10px] tracking-widest",
                  activeTab === 'chat' 
                    ? (theme === 'cyberpunk' ? "bg-emerald-500 text-black shadow-lg" : theme === 'royal' ? "bg-[#d4af37] text-slate-950 shadow-lg" : "bg-brand-blue text-white shadow-lg")
                    : (s.isDark ? "text-zinc-400 hover:bg-zinc-950" : "bg-white text-zinc-500 hover:bg-zinc-50")
                )}
              >
                <MessageSquare className="w-4 h-4" />
                Terminal Chat
              </button>
              <button 
                onClick={() => setActiveTab('profile')}
                className={cn(
                  "w-full flex items-center gap-3 p-4 rounded-2xl transition-all font-black uppercase text-[10px] tracking-widest",
                  activeTab === 'profile' 
                    ? (theme === 'cyberpunk' ? "bg-emerald-500 text-black shadow-lg" : theme === 'royal' ? "bg-[#d4af37] text-slate-950 shadow-lg" : "bg-brand-blue text-white shadow-lg")
                    : (s.isDark ? "text-zinc-400 hover:bg-zinc-950" : "bg-white text-zinc-500 hover:bg-zinc-50")
                )}
              >
                <User className="w-4 h-4" />
                Operative Profile
              </button>

              {currentUser?.isAdmin && (
                <button 
                  onClick={() => setActiveTab('admin')}
                  className={cn(
                    "w-full flex items-center gap-3 p-4 rounded-2xl transition-all font-black uppercase text-[10px] tracking-widest",
                    activeTab === 'admin' 
                      ? "bg-brand-red text-white shadow-lg shadow-brand-red/20" 
                      : (s.isDark ? "text-zinc-400 hover:bg-zinc-950" : "bg-white text-zinc-500 hover:bg-zinc-50")
                  )}
                >
                  <Crown className="w-4 h-4 text-amber-500 animate-pulse" />
                  Admin Panel
                </button>
              )}
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-widest text-zinc-400 font-black mb-4 px-2">Core Circuits</p>
              <div className="space-y-2">
                {FEATURES.map((f) => (
                  <div 
                    key={f.id} 
                    className={cn(
                      "p-4 rounded-2xl border transition-all cursor-help group shadow-sm",
                      s.bgInner,
                      theme === 'cyberpunk' ? "hover:border-emerald-500/50" :
                      theme === 'royal' ? "hover:border-[#d4af37]/50" : "hover:border-brand-blue/30"
                    )}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className={cn("transition-colors", theme === 'cyberpunk' ? "text-emerald-500" : theme === 'royal' ? "text-[#d4af37]" : "text-brand-blue")}>{f.icon}</div>
                      <span className="text-[11px] font-black tracking-wider uppercase">{f.name}</span>
                    </div>
                    <p className={cn(
                      "text-[10px] font-bold leading-relaxed",
                      s.textDesc
                    )}>{f.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={cn(
            "mt-auto pt-6 border-t flex flex-col gap-4",
            s.border
          )}>
            {/* Elegant User Profile integrated directly at bottom corner! */}
            <div 
              onClick={() => setActiveTab('profile')}
              className={cn(
                "p-4 rounded-2xl border relative overflow-hidden group cursor-pointer transition-all hover:scale-[1.02]",
                s.bgInner,
                theme === 'cyberpunk' ? "hover:border-emerald-400" : 
                theme === 'royal' ? "hover:border-[#d4af37]" : "hover:border-brand-blue/40"
              )}
            >
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img 
                    src={currentUser?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser?.username || "VIP")}&background=random`} 
                    className={cn(
                      "w-10 h-10 rounded-xl relative z-10 shadow-sm object-cover border",
                      theme === 'black' ? "border-zinc-800" :
                      theme === 'cyberpunk' ? "border-emerald-500/20" :
                      theme === 'royal' ? "border-[#c0a060]/30" : "border-zinc-200"
                    )}
                    alt="Profile"
                  />
                  <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 border-2 border-zinc-950 rounded-full z-20" />
                </div>
                <div className="overflow-hidden flex-1">
                  <p className={cn(
                    "text-xs font-black truncate uppercase tracking-tight mb-0.5 flex items-center gap-1",
                    theme === 'cyberpunk' ? "text-emerald-400" : 
                    theme === 'royal' ? "text-[#d4af37]" : 
                    theme === 'black' ? "text-white" : "text-zinc-950"
                  )}>
                    {currentUser?.username || "VIP Operator"}
                    {currentUser?.isVerified !== false && (
                      <ShieldCheck className="w-3.5 h-3.5 text-brand-blue fill-brand-blue/10 shrink-0" />
                    )}
                  </p>
                  <p className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest leading-none">
                    {currentUser?.isVerified !== false ? "Verified" : "Standard"} Operative
                  </p>
                </div>
              </div>
            </div>

            {/* Quick gorgeous theme switching capsules inside the bottom corner footer! */}
            <div>
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-1.5 px-0.5">Terminal Skins</p>
              <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-500/10 rounded-xl">
                {(['light', 'black', 'cyberpunk', 'royal'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectTheme(t);
                    }}
                    className={cn(
                      "py-1.5 rounded-lg text-[8px] font-black uppercase tracking-wider transition-all",
                      theme === t 
                        ? (t === 'cyberpunk' ? "bg-emerald-500 text-black shadow-sm" : 
                           t === 'royal' ? "bg-[#d4af37] text-slate-950 shadow-sm" : "bg-brand-blue text-white shadow-sm") 
                        : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-500/10"
                    )}
                    title={`${t.toUpperCase()} MODE`}
                  >
                    {t === 'light' ? 'Light' : t === 'black' ? 'Dark' : t === 'cyberpunk' ? 'Cyber' : 'Royal'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button 
                onClick={handleLogout}
                className="group flex items-center gap-2 text-zinc-400 hover:text-red-500 transition-colors py-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="text-[10px] font-black uppercase tracking-widest">Terminate</span>
              </button>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Link Active</span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className={cn(
        "relative flex flex-col flex-1 max-w-full transition-colors duration-350",
        s.bgMain
      )}>
        {/* Header */}
        <header className={cn(
          "flex items-center justify-between px-10 py-6 border-b z-20 transition-colors duration-350",
          s.bgPanel,
          s.border
        )}>
          <div className="flex items-center gap-4">
            <img 
              src="/input_file_7.png" 
              alt="Logo" 
              className={cn(
                "w-10 h-10 rounded-xl shadow-lg border",
                s.border
              )} 
            />
            <div className="flex items-center gap-3">
              <div className={cn("w-2.5 h-2.5 rounded-full shadow-[0_0_15px_rgba(37,99,235,0.4)] animate-pulse", theme === 'cyberpunk' ? "bg-emerald-500" : theme === 'royal' ? "bg-[#d4af37]" : "bg-brand-blue")} />
              <h1 className={cn(
                "text-[11px] font-black tracking-[0.5em] uppercase opacity-90",
                s.textTitle
              )}>VIP TERMINAL PROTOCOL</h1>
            </div>
          </div>
          <div className="flex items-center gap-8">
            <div className="text-right hidden sm:block">
              <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest leading-none mb-1">Sync Status</p>
              <p className={cn("text-[12px] font-black tracking-tight", theme === 'cyberpunk' ? "text-emerald-400" : theme === 'royal' ? "text-[#d4af37]" : "text-brand-red")}>ACTIVE</p>
            </div>
            <div className={cn("w-[1px] h-6", s.border)} />
            <div className="flex items-center gap-3">
              {/* Theme Cycle Button */}
              <button 
                onClick={toggleTheme} 
                className={cn("p-2 rounded-xl transition-colors", s.isDark ? "hover:bg-[#111827]" : "hover:bg-zinc-50")}
                title="Cycle Skin Theme"
              >
                {theme === 'black' ? <Moon className="w-4 h-4 text-purple-400" /> : 
                 theme === 'light' ? <Sun className="w-4 h-4 text-amber-500" /> :
                 theme === 'cyberpunk' ? <Cpu className="w-4 h-4 text-emerald-400" /> :
                 <Crown className="w-4 h-4 text-[#d4af37]" />}
              </button>

              <button 
                onClick={clearChat} 
                className={cn("p-2 rounded-xl transition-colors", s.isDark ? "hover:bg-[#111827]" : "hover:bg-zinc-50")}
                title="Clear Screen"
              >
                <Trash2 className="w-4 h-4 text-zinc-400" />
              </button>
              <ShieldCheck className={cn("w-5 h-5 opacity-80", theme === 'cyberpunk' ? "text-emerald-400" : theme === 'royal' ? "text-[#d4af37]" : "text-brand-blue")} />
            </div>
          </div>
        </header>

        {/* View Switching */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <AnimatePresence mode="wait">
            {activeTab === 'chat' ? (
              <motion.div 
                key="chat"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col h-full overflow-hidden"
              >
                {/* Chat Area */}
                <div 
                  ref={scrollRef}
                  className={cn(
                    "flex-1 overflow-y-auto px-6 py-10 space-y-12 scroll-smooth custom-scrollbar transition-colors duration-300",
                    theme === 'black' ? "bg-zinc-950" : "bg-white"
                  )}
                >
                  {messages.length === 0 ? (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex flex-col items-center justify-center h-full text-center max-w-lg mx-auto"
                    >
                      <div className={cn(
                        "mb-8 p-6 rounded-[40px] border relative",
                        theme === 'black' ? "bg-zinc-900 border-zinc-800" : "bg-zinc-50 border-zinc-100 shadow-sm"
                      )}>
                        <div className="absolute inset-0 bg-brand-blue/5 blur-3xl rounded-full" />
                        <img 
                          src="/input_file_7.png" 
                          alt="VIP" 
                          className={cn(
                            "w-20 h-20 relative z-10 rounded-3xl border",
                            theme === 'black' ? "border-zinc-850" : "border-white"
                          )}
                        />
                      </div>
                      <h2 className={cn(
                        "text-2xl font-black mb-4 tracking-tight uppercase",
                        theme === 'black' ? "text-white" : "text-black"
                      )}>Terminal Ready.</h2>
                      <p className={cn(
                        "text-sm mb-6 tracking-wide font-medium max-w-sm mx-auto",
                        theme === 'black' ? "text-zinc-400" : "text-zinc-500"
                      )}>
                        The VIP AI CHAT engine is synchronized. Input your directive below.
                      </p>

                      {/* Code/Chat Suggestions */}
                      <div className="grid grid-cols-1 gap-2 mt-2 w-full max-w-md mx-auto">
                        {SUGGESTIONS.map((s, idx) => (
                          <button
                            key={idx}
                            onClick={() => setInput(s)}
                            className={cn(
                              "p-3 rounded-xl border text-left text-[11px] font-black uppercase tracking-wider transition-all hover:-translate-y-0.5",
                              theme === 'black' 
                                ? "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800" 
                                : "bg-zinc-50 border-zinc-200 text-zinc-500 hover:bg-zinc-100"
                            )}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  ) : (
                    <div className="max-w-4xl mx-auto space-y-12">
                      {messages.map((message, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={cn(
                            "flex w-full gap-6",
                            message.role === "user" ? "flex-row-reverse" : "flex-row"
                          )}
                        >
                          <div className="flex-shrink-0">
                            {message.role === "user" ? (
                              <div className="w-12 h-12 rounded-2xl overflow-hidden bg-brand-red border border-brand-red-deep shadow-lg">
                                <img src={currentUser.avatar_url} className="w-full h-full object-cover" alt="User" />
                              </div>
                            ) : (
                              <div className={cn(
                                "w-14 h-14 rounded-2xl overflow-hidden shadow-md border",
                                theme === 'black' ? "border-zinc-800 bg-zinc-900" : "border-zinc-100 bg-white"
                              )}>
                                <img src="/input_file_7.png" className="w-full h-full object-cover" alt="VIP" />
                              </div>
                            )}
                          </div>
                          
                          <div className={cn(
                            "flex flex-col max-w-[80%]",
                            message.role === "user" ? "items-end" : "items-start"
                          )}>
                            <div className="mb-2 flex items-center gap-3">
                              <span className={cn(
                                "text-[10px] font-black uppercase tracking-widest opacity-80 flex items-center gap-1.5",
                                theme === 'black' ? "text-zinc-400" : "text-zinc-900"
                              )}>
                                {message.role === "user" ? (currentUser?.username || "VIP Guest") : "VIP AI CHAT"}
                                {message.role === "user" && currentUser?.isVerified !== false && (
                                  <ShieldCheck className="w-3.5 h-3.5 text-brand-blue fill-brand-blue/10 shrink-0" id="chat-msg-user-verified" />
                                )}
                              </span>
                            </div>
                            <div className={cn(
                              "p-6 rounded-[32px] text-sm leading-relaxed font-semibold transition-all shadow-[0_5px_15px_rgba(0,0,0,0.03)]",
                              message.role === "user" 
                                ? "bg-brand-blue text-white rounded-tr-none shadow-[0_10px_30px_rgba(37,99,235,0.2)]" 
                                : cn(
                                    "rounded-tl-none markdown-body",
                                    theme === 'black' ? "bg-zinc-900 text-zinc-150 border border-zinc-850" : "bg-white text-zinc-800 border border-zinc-100"
                                  )
                            )}>
                              <ReactMarkdown>{message.content}</ReactMarkdown>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                  {isLoading && (
                    <div className="max-w-4xl mx-auto flex gap-6 animate-pulse">
                      <div className={cn("w-12 h-12 rounded-2xl", theme === 'black' ? "bg-zinc-900" : "bg-zinc-100")} />
                      <div className="space-y-3 pt-3">
                        <div className={cn("h-4 w-48 rounded-full", theme === 'black' ? "bg-zinc-900" : "bg-zinc-50")} />
                        <div className={cn("h-4 w-32 rounded-full", theme === 'black' ? "bg-zinc-900" : "bg-zinc-50")} />
                      </div>
                    </div>
                  )}
                </div>

                {/* Input Area */}
                <div className={cn(
                  "p-10 border-t transition-colors duration-300",
                  theme === 'black' ? "bg-zinc-950 border-zinc-850" : "bg-white border-zinc-100"
                )}>
                  <form 
                    onSubmit={handleSubmit}
                    className="max-w-4xl mx-auto relative group"
                  >
                    <div className="absolute inset-0 bg-brand-blue/5 blur-3xl opacity-0 group-focus-within:opacity-100 transition-opacity" />
                    <div className={cn(
                      "relative flex items-center gap-4 border shadow-sm rounded-[32px] p-2 pl-8 focus-within:border-brand-blue/30 focus-within:ring-8 focus-within:ring-brand-blue/5 transition-all",
                      theme === 'black' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"
                    )}>
                      <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Submit your VIP directive..."
                        className={cn(
                          "flex-1 bg-transparent py-5 text-[15px] font-semibold outline-none",
                          theme === 'black' ? "text-white placeholder:text-zinc-600" : "text-zinc-900 placeholder:text-zinc-400"
                        )}
                      />
                      <button
                        type="submit"
                        disabled={!input.trim() || isLoading}
                        className="w-14 h-14 rounded-2xl bg-brand-red text-white hover:bg-brand-red-deep disabled:opacity-20 transition-all flex items-center justify-center shadow-[0_10px_20px_rgba(220,38,38,0.2)] active:scale-95"
                      >
                        <Send className="w-5 h-5 translate-x-0.5 -translate-y-0.5" />
                      </button>
                    </div>
                  </form>
                  <div className="mt-8 flex items-center justify-center gap-8 text-[9px] font-black text-zinc-400 uppercase tracking-[0.4em]">
                    <span>Secure Node: On</span>
                    <div className="w-1 h-1 rounded-full bg-zinc-650" />
                    <span>AI Type: Flash-VIP</span>
                    <div className="w-1 h-1 rounded-full bg-zinc-650" />
                    <span>Identity: Verified</span>
                  </div>
                </div>
              </motion.div>
            ) : activeTab === 'profile' ? (
              <motion.div 
                key="profile"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className={cn(
                  "flex-1 flex flex-col items-center justify-start p-10 lg:p-20 overflow-y-auto transition-colors duration-300",
                  theme === 'black' ? "bg-zinc-950" : "bg-slate-50"
                )}
              >
                <div className={cn(
                  "w-full max-w-2xl rounded-[48px] border p-12 shadow-[0_40px_100px_rgba(0,0,0,0.03)] transition-colors duration-300",
                  theme === 'black' ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-zinc-100"
                )}>
                  <div className="flex items-center gap-6 mb-12">
                     <div className="relative">
                        <img 
                          src={currentUser.avatar_url} 
                          className={cn(
                            "w-24 h-24 rounded-[32px] border-4 shadow-xl object-cover",
                            theme === 'black' ? "border-zinc-800" : "border-zinc-50"
                          )}
                          alt="Large Profile"
                        />
                        <div className="absolute -bottom-2 -right-2 p-2 bg-brand-blue rounded-2xl shadow-lg border-4 border-zinc-900">
                           <ShieldCheck className="w-5 h-5 text-white" />
                        </div>
                     </div>
                     <div>
                        <h2 className="text-3xl font-black tracking-tight uppercase mb-1">Operative Details</h2>
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400">Class 1 Verification Panel</p>
                     </div>
                  </div>

                  <form onSubmit={handleUpdateProfile} className="space-y-8">
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 px-1">Display Name</label>
                           <div className="relative group/name">
                              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 group-focus-within/name:text-brand-blue transition-colors" />
                              <input 
                                value={editUsername}
                                onChange={(e) => setEditUsername(e.target.value)}
                                className={cn(
                                  "w-full h-14 border rounded-2xl pl-12 pr-4 text-sm font-bold focus:outline-none focus:border-brand-blue/30 transition-all",
                                  theme === 'black' ? "bg-zinc-950 border-zinc-805 text-white" : "bg-zinc-50 border-zinc-200 text-zinc-900"
                                )}
                              />
                           </div>
                        </div>
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 px-1">Avatar Link</label>
                           <div className="relative group/avatar">
                              <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 group-focus-within/avatar:text-brand-blue transition-colors" />
                              <input 
                                value={editAvatar}
                                onChange={(e) => setEditAvatar(e.target.value)}
                                className={cn(
                                  "w-full h-14 border rounded-2xl pl-12 pr-4 text-sm font-bold focus:outline-none focus:border-brand-blue/30 transition-all",
                                  theme === 'black' ? "bg-zinc-950 border-zinc-805 text-white" : "bg-zinc-50 border-zinc-200 text-zinc-900"
                                )}
                              />
                           </div>
                        </div>
                     </div>

                     {/* Profile Credentials: Email & Security Password */}
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 px-1">Registered Email Address</label>
                           <div className="relative group/email">
                              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 group-focus-within/email:text-brand-blue transition-colors" />
                              <input 
                                type="email"
                                value={editEmail}
                                onChange={(e) => setEditEmail(e.target.value)}
                                className={cn(
                                  "w-full h-14 border rounded-2xl pl-12 pr-4 text-sm font-bold focus:outline-none focus:border-brand-blue/30 transition-all",
                                  theme === 'black' ? "bg-zinc-950 border-zinc-805 text-white" : "bg-zinc-50 border-zinc-200 text-zinc-900"
                                )}
                              />
                           </div>
                        </div>
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 px-1">Security Password (For Login)</label>
                           <div className="relative group/pwd">
                              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 group-focus-within/pwd:text-brand-blue transition-colors" />
                              <input 
                                type="text"
                                value={editPassword}
                                onChange={(e) => setEditPassword(e.target.value)}
                                className={cn(
                                  "w-full h-14 border rounded-2xl pl-12 pr-4 text-sm font-mono focus:outline-none focus:border-brand-blue/30 transition-all",
                                  theme === 'black' ? "bg-zinc-950 border-zinc-805 text-white" : "bg-zinc-50 border-zinc-200 text-zinc-900"
                                )}
                              />
                           </div>
                        </div>
                     </div>

                     <div className="space-y-3">
                        <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 px-1">Security Bio</label>
                        <div className="relative group/bio">
                           <Cpu className="absolute left-4 top-6 w-4 h-4 text-zinc-400 group-focus-within/bio:text-brand-blue transition-colors" />
                           <textarea 
                             rows={3}
                             value={editBio}
                             onChange={(e) => setEditBio(e.target.value)}
                             className={cn(
                               "w-full border rounded-3xl pl-12 pr-6 py-5 text-sm font-medium focus:outline-none focus:border-brand-blue/30 transition-all resize-none",
                               theme === 'black' ? "bg-zinc-950 border-zinc-805 text-white" : "bg-zinc-50 border-zinc-200 text-zinc-900"
                             )}
                           />
                        </div>
                     </div>

                     {/* VIP verification code holder block */}
                     <div className={cn(
                       "space-y-3 p-6 rounded-[28px] border",
                       theme === 'black' ? "bg-zinc-950 border-zinc-805" : "bg-zinc-50 border-zinc-100"
                     )}>
                        <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 block mb-1">
                          VIP Access Security Code
                        </label>
                        <p className="text-[10px] text-zinc-400 font-bold leading-normal mb-3">
                          This is your elite verification code (between 1 and 1000). Copy and share it so we can archive it in our record databases.
                        </p>
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "flex-1 p-4 rounded-xl flex items-center justify-between border",
                            theme === 'black' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"
                          )}>
                            <span className="font-mono text-xs font-black tracking-widest text-brand-red">
                               {currentUser?.vipCode || "VIP-500"}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(currentUser?.vipCode || "VIP-500");
                                setCopiedVipCode(true);
                                setTimeout(() => setCopiedVipCode(false), 2000);
                              }}
                              className={cn(
                                "p-2 rounded-lg text-zinc-400 transition-all flex items-center gap-1.5",
                                theme === 'black' ? "hover:bg-zinc-800" : "hover:bg-zinc-100"
                              )}
                            >
                              {copiedVipCode ? (
                                <span className="text-[10px] uppercase font-black text-emerald-500 flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" /> Copied!
                                </span>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span className="text-[9px] uppercase font-black tracking-widest">Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                     </div>

                     <div className={cn(
                       "space-y-3 p-6 rounded-[28px] border flex items-center justify-between gap-4",
                       theme === 'black' ? "bg-zinc-950 border-zinc-805" : "bg-zinc-50 border-zinc-100"
                     )}>
                        <div className="flex-1">
                           <div className="flex items-center gap-2 mb-1">
                             <ShieldCheck className="w-4 h-4 text-brand-blue animate-pulse" />
                             <label className="text-[10px] font-black uppercase tracking-widest">Discord & System Verification (VIP Status)</label>
                           </div>
                           <p className="text-[10px] text-zinc-400 font-bold leading-normal">
                             Apne profile par premium verified badge aur blue checkmark marker ko enable ya disable karein. Verified lagane se chat aur interface mein status 'Verified' dikhega.
                           </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditIsVerified(!editIsVerified)}
                          className={cn(
                            "w-14 h-8 rounded-full transition-all relative p-1 shrink-0",
                            editIsVerified ? "bg-brand-blue" : "bg-zinc-200"
                          )}
                          id="verify-status-toggle"
                        >
                          <div className={cn(
                            "w-6 h-6 rounded-full bg-white shadow-md transition-all absolute top-1",
                            editIsVerified ? "left-[26px]" : "left-1"
                          )} />
                        </button>
                     </div>

                     <div className={cn(
                       "space-y-3 p-6 rounded-[28px] border",
                       theme === 'black' ? "bg-zinc-950 border-zinc-805" : "bg-zinc-50 border-zinc-105"
                     )}>
                        <div className="flex items-center gap-2 mb-1">
                           <Key className="w-4 h-4 text-brand-red animate-pulse" />
                           <label className="text-[10px] font-black uppercase tracking-widest">Gemini API Key (Optional fallback for Vercel)</label>
                        </div>
                        <p className="text-[10px] text-zinc-400 font-bold mb-3 leading-normal">
                          Vercel static deploy par backend option active nahi hota hai. Isliye chat feature chalane ke liye kripya apna personal Google Gemini API Key yahan enter karein.
                        </p>
                        <div className="relative group/gemini">
                           <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 group-focus-within/gemini:text-brand-red transition-colors" />
                           <input 
                             type="password"
                             placeholder="AIzaSy..."
                             value={customGeminiKey}
                             onChange={(e) => setCustomGeminiKey(e.target.value)}
                             className={cn(
                               "w-full h-14 border rounded-2xl pl-12 pr-4 text-sm font-mono focus:outline-none focus:border-brand-red/30 transition-all placeholder:text-zinc-500",
                               theme === 'black' ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-zinc-200"
                             )}
                           />
                        </div>
                     </div>

                     <div className="flex gap-4 pt-4">
                        <button 
                          type="submit"
                          className="flex-1 h-16 bg-brand-blue text-white font-black uppercase text-[11px] tracking-widest rounded-2xl shadow-xl hover:bg-brand-blue/90 active:scale-[0.98] transition-all"
                        >
                           Commit Changes
                        </button>
                        <button 
                          type="button"
                          onClick={() => setActiveTab('chat')}
                          className={cn(
                            "px-8 h-16 font-black uppercase text-[11px] tracking-widest rounded-2xl active:scale-[0.98] transition-all",
                            theme === 'black' ? "bg-zinc-800 text-zinc-300 hover:bg-zinc-750" : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                          )}
                        >
                           Abort
                        </button>
                     </div>
                  </form>
                </div>
              </motion.div>
            ) : activeTab === 'admin' && currentUser?.isAdmin ? (
              <motion.div 
                key="admin"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className={cn(
                  "flex-1 flex flex-col p-8 lg:p-12 overflow-y-auto transition-colors duration-300",
                  theme === 'black' ? "bg-zinc-950" : "bg-slate-50"
                )}
              >
                <div className={cn(
                  "w-full max-w-6xl mx-auto rounded-[32px] border p-8 lg:p-10 shadow-xl transition-colors duration-300",
                  theme === 'black' ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-zinc-150 text-zinc-900"
                )}>
                  {/* Admin Header */}
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-10 border-b pb-8 border-zinc-200/50 dark:border-zinc-800">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-3 py-1 bg-brand-red text-white text-[9px] font-black uppercase tracking-widest rounded-full animate-pulse">
                          Supreme Admin Access
                        </span>
                        <span className="text-zinc-400 font-bold text-xs font-mono">AVINASHBOY-SYS</span>
                      </div>
                      <h2 className="text-3xl font-black uppercase tracking-tight">QUANTUM CONTROL PANEL</h2>
                      <p className="text-xs text-zinc-400 font-bold mt-1">
                        Monitor active users, verify accounts, manage security passcodes, and review synced Discord chat archives.
                      </p>
                    </div>
                    
                    <button
                      onClick={loadAdminData}
                      className={cn(
                        "px-6 h-12 font-black text-[10px] tracking-widest uppercase rounded-xl transition-all flex items-center gap-2",
                        theme === 'black' ? "bg-zinc-800 hover:bg-zinc-750 text-white" : "bg-zinc-100 hover:bg-zinc-200 text-zinc-800"
                      )}
                    >
                      <Activity className="w-4 h-4 text-purple-500 animate-pulse" />
                      Refresh Datastores
                    </button>
                  </div>

                  {/* Summary Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">
                    <div className={cn(
                      "p-6 rounded-2xl border",
                      theme === 'black' ? "bg-zinc-950 border-zinc-800" : "bg-zinc-50 border-zinc-150"
                    )}>
                      <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Registered Operators</p>
                      <p className="text-2xl font-black mt-1 text-brand-blue">{adminUsers.length}</p>
                    </div>
                    <div className={cn(
                      "p-6 rounded-2xl border",
                      theme === 'black' ? "bg-zinc-950 border-zinc-800" : "bg-zinc-50 border-zinc-150"
                    )}>
                      <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Verified VIPs</p>
                      <p className="text-2xl font-black mt-1 text-emerald-500">
                        {adminUsers.filter(u => u.isVerified).length}
                      </p>
                    </div>
                    <div className={cn(
                      "p-6 rounded-2xl border",
                      theme === 'black' ? "bg-zinc-950 border-zinc-800" : "bg-zinc-50 border-zinc-150"
                    )}>
                      <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Total Telemetry Logs</p>
                      <p className="text-2xl font-black mt-1 text-purple-500">{adminChats.length}</p>
                    </div>
                    <div className={cn(
                      "p-6 rounded-2xl border",
                      theme === 'black' ? "bg-zinc-950 border-zinc-800" : "bg-zinc-50 border-zinc-150"
                    )}>
                      <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400">System Link</p>
                      <p className="text-2xl font-black mt-1 text-brand-red">ONLINE</p>
                    </div>
                  </div>

                  {/* Search and Table Grid */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="relative flex-1 group">
                        <Crown className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                        <input
                          type="text"
                          placeholder="Search operators by Handle, Email, or VIP access secure code..."
                          value={isAdminSearchQuery}
                          onChange={(e) => setIsAdminSearchQuery(e.target.value)}
                          className={cn(
                            "w-full h-12 rounded-xl pl-12 pr-4 text-xs font-semibold focus:outline-none transition-all",
                            theme === 'black' ? "bg-zinc-950 border border-zinc-800 text-white placeholder:text-zinc-600" : "bg-zinc-50 border border-zinc-200 text-zinc-900"
                          )}
                        />
                      </div>
                    </div>

                    {/* Users list table */}
                    <div className="overflow-x-auto rounded-2xl border border-zinc-200/50 dark:border-zinc-800">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className={cn(
                            "text-[9px] font-black uppercase tracking-widest border-b",
                            theme === 'black' ? "bg-zinc-950 border-zinc-800 text-zinc-400" : "bg-zinc-50 border-zinc-200 text-zinc-500"
                          )}>
                            <th className="p-4 pl-6">Operator</th>
                            <th className="p-4">Email / Panel Password</th>
                            <th className="p-4">Secret Code</th>
                            <th className="p-4">Auth Type</th>
                            <th className="p-4 text-center justify-center">Status</th>
                            <th className="p-4 text-right pr-6">Archives</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200/50 dark:divide-zinc-850">
                          {adminUsers
                            .filter(u => {
                              const q = isAdminSearchQuery.toLowerCase();
                              return (
                                (u.username || "").toLowerCase().includes(q) ||
                                (u.email || "").toLowerCase().includes(q) ||
                                (u.vipCode || "").toLowerCase().includes(q)
                              );
                            })
                            .map((user) => {
                              const isCurrentUserSelf = user.id === currentUser.id;
                              return (
                                <tr key={user.id} className={cn(
                                  "text-xs font-medium transition-colors",
                                  theme === 'black' ? "hover:bg-zinc-950/40" : "hover:bg-zinc-50/50"
                                )}>
                                  <td className="p-4 pl-6 flex items-center gap-3">
                                    <img src={user.avatar_url} className="w-8 h-8 rounded-lg object-cover bg-zinc-100" />
                                    <div>
                                      <p className="font-bold flex items-center gap-1">
                                        {user.username}
                                        {user.isAdmin && <Crown className="w-3.5 h-3.5 text-amber-500" />}
                                      </p>
                                      <p className="text-[9px] text-zinc-400 uppercase font-bold tracking-wider">{user.id}</p>
                                    </div>
                                  </td>
                                  <td className="p-4 font-mono select-none">
                                    <div className="flex flex-col gap-1">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-brand-blue font-bold select-all">{user.email || "N/A"}</span>
                                        {user.email && (
                                          <button
                                            title="Click to copy email"
                                            onClick={() => {
                                              navigator.clipboard.writeText(user.email);
                                              setCopiedUserId(`email_${user.id}`);
                                              setTimeout(() => setCopiedUserId(null), 1500);
                                            }}
                                            className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded transition-colors"
                                          >
                                            {copiedUserId === `email_${user.id}` ? (
                                              <Check className="w-3 h-3 text-emerald-500" />
                                            ) : (
                                              <Copy className="w-3 h-3 text-zinc-400" />
                                            )}
                                          </button>
                                        )}
                                      </div>
                                      {user.password && (
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-[10px] bg-red-500/10 dark:bg-red-500/5 text-brand-red font-black uppercase tracking-wide px-1.5 py-0.5 rounded border border-brand-red/10 select-all">
                                            Password: {user.password}
                                          </span>
                                          <button
                                            title="Click to copy password"
                                            onClick={() => {
                                              navigator.clipboard.writeText(user.password);
                                              setCopiedUserId(`pass_${user.id}`);
                                              setTimeout(() => setCopiedUserId(null), 1500);
                                            }}
                                            className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded transition-colors"
                                          >
                                            {copiedUserId === `pass_${user.id}` ? (
                                              <Check className="w-3 h-3 text-emerald-500" />
                                            ) : (
                                              <Copy className="w-3 h-3 text-zinc-400" />
                                            )}
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                  <td className="p-4 font-mono font-bold text-brand-red uppercase tracking-wider">{user.vipCode || "VIP-Unknown"}</td>
                                  <td className="p-4 uppercase text-[10px] tracking-wider font-bold">
                                    {user.authType || "direct"}
                                  </td>
                                  <td className="p-4">
                                    <div className="flex items-center justify-center">
                                      <button
                                        onClick={async () => {
                                          if (isCurrentUserSelf) return; // can't unverify self
                                          const nextState = !user.isVerified;
                                          // Update locally
                                          setAdminUsers(prev => prev.map(item => item.id === user.id ? { ...item, isVerified: nextState } : item));
                                          // Sync to Firestore
                                          try {
                                            await updateDoc(doc(db, "users", user.id), { isVerified: nextState });
                                          } catch (e) {
                                            console.warn("Verify toggle failed in Firestore:", e);
                                          }
                                        }}
                                        disabled={isCurrentUserSelf}
                                        className={cn(
                                          "px-3 py-1.5 rounded-lg text-[9px] uppercase font-black tracking-widest transition-all",
                                          user.isVerified 
                                            ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 hover:bg-emerald-500/20" 
                                            : "bg-zinc-100 dark:bg-zinc-800 text-zinc-400 hover:text-zinc-350"
                                        )}
                                      >
                                        {user.isVerified ? "Verified ✅" : "Unverified 🔒"}
                                      </button>
                                    </div>
                                  </td>
                                  <td className="p-4 text-right pr-6">
                                    <div className="flex items-center justify-end gap-2">
                                      <button
                                        onClick={() => {
                                          const userMsgs = adminChats.filter(c => c.userId === user.id);
                                          setSelectedChatUser(user.username);
                                          setSelectedUserChats(userMsgs);
                                        }}
                                        className="h-8 px-3 bg-brand-blue hover:bg-blue-600 text-white rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                        Messages ({adminChats.filter(c => c.userId === user.id).length})
                                      </button>
                                      
                                      {!isCurrentUserSelf && (
                                        <button
                                          onClick={async () => {
                                            const confirmDel = window.confirm(`Permanently de-register ${user.username}?`);
                                            if (!confirmDel) return;
                                            // Delete locally
                                            setAdminUsers(prev => prev.filter(item => item.id !== user.id));
                                            // Sync to Firestore
                                            try {
                                              await deleteDoc(doc(db, "users", user.id));
                                            } catch (e) {}
                                          }}
                                          className="p-2 hover:bg-red-500/10 hover:text-red-500 text-zinc-400 rounded-lg transition-colors"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Log drawer modal */}
                {selectedChatUser && (
                  <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-6">
                    <div className={cn(
                      "w-full max-w-3xl rounded-[32px] border flex flex-col max-h-[85vh] shadow-2xl overflow-hidden",
                      theme === 'black' ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-zinc-150 text-zinc-950"
                    )}>
                      {/* Drawer Header */}
                      <div className="p-8 border-b border-zinc-200/50 dark:border-zinc-800 flex items-center justify-between">
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-wider text-brand-red">Quantum Transmissions Feed</p>
                          <h3 className="text-xl font-black uppercase tracking-tight">
                            Operator: <span className="text-brand-blue">{selectedChatUser}</span>
                          </h3>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedChatUser(null);
                            setSelectedUserChats([]);
                          }}
                          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:text-brand-red rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors"
                        >
                          Close
                        </button>
                      </div>

                      {/* Chat Messages Log */}
                      <div className="flex-1 overflow-y-auto p-8 space-y-6">
                        {selectedUserChats.length === 0 ? (
                          <div className="text-center py-12 text-zinc-500 text-xs font-bold uppercase tracking-wider">
                            No active transmissions registered on cloud server.
                          </div>
                        ) : (
                          selectedUserChats.map((chatMsg) => (
                            <div key={chatMsg.id} className={cn(
                              "p-5 rounded-2xl border",
                              chatMsg.role === 'user' 
                                ? (theme === 'black' ? "bg-zinc-950 border-zinc-800/80" : "bg-zinc-50 border-zinc-200") 
                                : (theme === 'black' ? "bg-zinc-900/40 border-brand-blue/20" : "bg-brand-blue/5 border-brand-blue/10")
                            )}>
                              <div className="flex items-center justify-between mb-2">
                                <span className={cn(
                                  "text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded",
                                  chatMsg.role === 'user' ? "bg-zinc-200 text-zinc-650" : "bg-brand-blue/10 text-brand-blue"
                                )}>
                                  {chatMsg.role === 'user' ? 'USER TRANSMISSION' : 'VIP AI RESPONSE'}
                                </span>
                                <span className="text-[9px] text-zinc-500 font-mono">
                                  {new Date(chatMsg.timestamp).toLocaleString()}
                                </span>
                              </div>
                              <p className={cn(
                                "text-sm font-semibold leading-relaxed whitespace-pre-wrap select-all font-mono",
                                theme === 'black' ? "text-zinc-200" : "text-zinc-800"
                              )}>
                                {chatMsg.content}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}


