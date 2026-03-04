import { NextResponse } from "next/server";
import { initializeGame, getSerializedState } from "@/lib/agents/orchestrator";
import type { GameSetupConfig } from "@/types/game-state";

export async function POST(request: Request) {
  try {
    const config: GameSetupConfig = await request.json();

    if (!config.characters || config.characters.length === 0) {
      return NextResponse.json(
        { error: "At least one character is required" },
        { status: 400 }
      );
    }

    if (!config.difficulty) {
      config.difficulty = "standard";
    }

    await initializeGame(config);
    const state = getSerializedState();

    return NextResponse.json({ success: true, state });
  } catch (error) {
    console.error("Failed to start game:", error);
    return NextResponse.json(
      { error: "Failed to start game" },
      { status: 500 }
    );
  }
}
