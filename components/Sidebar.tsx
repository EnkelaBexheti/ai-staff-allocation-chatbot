"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

const links = [
  { href: "/",      label: "Dashboard", icon: "⬛" },
  { href: "/tasks", label: "Tasks",     icon: "📋" },
  { href: "/staff", label: "Staff",     icon: "👥" },
  { href: "/chat",  label: "AI Chat",   icon: "🤖" }, // ← add this
];


export default function Sidebar() {
  const path = usePathname();
  const { data: session, status } = useSession();

  // Hide sidebar completely on login page
  if (path === "/login") return null;

  // While loading auth status, render nothing (prevents flicker)
  if (status === "loading") return null;

  // If not logged in, no sidebar
  if (!session) return null;

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="sidebar-logo-icon">🎓</span>
        <div>
          <div className="sidebar-logo-title">StaffAI</div>
          <div className="sidebar-logo-sub">Admin Panel</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-nav-label">Menu</div>
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`sidebar-link ${path === l.href ? "active" : ""}`}
          >
            <span className="sidebar-link-icon">{l.icon}</span>
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-footer-dot" />
        <div style={{ flex: 1 }}>
          <div className="sidebar-footer-title">
            {session.user?.name || "Logged in"}
          </div>
          <div className="sidebar-footer-sub">
            {(session.user as any)?.role || "admin"}
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          style={{
            borderRadius: 999,
            border: "1px solid rgba(255,255,255,0.3)",
            background: "transparent",
            color: "white",
            fontSize: "0.7rem",
            padding: "4px 10px",
            cursor: "pointer",
          }}
        >
          Logout
        </button>
      </div>
    </aside>
  );
}
