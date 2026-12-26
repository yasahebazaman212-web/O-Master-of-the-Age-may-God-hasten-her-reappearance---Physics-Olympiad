import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { exams, examAttempts, questions, curriculumTopics, type ExamAnalytics } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { toEnglishDigits } from "@/lib/utils";

const submitSchema = z.object({
  answers: z.record(z.string(), z.string()),
  timeSpentSeconds: z.number().int().min(1).max(14400).default(300),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isFinite(numId)) {
    return NextResponse.json({ error: "شناسه آزمون نامعتبر است" }, { status: 400 });
  }

  const [exam] = await db.select().from(exams).where(eq(exams.id, numId)).limit(1);
  if (!exam) {
    return NextResponse.json({ error: "آزمون یافت نشد" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "فرمت پاسخ‌ها نامعتبر است" }, { status: 400 });
  }

  const qIds = exam.questionIds?.length ? exam.questionIds : [];
  const examQuestions =
    qIds.length > 0
      ? await db.select().from(questions).where(inArray(questions.id, qIds))
      : await db.select().from(questions).limit(6);

  const allTopics = await db.select().from(curriculumTopics);
  const topicMap = new Map(allTopics.map((t) => [t.id, t.titleFa]));

  let correctCount = 0;
  const byTopicCounter = new Map<string, { correct: number; total: number }>();
  const detailedFeedback: {
    questionId: number;
    isCorrect: boolean;
    studentAnswer: string;
    expectedAnswer: string;
    solutionSteps: typeof examQuestions[number]["solutionSteps"];
  }[] = [];

  for (const q of examQuestions) {
    const tName = topicMap.get(q.topicId) ?? "فیزیک";
    const entry = byTopicCounter.get(tName) ?? { correct: 0, total: 0 };
    entry.total += 1;

    const studentAns = (parsed.data.answers[String(q.id)] || "").trim();
    let isCorrect = false;
    let expectedAnswer = q.correctOption ?? q.numericalAnswer ?? "تشریحی";

    if (q.correctOption) {
      isCorrect = studentAns === q.correctOption;
    } else if (q.numericalAnswer) {
      const numStudent = Number(toEnglishDigits(studentAns).replace(/[^0-9.\-]/g, ""));
      const numTarget = Number(q.numericalAnswer);
      if (Number.isFinite(numStudent) && Number.isFinite(numTarget) && studentAns !== "") {
        isCorrect = Math.abs(numStudent - numTarget) <= Math.max(0.2, Math.abs(numTarget) * 0.05);
      }
      expectedAnswer = `${q.numericalAnswer} ${q.numericalUnit ?? ""}`.trim();
    } else {
      isCorrect = studentAns.length >= 20;
      expectedAnswer = "بررسی تشریحی (ثبت کامل استدلال)";
    }

    if (isCorrect) {
      correctCount += 1;
      entry.correct += 1;
    }
    byTopicCounter.set(tName, entry);

    detailedFeedback.push({
      questionId: q.id,
      isCorrect,
      studentAnswer: studentAns || "پاسخ داده نشده",
      expectedAnswer,
      solutionSteps: q.solutionSteps,
    });
  }

  const totalCount = examQuestions.length;
  const score = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const byTopic = Array.from(byTopicCounter.entries()).map(([topicTitle, v]) => ({
    topicTitle,
    correct: v.correct,
    total: v.total,
    accuracy: Math.round((v.correct / v.total) * 100),
  }));

  const strengths = byTopic.filter((t) => t.accuracy >= 70).map((t) => t.topicTitle);
  const weaknesses = byTopic.filter((t) => t.accuracy < 60).map((t) => t.topicTitle);
  const recommendations =
    weaknesses.length > 0
      ? weaknesses.map((w) => `مرور درس مفهومی «${w}» و حل ۳ تمرین سطح ۲ و ۳ در بانک سؤال.`)
      : ["عملکرد بسیار عالی است! گام بعدی ورود به آزمون‌های سطح ۵ تا ۷ مرحله دوم می‌باشد."];

  const analytics: ExamAnalytics = {
    byTopic,
    avgTimePerQuestion: totalCount > 0 ? Math.round(parsed.data.timeSpentSeconds / totalCount) : 0,
    strengths,
    weaknesses,
    recommendations,
  };

  const user = await getCurrentUser();
  let attemptId: number | null = null;
  if (user) {
    const [attempt] = await db
      .insert(examAttempts)
      .values({
        userId: user.id,
        examId: exam.id,
        finishedAt: new Date(),
        answers: parsed.data.answers,
        score,
        correctCount,
        totalCount,
        analytics,
        status: "submitted",
      })
      .returning({ id: examAttempts.id });
    attemptId = attempt.id;
  }

  return NextResponse.json({
    attemptId,
    persisted: Boolean(user),
    score,
    correctCount,
    totalCount,
    analytics,
    detailedFeedback,
  });
}
