import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { curriculumDomains, curriculumTopics, lessons, lessonProgress } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const domainFilter = req.nextUrl.searchParams.get("domain");
  const user = await getCurrentUser();

  const [domains, topics, allLessons, progressRows] = await Promise.all([
    db.select().from(curriculumDomains).orderBy(asc(curriculumDomains.orderIndex)),
    db.select().from(curriculumTopics).orderBy(asc(curriculumTopics.orderIndex)),
    db
      .select({
        id: lessons.id,
        topicId: lessons.topicId,
        slug: lessons.slug,
        titleFa: lessons.titleFa,
        difficulty: lessons.difficulty,
        stageIndex: lessons.stageIndex,
        estimatedMinutes: lessons.estimatedMinutes,
        isAiGenerated: lessons.isAiGenerated,
      })
      .from(lessons),
    user
      ? db.select().from(lessonProgress).where(eq(lessonProgress.userId, user.id))
      : Promise.resolve([]),
  ]);

  const progressMap = new Map(progressRows.map((p) => [p.lessonId, p]));

  const filteredDomains = domainFilter
    ? domains.filter((d) => d.slug === domainFilter)
    : domains;

  const result = filteredDomains.map((d) => ({
    ...d,
    topics: topics
      .filter((t) => t.domainId === d.id)
      .map((t) => {
        const topicLessons = allLessons
          .filter((l) => l.topicId === t.id)
          .map((l) => ({
            ...l,
            progress: progressMap.get(l.id) ?? null,
          }));
        const avgMastery =
          topicLessons.length > 0
            ? Math.round(
                topicLessons.reduce((acc, l) => acc + (l.progress?.masteryScore ?? 0), 0) /
                  topicLessons.length
              )
            : 0;
        return {
          ...t,
          lessons: topicLessons,
          masteryScore: avgMastery,
        };
      }),
  }));

  return NextResponse.json({ domains: result });
}
