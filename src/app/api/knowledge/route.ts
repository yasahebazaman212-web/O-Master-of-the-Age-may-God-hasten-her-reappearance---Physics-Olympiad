import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { knowledgeSources } from "@/db/schema";
import { desc } from "drizzle-orm";
import { getAiEngineStatus } from "@/lib/ai-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  const sources = await db
    .select()
    .from(knowledgeSources)
    .orderBy(desc(knowledgeSources.createdAt));
  return NextResponse.json({ sources, aiStatus: getAiEngineStatus() });
}

const addSourceSchema = z.object({
  titleFa: z.string().min(3, "عنوان باید حداقل ۳ حرف باشد").max(160),
  sourceType: z.enum(["book", "note", "pdf_text", "formula", "exam_question", "olympiad_archive"]),
  domainSlug: z.string().min(1).default("mechanics"),
  topicSlug: z.string().optional(),
  edition: z.string().optional(),
  chapterRef: z.string().optional(),
  contentFa: z.string().min(15, "محتوای علمی باید حداقل ۱۵ کاراکتر باشد").max(12000),
  formulasLatex: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = addSourceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "اطلاعات منبع علمی نامعتبر است" },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(knowledgeSources)
      .values({
        titleFa: parsed.data.titleFa.trim(),
        sourceType: parsed.data.sourceType,
        domainSlug: parsed.data.domainSlug,
        topicSlug: parsed.data.topicSlug ?? null,
        edition: parsed.data.edition ?? "",
        chapterRef: parsed.data.chapterRef ?? "",
        contentFa: parsed.data.contentFa.trim(),
        formulasLatex: parsed.data.formulasLatex.filter(Boolean),
        tags: parsed.data.tags.filter(Boolean),
        verified: true,
      })
      .returning();

    return NextResponse.json({ source: created }, { status: 201 });
  } catch (err) {
    console.error("knowledge add error:", err);
    return NextResponse.json({ error: "خطا در افزودن منبع به پایگاه دانش RAG" }, { status: 500 });
  }
}
