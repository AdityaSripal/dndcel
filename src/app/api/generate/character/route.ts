import { NextResponse } from "next/server";
import { generateCharacter } from "@/lib/game/character-gen";
import type { DifficultyLevel, CharacterClass } from "@/types/mork-borg";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const difficulty = (body.difficulty as DifficultyLevel) || "standard";
    const isHuman = body.isHuman ?? false;
    const name = body.name as string | undefined;
    const charClass = body.class as CharacterClass | undefined;

    const character = generateCharacter(difficulty, isHuman, {
      name,
      class: charClass,
    });

    return NextResponse.json({ character });
  } catch (error) {
    console.error("Character generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate character" },
      { status: 500 }
    );
  }
}
