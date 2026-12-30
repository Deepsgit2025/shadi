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
    const db = await getDb();

    if (b.action === "update_category_budget") {
      const category = String(b.category ?? "").trim();
      const est = Math.max(0, Number(b.estimated_amount ?? 0));
      if (!category) return NextResponse.json({ error: "Category required." }, { status: 400 });
      await db.prepare(
        `INSERT INTO budget_categories (wedding_id, category, estimated_amount, is_demo)
         VALUES (?, ?, ?, 0)
         ON CONFLICT(wedding_id, category) DO UPDATE SET estimated_amount = excluded.estimated_amount`
      ).run(wid, category, est);
      return NextResponse.json({ ok: true });
    }

    const title = String(b.title ?? "").trim();
    const amount = Number(b.amount ?? 0);
    if (!title || amount <= 0) {
      return NextResponse.json({ error: "Expense title and valid amount are required." }, { status: 400 });
    }

    const info = await db
      .prepare(
        `INSERT INTO expenses (wedding_id, title, category, estimated_amount, amount, payment_status, payment_method, paid_by, expense_date, vendor_id, notes, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        wid,
        title,
        String(b.category ?? "Miscellaneous"),
        Number(b.estimated_amount ?? amount),
        amount,
        ["Paid", "Advance", "Pending"].includes(b.payment_status) ? b.payment_status : "Paid",
        String(b.payment_method ?? "UPI"),
        String(b.paid_by ?? session.fullName),
        String(b.expense_date ?? new Date().toISOString().slice(0, 10)),
        b.vendor_id ? Number(b.vendor_id) : null,
        String(b.notes ?? "").trim()
      );
    return NextResponse.json({ id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not save expense." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canManageOperations(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const wid = session.weddingId || 1;
  const b = await request.json();
  const id = Number(b.id);
  if (!id) return NextResponse.json({ error: "Expense ID required." }, { status: 400 });

  const db = await getDb();
  await db
    .prepare("UPDATE expenses SET payment_status = ? WHERE id = ? AND wedding_id = ?")
    .run(b.payment_status ?? "Paid", id, wid);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canManageOperations(session.role)) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Expense ID required." }, { status: 400 });
  const wid = session.weddingId || 1;
  const db = await getDb();
  await db.prepare("DELETE FROM expenses WHERE id = ? AND wedding_id = ?").run(id, wid);
  return NextResponse.json({ ok: true });
}
