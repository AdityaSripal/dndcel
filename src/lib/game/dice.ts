import { webcrypto } from "crypto";
import type { DiceRoll } from "@/types/mork-borg";

function cryptoRandom(max: number): number {
  const array = new Uint32Array(1);
  webcrypto.getRandomValues(array);
  return (array[0] % max) + 1;
}

// Parse dice notation like "2d6+3", "1d20", "d4", "3d8-1"
function parseNotation(notation: string): {
  count: number;
  sides: number;
  modifier: number;
} {
  const match = notation.match(/^(\d*)d(\d+)([+-]\d+)?$/i);
  if (!match) throw new Error(`Invalid dice notation: ${notation}`);
  return {
    count: match[1] ? parseInt(match[1]) : 1,
    sides: parseInt(match[2]),
    modifier: match[3] ? parseInt(match[3]) : 0,
  };
}

export function roll(notation: string, purpose: string = ""): DiceRoll {
  const { count, sides, modifier } = parseNotation(notation);
  const results: number[] = [];
  for (let i = 0; i < count; i++) {
    results.push(cryptoRandom(sides));
  }
  const total = results.reduce((sum, r) => sum + r, 0) + modifier;
  return { notation, results, modifier, total, purpose };
}

export function rollAbility(): number {
  // Mork Borg: 3d6, map to modifier -3 to +3
  const r = roll("3d6", "ability");
  const total = r.total;
  if (total <= 4) return -3;
  if (total <= 6) return -2;
  if (total <= 8) return -1;
  if (total <= 12) return 0;
  if (total <= 14) return 1;
  if (total <= 16) return 2;
  return 3;
}

export function rollD(sides: number, purpose: string = ""): DiceRoll {
  return roll(`1d${sides}`, purpose);
}

export function rollD20(purpose: string = ""): DiceRoll {
  return roll("1d20", purpose);
}

// Test against DR (Difficulty Rating). Roll d20 >= DR = success
export function testDR(
  dr: number,
  modifier: number,
  purpose: string
): { success: boolean; roll: DiceRoll } {
  const r = rollD20(purpose);
  const adjusted = r.total + modifier;
  return { success: adjusted >= dr, roll: r };
}

export function pickRandom<T>(array: T[]): T {
  const index = cryptoRandom(array.length) - 1;
  return array[index];
}

export function pickRandomWeighted<T>(
  items: { item: T; weight: number }[]
): T {
  const totalWeight = items.reduce((sum, i) => sum + i.weight, 0);
  const array = new Uint32Array(1);
  webcrypto.getRandomValues(array);
  let target = (array[0] / 0xffffffff) * totalWeight;
  for (const { item, weight } of items) {
    target -= weight;
    if (target <= 0) return item;
  }
  return items[items.length - 1].item;
}
