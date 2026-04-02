import { query } from "@/lib/db";
import Link from "next/link";
import TaskActions from "./TaskActions";

export default async function TasksPage() {
  const result = await query(
    `SELECT t.*, s.full_name as assigned_to_name FROM tasks t
     LEFT JOIN staff s ON s.id = t.assigned_to
     ORDER BY t.created_at DESC`
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Tasks</div>
          <div className="page-subtitle">Manage and assign administrative tasks using AI</div>
        </div>
        <Link href="/tasks/new" className="btn btn-primary">+ New Task</Link>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {result.rows.map((task) => (
          <div key={task.id} className="task-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                  <span className="task-card-title">{task.title}</span>
                  {task.urgency === "urgent" && <span className="badge badge-red">urgent</span>}
                  {task.urgency === "low"    && <span className="badge badge-gray">low</span>}
                  {task.urgency === "normal" && <span className="badge badge-yellow">normal</span>}
                  {task.status === "open"     && <span className="badge badge-blue">open</span>}
                  {task.status === "assigned" && <span className="badge badge-green">assigned</span>}
                </div>
                <p className="task-card-desc">{task.description}</p>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <span className="badge badge-purple">{task.sector}</span>
                  {task.assigned_to_name && (
                    <span className="badge badge-green">👤 {task.assigned_to_name}</span>
                  )}
                  {task.required_skills?.map((sk: string) => (
                    <span key={sk} className="tag">{sk}</span>
                  ))}
                </div>
              </div>
              <TaskActions task={task} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
