import { NextResponse } from "next/server";
import { db } from "@/db";
import { exams, examAttempts } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  const allExams = await db.select().from(exams);
  const attempts = user
    ? await db
        .select()
        .from(examAttempts)
        .where(eq(examAttempts.userId, user.id))
        .orderBy(desc(examAttempts.startedAt))
    : [];

  return NextResponse.json({ exams: allExams, attempts });
}
