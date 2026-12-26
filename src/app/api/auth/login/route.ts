import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { verifyPassword, createSession, setSessionCookie } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().email("ایمیل معتبر نیست"),
  password: z.string().min(1, "رمز عبور الزامی است"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "ایمیل یا رمز عبور نامعتبر است" }, { status: 400 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) {
      return NextResponse.json({ error: "ایمیل یا رمز عبور نادرست است" }, { status: 401 });
    }

    const ok = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "ایمیل یا رمز عبور نادرست است" }, { status: 401 });
    }

    const token = await createSession(user.id);
    await setSessionCookie(token);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        grade: user.grade,
        targetOlympiad: user.targetOlympiad,
        dailyFreeMinutes: user.dailyFreeMinutes,
        mathLevel: user.mathLevel,
        physicsLevel: user.physicsLevel,
        avatarInitials: user.avatarInitials,
      },
    });
  } catch (err) {
    console.error("login error:", err);
    return NextResponse.json({ error: "خطا در ورود به حساب" }, { status: 500 });
  }
}
