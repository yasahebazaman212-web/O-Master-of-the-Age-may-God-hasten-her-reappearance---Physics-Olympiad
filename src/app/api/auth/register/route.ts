import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, createSession, setSessionCookie, getInitials } from "@/lib/auth";

const registerSchema = z.object({
  name: z.string().min(2, "نام باید حداقل ۲ حرف باشد").max(80),
  email: z.string().email("ایمیل معتبر نیست"),
  password: z.string().min(6, "رمز عبور باید حداقل ۶ کاراکتر باشد"),
  grade: z.enum(["10", "11", "12"]).optional(),
  targetOlympiad: z.enum(["stage1", "stage2", "international"]).optional(),
  dailyFreeMinutes: z.number().int().min(30).max(480).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "اطلاعات ورودی نامعتبر است" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ error: "این ایمیل قبلاً ثبت شده است" }, { status: 409 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const [created] = await db
      .insert(users)
      .values({
        name: parsed.data.name.trim(),
        email,
        passwordHash,
        role: "student",
        grade: parsed.data.grade ?? "11",
        targetOlympiad: parsed.data.targetOlympiad ?? "stage1",
        dailyFreeMinutes: parsed.data.dailyFreeMinutes ?? 120,
        avatarInitials: getInitials(parsed.data.name),
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        grade: users.grade,
        targetOlympiad: users.targetOlympiad,
        dailyFreeMinutes: users.dailyFreeMinutes,
        mathLevel: users.mathLevel,
        physicsLevel: users.physicsLevel,
        avatarInitials: users.avatarInitials,
      });

    const token = await createSession(created.id);
    await setSessionCookie(token);

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    console.error("register error:", err);
    return NextResponse.json({ error: "خطا در ثبت‌نام کاربر" }, { status: 500 });
  }
}
