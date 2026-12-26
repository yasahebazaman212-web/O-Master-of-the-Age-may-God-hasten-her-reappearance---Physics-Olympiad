import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { chatThreads, chatMessages } from "@/db/schema";
import { eq, asc, and } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { generateTutorReply } from "@/lib/ai-engine";

export async function GET(req: NextRequest) {
  const threadId = Number(req.nextUrl.searchParams.get("threadId"));
  const user = await getCurrentUser();
  if (!user || !Number.isFinite(threadId)) {
    return NextResponse.json({ messages: [] });
  }
  const [thread] = await db
    .select()
    .from(chatThreads)
    .where(and(eq(chatThreads.id, threadId), eq(chatThreads.userId, user.id)))
    .limit(1);
  if (!thread) {
    return NextResponse.json({ messages: [] });
  }
  const msgs = await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.threadId, thread.id))
    .orderBy(asc(chatMessages.createdAt));

  return NextResponse.json({ thread, messages: msgs });
}

const chatSchema = z.object({
  threadId: z.number().int().optional().nullable(),
  persona: z.string().default("physics_prof"),
  message: z.string().min(1, "پیام نمی‌تواند خالی باشد").max(3000),
  hintsOnly: z.boolean().optional(),
  depthMode: z
    .enum(["normal", "simpler", "deeper", "similar_question", "check_solution"])
    .optional(),
  attachmentMeta: z
    .object({
      name: z.string(),
      type: z.string(),
      size: z.number(),
      extractedPreview: z.string().optional(),
    })
    .optional()
    .nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "ورودی نامعتبر است" }, { status: 400 });
    }

    const user = await getCurrentUser();
    const aiReply = await generateTutorReply({
      persona: parsed.data.persona,
      userMessage: parsed.data.message,
      hintsOnly: parsed.data.hintsOnly,
      depthMode: parsed.data.depthMode,
      hasAttachment: Boolean(parsed.data.attachmentMeta),
      attachmentName: parsed.data.attachmentMeta?.name,
    });

    if (!user) {
      // Guest chat works interactively without persisting to a user account
      return NextResponse.json({
        persisted: false,
        userMsg: {
          id: Date.now(),
          role: "user",
          content: parsed.data.message,
          attachmentMeta: parsed.data.attachmentMeta ?? null,
          createdAt: new Date().toISOString(),
        },
        assistantMsg: {
          id: Date.now() + 1,
          role: "assistant",
          content: aiReply.content,
          latexSnippet: aiReply.latexSnippet ?? null,
          metadata: {
            sources: aiReply.sources,
            formulas: aiReply.formulas,
            scientificLevel: aiReply.scientificLevel,
            mode: aiReply.mode,
            hintsOnly: aiReply.hintsOnly,
            confidenceNote: aiReply.confidenceNote,
          },
          createdAt: new Date().toISOString(),
        },
      });
    }

    let threadId = parsed.data.threadId ?? null;
    if (threadId) {
      const [exists] = await db
        .select()
        .from(chatThreads)
        .where(and(eq(chatThreads.id, threadId), eq(chatThreads.userId, user.id)))
        .limit(1);
      if (!exists) threadId = null;
    }

    if (!threadId) {
      const [newThread] = await db
        .insert(chatThreads)
        .values({
          userId: user.id,
          titleFa: parsed.data.message.slice(0, 48),
          persona: parsed.data.persona,
        })
        .returning();
      threadId = newThread.id;
    } else {
      await db
        .update(chatThreads)
        .set({ persona: parsed.data.persona, updatedAt: new Date() })
        .where(eq(chatThreads.id, threadId));
    }

    const [userMsg] = await db
      .insert(chatMessages)
      .values({
        threadId,
        role: "user",
        content: parsed.data.message,
        attachmentMeta: parsed.data.attachmentMeta ?? null,
      })
      .returning();

    const [assistantMsg] = await db
      .insert(chatMessages)
      .values({
        threadId,
        role: "assistant",
        content: aiReply.content,
        latexSnippet: aiReply.latexSnippet ?? null,
        metadata: {
          sources: aiReply.sources,
          formulas: aiReply.formulas,
          scientificLevel: aiReply.scientificLevel,
          mode: aiReply.mode,
          hintsOnly: aiReply.hintsOnly,
          confidenceNote: aiReply.confidenceNote,
        },
      })
      .returning();

    return NextResponse.json({
      persisted: true,
      threadId,
      userMsg,
      assistantMsg,
    });
  } catch (err) {
    console.error("tutor chat error:", err);
    return NextResponse.json({ error: "خطا در پردازش پیام معلم هوش مصنوعی" }, { status: 500 });
  }
}
