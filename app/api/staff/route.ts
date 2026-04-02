// 📁 app/api/staff/route.ts
import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  const result = await query(
    `SELECT id, full_name, email, sector, skills, systems_known, languages, experience_years, is_available
     FROM staff ORDER BY full_name`
  );
  return NextResponse.json(result.rows);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { full_name, email, sector, cv_text, skills, systems_known, languages, experience_years, is_available } = body;

    const result = await query(
      `INSERT INTO staff (full_name, email, sector, cv_text, skills, systems_known, languages, experience_years, is_available)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [full_name, email, sector, cv_text, skills, systems_known, languages, experience_years, is_available ?? true]
    );

    // Generate and store embedding
    const { generateEmbedding, vectorToString } = await import("@/lib/embed");
    const embedding = await generateEmbedding(cv_text);
    await query(
      `INSERT INTO staff_embeddings (staff_id, embedding) VALUES ($1, $2::vector)`,
      [result.rows[0].id, vectorToString(embedding)]
    );

    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    // Catch duplicate email
    if (msg.includes("unique") || msg.includes("duplicate")) {
      return NextResponse.json({ error: "A staff member with this email already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
