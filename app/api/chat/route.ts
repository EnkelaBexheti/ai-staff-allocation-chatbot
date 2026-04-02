// 📁 app/(app)/api/chat/route.ts
import { NextResponse } from "next/server";
import { openai } from "@/lib/openai";
import { query } from "@/lib/db";

export async function POST(req: Request) {
  const { messages, session_id } = await req.json();

  // ── Always load fresh data ──────────────────────────
  const staffResult = await query(
    `SELECT id, full_name, sector, skills, systems_known,
            languages, experience_years, is_available
     FROM staff
     ORDER BY sector, full_name`
  );

  const taskResult = await query(
    `SELECT t.id, t.title, t.description, t.sector,
            t.required_skills, t.urgency, t.status,
            s.full_name as assigned_to_name
     FROM tasks t
     LEFT JOIN staff s ON s.id = t.assigned_to
     ORDER BY
       CASE t.status WHEN 'open' THEN 0 WHEN 'assigned' THEN 1 ELSE 2 END,
       CASE t.urgency WHEN 'urgent' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END,
       t.created_at DESC`
  );

  // ── Format staff list ───────────────────────────────
  const availableStaff = staffResult.rows.filter((s) => s.is_available);
  const unavailableStaff = staffResult.rows.filter((s) => !s.is_available);

  const formatStaff = (s: any) =>
    `  • ${s.full_name}
     ID: ${s.id}
     Sector: ${s.sector}
     Skills: ${s.skills?.join(", ") || "—"}
     Systems: ${s.systems_known?.join(", ") || "—"}
     Languages: ${s.languages?.join(", ") || "—"}
     Experience: ${s.experience_years} years`;

  const staffContext = `
AVAILABLE STAFF (${availableStaff.length} people — you may recommend only these):
${availableStaff.map(formatStaff).join("\n\n")}

UNAVAILABLE STAFF (${unavailableStaff.length} people — do NOT recommend these):
${unavailableStaff
  .map((s) => `  • ${s.full_name} (ID: ${s.id}, ${s.sector})`)
  .join("\n")}`;

  // ── Format task list ────────────────────────────────
  const openTasks = taskResult.rows.filter((t) => t.status === "open");
  const assignedTasks = taskResult.rows.filter((t) => t.status === "assigned");

  const formatTask = (t: any) =>
    `  • "${t.title}"
     Task ID: ${t.id}
     Sector: ${t.sector}
     Description: ${t.description || "—"}
     Required Skills: ${t.required_skills?.join(", ") || "—"}
     Urgency: ${t.urgency}
     Status: ${t.status}${
      t.assigned_to_name ? `\n     Assigned to: ${t.assigned_to_name}` : ""
    }`;

  const taskContext = `
OPEN TASKS (${openTasks.length} — these need staff assigned):
${
  openTasks.length > 0
    ? openTasks.map(formatTask).join("\n\n")
    : "  (no open tasks)"
}

ALREADY ASSIGNED TASKS (${assignedTasks.length} — for reference only):
${
  assignedTasks.length > 0
    ? assignedTasks
        .map(
          (t) =>
            `  • "${t.title}" (Task ID: ${t.id}) → assigned to ${t.assigned_to_name}`
        )
        .join("\n")
    : "  (none)"
}`;

  // ── System prompt ───────────────────────────────────
  const systemPrompt = `You are an expert AI administrative staff allocation assistant for a university.
You have COMPLETE knowledge of all staff members and all tasks in the system.
You ALWAYS base your answers on the real data provided below — never make up names or tasks.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${staffContext}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${taskContext}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

RULES YOU MUST ALWAYS FOLLOW:

1. ALWAYS use real staff names and IDs from the staff list above.
2. NEVER recommend unavailable staff.
3. When the user asks who should handle a task, ALWAYS provide a ranked recommendation list.
4. Match staff based on: sector alignment, required skills, systems knowledge, languages, experience years.
5. If the user references a previous message or a task mentioned earlier in the chat, use that context.

6. When giving recommendations:
   - First write a clear natural-language explanation.
   - Then, silently append this JSON block at the END of your message.
     Do NOT say "here is the JSON", "here is the recommendation list", or any similar phrase.
     Do NOT mention the JSON block at all. Simply end your message with:

\`\`\`recommendations
[
  {
    "staff_name": "<full name>",
    "proficiency": <number 0-100>,
    "reason": "<one sentence why they are suitable>",
    "sector": "<their sector>",
    "task_title": "<task title or empty string>"
  }
]
\`\`\`

   - You may include more than three people if helpful (4–6 is fine).
   - Always sort the list by "proficiency" descending.
   - Never include staff who are marked as unavailable.

7. When the user says "approve [name]" or "approve [ID]" for a specific task:
   - Identify the best matching staff from the recommendations list above
     (match either by name or by ID that appears in the staff list).
   - Identify the relevant task:
       • If the user mentions a task ID or title, use that.
       • Otherwise, use the most recently discussed OPEN task from the conversation or from the open tasks list.
   - Then respond with a short confirmation in natural language, e.g.
     "✅ Shall I assign **[staff name]** to **[task title]**? Reply **yes** to finalize."

8. When the user says "yes" to confirm an assignment:
   - You MUST respond with ONLY this JSON block and nothing else:

\`\`\`assign
{"staff_id": <number>, "task_id": <number>}
\`\`\`

   - Use the real numeric staff_id and task_id from the data above.
   - Do not include any other text before or after the block.

9. Be concise and professional. Never invent staff or tasks not in the lists.
10. If the user asks a general question (not about recommendations), answer helpfully using the data you have.`;

  // ── Call OpenAI with full message history ───────────
  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      ...messages.map((m: any) => ({ role: m.role, content: m.content })),
    ],
    temperature: 0.2,
    max_tokens: 1500,
  });

  const reply = completion.choices[0].message.content || "";
  console.log("AI RAW REPLY:\n", reply);

  // ── Handle assign action ────────────────────────────
  const assignMatch = reply.match(/```assign\s*([\s\S]*?)\s*```/);
  if (assignMatch) {
    console.log("ASSIGN MATCH RAW:", assignMatch[1]);
    try {
      const { staff_id, task_id } = JSON.parse(assignMatch[1]);
      console.log("PARSED ASSIGN:", { staff_id, task_id });

      await query(
        `UPDATE tasks SET status='assigned', assigned_to=$1 WHERE id=$2`,
        [staff_id, task_id]
      );

      await query(
        `INSERT INTO recommendations (task_id, recommended_staff_id, reasoning, confidence, approved_by_human)
         VALUES ($1,$2,'Assigned via AI Chat',1.0,true)
         ON CONFLICT DO NOTHING`,
        [task_id, staff_id]
      );

      const staffRow = await query(`SELECT full_name FROM staff WHERE id=$1`, [
        staff_id,
      ]);
      const taskRow = await query(`SELECT title FROM tasks WHERE id=$1`, [
        task_id,
      ]);
      const staffName = staffRow.rows[0]?.full_name || "Staff";
      const taskTitle = taskRow.rows[0]?.title || "Task";

      const finalReply = `✅ **Done!** **${staffName}** has been officially assigned to **"${taskTitle}"**.\n\nThe task is now marked as **Assigned** in the database. Is there anything else you'd like to allocate?`;

      await saveMessages(session_id, messages, finalReply);

      return NextResponse.json({ reply: finalReply, recommendations: [] });
    } catch (err) {
      console.error("ASSIGN PARSE ERROR:", err);
      // fall through to normal reply
    }
  }

  // ── Parse recommendations block ─────────────────────
  let recommendations: any[] = [];
  const recMatch = reply.match(/```recommendations\s*([\s\S]*?)\s*```/);
  if (recMatch) {
    try {
      recommendations = JSON.parse(recMatch[1]);
    } catch (err) {
      console.error("RECOMMENDATION PARSE ERROR:", err);
      recommendations = [];
    }
  }

  // ── Strip JSON blocks from displayed reply ──────────
  const cleanReply = reply
    .replace(/```recommendations[\s\S]*?```/g, "")
    .replace(/```assign[\s\S]*?```/g, "")
    .trim();

  // ── Save messages to DB (full reply, with JSON) ─────
  await saveMessages(session_id, messages, reply);

  // ── Auto-title session from first user message ──────
  if (session_id && messages.length <= 2) {
    const firstUserMsg = messages.find((m: any) => m.role === "user");
    if (firstUserMsg) {
      const title = firstUserMsg.content.slice(0, 55);
      await query(
        `UPDATE chat_sessions SET title=$1, updated_at=NOW() WHERE id=$2`,
        [title, session_id]
      );
    }
  } else if (session_id) {
    await query(
      `UPDATE chat_sessions SET updated_at=NOW() WHERE id=$1`,
      [session_id]
    );
  }

  return NextResponse.json({ reply: cleanReply, recommendations });
}

// ── Helper: save user message + AI reply to DB ──────
async function saveMessages(
  session_id: number | null,
  messages: any[],
  aiReply: string
) {
  if (!session_id) return;

  const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
  if (lastUserMsg) {
    await query(
      `INSERT INTO chat_messages (session_id, role, content) VALUES ($1,$2,$3)`,
      [session_id, "user", lastUserMsg.content]
    );
  }
  await query(
    `INSERT INTO chat_messages (session_id, role, content) VALUES ($1,'assistant',$2)`,
    [session_id, aiReply]
  );
}
