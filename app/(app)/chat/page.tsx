"use client";

import { useState, useRef, useEffect, useCallback } from "react";

type Message = { role: "user" | "assistant"; content: string };

type Rec = {
  staff_name: string;
  proficiency: number;
  reason: string;
  sector: string;
  task_title: string;
};

type Session = { id: number; title: string; updated_at: string };

const SUGGESTIONS = [
  "Who should handle HR tasks right now?",
  "Best person for accreditation tasks?",
  "Recommend someone for Finance sector",
  "Who can cover Archive management?",
];

export default function ChatPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [recommendations, setRecs] = useState<Rec[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const loadSessions = useCallback(async () => {
    const res = await fetch("/api/chat/sessions");
    setSessions(await res.json());
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function newChat() {
    const res = await fetch("/api/chat/sessions", { method: "POST" });
    const session = await res.json();
    setSessionId(session.id);
    setMessages([
      {
        role: "assistant",
        content:
          "👋 Hello! I'm your AI Staff Allocation Assistant. Ask me about staff recommendations, task assignments, or who's best suited for a specific task.",
      },
    ]);
    setRecs([]);
    loadSessions();
  }

  async function loadSession(id: number) {
    setSessionId(id);
    setRecs([]);

    const res = await fetch(`/api/chat/sessions/${id}`);
    const msgs = await res.json();

    if (msgs.length === 0) {
      setMessages([
        {
          role: "assistant",
          content:
            "👋 Hello! I'm your AI Staff Allocation Assistant. Ask me about staff recommendations.",
        },
      ]);
      return;
    }

    setMessages(msgs.map((m: any) => ({ role: m.role, content: m.content })));

    // restore last recommendations from history
    const lastAssistantWithRec = [...msgs]
      .reverse()
      .find(
        (m: any) =>
          m.role === "assistant" && m.content.includes("```recommendations")
      );

    if (lastAssistantWithRec) {
      const recMatch = lastAssistantWithRec.content.match(
        /```recommendations\s*([\s\S]*?)\s*```/
      );
      if (recMatch) {
        try {
          const parsed = JSON.parse(recMatch);[1]
          setRecs(parsed);
        } catch {
          // ignore parse errors
        }
      }
    }
  }

  async function deleteSession(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    await fetch(`/api/chat/sessions/${id}`, { method: "DELETE" });
    if (sessionId === id) {
      setSessionId(null);
      setMessages([]);
      setRecs([]);
    }
    loadSessions();
  }

  async function sendMessage(text?: string) {
    const content = (text || input).trim();
    if (!content || loading) return;

    let sid = sessionId;
    if (!sid) {
      const res = await fetch("/api/chat/sessions", { method: "POST" });
      const session = await res.json();
      sid = session.id;
      setSessionId(sid);
      loadSessions();
    }

    const newMessages: Message[] = [...messages, { role: "user", content }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages,
          session_id: sid,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      if (Array.isArray(data.recommendations)) {
        setRecs(data.recommendations);
      } else {
        setRecs([]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "⚠️ Something went wrong. Please try again." },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
      loadSessions();
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function renderContent(content: string) {
    const clean = content
      .replace(/```recommendations[\s\S]*?```/g, "")
      .replace(/```assign[\s\S]*?```/g, "")
      .trim();

    return clean.split("\n").map((line, i) => {
      const parts = line.split(/\*\*(.*?)\*\*/g);
      return (
        <p key={i} style={{ margin: "2px 0", lineHeight: 1.65 }}>
          {parts.map((p, j) =>
            j % 2 === 1 ? (
              <strong key={j}>{p}</strong>
            ) : (
              p
            )
          )}
        </p>
      );
    });
  }

  const proficiencyColor = (p: number) =>
    p >= 85 ? "#059669" : p >= 70 ? "#d97706" : "#dc2626";

  return (
    <div style={{ display: "flex", height: "calc(100vh - 64px)", gap: 0 }}>
      {/* history sidebar */}
      <div
        style={{
          width: 230,
          background: "#1e1b4b",
          borderRadius: "14px 0 0 14px",
          display: "flex",
          flexDirection: "column",
          padding: "16px 10px",
          flexShrink: 0,
          overflow: "hidden",
        }}
      >
        <button
          onClick={newChat}
          style={{
            width: "100%",
            padding: "9px 12px",
            borderRadius: 8,
            border: "1px solid rgba(255,255,255,0.2)",
            background: "rgba(255,255,255,0.08)",
            color: "white",
            fontSize: "0.825rem",
            fontWeight: 600,
            cursor: "pointer",
            marginBottom: 14,
            fontFamily: "inherit",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          ✏️ New Chat
        </button>

        <div
          style={{
            fontSize: "0.65rem",
            fontWeight: 700,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.3)",
            marginBottom: 8,
            padding: "0 4px",
          }}
        >
          History
        </div>

        <div
          style={{
            flex: 1,
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 3,
          }}
        >
          {sessions.length === 0 && (
            <div
              style={{
                fontSize: "0.75rem",
                color: "rgba(255,255,255,0.25)",
                padding: "8px 4px",
              }}
            >
              No chats yet
            </div>
          )}
          {sessions.map((s) => (
            <div
              key={s.id}
              onClick={() => loadSession(s.id)}
              style={{
                padding: "8px 10px",
                borderRadius: 7,
                cursor: "pointer",
                background:
                  sessionId === s.id
                    ? "rgba(79,70,229,0.4)"
                    : "transparent",
                border:
                  sessionId === s.id
                    ? "1px solid rgba(99,102,241,0.5)"
                    : "1px solid transparent",
                display: "flex",
                alignItems: "center",
                gap: 6,
                transition: "background 0.15s",
              }}
            >
              <span style={{ fontSize: "0.75rem" }}>💬</span>
              <span
                style={{
                  fontSize: "0.75rem",
                  color: "rgba(255,255,255,0.7)",
                  flex: 1,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {s.title}
              </span>
              <button
                onClick={(e) => deleteSession(s.id, e)}
                style={{
                  background: "none",
                  border: "none",
                  color: "rgba(255,255,255,0.25)",
                  cursor: "pointer",
                  fontSize: "0.75rem",
                  padding: 0,
                  lineHeight: 1,
                }}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* main chat */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
          background: "white",
          borderTop: "1px solid #e4e8f0",
          borderBottom: "1px solid #e4e8f0",
        }}
      >
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "24px 20px",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          {messages.map((msg, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                justifyContent:
                  msg.role === "user" ? "flex-end" : "flex-start",
                alignItems: "flex-end",
                gap: 8,
              }}
            >
              {msg.role === "assistant" && (
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    background:
                      "linear-gradient(135deg, #4f46e5, #6366f1)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.85rem",
                    flexShrink: 0,
                    alignSelf: "flex-start",
                    marginTop: 2,
                  }}
                >
                  🤖
                </div>
              )}
              <div
                style={{
                  maxWidth: "72%",
                  padding: "11px 15px",
                  borderRadius:
                    msg.role === "user"
                      ? "16px 16px 4px 16px"
                      : "16px 16px 16px 4px",
                  background:
                    msg.role === "user"
                      ? "linear-gradient(135deg, #4f46e5, #6366f1)"
                      : "#f3f4f8",
                  color: msg.role === "user" ? "white" : "#111827",
                  fontSize: "0.875rem",
                  border:
                    msg.role === "assistant"
                      ? "1px solid #e4e8f0"
                      : "none",
                  boxShadow:
                    msg.role === "user"
                      ? "0 4px 12px rgba(79,70,229,0.25)"
                      : "none",
                }}
              >
                {renderContent(msg.content)}
              </div>
              {msg.role === "user" && (
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    background: "#e0e7ff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.8rem",
                    flexShrink: 0,
                  }}
                >
                  👤
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 8,
              }}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  background:
                    "linear-gradient(135deg, #4f46e5, #6366f1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.85rem",
                }}
              >
                🤖
              </div>
              <div
                style={{
                  padding: "12px 16px",
                  background: "#f3f4f8",
                  borderRadius: "16px 16px 16px 4px",
                  border: "1px solid #e4e8f0",
                  display: "flex",
                  gap: 4,
                }}
              >
              {[0, 1, 2].map((d) => (
                <div
                    key={d}
                    style={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    background: "#4f46e5",
                    animation: `bounce 1s ${d * 0.2}s infinite`,
                    }}
                />
                ))}

              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* input */}
        <div
          style={{
            borderTop: "1px solid #e4e8f0",
            padding: "14px 18px",
            display: "flex",
            gap: 10,
            alignItems: "flex-end",
            background: "white",
          }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask about staff, tasks, or type 'approve [name]'... (Enter to send)"
            rows={1}
            style={{
              flex: 1,
              padding: "10px 14px",
              borderRadius: 10,
              border: "1.5px solid #e4e8f0",
              fontSize: "0.875rem",
              fontFamily: "inherit",
              resize: "none",
              outline: "none",
              background: "#fafbff",
              color: "#111827",
              lineHeight: 1.5,
              maxHeight: 100,
              transition: "border-color 0.2s",
            }}
            onFocus={(e) => (e.target.style.borderColor = "#4f46e5")}
            onBlur={(e) => (e.target.style.borderColor = "#e4e8f0")}
          />
          <button
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              border: "none",
              background:
                loading || !input.trim()
                  ? "#e5e7eb"
                  : "linear-gradient(135deg, #4f46e5, #6366f1)",
              color:
                loading || !input.trim() ? "#9ca3af" : "white",
              fontSize: "1rem",
              cursor:
                loading || !input.trim() ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow:
                loading || !input.trim()
                  ? "none"
                  : "0 4px 12px rgba(79,70,229,0.35)",
              transition: "all 0.18s",
              flexShrink: 0,
            }}
          >
            ➤
          </button>
        </div>
      </div>

      {/* right panel: top matches */}
      <div
        style={{
          width: 270,
          background: "#f8f9fd",
          borderRadius: "0 14px 14px 0",
          border: "1px solid #e4e8f0",
          borderLeft: "none",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            padding: "16px 16px 12px",
            borderBottom: "1px solid #e4e8f0",
            background: "white",
          }}
        >
          <div
            style={{
              fontSize: "0.8125rem",
              fontWeight: 700,
              color: "#111827",
            }}
          >
            🎯 Top Matches
          </div>
          <div
            style={{
              fontSize: "0.7rem",
              color: "#9ca3af",
              marginTop: 2,
            }}
          >
            {recommendations.length > 0
              ? `${recommendations.length} candidates found`
              : "Waiting for query..."}
          </div>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: 12,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          {recommendations.length === 0 && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                height: "100%",
                gap: 8,
                padding: 16,
              }}
            >
              <div style={{ fontSize: "1.8rem", opacity: 0.25 }}>🔍</div>
              <div
                style={{
                  fontSize: "0.75rem",
                  color: "#9ca3af",
                  textAlign: "center",
                }}
              >
                Ask about a task or role to see recommended staff here
              </div>
            </div>
          )}

          {recommendations.map((rec, i) => (
            <div
              key={`${rec.staff_name}-${i}`}
              style={{
                background: "white",
                borderRadius: 10,
                border: "1px solid #e4e8f0",
                padding: "12px 14px",
                boxShadow:
                  i === 0
                    ? "0 2px 10px rgba(79,70,229,0.1)"
                    : "0 1px 4px rgba(0,0,0,0.04)",
                borderTop:
                  i === 0 ? "3px solid #4f46e5" : "1px solid #e4e8f0",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 6,
                    background:
                      i === 0
                        ? "#4f46e5"
                        : i === 1
                        ? "#7c3aed"
                        : "#e5e7eb",
                    color: i < 2 ? "white" : "#6b7280",
                    fontSize: "0.65rem",
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  #{i + 1}
                </div>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: "0.825rem",
                    color: "#111827",
                    lineHeight: 1.2,
                  }}
                >
                  {rec.staff_name}
                </div>
              </div>

              <span
                style={{
                  fontSize: "0.65rem",
                  padding: "2px 8px",
                  borderRadius: 99,
                  background: "#eef2ff",
                  color: "#4f46e5",
                  fontWeight: 600,
                  display: "inline-block",
                  marginBottom: 8,
                }}
              >
                {rec.sector}
              </span>

              <div style={{ marginBottom: 8 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 4,
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.65rem",
                      color: "#6b7280",
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}
                  >
                    Match
                  </span>
                  <span
                    style={{
                      fontSize: "0.825rem",
                      fontWeight: 800,
                      color: proficiencyColor(rec.proficiency),
                    }}
                  >
                    {rec.proficiency}%
                  </span>
                </div>
                <div
                  style={{
                    height: 5,
                    background: "#f3f4f6",
                    borderRadius: 99,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${rec.proficiency}%`,
                      background: `linear-gradient(90deg, ${proficiencyColor(
                        rec.proficiency
                      )}, ${proficiencyColor(rec.proficiency)}aa)`,
                      borderRadius: 99,
                      transition: "width 0.6s ease",
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  fontSize: "0.75rem",
                  color: "#6b7280",
                  lineHeight: 1.5,
                  marginBottom: 10,
                }}
              >
                {rec.reason}
              </div>

              {rec.task_title && (
                <div
                  style={{
                    fontSize: "0.65rem",
                    color: "#9ca3af",
                    marginBottom: 10,
                  }}
                >
                  📋 {rec.task_title}
                </div>
              )}

              <button
                onClick={() => sendMessage(`approve ${rec.staff_name}`)}
                style={{
                  width: "100%",
                  padding: "7px 0",
                  borderRadius: 7,
                  border: "1.5px solid #4f46e5",
                  background: i === 0 ? "#4f46e5" : "white",
                  color: i === 0 ? "white" : "#4f46e5",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  transition: "all 0.15s",
                }}
              >
                {i === 0 ? "✓ Approve & Assign" : "Assign this person"}
              </button>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); opacity: 0.4; }
          50% { transform: translateY(-5px); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
