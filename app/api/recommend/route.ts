// 📁 app/api/recommend/route.ts
import { NextResponse } from "next/server";
import { recommendStaffForTask } from "@/lib/rag";
import { query } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const { task_id } = await req.json();

    const taskResult = await query(`SELECT * FROM tasks WHERE id = $1`, [task_id]);
    if (taskResult.rows.length === 0)
      return NextResponse.json({ error: "Task not found" }, { status: 404 });

    const task = taskResult.rows[0];

    const recommendation = await recommendStaffForTask({
      title: task.title,
      description: task.description,
      sector: task.sector,
      required_skills: task.required_skills || [],
    });

    // Save and return the recommendation id
    const saved = await query(
      `INSERT INTO recommendations (task_id, recommended_staff_id, reasoning, legal_sources, confidence)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [
        task_id,
        recommendation.recommended_staff_id,
        recommendation.reasoning,
        recommendation.legal_sources,
        recommendation.confidence,
      ]
    );

    return NextResponse.json({
      ...recommendation,
      id: saved.rows[0].id,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
