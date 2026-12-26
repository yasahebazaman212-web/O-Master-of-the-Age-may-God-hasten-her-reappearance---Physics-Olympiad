import { NextResponse } from "next/server";
import { getAiEngineStatus } from "@/lib/ai-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getAiEngineStatus());
}
