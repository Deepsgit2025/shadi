import { NextResponse } from "next/server";
import { canContribute, canManageOperations, getCurrentSession } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canContribute(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const wid = session.weddingId || 1;
  try {
    const b = await request.json();
    const title = String(b.title ?? "").trim();
    if (!title) return NextResponse.json({ error: "Task title required." }, { status: 400 });
    const db = await getDb();
    const info = await db
      .prepare(
        `INSERT INTO tasks (wedding_id, title, event_title, assigned_to, due_date, priority, status, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        wid,
        title,
        String(b.event_title ?? "General"),
        String(b.assigned_to ?? session.fullName),
        String(b.due_date ?? ""),
        ["High", "Medium", "Low"].includes(b.priority) ? b.priority : "Medium",
        ["Pending", "In Progress", "Completed", "Overdue"].includes(b.status)
          ? b.status
          : "Pending"
      );
    return NextResponse.json({ id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not save task." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || (!canContribute(session.role) && session.role !== "Vendor")) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const wid = session.weddingId || 1;
  try {
    const b = await request.json();
    const id = Number(b.id);
    if (!id) return NextResponse.json({ error: "Task ID required." }, { status: 400 });
    const db = await getDb();
    const existing = (await db
      .prepare("SELECT * FROM tasks WHERE id = ? AND wedding_id = ?")
      .get(id, wid)) as Record<string, unknown> | undefined;
    if (!existing) return NextResponse.json({ error: "Task not found." }, { status: 404 });

    await db.prepare(
      `UPDATE tasks SET title = ?, event_title = ?, assigned_to = ?, due_date = ?, priority = ?, status = ? WHERE id = ? AND wedding_id = ?`
    ).run(
      b.title ?? existing.title,
      b.event_title ?? existing.event_title,
      b.assigned_to ?? existing.assigned_to,
      b.due_date ?? existing.due_date,
      b.priority ?? existing.priority,
      b.status ?? existing.status,
      id,
      wid
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update task." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canManageOperations(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Task ID required." }, { status: 400 });
  const wid = session.weddingId || 1;
  const db = await getDb();
  await db.prepare("DELETE FROM tasks WHERE id = ? AND wedding_id = ?").run(id, wid);
  return NextResponse.json({ ok: true });
}
