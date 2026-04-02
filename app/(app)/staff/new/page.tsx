"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const SECTORS = [
  "HR",
  "Finance",
  "Academic Planning",
  "Scheduling",
  "Archive",
  "QA",
  "Student Advising",
  "Faculty Secretary",
];

const LANGUAGES = ["Albanian", "Macedonian", "English", "Serbian", "Turkish"];

export default function NewStaffPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    sector: "",
    experience_years: "",
    cv_text: "",
    skills: "",
    systems_known: "",
    languages: [] as string[],
    is_available: true,
  });

  function toggleLanguage(lang: string) {
    setForm((f) => ({
      ...f,
      languages: f.languages.includes(lang)
        ? f.languages.filter((l) => l !== lang)
        : [...f.languages, lang],
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: form.full_name,
          email: form.email,
          sector: form.sector,
          experience_years: parseInt(form.experience_years) || 0,
          cv_text: form.cv_text,
          skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
          systems_known: form.systems_known.split(",").map((s) => s.trim()).filter(Boolean),
          languages: form.languages,
          is_available: form.is_available,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to create staff member.");
        return;
      }

      router.push("/staff");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Add Staff Member</div>
          <div className="page-subtitle">
            Register a new administrative staff member — their CV will be embedded for AI matching
          </div>
        </div>
        <Link href="/staff" className="btn btn-ghost">← Back</Link>
      </div>

      <div style={{ maxWidth: 700 }}>
        <form onSubmit={handleSubmit}>

          {/* ── Personal Info ── */}
          <div className="surface" style={{ padding: 24, marginBottom: 18 }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#9ca3af", marginBottom: 18 }}>
              Personal Information
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Full Name</label>
                <input
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="e.g. Ana Berisha"
                  className="input"
                />
              </div>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Email</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="e.g. ana@university.edu"
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* ── Role Info ── */}
          <div className="surface" style={{ padding: 24, marginBottom: 18 }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#9ca3af", marginBottom: 18 }}>
              Role & Experience
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Sector</label>
                <select
                  required
                  value={form.sector}
                  onChange={(e) => setForm({ ...form, sector: e.target.value })}
                  className="select"
                >
                  <option value="">Select sector...</option>
                  {SECTORS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Years of Experience</label>
                <input
                  required
                  type="number"
                  min="0"
                  max="50"
                  value={form.experience_years}
                  onChange={(e) => setForm({ ...form, experience_years: e.target.value })}
                  placeholder="e.g. 5"
                  className="input"
                />
              </div>
            </div>

            {/* Availability toggle */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", background: "#fafbff", borderRadius: 8, border: "1.5px solid #e4e8f0" }}>
              <div
                onClick={() => setForm({ ...form, is_available: !form.is_available })}
                style={{
                  width: 42, height: 24,
                  borderRadius: 99,
                  background: form.is_available ? "#059669" : "#d1d5db",
                  position: "relative",
                  cursor: "pointer",
                  transition: "background 0.2s",
                  flexShrink: 0,
                }}
              >
                <div style={{
                  width: 18, height: 18,
                  borderRadius: "50%",
                  background: "white",
                  position: "absolute",
                  top: 3,
                  left: form.is_available ? 21 : 3,
                  transition: "left 0.2s",
                  boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
                }} />
              </div>
              <div>
                <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "#111827" }}>
                  {form.is_available ? "Available for assignment" : "Not available"}
                </div>
                <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
                  Only available staff are considered by the AI recommendation engine
                </div>
              </div>
            </div>
          </div>

          {/* ── Skills & Systems ── */}
          <div className="surface" style={{ padding: 24, marginBottom: 18 }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#9ca3af", marginBottom: 18 }}>
              Skills & Systems
            </div>

            <div className="input-group">
              <label className="input-label">
                Skills <span style={{ color: "#9ca3af", fontWeight: 400 }}>(comma separated)</span>
              </label>
              <input
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
                placeholder="e.g. Employment Law, HRIS, Onboarding, Staff Contracts"
                className="input"
              />
            </div>

            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">
                Systems Known <span style={{ color: "#9ca3af", fontWeight: 400 }}>(comma separated)</span>
              </label>
              <input
                value={form.systems_known}
                onChange={(e) => setForm({ ...form, systems_known: e.target.value })}
                placeholder="e.g. HRIS, Oracle HR, E-Student, SAP"
                className="input"
              />
            </div>
          </div>

          {/* ── Languages ── */}
          <div className="surface" style={{ padding: 24, marginBottom: 18 }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#9ca3af", marginBottom: 14 }}>
              Languages
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {LANGUAGES.map((lang) => {
                const selected = form.languages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLanguage(lang)}
                    style={{
                      padding: "8px 16px",
                      borderRadius: 99,
                      border: selected ? "2px solid #4f46e5" : "2px solid #e4e8f0",
                      background: selected ? "#eef2ff" : "white",
                      color: selected ? "#4f46e5" : "#6b7280",
                      fontSize: "0.875rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      transition: "all 0.18s",
                    }}
                  >
                    {selected ? "✓ " : ""}{lang}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── CV Text ── */}
          <div className="surface" style={{ padding: 24, marginBottom: 24 }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#9ca3af", marginBottom: 4 }}>
              CV / Profile Summary
            </div>
            <div style={{ fontSize: "0.8125rem", color: "#9ca3af", marginBottom: 14 }}>
              This text is used by the AI to generate embeddings for matching. Be as descriptive as possible about experience, knowledge areas, and responsibilities.
            </div>
            <textarea
              required
              value={form.cv_text}
              onChange={(e) => setForm({ ...form, cv_text: e.target.value })}
              placeholder="e.g. 8 years of experience in HR administration. Expert in labor law, staff contracts, and university HR procedures. Familiar with HRIS and Oracle HR systems. Has handled onboarding for 200+ employees..."
              className="textarea"
              style={{ minHeight: 130 }}
            />
          </div>

          {/* Error */}
          {error && (
            <div style={{ padding: "12px 16px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, color: "#dc2626", fontSize: "0.875rem", marginBottom: 18 }}>
              ⚠ {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={saving}
            className="btn btn-primary"
            style={{ width: "100%", justifyContent: "center", padding: "12px" }}
          >
            {saving
              ? <><span className="spinner" /> Saving & generating AI embedding...</>
              : "➕ Add Staff Member"}
          </button>

        </form>
      </div>
    </div>
  );
}
