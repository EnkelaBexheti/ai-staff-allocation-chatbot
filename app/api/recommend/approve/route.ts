import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function POST(req: Request) {
  const { task_id, staff_id, recommendation_id } = await req.json();

  await query(`UPDATE tasks SET status='assigned', assigned_to=$1 WHERE id=$2`, [staff_id, task_id]);
  await query(`UPDATE recommendations SET approved_by_human=true WHERE id=$1`, [recommendation_id]);

  return NextResponse.json({ success: true });
}
