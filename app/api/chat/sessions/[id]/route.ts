// 📁 app/(app)/api/chat/sessions/[id]/route.ts
import { NextResponse } from "next/server";
import { query } from "@/lib/db";

// GET messages for a session
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const result = await query(
    `SELECT id, role, content, created_at
     FROM chat_messages
     WHERE session_id = $1
     ORDER BY created_at ASC`,
    [id]
  );

  return NextResponse.json(result.rows);
}

// DELETE session
export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  await query(`DELETE FROM chat_sessions WHERE id = $1`, [id]);

  return NextResponse.json({ ok: true });
}
