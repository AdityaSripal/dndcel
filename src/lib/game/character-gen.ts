import { roll, rollAbility, pickRandom } from "./dice";
import { getDifficultyModifiers } from "./difficulty";
import type {
  MorkBorgCharacter,
  CharacterClass,
  CharacterStats,
  DifficultyLevel,
  Weapon,
  Armor,
  Scroll,
} from "@/types/mork-borg";
import names from "../../../assets/tables/names.json";
import weapons from "../../../assets/tables/weapons.json";
import armor from "../../../assets/tables/armor.json";
import scrolls from "../../../assets/tables/scrolls.json";
import traits from "../../../assets/tables/traits.json";

const CLASSES: CharacterClass[] = [
  "fanged-deserter",
  "gutterborn-scum",
  "esoteric-hermit",
  "wretched-royalty",
  "heretical-priest",
  "occult-herbmaster",
  "pale-one",
];

const CLASS_DESCRIPTIONS: Record<CharacterClass, string> = {
  "fanged-deserter":
    "A feral ex-soldier with filed teeth and a taste for raw meat.",
  "gutterborn-scum":
    "Born in filth, raised by rats. Cunning and utterly without morals.",
  "esoteric-hermit":
    "Lived alone in the wastes for years. Knows things others don't. Mostly mad.",
  "wretched-royalty":
    "A fallen noble clinging to tattered finery and delusions of grandeur.",
  "heretical-priest":
    "Excommunicated. Still prays, but to things that actually listen.",
  "occult-herbmaster":
    "Brews tinctures from poisonous fungi. Healer or poisoner — depends on the day.",
  "pale-one":
    "Albino, sunlight-averse, disturbingly calm. Sees things others cannot.",
};

function generateName(): string {
  const first = pickRandom(names.firstNames);
  const last = pickRandom(names.lastNames);
  return `${first} ${last}`;
}

function generateTraits(): string[] {
  return [
    pickRandom(traits.terrible_traits),
    pickRandom(traits.broken_bodies),
    pickRandom(traits.bad_habits),
  ];
}

function generateWeapon(): Weapon {
  return pickRandom(weapons) as Weapon;
}

function generateArmor(): Armor {
  const r = roll("1d4", "armor").total;
  // 1-2: no armor, 3: light, 4: medium
  const tierIndex = r <= 2 ? 0 : r === 3 ? 1 : 2;
  return armor[tierIndex] as Armor;
}

function maybeScroll(): Scroll | null {
  // 25% chance of starting with a scroll
  if (roll("1d4", "scroll check").total === 1) {
    return pickRandom(scrolls) as Scroll;
  }
  return null;
}

export function generateCharacter(
  difficulty: DifficultyLevel,
  isHuman: boolean,
  overrides?: {
    name?: string;
    class?: CharacterClass;
  }
): MorkBorgCharacter {
  const mods = getDifficultyModifiers(difficulty);
  const charClass = overrides?.class ?? pickRandom(CLASSES);
  const charName = overrides?.name ?? generateName();

  const baseHp = Math.max(1, roll("1d8", "HP").total + mods.hpBonus);
  const hp = Math.max(1, Math.round(baseHp * mods.hpMultiplier));

  const omenDie = charClass === "heretical-priest" ? "1d4" : "1d2";
  const omens = roll(omenDie, "omens").total;

  const weapon = generateWeapon();
  const charArmor = generateArmor();
  const scroll = maybeScroll();

  const stats: CharacterStats = {
    hp,
    maxHp: hp,
    omens,
    maxOmens: omens,
    abilities: {
      strength: rollAbility() + mods.abilityBonus,
      agility: rollAbility() + mods.abilityBonus,
      presence: rollAbility() + mods.abilityBonus,
      toughness: rollAbility() + mods.abilityBonus,
    },
    armor: charArmor.tier > 0 ? charArmor : undefined,
    weapons: [weapon],
    scrolls: scroll ? [scroll] : [],
    inventory: [
      { name: "Waterskin", uses: 4 },
      { name: "Dried meat", uses: 3 },
      { name: "Torches", uses: 6 },
    ],
    silver: roll("2d6", "starting silver").total * 10,
    powers: charClass === "esoteric-hermit" ? 2 : 0,
  };

  return {
    id: crypto.randomUUID(),
    name: charName,
    class: charClass,
    description: CLASS_DESCRIPTIONS[charClass],
    traits: generateTraits(),
    stats,
    isAlive: true,
    isHuman,
  };
}
