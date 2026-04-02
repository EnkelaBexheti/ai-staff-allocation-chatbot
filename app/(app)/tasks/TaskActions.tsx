"use client";
import { useState } from "react";

type Rec = {
  id: number;
  recommended_name: string;
  recommended_staff_id: number;
  reasoning: string;
  legal_basis: string;
  legal_sources: string[];
  confidence: number;
};

export default function TaskActions({ task }: { task: { id: number; status: string } }) {
  const [loading, setLoading]   = useState(false);
  const [rec, setRec]           = useState<Rec | null>(null);
  const [approved, setApproved] = useState(false);
  const [error, setError]       = useState("");


  if (task.status === "assigned") {
    return (
      <div style={{ marginTop: 14 }}>
        <span className="badge badge-green">✅ Assigned</span>
      </div>
    );
  }

  async function getRecommendation() {
    setLoading(true);
    setError("");
    setRec(null);
    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task_id: task.id }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); return; }
      setRec(data);
    } catch {
      setError("Failed to get recommendation.");
    } finally {
      setLoading(false);
    }
  }

  async function approve() {
    await fetch("/api/recommend/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        task_id: task.id,
        staff_id: rec!.recommended_staff_id,
        recommendation_id: rec!.id,
      }),
    });
    setApproved(true);
  }

  return (
    <div style={{ marginTop: 14, borderTop: "1px solid #f0f2f8", paddingTop: 14 }}>

      {/* Button row */}
      {!rec && !approved && (
        <button
          onClick={getRecommendation}
          disabled={loading}
          className="btn btn-primary btn-sm"
        >
          {loading ? (
            <><span className="spinner" /> Analyzing with AI...</>
          ) : (
            <> 🤖 Get AI Recommendation</>
          )}
        </button>
      )}

      {error && (
        <p style={{ color: "#dc2626", fontSize: "0.75rem", marginTop: 6 }}>{error}</p>
      )}

      {/* Recommendation result — full width below the task info */}
      {rec && !approved && (
        <div className="rec-box">

          {/* Header row */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: "#7c3aed", marginBottom: 4 }}>
                AI Recommendation
              </div>
              <div className="rec-box-name">
                👤 {rec.recommended_name}
              </div>
            </div>
            <div className="rec-confidence">
              ✦ {Math.round((rec.confidence || 0) * 100)}% match
            </div>
          </div>

          {/* Info grid */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "10px 20px",
            marginBottom: 14,
          }}>
            <div>
              <div style={{ fontSize: "0.6875rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#9ca3af", marginBottom: 3 }}>
                Why this person
              </div>
              <div style={{ fontSize: "0.8125rem", color: "#374151", lineHeight: 1.5 }}>
                {rec.reasoning}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "0.6875rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#9ca3af", marginBottom: 3 }}>
                Legal basis
              </div>
              <div style={{ fontSize: "0.8125rem", color: "#374151", lineHeight: 1.5 }}>
                {rec.legal_basis}
              </div>
            </div>
          </div>

          {/* Sources */}
          {rec.legal_sources?.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: "0.6875rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#9ca3af", marginBottom: 6 }}>
                Sources used
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {rec.legal_sources.map((src) => (
                  <span key={src} style={{
                    fontSize: "0.6875rem",
                    padding: "3px 10px",
                    borderRadius: 99,
                    background: "rgba(124,58,237,0.08)",
                    color: "#7c3aed",
                    fontWeight: 500,
                  }}>
                    📄 {src}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Divider */}
          <div style={{ borderTop: "1px solid rgba(124,58,237,0.15)", paddingTop: 12 }}>
            <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginBottom: 10 }}>
              Human-in-the-loop: review and approve or reject this recommendation.
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={approve} className="btn btn-success btn-sm">
                ✅ Approve & Assign
              </button>
              <button onClick={() => setRec(null)} className="btn btn-ghost btn-sm">
                ✗ Reject
              </button>
            </div>
          </div>

        </div>
      )}

      {approved && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: "#ecfdf5", borderRadius: 10, border: "1px solid #a7f3d0" }}>
          <span style={{ fontSize: "1.1rem" }}>✅</span>
          <div>
            <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "#065f46" }}>Approved & Assigned</div>
            <div style={{ fontSize: "0.75rem", color: "#059669" }}>Task has been assigned to {rec?.recommended_name}</div>
          </div>
        </div>
      )}
    </div>
  );
}
