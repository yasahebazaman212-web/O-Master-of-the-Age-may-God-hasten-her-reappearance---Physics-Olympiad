import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { diagnosticResults, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

const diagSchema = z.object({
  algebraScore: z.number().int().min(0).max(100),
  trigScore: z.number().int().min(0).max(100),
  vectorsScore: z.number().int().min(0).max(100),
  calculusScore: z.number().int().min(0).max(100),
  diffEqScore: z.number().int().min(0).max(100),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = diagSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "امتیازها نامعتبر هستند" }, { status: 400 });
  }

  const avg = Math.round(
    (parsed.data.algebraScore +
      parsed.data.trigScore +
      parsed.data.vectorsScore +
      parsed.data.calculusScore +
      parsed.data.diffEqScore) /
      5
  );

  const recommended: string[] = [];
  if (parsed.data.algebraScore < 70) recommended.push("فصل ۱: پیش‌نیازهای ریاضی و جبر پایه");
  if (parsed.data.trigScore < 70) recommended.push("فصل ۳: مثلثات و تقریب زاویه‌های کوچک");
  if (parsed.data.vectorsScore < 70) recommended.push("فصل ۴: بردارها و کاربرد آن در فیزیک");
  if (parsed.data.calculusScore < 70) recommended.push("فصل ۶ و ۷: مشتق و انتگرال کاربردی");
  if (parsed.data.diffEqScore < 70) recommended.push("فصل ۸: معادلات دیفرانسیل در فیزیک");
  if (recommended.length === 0) {
    recommended.push("فصل ۹: ریاضیات پیشرفته المپیاد (سری تیلور، مختلط، قطبی)");
  }

  const user = await getCurrentUser();
  if (user) {
    await db.insert(diagnosticResults).values({
      userId: user.id,
      mathScore: avg,
      ...parsed.data,
      recommendedStartPath: recommended,
    });
    const newLevel = Math.max(1, Math.min(5, Math.ceil(avg / 20)));
    await db.update(users).set({ mathLevel: newLevel }).where(eq(users.id, user.id));
  }

  return NextResponse.json({
    mathScore: avg,
    recommendedStartPath: recommended,
    persisted: Boolean(user),
  });
}
