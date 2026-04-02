"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("admin@university.edu");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function getCallbackUrl(): string {
    if (typeof window === "undefined") return "/";
    const params = new URLSearchParams(window.location.search);
    return params.get("callbackUrl") || "/";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const callbackUrl = getCallbackUrl();

    const res = await signIn("credentials", {
      redirect: false,
      email,
      password,
      callbackUrl,
    });

    if (res?.error) {
      setError("Invalid email or password.");
      setLoading(false);
      return;
    }

    router.push(callbackUrl || "/");
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
        background:
          "radial-gradient(circle at top left, #e0e7ff 0, transparent 55%), radial-gradient(circle at bottom right, #bfdbfe 0, transparent 55%), #f3f4f6",
      }}
    >
      <div
        className="surface"
        style={{
          width: "100%",
          maxWidth: 420,
          padding: 28,
          borderRadius: 18,
          boxShadow: "0 18px 60px rgba(15,23,42,0.30)",
          border: "1px solid rgba(148,163,184,0.35)",
          background:
            "linear-gradient(145deg, rgba(255,255,255,0.98), rgba(248,250,252,0.98))",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 22 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 44,
              height: 44,
              borderRadius: 16,
              background: "linear-gradient(135deg, #4f46e5, #6366f1)",
              color: "white",
              boxShadow: "0 10px 30px rgba(79,70,229,0.55)",
              marginBottom: 10,
              fontSize: "1.4rem",
            }}
          >
            🎓
          </div>
          <div
            style={{
              fontSize: "1.35rem",
              fontWeight: 700,
              letterSpacing: "-0.03em",
            }}
          >
            StaffAI Admin
          </div>
          <div
            style={{
              fontSize: "0.85rem",
              color: "#6b7280",
              marginTop: 4,
            }}
          >
            Sign in to manage administrative staff allocation
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">Email</label>
            <input
              className="input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@university.edu"
            />
          </div>

          <div className="input-group">
            <label className="input-label">Password</label>
            <input
              className="input"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div
              style={{
                marginBottom: 12,
                fontSize: "0.8rem",
                color: "#dc2626",
                background: "#fef2f2",
                borderRadius: 8,
                padding: "8px 10px",
                border: "1px solid #fecaca",
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{
              width: "100%",
              justifyContent: "center",
              marginTop: 4,
              padding: "10px 0",
            }}
          >
            {loading ? (
              <>
                <span className="spinner" /> Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </button>

          <div
            style={{
              fontSize: "0.72rem",
              color: "#9ca3af",
              marginTop: 10,
              textAlign: "center",
            }}
          >
            Demo credentials:&nbsp;
            <strong>admin@university.edu</strong> /{" "}
            <strong>admin123</strong>
          </div>
        </form>
      </div>
    </div>
  );
}
