"use client";

import { AnimatePresence, m } from "../app/components/MotionProvider";
import { useEffect, useMemo, useRef, useState } from "react";
import { MessageSquare, Send, Trash2, X, History, Plus, ChevronLeft, MessageCircle } from "lucide-react";

function getMode(verificationResult) {
  return verificationResult ? "explainer" : "guide";
}

function initialBotMessage(verificationResult) {
  if (!verificationResult) {
    return "Guide mode.\nWhat do you want to verify? Text / Image / Video";
  }

  const label = verificationResult.label ?? "UNKNOWN";
  const confidence =
    typeof verificationResult.confidence === "number"
      ? Math.round(verificationResult.confidence)
      : "N/A";

  const reasons = Array.isArray(verificationResult.explanation)
    ? verificationResult.explanation.filter(Boolean).slice(0, 6)
    : [];

  return (
    `Explainer mode: Latest result is ${label} ${confidence}%.\n\n` +
    (reasons.length
      ? "Top reasons:\n" + reasons.map((r) => `- ${r}`).join("\n")
      : "No explanation details were provided in the verification payload.") +
    "\n\nAsk me anything about this result (I will only use the provided verification data)."
  );
}

// API interaction
async function sendToApi({ message, verificationResult, chatId }) {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      verification: verificationResult || undefined,
      chatId,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const reply = typeof data?.reply === "string" ? data.reply : "Request failed.";
    throw new Error(reply);
  }
  return data;
}

async function fetchChats() {
  const res = await fetch("/api/chat");
  if (!res.ok) return [];
  return res.json();
}

async function fetchChatDetails(id) {
  const res = await fetch(`/api/chat?id=${id}`);
  if (!res.ok) throw new Error("Failed to load chat");
  return res.json();
}

async function deleteChatApi(id) {
  await fetch(`/api/chat?id=${id}`, { method: "DELETE" });
}

