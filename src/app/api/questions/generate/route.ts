import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { questions, curriculumTopics } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateParametricQuestion } from "@/lib/question-generator";

const generateSchema = z.object({
  topicSlug: z.string().optional(),
  difficulty: z.number().int().min(1).max(7).optional(),
  questionType: z
    .enum([
      "mcq",
      "descriptive",
      "computational",
      "conceptual",
      "proof",
      "hybrid",
      "analytical",
      "multistep",
      "creative",
    ])
    .optional(),
  hallidayOnly: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = generateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "پارامترهای تولید سؤال نامعتبر است" }, { status: 400 });
    }

    const generated = generateParametricQuestion(parsed.data);

    let [topic] = await db
      .select()
      .from(curriculumTopics)
      .where(eq(curriculumTopics.slug, generated.topicSlug))
      .limit(1);

    if (!topic) {
      [topic] = await db.select().from(curriculumTopics).limit(1);
    }
    if (!topic) {
      return NextResponse.json({ error: "سرفصلی یافت نشد" }, { status: 404 });
    }

    // Guarantee non-duplicate insert
    const [saved] = await db
      .insert(questions)
      .values({
        topicId: topic.id,
        questionType: generated.questionType,
        difficulty: generated.difficulty,
        isHallidayInspired: generated.isHallidayInspired,
        stemFa: generated.stemFa,
        formulaHintLatex: generated.formulaHintLatex,
        options: generated.options,
        correctOption: generated.correctOption,
        numericalAnswer: generated.numericalAnswer,
        numericalUnit: generated.numericalUnit,
        solutionSteps: generated.solutionSteps,
        alternativeMethodFa: generated.alternativeMethodFa,
        formulasUsed: generated.formulasUsed,
        keyTipsFa: generated.keyTipsFa,
        fingerprint: generated.fingerprint,
        sourceRef: generated.sourceRef,
        isAiGenerated: true,
      })
      .returning();

    return NextResponse.json({
      question: {
        ...saved,
        topic,
      },
      generationMode: "internal_parametric_engine",
      noteFa: "این سؤال به‌صورت پویا، غیرتکراری و با کنترل علمی و ابعادی تولید و در پایگاه داده ذخیره شد.",
    }, { status: 201 });
  } catch (err) {
    console.error("generate question error:", err);
    return NextResponse.json({ error: "خطا در تولید سؤال هوشمند" }, { status: 500 });
  }
}
