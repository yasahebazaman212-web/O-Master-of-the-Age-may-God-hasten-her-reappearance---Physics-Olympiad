import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { lessons, curriculumTopics, lessonProgress } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const [lesson] = await db.select().from(lessons).where(eq(lessons.slug, slug)).limit(1);
  if (!lesson) {
    return NextResponse.json({ error: "درس یافت نشد" }, { status: 404 });
  }
  const [topic] = await db
    .select()
    .from(curriculumTopics)
    .where(eq(curriculumTopics.id, lesson.topicId))
    .limit(1);

  const user = await getCurrentUser();
  let progress = null;
  if (user) {
    const [p] = await db
      .select()
      .from(lessonProgress)
      .where(and(eq(lessonProgress.userId, user.id), eq(lessonProgress.lessonId, lesson.id)))
      .limit(1);
    progress = p ?? null;
  }

  return NextResponse.json({ lesson, topic: topic ?? null, progress });
}

const progressSchema = z.object({
  masteryScore: z.number().int().min(0).max(100),
  status: z.enum(["not_started", "in_progress", "completed"]).default("in_progress"),
  lastSectionIndex: z.number().int().min(0).max(8).default(0),
  timeSpentMinutes: z.number().int().min(0).max(600).default(5),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "برای ذخیره دائمی پیشرفت درس، لطفاً وارد حساب کاربری شوید" },
      { status: 401 }
    );
  }
  const { slug } = await context.params;
  const [lesson] = await db.select().from(lessons).where(eq(lessons.slug, slug)).limit(1);
  if (!lesson) {
    return NextResponse.json({ error: "درس یافت نشد" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "داده پیشرفت نامعتبر است" }, { status: 400 });
  }

  const existing = await db
    .select()
    .from(lessonProgress)
    .where(and(eq(lessonProgress.userId, user.id), eq(lessonProgress.lessonId, lesson.id)))
    .limit(1);

  if (existing.length > 0) {
    const [updated] = await db
      .update(lessonProgress)
      .set({
        masteryScore: Math.max(existing[0].masteryScore, parsed.data.masteryScore),
        status: parsed.data.status,
        lastSectionIndex: parsed.data.lastSectionIndex,
        timeSpentMinutes: existing[0].timeSpentMinutes + parsed.data.timeSpentMinutes,
        updatedAt: new Date(),
      })
      .where(eq(lessonProgress.id, existing[0].id))
      .returning();
    return NextResponse.json({ progress: updated });
  }

  const [created] = await db
    .insert(lessonProgress)
    .values({
      userId: user.id,
      lessonId: lesson.id,
      masteryScore: parsed.data.masteryScore,
      status: parsed.data.status,
      lastSectionIndex: parsed.data.lastSectionIndex,
      timeSpentMinutes: parsed.data.timeSpentMinutes,
    })
    .returning();

  return NextResponse.json({ progress: created }, { status: 201 });
}
