import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { studyPlans, submissions, curriculumTopics, lessonProgress, lessons } from "@/db/schema";
import { eq, and, asc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  const date = req.nextUrl.searchParams.get("date") || new Date().toISOString().slice(0, 10);
  if (!user) {
    return NextResponse.json({ plans: [], guest: true, date });
  }
  const plans = await db
    .select()
    .from(studyPlans)
    .where(and(eq(studyPlans.userId, user.id), eq(studyPlans.planDate, date)))
    .orderBy(asc(studyPlans.priority), asc(studyPlans.id));
  return NextResponse.json({ plans, guest: false, date, dailyFreeMinutes: user.dailyFreeMinutes });
}

const generateSchema = z.object({
  date: z.string().optional(),
  dailyFreeMinutes: z.number().int().min(30).max(480).default(120),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "برای تولید و ذخیره برنامه شخصی، ابتدا وارد حساب شوید" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = generateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "داده نامعتبر است" }, { status: 400 });
  }

  const date = parsed.data.date || new Date().toISOString().slice(0, 10);
  const mins = parsed.data.dailyFreeMinutes;

  // Analyze student weaknesses from submissions & lesson progress
  const [subRows, topics, allLessons, progRows] = await Promise.all([
    db.select().from(submissions).where(eq(submissions.userId, user.id)),
    db.select().from(curriculumTopics),
    db.select().from(lessons),
    db.select().from(lessonProgress).where(eq(lessonProgress.userId, user.id)),
  ]);

  const wrongSubs = subRows.filter((s) => !s.isCorrect && s.topicId);
  const weakTopicId = wrongSubs[0]?.topicId ?? allLessons[0]?.topicId ?? topics[0]?.id;
  const weakTopic = topics.find((t) => t.id === weakTopicId) ?? topics[0];

  const completedIds = new Set(progRows.filter((p) => p.status === "completed").map((p) => p.lessonId));
  const nextLesson = allLessons.find((l) => !completedIds.has(l.id)) ?? allLessons[0];
  const nextTopic = topics.find((t) => t.id === nextLesson?.topicId) ?? topics[1] ?? topics[0];

  // Clear existing uncompleted plans for today to refresh cleanly
  await db
    .delete(studyPlans)
    .where(and(eq(studyPlans.userId, user.id), eq(studyPlans.planDate, date), eq(studyPlans.isCompleted, false)));

  const blocks = [
    {
      blockType: "lesson",
      titleFa: `آموزش مفهومی: ${nextTopic?.titleFa || "مکانیک"}`,
      topicSlug: nextTopic?.slug || "kinematics-1d",
      durationMinutes: Math.max(20, Math.round(mins * 0.3)),
      priority: 1,
      notesFa: "مطالعه گام‌به‌گام فرمول‌ها و مثال‌های حل‌شده هالیدی",
    },
    {
      blockType: "weak_topic",
      titleFa: `رفع ضعف: تمرین هدفمند ${weakTopic?.titleFa || "سطح شیب‌دار"}`,
      topicSlug: weakTopic?.slug || "inclined-plane",
      durationMinutes: Math.max(15, Math.round(mins * 0.25)),
      priority: 1,
      notesFa: "تولیدشده خودکار بر اساس تحلیل اشتباهات قبلی شما",
    },
    {
      blockType: "practice",
      titleFa: "حل مسئله در بانک سؤال نامحدود (سطح ۲ تا ۴)",
      topicSlug: nextTopic?.slug || "kinematics-2d",
      durationMinutes: Math.max(15, Math.round(mins * 0.2)),
      priority: 2,
      notesFa: "تمرین نوشتن کامل یکاها و بررسی راه‌حل جایگزین",
    },
    {
      blockType: "error_analysis",
      titleFa: "تحلیل اشتباهات و گفت‌وگو با معلم هوش مصنوعی",
      topicSlug: weakTopic?.slug || "inclined-plane",
      durationMinutes: Math.max(10, Math.round(mins * 0.1)),
      priority: 2,
      notesFa: "ارسال حداقل یک راه‌حل در بخش تصحیح هوشمند",
    },
    {
      blockType: "review",
      titleFa: "مرور نکات طلایی و فرمول‌نامه + آزمون روزانه",
      topicSlug: "all",
      durationMinutes: Math.max(10, Math.round(mins * 0.15)),
      priority: 3,
      notesFa: "تثبیت حافظه بلندمدت و سنجش سرعت عمل",
    },
  ];

  const created = await db
    .insert(studyPlans)
    .values(
      blocks.map((b) => ({
        userId: user.id,
        planDate: date,
        ...b,
        isCompleted: false,
      }))
    )
    .returning();

  return NextResponse.json({ plans: created, date }, { status: 201 });
}

const patchSchema = z.object({
  id: z.number().int(),
  isCompleted: z.boolean(),
});

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "وارد حساب کاربری شوید" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "ورودی نامعتبر است" }, { status: 400 });
  }

  const [updated] = await db
    .update(studyPlans)
    .set({ isCompleted: parsed.data.isCompleted })
    .where(and(eq(studyPlans.id, parsed.data.id), eq(studyPlans.userId, user.id)))
    .returning();

  return NextResponse.json({ plan: updated ?? null });
}
