// 📁 lib/rag.ts
import { query } from "./db";
import { generateEmbedding, vectorToString } from "./embed";
import { openai } from "./openai";

export async function recommendStaffForTask(task: {
  title: string;
  description: string;
  sector: string;
  required_skills: string[];
}) {
  const taskEmbedding = await generateEmbedding(
    `${task.title}. ${task.description}. Sector: ${task.sector}. Skills: ${task.required_skills.join(", ")}`
  );
  const vectorStr = vectorToString(taskEmbedding);

  // Retrieve top relevant legal documents
  const docsResult = await query(
    `SELECT title, content, category, sector
     FROM documents
     ORDER BY embedding <=> $1::vector
     LIMIT 5`,
    [vectorStr]
  );

  // Retrieve top matching AVAILABLE staff — include their DB id in the prompt
  const staffResult = await query(
    `SELECT s.id, s.full_name, s.sector, s.skills, s.systems_known, s.languages, s.experience_years
     FROM staff_embeddings se
     JOIN staff s ON s.id = se.staff_id
     WHERE s.is_available = true
     ORDER BY se.embedding <=> $1::vector
     LIMIT 8`,
    [vectorStr]
  );

  if (staffResult.rows.length === 0) {
    throw new Error("No available staff found in the database.");
  }

  const legalContext = docsResult.rows
    .map((d) => `[${d.category}] ${d.title}:\n${d.content.slice(0, 400)}`)
    .join("\n\n");

  // ✅ KEY FIX: include staff ID in the prompt so GPT returns an exact ID
  const staffContext = staffResult.rows
    .map(
      (s) =>
        `ID:${s.id} | Name: ${s.full_name} | Sector: ${s.sector} | Skills: ${s.skills?.join(", ")} | Systems: ${s.systems_known?.join(", ")} | Languages: ${s.languages?.join(", ")} | Experience: ${s.experience_years} years`
    )
    .join("\n");

  const prompt = `You are an AI decision-support system for university administration staff allocation.

TASK TO ASSIGN:
Title: ${task.title}
Description: ${task.description}
Sector: ${task.sector}
Required Skills: ${task.required_skills.join(", ")}

RELEVANT LEGAL & REGULATORY CONTEXT:
${legalContext}

AVAILABLE STAFF (choose ONLY from this list):
${staffContext}

Based on the task requirements and legal context, recommend the SINGLE most suitable staff member from the list above.
You MUST use one of the staff IDs listed. Do NOT invent or suggest anyone not on the list.

Respond ONLY in this exact JSON format:
{
  "recommended_staff_id": <number>,
  "recommended_name": "<exact name from list>",
  "reasoning": "<2-3 sentences why this person fits best>",
  "legal_basis": "<which regulation or law supports this allocation>",
  "confidence": <float between 0 and 1>
}`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const result = JSON.parse(completion.choices[0].message.content!);

  // ✅ Double-verify the returned ID actually exists in our staff list
  const validStaff = staffResult.rows.find(
    (s) => s.id === result.recommended_staff_id
  );

  if (!validStaff) {
    // Fallback: pick the top vector match
    const fallback = staffResult.rows[0];
    result.recommended_staff_id = fallback.id;
    result.recommended_name = fallback.full_name;
    result.reasoning = `Fallback to best vector match: ${fallback.full_name}`;
  }

  return {
    ...result,
    legal_sources: docsResult.rows.map((d) => d.title),
  };
}
