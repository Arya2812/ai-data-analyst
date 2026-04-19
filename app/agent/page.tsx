"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, RefreshCw, BarChart2, Trash2 } from "lucide-react";

interface Message { role: "user" | "assistant"; content: string }

const SUGGESTED = [
  "Give me a summary of all the data",
  "Which entries have the highest values?",
  "Find any patterns or trends in the data",
  "Group and compare the data by category",
  "Highlight anything that needs attention",
  "What insights can you draw from this data?",
];

// ── Inline markdown renderer ─────────────────────────────────────────────────

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**"))
      return <strong key={i} className="font-semibold" style={{ color: "#1e293b" }}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("`") && p.endsWith("`"))
      return <code key={i} className="px-1.5 py-0.5 rounded text-[11px] font-mono" style={{ background: "#f1f5f9", color: "#0f172a" }}>{p.slice(1, -1)}</code>;
    return p;
  });
}

function MarkdownBlock({ content }: { content: string }) {
  const lines = content.split("\n");
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith("## ")) {
      nodes.push(
        <div key={i} className="flex items-center gap-2 mt-4 mb-2 first:mt-0">
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: "#64748b" }}>{renderInline(line.slice(3))}</span>
          <div className="flex-1 h-px" style={{ background: "#e2e8f0" }} />
        </div>
      );
      i++; continue;
    }

    if (line.startsWith("### ")) {
      nodes.push(
        <p key={i} className="text-xs font-semibold uppercase tracking-wide mt-3 mb-1" style={{ color: "#94a3b8" }}>{renderInline(line.slice(4))}</p>
      );
      i++; continue;
    }

    if (line.startsWith("|") && /^\|[\s\-|]+\|/.test(lines[i + 1] ?? "")) {
      const headers = line.split("|").filter(Boolean).map(h => h.trim());
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        rows.push(lines[i].split("|").filter(Boolean).map(c => c.trim()));
        i++;
      }
      nodes.push(
        <div key={`table-${i}`} className="my-3 rounded-xl overflow-hidden border" style={{ borderColor: "#e2e8f0" }}>
          <table className="w-full text-xs">
            <thead>
              <tr style={{ background: "#f8fafc" }}>
                {headers.map((h, hi) => (
                  <th key={hi} className="px-3 py-2 text-left font-semibold uppercase tracking-wide border-b" style={{ color: "#64748b", borderColor: "#e2e8f0" }}>
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} style={{ background: ri % 2 === 0 ? "#ffffff" : "#f8fafc" }}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-3 py-2 border-b" style={{ color: "#334155", borderColor: "#f1f5f9" }}>
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (/^[-*] /.test(line)) {
      const bullets: string[] = [];
      while (i < lines.length && /^[-*] /.test(lines[i])) {
        bullets.push(lines[i].slice(2));
        i++;
      }
      nodes.push(
        <ul key={`ul-${i}`} className="my-2 space-y-1.5 pl-1">
          {bullets.map((b, bi) => (
            <li key={bi} className="flex items-start gap-2 text-[13px] leading-snug" style={{ color: "#334155" }}>
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1.5" style={{ background: "#6366f1" }} />
              <span>{renderInline(b)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\. /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\. /, ""));
        i++;
      }
      nodes.push(
        <ol key={`ol-${i}`} className="my-2 space-y-1.5 pl-1">
          {items.map((item, ii) => (
            <li key={ii} className="flex items-start gap-2 text-[13px] leading-snug" style={{ color: "#334155" }}>
              <span className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5" style={{ background: "#ede9fe", color: "#6366f1" }}>
                {ii + 1}
              </span>
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    if (line.startsWith("---")) {
      nodes.push(<div key={i} className="my-3 h-px" style={{ background: "#e2e8f0" }} />);
      i++; continue;
    }

    if (line.trim() === "") { i++; continue; }

    nodes.push(
      <p key={i} className="text-[13px] leading-relaxed my-1" style={{ color: "#334155" }}>{renderInline(line)}</p>
    );
    i++;
  }

  return <div className="space-y-0.5">{nodes}</div>;
}

// ── Message Bubble ───────────────────────────────────────────────────────────

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === "user";
  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : "items-start"}`}>
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
        style={{
          background: isUser
            ? "linear-gradient(135deg,#6366f1,#818cf8)"
            : "#ffffff",
          boxShadow: isUser
            ? "0 2px 8px rgba(99,102,241,0.35)"
            : "0 1px 4px rgba(0,0,0,0.08)",
          border: isUser ? "none" : "1px solid #e2e8f0",
        }}
      >
        {isUser
          ? <User size={14} className="text-white" />
          : <Bot size={14} style={{ color: "#6366f1" }} />
        }
      </div>

      <div
        className={`max-w-[82%] rounded-2xl px-4 py-3 ${isUser ? "rounded-tr-sm" : "rounded-tl-sm"}`}
        style={{
          background: isUser
            ? "linear-gradient(135deg,#6366f1,#818cf8)"
            : "#ffffff",
          boxShadow: isUser
            ? "0 2px 12px rgba(99,102,241,0.25)"
            : "0 2px 12px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        {isUser
          ? <p className="text-sm text-white leading-relaxed">{msg.content}</p>
          : <MarkdownBlock content={msg.content} />
        }
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

const INITIAL_MESSAGE: Message = {
  role: "assistant",
  content: "## Hello! I'm your AI Data Analyst\n\nI'm connected to your Google Sheet and ready to help. Here's what I can do:\n\n- **Summarise** your data at a glance\n- **Compare** rows, groups, and categories\n- **Find trends** and patterns automatically\n- **Highlight** outliers or items needing attention\n- **Answer questions** in plain English\n\nTry one of the suggestions below, or ask me anything.",
};

export default function AgentPage() {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input,   setInput]   = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    const userMsg: Message = { role: "user", content };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const res  = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const json = await res.json();
      setMessages(m => [...m, {
        role: "assistant",
        content: json.success ? json.response : `**Error:** ${json.error}`,
      }]);
    } catch (e) {
      setMessages(m => [...m, { role: "assistant", content: `**Network error:** ${e}` }]);
    }
    setLoading(false);
  };

  const clearChat = () => setMessages([INITIAL_MESSAGE]);

  return (
    <div className="flex flex-col h-screen" style={{ background: "#f8fafc" }}>

      {/* Top bar */}
      <header
        className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0"
        style={{ background: "#ffffff", borderColor: "#e2e8f0" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: "linear-gradient(135deg,#6366f1,#818cf8)", boxShadow: "0 2px 8px rgba(99,102,241,0.3)" }}
          >
            <BarChart2 size={17} className="text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold" style={{ color: "#0f172a" }}>AI Data Analyst</h1>
            <p className="text-[11px]" style={{ color: "#94a3b8" }}>Connected to Google Sheets · Powered by Claude AI</p>
          </div>
        </div>

        {messages.length > 1 && (
          <button
            onClick={clearChat}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors"
            style={{ color: "#94a3b8", border: "1px solid #e2e8f0" }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = "#ef4444"; (e.currentTarget as HTMLButtonElement).style.borderColor = "#fca5a5"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = "#94a3b8"; (e.currentTarget as HTMLButtonElement).style.borderColor = "#e2e8f0"; }}
          >
            <Trash2 size={12} />
            Clear chat
          </button>
        )}
      </header>

      {/* Main content */}
      <div className="flex-1 overflow-y-auto px-4 py-6 max-w-3xl mx-auto w-full">

        {/* Suggested prompts — shown only when chat is fresh */}
        {messages.length <= 1 && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-6">
            {SUGGESTED.map(s => (
              <button
                key={s}
                onClick={() => send(s)}
                className="rounded-xl p-3 text-left text-xs transition-all border"
                style={{ background: "#ffffff", borderColor: "#e2e8f0", color: "#64748b" }}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLButtonElement;
                  el.style.borderColor = "#a5b4fc";
                  el.style.color = "#6366f1";
                  el.style.background = "#faf5ff";
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLButtonElement;
                  el.style.borderColor = "#e2e8f0";
                  el.style.color = "#64748b";
                  el.style.background = "#ffffff";
                }}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Messages */}
        <div className="space-y-4">
          {messages.map((m, i) => <MessageBubble key={i} msg={m} />)}

          {loading && (
            <div className="flex gap-3 items-start">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: "#ffffff", border: "1px solid #e2e8f0", boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }}
              >
                <Bot size={14} style={{ color: "#6366f1" }} />
              </div>
              <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3" style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
                <div className="flex gap-1.5 items-center h-5">
                  {[0, 150, 300].map(delay => (
                    <span key={delay} className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ background: "#818cf8", animationDelay: `${delay}ms` }} />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input bar */}
      <div
        className="px-4 py-4 border-t flex-shrink-0"
        style={{ background: "#ffffff", borderColor: "#e2e8f0" }}
      >
        <div className="max-w-3xl mx-auto flex gap-2">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder="Ask anything about your data…"
            disabled={loading}
            className="flex-1 px-4 py-2.5 text-sm rounded-xl outline-none border transition-all"
            style={{
              background: "#f8fafc",
              borderColor: "#e2e8f0",
              color: "#0f172a",
            }}
            onFocus={e => { (e.target as HTMLInputElement).style.borderColor = "#a5b4fc"; (e.target as HTMLInputElement).style.boxShadow = "0 0 0 3px rgba(165,180,252,0.2)"; }}
            onBlur={e => { (e.target as HTMLInputElement).style.borderColor = "#e2e8f0"; (e.target as HTMLInputElement).style.boxShadow = "none"; }}
          />
          <button
            onClick={() => send()}
            disabled={loading || !input.trim()}
            className="w-10 h-10 rounded-xl flex items-center justify-center transition-all disabled:opacity-40"
            style={{
              background: "linear-gradient(135deg,#6366f1,#818cf8)",
              boxShadow: "0 2px 8px rgba(99,102,241,0.35)",
            }}
          >
            {loading
              ? <RefreshCw size={15} className="animate-spin text-white" />
              : <Send size={15} className="text-white" />
            }
          </button>
        </div>
      </div>
    </div>
  );
}
