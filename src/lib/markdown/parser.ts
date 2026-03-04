import type { CharacterClass } from "@/types/mork-borg";

export interface ParsedSoul {
  name?: string;
  class?: CharacterClass;
  personality?: string;
  backstory?: string;
  quirks?: string[];
  voice?: string; // how they speak
  goals?: string[];
  fears?: string[];
  relationships?: string;
  rawContent: string;
}

export function parseSoulMd(content: string): ParsedSoul {
  const result: ParsedSoul = { rawContent: content };

  const sections = extractSections(content);

  for (const [heading, body] of Object.entries(sections)) {
    const key = heading.toLowerCase().trim();
    const value = body.trim();

    if (key.includes("name")) {
      result.name = value.split("\n")[0].trim();
    } else if (key.includes("class")) {
      const classMap: Record<string, CharacterClass> = {
        "fanged deserter": "fanged-deserter",
        "gutterborn scum": "gutterborn-scum",
        "esoteric hermit": "esoteric-hermit",
        "wretched royalty": "wretched-royalty",
        "heretical priest": "heretical-priest",
        "occult herbmaster": "occult-herbmaster",
        "pale one": "pale-one",
      };
      const normalized = value.split("\n")[0].toLowerCase().trim();
      result.class = classMap[normalized] || undefined;
    } else if (key.includes("personality")) {
      result.personality = value;
    } else if (key.includes("backstory") || key.includes("history") || key.includes("background")) {
      result.backstory = value;
    } else if (key.includes("quirk")) {
      result.quirks = extractList(value);
    } else if (key.includes("voice") || key.includes("speech")) {
      result.voice = value;
    } else if (key.includes("goal") || key.includes("motivation")) {
      result.goals = extractList(value);
    } else if (key.includes("fear") || key.includes("phobia")) {
      result.fears = extractList(value);
    } else if (key.includes("relationship")) {
      result.relationships = value;
    }
  }

  return result;
}

function extractSections(markdown: string): Record<string, string> {
  const sections: Record<string, string> = {};
  const lines = markdown.split("\n");
  let currentHeading = "_preamble";
  let currentBody: string[] = [];

  for (const line of lines) {
    const headingMatch = line.match(/^#{1,3}\s+(.+)/);
    if (headingMatch) {
      if (currentBody.length > 0) {
        sections[currentHeading] = currentBody.join("\n");
      }
      currentHeading = headingMatch[1];
      currentBody = [];
    } else {
      currentBody.push(line);
    }
  }

  if (currentBody.length > 0) {
    sections[currentHeading] = currentBody.join("\n");
  }

  return sections;
}

function extractList(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.replace(/^[-*]\s*/, "").trim())
    .filter((line) => line.length > 0);
}
