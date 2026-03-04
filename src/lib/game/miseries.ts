import { rollD } from "./dice";
import { getDifficultyModifiers } from "./difficulty";
import type { DifficultyLevel, Misery, DiceRoll } from "@/types/mork-borg";
import miseriesTable from "../../../assets/tables/miseries.json";

export interface MiseryCheckResult {
  triggered: boolean;
  roll: DiceRoll;
  misery?: Misery;
  totalMiseries: number;
  worldEnds: boolean;
}

export function checkForMisery(
  difficulty: DifficultyLevel,
  currentMiseryCount: number
): MiseryCheckResult {
  const mods = getDifficultyModifiers(difficulty);
  const dieSides = parseInt(mods.miseriesDie.split("d")[1]);
  const miseryRoll = rollD(dieSides, "misery check");

  if (miseryRoll.total === 1 && currentMiseryCount < miseriesTable.length) {
    const miseryData = miseriesTable[currentMiseryCount];
    const misery: Misery = {
      type: miseryData.type as Misery["type"],
      psalm: miseryData.psalm,
      description: miseryData.description,
      triggered: true,
    };

    const newCount = currentMiseryCount + 1;
    return {
      triggered: true,
      roll: miseryRoll,
      misery,
      totalMiseries: newCount,
      worldEnds: newCount >= 7,
    };
  }

  return {
    triggered: false,
    roll: miseryRoll,
    totalMiseries: currentMiseryCount,
    worldEnds: false,
  };
}

export function getMiseryEffects(misery: Misery): string {
  const effects: Record<string, string> = {
    quake:
      "All structures within sight collapse. DR14 Agility test or take d6 damage from falling debris.",
    flood:
      "Water rises knee-deep. Movement halved. Torches extinguished. Things swim in the murk.",
    plague:
      "Each character tests Toughness DR12 each dawn. Failure: d4 damage and disadvantage on all tests.",
    war: "d4 berserkers attack the party. They fight to the death.",
    famine:
      "All food is destroyed or spoiled. Healing is halved. Starvation begins (d2 damage per day without food).",
    darkness:
      "Torches only illuminate 5 feet. All Presence tests at -2. Things lurk just outside the light.",
    madness: "THE WORLD ENDS. ALL IS DARKNESS AND TEETH.",
  };
  return effects[misery.type] || misery.description;
}
