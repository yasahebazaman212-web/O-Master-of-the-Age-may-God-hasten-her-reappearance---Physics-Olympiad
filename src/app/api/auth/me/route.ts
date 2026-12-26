import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser, getInitials } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

const patchSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  grade: z.enum(["10", "11", "12"]).optional(),
  targetOlympiad: z.enum(["stage1", "stage2", "international"]).optional(),
  dailyFreeMinutes: z.number().int().min(30).max(480).optional(),
  mathLevel: z.number().int().min(1).max(5).optional(),
  physicsLevel: z.number().int().min(1).max(5).optional(),
});

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لطفاً ابتدا وارد حساب کاربری شوید" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "مقادیر ارسالی نامعتبر است" }, { status: 400 });
  }

  const [updated] = await db
    .update(users)
    .set({
      ...(parsed.data.name ? { name: parsed.data.name.trim(), avatarInitials: getInitials(parsed.data.name) } : {}),
      ...(parsed.data.grade ? { grade: parsed.data.grade } : {}),
      ...(parsed.data.targetOlympiad ? { targetOlympiad: parsed.data.targetOlympiad } : {}),
      ...(parsed.data.dailyFreeMinutes !== undefined ? { dailyFreeMinutes: parsed.data.dailyFreeMinutes } : {}),
      ...(parsed.data.mathLevel !== undefined ? { mathLevel: parsed.data.mathLevel } : {}),
      ...(parsed.data.physicsLevel !== undefined ? { physicsLevel: parsed.data.physicsLevel } : {}),
    })
    .where(eq(users.id, user.id))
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

  return NextResponse.json({ user: updated });
}
