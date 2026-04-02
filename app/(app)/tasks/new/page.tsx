"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const SECTORS = ["HR", "Finance", "Academic Planning", "Scheduling", "Archive", "QA", "Student Advising", "Faculty Secretary"];

export default function NewTaskPage() {
  const router = useRouter();
  const [form, setForm] = useState({ title: "", description: "", sector: "", required_skills: "", urgency: "normal" });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        required_skills: form.required_skills.split(",").map((s) => s.trim()).filter(Boolean),
      }),
    });
    router.push("/tasks");
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Create New Task</div>
          <div className="page-subtitle">Define a task to be allocated via AI recommendation</div>
        </div>
        <Link href="/tasks" className="btn btn-ghost">← Back</Link>
      </div>

      <div className="surface" style={{ maxWidth: 640, padding: 28 }}>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">Title</label>
            <input required value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Process new staff contracts"
              className="input" />
          </div>
          <div className="input-group">
            <label className="input-label">Description</label>
            <textarea required value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe what needs to be done..."
              className="textarea" />
          </div>
          <div className="input-group">
            <label className="input-label">Sector</label>
            <select required value={form.sector}
              onChange={(e) => setForm({ ...form, sector: e.target.value })}
              className="select">
              <option value="">Select sector...</option>
              {SECTORS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="input-group">
            <label className="input-label">
              Required Skills <span style={{ color: "var(--text-3)", fontWeight: 400 }}>(comma separated)</span>
            </label>
            <input value={form.required_skills}
              onChange={(e) => setForm({ ...form, required_skills: e.target.value })}
              placeholder="e.g. Employment Law, HRIS, Budgeting"
              className="input" />
          </div>
          <div className="input-group">
            <label className="input-label">Urgency</label>
            <select value={form.urgency}
              onChange={(e) => setForm({ ...form, urgency: e.target.value })}
              className="select">
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <button type="submit" disabled={saving} className="btn btn-primary" style={{ width: "100%", justifyContent: "center" }}>
            {saving ? <><span className="spinner" /> Creating...</> : "Create Task"}
          </button>
        </form>
      </div>
    </div>
  );
}
