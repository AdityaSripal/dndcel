import { NextResponse } from "next/server";
import { generateText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const theme = body.theme || "dungeon crawl";
    const difficulty = body.difficulty || "standard";

    const result = await generateText({
      model: anthropic("claude-sonnet-4-20250514"),
      system: `You are a Mork Borg story writer. Generate dark, grotesque adventure seeds for a dying world. Keep it to 2-3 paragraphs. Be specific about locations, NPCs, and initial hooks. The tone should match Mork Borg's nihilistic punk aesthetic.`,
      prompt: `Generate a ${theme} adventure seed for a ${difficulty} difficulty Mork Borg session. Include:
1. A compelling hook that draws the party in
2. A location with a dark secret
3. An antagonist or threat
4. A potential reward (corrupted, cursed, or bittersweet)`,
    });

    return NextResponse.json({ story: result.text });
  } catch (error) {
    console.error("Story generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate story" },
      { status: 500 }
    );
  }
}
