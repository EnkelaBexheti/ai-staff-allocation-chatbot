import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  const result = await query(
    `SELECT t.*, s.full_name as assigned_to_name
     FROM tasks t
     LEFT JOIN staff s ON s.id = t.assigned_to
     ORDER BY t.created_at DESC`
  );
  return NextResponse.json(result.rows);
}

export async function POST(req: Request) {
  const body = await req.json();
  const { title, description, sector, required_skills, required_systems, urgency } = body;

  const result = await query(
    `INSERT INTO tasks (title, description, sector, required_skills, required_systems, urgency, status)
     VALUES ($1,$2,$3,$4,$5,$6,'open') RETURNING *`,
    [title, description, sector, required_skills, required_systems, urgency || "normal"]
  );
  return NextResponse.json(result.rows[0], { status: 201 });
}
