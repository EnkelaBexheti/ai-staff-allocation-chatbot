// 📁 app/api/embed-staff/route.ts
import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { generateEmbedding, vectorToString } from "@/lib/embed";

export async function GET() {
  // Find staff who don't have embeddings yet
  const result = await query(
    `SELECT s.id, s.cv_text FROM staff s
     LEFT JOIN staff_embeddings se ON se.staff_id = s.id
     WHERE se.id IS NULL`
  );

  let count = 0;
  for (const staff of result.rows) {
    const embedding = await generateEmbedding(staff.cv_text);
    await query(
      `INSERT INTO staff_embeddings (staff_id, embedding) VALUES ($1, $2::vector)`,
      [staff.id, vectorToString(embedding)]
    );
    count++;
  }

  return NextResponse.json({ embedded: count, message: `Done! ${count} staff embedded.` });
}
