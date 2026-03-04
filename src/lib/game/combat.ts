import { roll, rollD, pickRandom } from "./dice";
import type { MorkBorgCharacter, Enemy, BrokenResult, DiceRoll } from "@/types/mork-borg";
import brokenTable from "../../../assets/tables/broken-table.json";

export interface InitiativeResult {
  order: { id: string; name: string; type: "player" | "enemy"; roll: DiceRoll }[];
}

export function rollInitiative(
  characters: MorkBorgCharacter[],
  enemies: Enemy[]
): InitiativeResult {
  const entries = [
    ...characters
      .filter((c) => c.isAlive)
      .map((c) => ({
        id: c.id,
        name: c.name,
        type: "player" as const,
        roll: rollD(6, `initiative for ${c.name}`),
      })),
    ...enemies.map((e) => ({
      id: e.id,
      name: e.name,
      type: "enemy" as const,
      roll: rollD(6, `initiative for ${e.name}`),
    })),
  ];

  entries.sort((a, b) => b.roll.total - a.roll.total);
  return { order: entries };
}

export function rollBrokenTable(): {
  result: BrokenResult;
  description: string;
  roll: DiceRoll;
} {
  const diceRoll = rollD(8, "broken table");
  const entry = brokenTable.find((e) => e.roll === diceRoll.total) ??
    brokenTable[brokenTable.length - 1];
  return {
    result: entry.result as BrokenResult,
    description: entry.description,
    roll: diceRoll,
  };
}

export function checkMorale(enemy: Enemy): {
  flees: boolean;
  roll: DiceRoll;
} {
  // Roll 2d6, if total > morale, enemy flees
  const moraleRoll = roll("2d6", `morale check for ${enemy.name}`);
  return {
    flees: moraleRoll.total > enemy.morale,
    roll: moraleRoll,
  };
}

export function calculateDamage(
  damageNotation: string,
  armorTier: number
): { rawDamage: DiceRoll; armorReduction: DiceRoll | null; finalDamage: number } {
  const rawDamage = roll(damageNotation, "damage");
  let armorReduction: DiceRoll | null = null;
  let reduction = 0;

  if (armorTier > 0) {
    const armorDie = armorTier === 1 ? "1d2" : armorTier === 2 ? "1d4" : "1d6";
    armorReduction = roll(armorDie, "armor reduction");
    reduction = armorReduction.total;
  }

  return {
    rawDamage,
    armorReduction,
    finalDamage: Math.max(0, rawDamage.total - reduction),
  };
}

export function generateEnemyAction(enemy: Enemy): {
  attackName: string;
  damage: string;
  special?: string;
} {
  const attack = pickRandom(enemy.attacks);
  return {
    attackName: attack.name,
    damage: attack.damage,
    special: attack.special,
  };
}
