import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = String(body.action ?? "lookup");
    const username = String(body.username ?? "").trim().toLowerCase();

    if (!username) {
      return NextResponse.json({ error: "Please enter your username." }, { status: 400 });
    }

    const db = await getDb();
    const user = (await db
      .prepare(
        "SELECT id, username, security_question, security_answer_hash FROM users WHERE lower(username) = ?"
      )
      .get(username)) as
      | {
          id: number;
          username: string;
          security_question: string;
          security_answer_hash: string;
        }
      | undefined;

    if (!user) {
      return NextResponse.json(
        { error: "No account found with that username." },
        { status: 404 }
      );
    }

    if (action === "lookup") {
      return NextResponse.json({
        username: user.username,
        securityQuestion: user.security_question || "What is the wedding city?",
      });
    }

    if (action === "reset") {
      const answer = String(body.securityAnswer ?? "").trim().toLowerCase();
      const newPassword = String(body.newPassword ?? "");

      if (!answer || newPassword.length < 6) {
        return NextResponse.json(
          { error: "Please provide your security answer and a password of at least 6 characters." },
          { status: 400 }
        );
      }

      if (!user.security_answer_hash || !verifyPassword(answer, user.security_answer_hash)) {
        return NextResponse.json(
          { error: "Security answer did not match. Please try again or contact the Wedding Owner." },
          { status: 403 }
        );
      }

      const newHash = hashPassword(newPassword);
      await db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(newHash, user.id);

      return NextResponse.json({
        ok: true,
        message: "Password updated successfully. You can now sign in with your new password.",
      });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Unable to process password reset." }, { status: 500 });
  }
}
