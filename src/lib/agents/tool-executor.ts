import { roll, rollD, testDR } from "@/lib/game/dice";
import {
  getGame,
  damageCharacter,
  healCharacter,
  setEncounter,
  addMisery,
  addEvent,
  setPendingAction,
} from "@/lib/game/state";
import { getDifficultyModifiers } from "@/lib/game/difficulty";
import type { AbilityName, Enemy, Encounter, DiceRoll, MiseryType } from "@/types/mork-borg";
import type { ToolResult } from "@/types/game-state";
import miseries from "../../../assets/tables/miseries.json";

export function executeDmTool(
  toolName: string,
  args: Record<string, unknown>
): ToolResult {
  const game = getGame();
  if (!game) return { name: toolName as ToolResult["name"], result: null, success: false, error: "No active game" };

  switch (toolName) {
    case "request_dice_roll": {
      const notation = args.notation as string;
      const purpose = args.purpose as string;
      const targetDr = args.target_dr as number | undefined;
      const characterId = args.character_id as string | undefined;
      const abilityMod = args.ability_modifier as AbilityName | undefined;

      let modifier = 0;
      if (characterId && abilityMod) {
        const char = game.characters.find((c) => c.id === characterId);
        if (char) {
          modifier = char.stats.abilities[abilityMod];
        }
      }

      let diceResult: DiceRoll;
      let success: boolean | undefined;

      if (targetDr) {
        const test = testDR(targetDr, modifier, purpose);
        diceResult = test.roll;
        success = test.success;
      } else {
        diceResult = roll(notation, purpose);
        if (modifier !== 0) {
          diceResult.modifier += modifier;
          diceResult.total += modifier;
        }
      }

      addEvent("dice-roll", "dm", `${purpose}: rolled ${diceResult.notation} = ${diceResult.total}${success !== undefined ? (success ? " (SUCCESS)" : " (FAILURE)") : ""}`, [diceResult]);

      return {
        name: "request_dice_roll",
        result: { ...diceResult, success },
        success: true,
      };
    }

    case "apply_state_change": {
      const charId = args.character_id as string;
      const changeType = args.change_type as string;
      const value = args.value as number | string;
      const description = args.description as string;

      const char = game.characters.find((c) => c.id === charId);
      if (!char) return { name: "apply_state_change", result: null, success: false, error: `Character ${charId} not found` };

      switch (changeType) {
        case "damage":
          damageCharacter(charId, value as number);
          addEvent("combat", "dm", description);
          break;
        case "heal":
          healCharacter(charId, value as number);
          addEvent("system", "dm", description);
          break;
        case "death":
          char.isAlive = false;
          char.stats.hp = 0;
          addEvent("death", "dm", description);
          break;
        case "add_item":
          char.stats.inventory.push({ name: value as string });
          addEvent("loot", "dm", description);
          break;
        case "remove_item": {
          const idx = char.stats.inventory.findIndex(
            (i) => i.name === (value as string)
          );
          if (idx >= 0) char.stats.inventory.splice(idx, 1);
          addEvent("system", "dm", description);
          break;
        }
        case "add_silver":
          char.stats.silver += value as number;
          addEvent("loot", "dm", description);
          break;
        case "remove_silver":
          char.stats.silver = Math.max(0, char.stats.silver - (value as number));
          addEvent("system", "dm", description);
          break;
        case "use_omen":
          if (char.stats.omens > 0) {
            char.stats.omens--;
            addEvent("system", "dm", description);
          }
          break;
        case "add_scroll":
          char.stats.scrolls.push({
            name: value as string,
            description: "",
            powerNumber: 10,
          });
          addEvent("loot", "dm", description);
          break;
        case "status_effect":
          addEvent("combat", "dm", description);
          break;
      }

      return {
        name: "apply_state_change",
        result: { characterId: charId, changeType, value },
        success: true,
      };
    }

    case "spawn_encounter": {
      const enemyData = args.enemies as Enemy[];
      const description = args.description as string;
      const mods = getDifficultyModifiers(game.difficulty);

      const enemies: Enemy[] = enemyData.map((e) => ({
        ...e,
        id: crypto.randomUUID(),
        hp: Math.max(1, Math.round(e.hp * mods.enemyHpMultiplier)),
        maxHp: Math.max(1, Math.round(e.hp * mods.enemyHpMultiplier)),
      }));

      const encounter: Encounter = {
        enemies,
        description,
        inProgress: true,
        round: 1,
      };

      setEncounter(encounter);
      addEvent("combat", "dm", description);

      return {
        name: "spawn_encounter",
        result: { encounter },
        success: true,
      };
    }

    case "advance_scene": {
      const sceneDescription = args.scene_description as string;
      const timePasses = args.time_passes as boolean | undefined;

      if (game.encounter?.inProgress) {
        setEncounter(undefined);
      }

      addEvent("narration", "dm", sceneDescription);

      let miseryResult = null;
      if (timePasses) {
        miseryResult = checkMiseries("A new dawn breaks");
      }

      return {
        name: "advance_scene",
        result: { sceneDescription, miseryResult },
        success: true,
      };
    }

    case "check_miseries": {
      const reason = args.reason as string;
      return checkMiseries(reason);
    }

    default:
      return {
        name: toolName as ToolResult["name"],
        result: null,
        success: false,
        error: `Unknown tool: ${toolName}`,
      };
  }
}

function checkMiseries(reason: string): ToolResult {
  const game = getGame();
  if (!game) return { name: "check_miseries", result: null, success: false, error: "No active game" };

  const mods = getDifficultyModifiers(game.difficulty);
  const miseryRoll = rollD(
    parseInt(mods.miseriesDie.split("d")[1]),
    "misery check"
  );

  // On a 1, a misery occurs
  if (miseryRoll.total === 1) {
    const nextMiseryIndex = game.miseryCount;
    if (nextMiseryIndex < miseries.length) {
      const misery = miseries[nextMiseryIndex];
      addMisery({
        type: misery.type as MiseryType,
        psalm: misery.psalm,
        description: misery.description,
        triggered: true,
      });
      addEvent(
        "misery",
        "system",
        `${misery.psalm}: ${misery.description}`,
        [miseryRoll]
      );
      return {
        name: "check_miseries",
        result: {
          triggered: true,
          misery,
          roll: miseryRoll,
          totalMiseries: game.miseryCount,
        },
        success: true,
      };
    }
  }

  return {
    name: "check_miseries",
    result: { triggered: false, roll: miseryRoll },
    success: true,
  };
}

export function executePlayerTool(
  toolName: string,
  args: Record<string, unknown>,
  characterId: string
): ToolResult {
  if (toolName !== "declare_action") {
    return {
      name: toolName as ToolResult["name"],
      result: null,
      success: false,
      error: `Unknown player tool: ${toolName}`,
    };
  }

  const action = args.action as string;
  setPendingAction(characterId, action);
  addEvent("player-action", characterId, action);

  return {
    name: "declare_action",
    result: { characterId, action },
    success: true,
  };
}
