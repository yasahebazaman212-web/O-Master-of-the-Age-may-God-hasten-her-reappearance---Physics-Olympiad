import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { questions, submissions, curriculumTopics } from "@/db/schema";
import { eq } from "drizzle-orm";
import { gradeStudentSolution } from "@/lib/smart-grader";
import { getCurrentUser } from "@/lib/auth";
import { generateParametricQuestion } from "@/lib/question-generator";

const gradeSchema = z.object({
  questionId: z.number().int().optional().nullable(),
  topicSlug: z.string().optional().nullable(),
  submittedText: z.string().max(4000).default(""),
  expectedNumerical: z.string().optional().nullable(),
  expectedUnit: z.string().optional().nullable(),
  hasImageAttachment: z.boolean().default(false),
  imageName: z.string().optional().nullable(),
  timeSpentSeconds: z.number().int().min(1).max(7200).default(90),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = gradeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "اطلاعات ارسالی برای تصحیح نامعتبر است" }, { status: 400 });
    }

    if (!parsed.data.submittedText.trim() && !parsed.data.hasImageAttachment) {
      return NextResponse.json({ error: "لطفاً راه‌حل متنی یا تصویر دست‌نویس خود را ارسال کنید" }, { status: 400 });
    }

    let targetQuestion = null;
    let topicId: number | null = null;
    let topicSlug = parsed.data.topicSlug || "kinematics-1d";

    if (parsed.data.questionId) {
      const [q] = await db
        .select()
        .from(questions)
        .where(eq(questions.id, parsed.data.questionId))
        .limit(1);
      if (q) {
        targetQuestion = q;
        topicId = q.topicId;
        const [t] = await db
          .select()
          .from(curriculumTopics)
          .where(eq(curriculumTopics.id, q.topicId))
          .limit(1);
        if (t) topicSlug = t.slug;
      }
    } else if (parsed.data.topicSlug) {
      const [t] = await db
        .select()
        .from(curriculumTopics)
        .where(eq(curriculumTopics.slug, parsed.data.topicSlug))
        .limit(1);
      if (t) topicId = t.id;
    }

    const result = gradeStudentSolution({
      submittedText: parsed.data.submittedText,
      expectedNumerical: targetQuestion?.numericalAnswer ?? parsed.data.expectedNumerical,
      expectedUnit: targetQuestion?.numericalUnit ?? parsed.data.expectedUnit,
      expectedFormulas: targetQuestion?.formulasUsed ?? [],
      solutionSummaryFa: targetQuestion
        ? targetQuestion.solutionSteps.map((s) => `${s.step} ${s.math ? `$${s.math}$` : ""}`).join("\n")
        : undefined,
      hasImageAttachment: parsed.data.hasImageAttachment,
    });

    const user = await getCurrentUser();
    let savedId: number | null = null;
    if (user) {
      const [sub] = await db
        .insert(submissions)
        .values({
          userId: user.id,
          questionId: targetQuestion?.id ?? null,
          topicId,
          submittedText: parsed.data.submittedText || "(تصویر دست‌نویس)",
          hasImageAttachment: parsed.data.hasImageAttachment,
          imageName: parsed.data.imageName ?? null,
          score: result.score,
          isCorrect: result.isCorrect,
          timeSpentSeconds: parsed.data.timeSpentSeconds,
          stepAnalysis: result.stepAnalysis,
          mathErrors: result.mathErrors,
          physicsErrors: result.physicsErrors,
          formulaErrors: result.formulaErrors,
          unitErrors: result.unitErrors,
          strengths: result.strengths,
          weaknesses: result.weaknesses,
          correctSolutionFa: result.correctSolutionFa,
          gradingMode: result.gradingMode,
        })
        .returning({ id: submissions.id });
      savedId = sub.id;
    }

    // Generate targeted remedial question when score < 80
    let remedialQuestion = null;
    if (result.score < 80) {
      remedialQuestion = generateParametricQuestion({
        topicSlug,
        difficulty: Math.max(1, (targetQuestion?.difficulty ?? 3) - 1),
        questionType: "computational",
      });
    }

    return NextResponse.json({
      submissionId: savedId,
      persisted: Boolean(user),
      result,
      remedialQuestion,
    });
  } catch (err) {
    console.error("grade error:", err);
    return NextResponse.json({ error: "خطا در تصحیح هوشمند پاسخ" }, { status: 500 });
  }
}
