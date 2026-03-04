import { NextResponse } from "next/server";
import { getSerializedState } from "@/lib/agents/orchestrator";

export async function GET() {
  const state = getSerializedState();
  if (!state) {
    return NextResponse.json(
      { error: "No active game" },
      { status: 404 }
    );
  }
  return NextResponse.json({ state });
}
