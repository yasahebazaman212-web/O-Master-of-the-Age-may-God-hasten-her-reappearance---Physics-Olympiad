import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { chatThreads } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ threads: [], guest: true });
  }
  const threads = await db
    .select()
    .from(chatThreads)
    .where(eq(chatThreads.userId, user.id))
    .orderBy(desc(chatThreads.updatedAt));
  return NextResponse.json({ threads, guest: false });
}

const createSchema = z.object({
  titleFa: z.string().min(2).max(120).default("گفت‌وگوی جدید فیزیک"),
  persona: z.string().default("physics_prof"),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "برای ذخیره تاریخچه گفت‌وگو، وارد حساب شوید" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "اطلاعات نامعتبر است" }, { status: 400 });
  }
  const [thread] = await db
    .insert(chatThreads)
    .values({
      userId: user.id,
      titleFa: parsed.data.titleFa,
      persona: parsed.data.persona,
    })
    .returning();
  return NextResponse.json({ thread }, { status: 201 });
}
