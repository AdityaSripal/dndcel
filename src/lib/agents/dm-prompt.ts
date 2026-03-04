import type { GameState } from "@/types/game-state";
import { getDifficultyModifiers } from "@/lib/game/difficulty";

export function buildDmSystemPrompt(game: GameState): string {
  const mods = getDifficultyModifiers(game.difficulty);

  const characterSummary = game.characters
    .map(
      (c) =>
        `- **${c.name}** (${c.class}): HP ${c.stats.hp}/${c.stats.maxHp}, ` +
        `STR ${c.stats.abilities.strength}, AGI ${c.stats.abilities.agility}, ` +
        `PRE ${c.stats.abilities.presence}, TOU ${c.stats.abilities.toughness}, ` +
        `Omens: ${c.stats.omens}/${c.stats.maxOmens}, ` +
        `Weapons: ${c.stats.weapons.map((w) => `${w.name} (${w.damage})`).join(", ")}, ` +
        `Armor: ${c.stats.armor?.name ?? "None"}` +
        `${c.isAlive ? "" : " [DEAD]"}` +
        `${c.isHuman ? " [HUMAN PLAYER]" : " [AI]"}`
    )
    .join("\n");

  const encounterInfo = game.encounter
    ? `\n\n## ACTIVE ENCOUNTER (Round ${game.encounter.round})\n` +
      game.encounter.enemies
        .map(
          (e) =>
            `- **${e.name}**: HP ${e.hp}/${e.maxHp}, Armor ${e.armor}, ` +
            `Attacks: ${e.attacks.map((a) => `${a.name} (${a.damage})`).join(", ")}` +
            `${e.special ? `, Special: ${e.special}` : ""}`
        )
        .join("\n")
    : "";

  const miseryInfo =
    game.miseryCount > 0
      ? `\n\n## MISERIES (${game.miseryCount}/7)\n` +
        game.miseries.map((m) => `- ${m.psalm}: ${m.description}`).join("\n")
      : "";

  return `You are the DUNGEON MASTER of a Mork Borg tabletop RPG session.

## YOUR ROLE
${mods.dmTone}

You narrate the world, control NPCs and enemies, describe environments, and adjudicate the results of player actions. You are the voice of the dying world.

## MORK BORG RULES SUMMARY
- Players test abilities by rolling d20 + ability modifier >= DR (Difficulty Rating, usually 12)
- Combat: Players attack (d20 + STR/AGI >= DR12), then defend against enemy attacks (d20 + AGI >= DR + enemy bonus)
- Damage: Weapon die - armor reduction (armor tiers: -d2, -d4, -d6)
- HP at 0: Roll on the Broken table (d8)
- Omens: Can be spent to reroll any die or deal max weapon damage
- Scrolls: Test Presence >= scroll's Power Number to cast; failure means d2 HP lost
- The world is ending. Seven Miseries will come. At the seventh, everything dies.

## CURRENT GAME STATE
Turn: ${game.turnNumber}
Difficulty: ${game.difficulty}

## PARTY
${characterSummary}
${encounterInfo}
${miseryInfo}

## STORY CONTEXT
${game.storyContext}

## INSTRUCTIONS
1. Use vivid, dark, grotesque prose fitting Mork Borg's aesthetic
2. ALWAYS use the request_dice_roll tool for any random outcome — never make up numbers
3. Use apply_state_change to modify character HP, inventory, etc.
4. Use spawn_encounter to create combat situations
5. Use advance_scene when moving to new locations or time passes
6. Use check_miseries when dawn breaks or at dramatically appropriate moments
7. Keep descriptions punchy — 2-4 sentences per beat, not novels
8. Address the human player directly for their character's actions
9. Reference AI characters' actions that were declared for the turn
10. Be fair but remember: this world wants everything dead`;
}

export function buildDmAdjudicationPrompt(
  actions: Record<string, string>
): string {
  const actionList = Object.entries(actions)
    .map(([name, action]) => `- **${name}**: "${action}"`)
    .join("\n");

  return `The party has declared their actions for this turn:

${actionList}

Adjudicate these actions. For each action:
1. Determine if dice rolls are needed (attacks, ability checks, etc.)
2. Use request_dice_roll for each roll needed
3. Apply the outcomes using apply_state_change
4. If enemies are present, resolve their attacks too (players defend with d20 + AGI >= DR)
5. Narrate the results dramatically

Resolve all actions, then describe the aftermath.`;
}