function MessageBubble({ role, text }) {
  const isUser = role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-sm ${isUser
            ? "bg-gradient-to-r from-[#E53935] to-rose-500 text-white"
            : "bg-[color:var(--field-bg)] border border-[color:var(--field-border)] text-[color:var(--glass-text)]"
          }`}
      >
        {text}
      </div>
    </div>
  );
}

function HistoryView({ onSelect, onNewChat, onClose, isMobile }) {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchChats().then(setChats).finally(() => setLoading(false));
  }, []);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!confirm("Delete this chat?")) return;
    setChats(prev => prev.filter(c => c._id !== id));
    await deleteChatApi(id);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[color:var(--glass-border)] px-4 py-3">
        <h3 className="font-semibold text-[color:var(--glass-text)]">Chat History</h3>

        <div className="flex gap-2">
          <button
            onClick={onNewChat}
            className="rounded-lg nav-accent-bg px-2 py-1 text-xs font-semibold text-white hover:opacity-90"
          >
            + New
          </button>

          {isMobile && (
            <button onClick={onClose} className="p-1 hover:bg-white/10 rounded">
              <X size={18} className="text-[color:var(--glass-text)]" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {loading ? (
          <div className="text-center p-4 text-sm text-[color:var(--glass-muted)]">Loading...</div>
        ) : chats.length === 0 ? (
          <div className="text-center p-4 text-sm text-[color:var(--glass-muted)]">No details found.</div>
        ) : (
          chats.map(chat => (
            <div
              key={chat._id}
              onClick={() => onSelect(chat._id)}
              className="group flex cursor-pointer items-center justify-between rounded-xl p-3 hover:bg-white/5 border border-transparent hover:border-[color:var(--glass-border)] transition"
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <MessageCircle size={18} className="text-cyan-400 shrink-0" />
                <div className="flex flex-col overflow-hidden">
                  <span className="truncate text-sm font-medium text-[color:var(--glass-text)]">{chat.title || "New Chat"}</span>
                  <span className="text-[10px] text-[color:var(--glass-muted)]">{new Date(chat.updatedAt || chat.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
              <button
                onClick={(e) => handleDelete(e, chat._id)}
                className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-500/20 hover:text-red-500 rounded text-[color:var(--glass-muted)] transition"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function Panel({ verificationResult, onClose, isMobile }) {
  const [view, setView] = useState("chat"); // 'chat' | 'history'
  const [chatId, setChatId] = useState(null);

  const mode = getMode(verificationResult);
  const badge = mode === "guide" ? "Guide mode" : "Explaining latest result";

  const [messages, setMessages] = useState(() => [
    { role: "bot", text: initialBotMessage(verificationResult) },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);

  // If verification context changes, ideally we prompt user or start fresh.
  // But if we are in a specific historic chat, we shouldn't just overwrite it unless user requests.
  // For now, let's keep the existing behavior: reset if no active chat.
  useEffect(() => {
    if (!chatId) {
      setMessages([{ role: "bot", text: initialBotMessage(verificationResult) }]);
    }
  }, [verificationResult, chatId]);

  // Fetch chat if ID set
  useEffect(() => {
    if (chatId) {
      setLoading(true);
      fetchChatDetails(chatId)
        .then(data => {
          if (data && data.messages) setMessages(data.messages);
        })
        .catch(err => {
          console.error(err);
          setChatId(null); // fallback
        })
        .finally(() => setLoading(false));
    }
  }, [chatId]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, loading]);

  const handleSend = async () => {
    const msg = input.trim();
    if (!msg || loading) return;
    setInput("");
    setLoading(true);

    // Optimistic UI
    const tempParams = { role: "user", text: msg, createdAt: new Date() };
    setMessages((prev) => [...prev, tempParams]);

    try {
      const { reply, chatId: newId } = await sendToApi({
        message: msg,
        verificationResult,
        chatId
      });

      if (newId && !chatId) {
        setChatId(newId);
      }

      setMessages((prev) => [...prev, { role: "bot", text: reply, createdAt: new Date() }]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "Error: Could not send message." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const startNewChat = () => {
    setChatId(null);
    setMessages([{ role: "bot", text: initialBotMessage(verificationResult) }]);
    setView("chat");
  };

  if (view === "history") {
    return (
      <HistoryView
        onSelect={(id) => { setChatId(id); setView("chat"); }}
        onNewChat={startNewChat}
        onClose={onClose}
        isMobile={isMobile}
      />
    );
  }

  return (
    <div className="flex h-full flex-col bg-transparent">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[color:var(--glass-border)] px-4 py-3">
        <div className="flex items-center gap-2 overflow-hidden">
          {chatId && (
            <button
              onClick={() => setChatId(null)} // simplistic "back" to new chat or history?
              className="p-1 hover:bg-white/10 rounded mr-1"
              title="Start New / Reset"
            >
              <Plus size={16} className="text-[color:var(--glass-text)]" />
            </button>
          )}

          <div className="min-w-0">
            <div className="text-sm font-semibold text-[color:var(--glass-text)] truncate">
              VerifyBot
            </div>
            <div className="mt-0.5 inline-flex items-center rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-400">
              {badge}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setView("history")}
            className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--field-border)] bg-[color:var(--field-bg)] px-2 py-1 text-xs font-medium text-[color:var(--glass-text)] hover:bg-white/10"
            type="button"
          >
            <History className="h-4 w-4" />
            <span className="hidden sm:inline">History</span>
          </button>

          {isMobile && (
            <button
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-lg border border-[color:var(--field-border)] bg-[color:var(--field-bg)] p-2 text-[color:var(--glass-text)] hover:bg-white/10"
              type="button"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((m, idx) => (
          <MessageBubble key={idx} role={m.role} text={m.text} />
        ))}
        {loading && (
          <div className="text-xs text-[color:var(--glass-muted)] animate-pulse">Thinking…</div>
        )}
      </div>

      {/* Input */}
      <div className="border-t border-[color:var(--glass-border)] p-3">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type your message..."
            className="min-h-[44px] max-h-28 flex-1 resize-none rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] px-3 py-2 text-sm text-[color:var(--glass-text)] shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-r from-[#E53935] to-rose-500 text-white shadow-sm hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            type="button"
          >
            <Send className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ChatWidget({ verificationResult, variant = "floating" }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  if (variant === "embedded") {
    return (
      <div className="h-full overflow-hidden rounded-3xl glass shadow-xl">
        <Panel verificationResult={verificationResult} isMobile={false} />
      </div>
    );
  }

  return (
    <>
      <div className="hidden md:fixed md:right-4 md:top-20 md:z-40 md:flex md:h-[calc(100vh-6rem)] md:w-[380px] md:flex-col">
        <div className="h-full overflow-hidden rounded-2xl glass shadow-xl">
          <Panel verificationResult={verificationResult} isMobile={false} />
        </div>
      </div>

      <div className="md:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#E53935] to-rose-500 px-4 py-3 text-sm font-semibold text-white shadow-xl hover:opacity-95"
          type="button"
        >
          <MessageSquare className="h-5 w-5" />
          Chat
        </button>

        <AnimatePresence>
          {mobileOpen && (
            <>
              <m.div
                key="overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-40 bg-black/40"
                onClick={() => setMobileOpen(false)}
              />

              <m.div
                key="sheet"
                initial={{ y: 600 }}
                animate={{ y: 0 }}
                exit={{ y: 600 }}
                transition={{ type: "spring", stiffness: 260, damping: 30 }}
                className="fixed bottom-0 left-0 right-0 z-50 h-[80vh] overflow-hidden rounded-t-3xl glass shadow-2xl"
              >
                <Panel
                  verificationResult={verificationResult}
                  isMobile={true}
                  onClose={() => setMobileOpen(false)}
                />
              </m.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
