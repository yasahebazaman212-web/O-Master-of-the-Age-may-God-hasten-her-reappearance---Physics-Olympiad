import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { questions, curriculumTopics } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const topicSlug = req.nextUrl.searchParams.get("topic");
  const difficulty = req.nextUrl.searchParams.get("difficulty");
  const qType = req.nextUrl.searchParams.get("type");
  const halliday = req.nextUrl.searchParams.get("halliday");
  const limit = Math.min(80, Number(req.nextUrl.searchParams.get("limit") || 30));

  const [allQuestions, allTopics] = await Promise.all([
    db.select().from(questions).orderBy(desc(questions.createdAt)).limit(150),
    db.select().from(curriculumTopics),
  ]);

  const topicById = new Map(allTopics.map((t) => [t.id, t]));
  const topicIdFilter = topicSlug && topicSlug !== "all"
    ? allTopics.find((t) => t.slug === topicSlug)?.id
    : undefined;

  const filtered = allQuestions
    .filter((q) => {
      if (topicIdFilter !== undefined && q.topicId !== topicIdFilter) return false;
      if (difficulty && difficulty !== "all" && q.difficulty !== Number(difficulty)) return false;
      if (qType && qType !== "all" && q.questionType !== qType) return false;
      if (halliday === "true" && !q.isHallidayInspired) return false;
      return true;
    })
    .slice(0, limit)
    .map((q) => ({
      ...q,
      topic: topicById.get(q.topicId) ?? null,
    }));

  // Also check if someone requested a specific topic slug with exact query
  if (topicSlug && topicSlug !== "all" && !topicIdFilter) {
    const _unused = eq;
    void _unused;
    return NextResponse.json({ questions: [], topics: allTopics });
  }

  return NextResponse.json({ questions: filtered, topics: allTopics });
}
