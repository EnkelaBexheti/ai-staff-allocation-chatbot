import { query } from "@/lib/db";
import Link from "next/link";

export default async function DashboardPage() {
  const staffCount  = await query(`SELECT COUNT(*) FROM staff`);
  const openCount   = await query(`SELECT COUNT(*) FROM tasks WHERE status='open'`);
  const doneCount   = await query(`SELECT COUNT(*) FROM tasks WHERE status='assigned'`);
  const recentTasks = await query(
    `SELECT t.*, s.full_name as assigned_to_name FROM tasks t
     LEFT JOIN staff s ON s.id = t.assigned_to
     ORDER BY t.created_at DESC LIMIT 6`
  );

  const stats = [
    { label: "Total Staff",      value: staffCount.rows[0].count, icon: "👥", color: "#eef2ff", href: "/staff" },
    { label: "Open Tasks",       value: openCount.rows[0].count,  icon: "📋", color: "#fffbeb", href: "/tasks" },
    { label: "Assigned Tasks",   value: doneCount.rows[0].count,  icon: "✅", color: "#ecfdf5", href: "/tasks" },
  ];

  const urgencyBadge = (u: string) => {
    if (u === "urgent") return <span className="badge badge-red">{u}</span>;
    if (u === "low")    return <span className="badge badge-gray">{u}</span>;
    return <span className="badge badge-yellow">{u}</span>;
  };

  const statusBadge = (s: string) => {
    if (s === "assigned") return <span className="badge badge-green">{s}</span>;
    if (s === "closed")   return <span className="badge badge-gray">{s}</span>;
    return <span className="badge badge-blue">{s}</span>;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">AI-Enabled Administrative Staff Allocation</div>
        </div>
        <Link href="/tasks/new" className="btn btn-primary">+ New Task</Link>
      </div>

      <div className="stat-grid">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="stat-card">
            <div>
              <div className="stat-card-label">{s.label}</div>
              <div className="stat-card-value">{s.value}</div>
            </div>
            <div className="stat-card-icon" style={{ background: s.color }}>
              {s.icon}
            </div>
          </Link>
        ))}
      </div>

      <div className="surface">
        <div className="surface-header">
          <div className="surface-title">Recent Tasks</div>
          <Link href="/tasks" className="btn btn-ghost btn-sm">View all →</Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Sector</th>
                <th>Urgency</th>
                <th>Status</th>
                <th>Assigned To</th>
              </tr>
            </thead>
            <tbody>
              {recentTasks.rows.map((t) => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 500 }}>{t.title}</td>
                  <td><span className="badge badge-purple">{t.sector}</span></td>
                  <td>{urgencyBadge(t.urgency)}</td>
                  <td>{statusBadge(t.status)}</td>
                  <td style={{ color: "var(--text-2)" }}>{t.assigned_to_name || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
