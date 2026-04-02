import { query } from "@/lib/db";
import Link from "next/link";

export default async function StaffPage() {
  const result = await query(
    `SELECT id, full_name, email, sector, skills, systems_known, languages, experience_years, is_available
     FROM staff ORDER BY sector, full_name`
  );

  function initials(name: string) {
    return name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  }

  return (
    <div>
    <div className="page-header">
    <div>
        <div className="page-title">Administrative Staff</div>
        <div className="page-subtitle">{result.rows.length} staff members registered</div>
    </div>
    <Link href="/staff/new" className="btn btn-primary">+ Add Staff</Link>
    </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
        {result.rows.map((s) => (
          <div key={s.id} className="staff-card">
            <div style={{ display: "flex", gap: 14, alignItems: "flex-start", marginBottom: 14 }}>
              <div className="staff-avatar">{initials(s.full_name)}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: "0.9375rem", marginBottom: 2 }}>{s.full_name}</div>
                <div style={{ color: "var(--primary)", fontSize: "0.8125rem", fontWeight: 500 }}>{s.sector}</div>
                <div style={{ color: "var(--text-3)", fontSize: "0.75rem" }}>{s.email}</div>
              </div>
              <span className={`badge ${s.is_available ? "badge-green" : "badge-red"}`}>
                {s.is_available ? "Available" : "Unavailable"}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "0.8125rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--text-2)" }}>Experience</span>
                <span style={{ fontWeight: 500 }}>{s.experience_years} years</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--text-2)" }}>Languages</span>
                <span style={{ fontWeight: 500 }}>{s.languages?.join(", ")}</span>
              </div>
            </div>

            {s.skills?.length > 0 && (
              <div style={{ marginTop: 12 }}>
                {s.skills.map((sk: string) => (
                  <span key={sk} className="tag">{sk}</span>
                ))}
              </div>
            )}

            {s.systems_known?.length > 0 && (
              <div style={{ marginTop: 8 }}>
                {s.systems_known.map((sys: string) => (
                  <span key={sys} className="tag tag-gray">🖥 {sys}</span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
