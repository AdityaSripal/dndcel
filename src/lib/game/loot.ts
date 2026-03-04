import { roll, rollD, pickRandom, pickRandomWeighted } from "./dice";
import { getDifficultyModifiers } from "./difficulty";
import type { DifficultyLevel, Weapon, Scroll, Item, LootRarity } from "@/types/mork-borg";
import weapons from "../../../assets/tables/weapons.json";
import scrolls from "../../../assets/tables/scrolls.json";

interface LootDrop {
  silver: number;
  weapons: Weapon[];
  scrolls: Scroll[];
  items: Item[];
  rarity: LootRarity;
}

const GENERIC_ITEMS: Item[] = [
  { name: "Rope (30 ft)", uses: -1 },
  { name: "Torch", uses: 3 },
  { name: "Healing herbs", uses: 1, description: "Restore d4 HP" },
  { name: "Lock picks", uses: 3 },
  { name: "Holy water", uses: 1, description: "d8 damage to undead" },
  { name: "Bandage", uses: 2, description: "Stop bleeding" },
  { name: "Caltrops", uses: 1, description: "Slow pursuers" },
  { name: "Grappling hook", uses: -1 },
  { name: "Dried rations", uses: 5 },
  { name: "Oil flask", uses: 1, description: "Fuel or fire" },
  { name: "Bear trap", uses: 1, description: "d6 damage, immobilize" },
  { name: "Poison vial", uses: 1, description: "d4 damage over d4 rounds" },
];

export function generateLoot(difficulty: DifficultyLevel): LootDrop {
  const mods = getDifficultyModifiers(difficulty);

  // Determine rarity based on roll + difficulty
  const rarityRoll = rollD(20, "loot rarity").total + mods.lootQualityBonus;
  let rarity: LootRarity;
  if (rarityRoll <= 8) rarity = "common";
  else if (rarityRoll <= 14) rarity = "uncommon";
  else if (rarityRoll <= 18) rarity = "rare";
  else rarity = "legendary";

  const loot: LootDrop = {
    silver: 0,
    weapons: [],
    scrolls: [],
    items: [],
    rarity,
  };

  // Silver
  switch (rarity) {
    case "common":
      loot.silver = roll("2d6", "silver").total;
      break;
    case "uncommon":
      loot.silver = roll("4d6", "silver").total * 5;
      break;
    case "rare":
      loot.silver = roll("6d6", "silver").total * 10;
      break;
    case "legendary":
      loot.silver = roll("8d6", "silver").total * 20;
      break;
  }

  // Items
  const itemCount =
    rarity === "common"
      ? 1
      : rarity === "uncommon"
        ? 2
        : rarity === "rare"
          ? 3
          : 4;

  for (let i = 0; i < itemCount; i++) {
    // Decide what kind of item
    const typeRoll = rollD(10, "item type").total;

    if (typeRoll <= 5) {
      loot.items.push(pickRandom(GENERIC_ITEMS));
    } else if (typeRoll <= 8) {
      loot.weapons.push(pickRandom(weapons) as Weapon);
    } else {
      // Scroll - modified by difficulty
      const scrollChance = rollD(4, "scroll chance").total;
      if (scrollChance <= Math.ceil(4 * mods.scrollChanceMultiplier)) {
        loot.scrolls.push(pickRandom(scrolls) as Scroll);
      } else {
        loot.items.push(pickRandom(GENERIC_ITEMS));
      }
    }
  }

  return loot;
}

export function describeLoot(loot: LootDrop): string {
  const parts: string[] = [];

  if (loot.silver > 0) {
    parts.push(`${loot.silver} silver`);
  }
  for (const w of loot.weapons) {
    parts.push(`${w.name} (${w.damage})`);
  }
  for (const s of loot.scrolls) {
    parts.push(`Scroll: ${s.name}`);
  }
  for (const i of loot.items) {
    parts.push(i.name);
  }

  return parts.join(", ");
}
