import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { exams, questions, curriculumTopics } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";

export async function GET(
  _req: NextRequest,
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

  const qIds = exam.questionIds?.length ? exam.questionIds : [];
  const examQuestions =
    qIds.length > 0
      ? await db.select().from(questions).where(inArray(questions.id, qIds))
      : await db.select().from(questions).limit(6);

  const allTopics = await db.select().from(curriculumTopics);
  const topicMap = new Map(allTopics.map((t) => [t.id, t.titleFa]));

  return NextResponse.json({
    exam,
    questions: examQuestions.map((q) => ({
      id: q.id,
      topicTitle: topicMap.get(q.topicId) ?? "فیزیک",
      questionType: q.questionType,
      difficulty: q.difficulty,
      stemFa: q.stemFa,
      formulaHintLatex: q.formulaHintLatex,
      options: q.options,
      numericalUnit: q.numericalUnit,
    })),
  });
}
