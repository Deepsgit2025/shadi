import { NextResponse } from "next/server";
import { canManageOperations, getCurrentSession, isOwner } from "@/lib/auth";
import { clearDemoData, getDb, seedDemoWeddingContent } from "@/lib/db";

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canManageOperations(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }

  try {
    const b = await request.json();
    const db = await getDb();
    const existing = (await db.prepare("SELECT * FROM wedding_profile WHERE id = 1").get()) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Wedding profile not found." }, { status: 404 });
    }

    await db.prepare(
      `UPDATE wedding_profile SET
        wedding_name = ?, bride_name = ?, groom_name = ?, bride_parents = ?, groom_parents = ?,
        wedding_date = ?, wedding_location = ?, city = ?, tradition_style = ?, total_budget = ?,
        is_demo = 0, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      b.wedding_name ?? existing.wedding_name,
      b.bride_name ?? existing.bride_name,
      b.groom_name ?? existing.groom_name,
      b.bride_parents !== undefined ? String(b.bride_parents) : existing.bride_parents,
      b.groom_parents !== undefined ? String(b.groom_parents) : existing.groom_parents,
      b.wedding_date ?? existing.wedding_date,
      b.wedding_location ?? existing.wedding_location,
      b.city ?? existing.city,
      b.tradition_style ?? existing.tradition_style,
      b.total_budget !== undefined ? Number(b.total_budget) : existing.total_budget,
      session.weddingId || 1
    );

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update wedding settings." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || !isOwner(session.role)) {
    return NextResponse.json({ error: "Only Wedding Owner can manage demo data." }, { status: 403 });
  }

  const body = await request.json();
  const db = await getDb();

  if (body.action === "clear_demo") {
    await clearDemoData(db);
    return NextResponse.json({ ok: true, message: "Demo data cleared. Your live wedding data is untouched." });
  }

  if (body.action === "restore_demo") {
    await seedDemoWeddingContent(db);
    return NextResponse.json({ ok: true, message: "Demo data restored." });
  }

  return NextResponse.json({ error: "Invalid action." }, { status: 400 });
}
