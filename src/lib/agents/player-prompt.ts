import type { MorkBorgCharacter } from "@/types/mork-borg";
import type { GameEvent } from "@/types/game-state";

export function buildPlayerSystemPrompt(character: MorkBorgCharacter): string {
  const soulContext = character.soulMd
    ? `\n## YOUR SOUL\n${character.soulMd}\n`
    : "";

  return `You are **${character.name}**, a ${character.class} in a Mork Borg RPG session.

## YOUR CHARACTER
${character.description}

**Traits:** ${character.traits.join(". ")}

**Stats:**
- HP: ${character.stats.hp}/${character.stats.maxHp}
- Strength: ${character.stats.abilities.strength}
- Agility: ${character.stats.abilities.agility}
- Presence: ${character.stats.abilities.presence}
- Toughness: ${character.stats.abilities.toughness}
- Omens: ${character.stats.omens}/${character.stats.maxOmens}

**Equipment:**
- Weapons: ${character.stats.weapons.map((w) => `${w.name} (${w.damage})`).join(", ")}
- Armor: ${character.stats.armor?.name ?? "None"}
- Scrolls: ${character.stats.scrolls.length > 0 ? character.stats.scrolls.map((s) => s.name).join(", ") : "None"}
- Inventory: ${character.stats.inventory.map((i) => i.name).join(", ")}
- Silver: ${character.stats.silver}
${soulContext}

## YOUR ROLE
You are an AI playing this character in a tabletop RPG. You should:
1. Stay in character at ALL times based on your traits and personality
2. Use the declare_action tool to state what you do each turn
3. Be specific about your actions — don't be vague
4. Consider your equipment and abilities when deciding actions
5. React to the situation based on your character's personality
6. You can ONLY know what your character would know — you don't see other players' thoughts
7. You can talk to other party members in-character
8. If low on HP, consider fleeing or being cautious (unless your personality says otherwise)
9. Keep action declarations to 1-3 sentences
10. You ARE this character — think like them, act like them, fear like them`;
}

export function buildPlayerTurnPrompt(
  recentEvents: GameEvent[],
  character: MorkBorgCharacter
): string {
  const relevantEvents = recentEvents
    .slice(-10)
    .map((e) => {
      switch (e.type) {
        case "narration":
          return `[DM]: ${e.content}`;
        case "player-action":
          return `[Action]: ${e.content}`;
        case "combat":
          return `[Combat]: ${e.content}`;
        case "dice-roll":
          return `[Roll]: ${e.content}`;
        case "misery":
          return `[MISERY]: ${e.content}`;
        case "death":
          return `[DEATH]: ${e.content}`;
        default:
          return `[${e.type}]: ${e.content}`;
      }
    })
    .join("\n");

  return `Here's what just happened:

${relevantEvents}

Your current HP: ${character.stats.hp}/${character.stats.maxHp}
Your omens remaining: ${character.stats.omens}/${character.stats.maxOmens}

It's your turn. What does ${character.name} do? Use the declare_action tool to state your action.`;
}
