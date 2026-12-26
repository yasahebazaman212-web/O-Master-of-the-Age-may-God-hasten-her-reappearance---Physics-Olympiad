import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { lessons, curriculumTopics } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { generateDynamicLessonSections } from "@/lib/ai-engine";

export async function GET() {
  const rows = await db
    .select({
      id: lessons.id,
      slug: lessons.slug,
      titleFa: lessons.titleFa,
      difficulty: lessons.difficulty,
      stageIndex: lessons.stageIndex,
      topicId: lessons.topicId,
      estimatedMinutes: lessons.estimatedMinutes,
      isAiGenerated: lessons.isAiGenerated,
      sourceRef: lessons.sourceRef,
    })
    .from(lessons)
    .orderBy(desc(lessons.createdAt));

  return NextResponse.json({ lessons: rows });
}

const createLessonSchema = z.object({
  topicSlug: z.string().min(1),
  titleFa: z.string().min(3).max(160),
  difficulty: z.number().int().min(1).max(7).default(3),
  stageIndex: z.number().int().min(1).max(5).default(2),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createLessonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "اطلاعات درس نامعتبر است" }, { status: 400 });
    }

    let [topic] = await db
      .select()
      .from(curriculumTopics)
      .where(eq(curriculumTopics.slug, parsed.data.topicSlug))
      .limit(1);

    if (!topic) {
      [topic] = await db.select().from(curriculumTopics).limit(1);
    }
    if (!topic) {
      return NextResponse.json({ error: "مبحثی در پایگاه داده یافت نشد" }, { status: 404 });
    }

    const sections = await generateDynamicLessonSections(parsed.data.titleFa, parsed.data.difficulty);
    const slug = `ai-${parsed.data.topicSlug}-${Date.now()}`;

    const [created] = await db
      .insert(lessons)
      .values({
        topicId: topic.id,
        slug,
        titleFa: parsed.data.titleFa,
        difficulty: parsed.data.difficulty,
        stageIndex: parsed.data.stageIndex,
        sourceRef: "تولیدشده با موتور هوشمند PHYSICS AI (بر پایه چارچوب هالیدی)",
        sections,
        isAiGenerated: true,
        estimatedMinutes: 25,
      })
      .returning();

    return NextResponse.json({ lesson: created }, { status: 201 });
  } catch (err) {
    console.error("lesson create error:", err);
    return NextResponse.json({ error: "خطا در تولید درس جدید" }, { status: 500 });
  }
}
