import { cookies } from "next/headers";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { eq, and, gt } from "drizzle-orm";

export const SESSION_COOKIE_NAME = "poai_session";

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: string;
  grade: string;
  targetOlympiad: string;
  dailyFreeMinutes: number;
  mathLevel: number;
  physicsLevel: number;
  avatarInitials: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: number): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14); // 14 days
  await db.insert(sessions).values({
    id: token,
    userId,
    expiresAt,
  });
  return token;
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.id, token)).catch(() => {});
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        grade: users.grade,
        targetOlympiad: users.targetOlympiad,
        dailyFreeMinutes: users.dailyFreeMinutes,
        mathLevel: users.mathLevel,
        physicsLevel: users.physicsLevel,
        avatarInitials: users.avatarInitials,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.id, token), gt(sessions.expiresAt, new Date())))
      .limit(1);

    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "د";
  const parts = trimmed.split(/\s+/);
  return parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : trimmed.slice(0, 2);
}
