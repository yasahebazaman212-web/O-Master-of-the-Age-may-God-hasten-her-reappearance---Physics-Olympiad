import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { curriculumTopics, lessons, questions, knowledgeSources } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  if (!q) {
    return NextResponse.json({ topics: [], lessons: [], questions: [], sources: [] });
  }

  const [allTopics, allLessons, allQuestions, allSources] = await Promise.all([
    db.select().from(curriculumTopics),
    db.select({ id: lessons.id, slug: lessons.slug, titleFa: lessons.titleFa, difficulty: lessons.difficulty }).from(lessons),
    db.select({ id: questions.id, stemFa: questions.stemFa, difficulty: questions.difficulty, questionType: questions.questionType }).from(questions).limit(60),
    db.select({ id: knowledgeSources.id, titleFa: knowledgeSources.titleFa, chapterRef: knowledgeSources.chapterRef, domainSlug: knowledgeSources.domainSlug }).from(knowledgeSources).limit(40),
  ]);

  return NextResponse.json({
    topics: allTopics
      .filter((t) => `${t.titleFa} ${t.descriptionFa} ${t.slug}`.toLowerCase().includes(q))
      .slice(0, 6)
      .map((t) => ({ id: t.id, slug: t.slug, titleFa: t.titleFa, descriptionFa: t.descriptionFa })),
    lessons: allLessons
      .filter((l) => l.titleFa.toLowerCase().includes(q))
      .slice(0, 6),
    questions: allQuestions
      .filter((item) => item.stemFa.toLowerCase().includes(q))
      .slice(0, 5),
    sources: allSources
      .filter((s) => `${s.titleFa} ${s.chapterRef}`.toLowerCase().includes(q))
      .slice(0, 5),
  });
}
