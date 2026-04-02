import { NextResponse } from "next/server";
import { query } from "@/lib/db";

// GET all sessions
export async function GET() {
  const result = await query(
    `SELECT id, title, created_at, updated_at
     FROM chat_sessions
     ORDER BY updated_at DESC`
  );
  return NextResponse.json(result.rows);
}

// POST create new session
export async function POST() {
  const result = await query(
    `INSERT INTO chat_sessions (title) VALUES ('New Chat') RETURNING *`
  );
  return NextResponse.json(result.rows[0]);
}
