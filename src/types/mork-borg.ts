// Mork Borg specific types and constants

export type AbilityName = "strength" | "agility" | "presence" | "toughness";

export interface AbilityScores {
  strength: number;
  agility: number;
  presence: number;
  toughness: number;
}

export type CharacterClass =
  | "fanged-deserter"
  | "gutterborn-scum"
  | "esoteric-hermit"
  | "wretched-royalty"
  | "heretical-priest"
  | "occult-herbmaster"
  | "pale-one";

export interface Weapon {
  name: string;
  damage: string; // dice notation e.g. "1d6"
  description?: string;
  twoHanded?: boolean;
}

export interface Armor {
  name: string;
  tier: number; // -d2, -d4, -d6 damage reduction (1, 2, 3)
  description?: string;
}

export interface Scroll {
  name: string;
  description: string;
  powerNumber: number; // DR to cast
  fumbleEffect?: string;
}

export interface Item {
  name: string;
  description?: string;
  uses?: number; // -1 for unlimited
}

export interface CharacterStats {
  hp: number;
  maxHp: number;
  omens: number;
  maxOmens: number;
  abilities: AbilityScores;
  armor?: Armor;
  weapons: Weapon[];
  scrolls: Scroll[];
  inventory: Item[];
  silver: number;
  powers: number; // times per day powers can be used
}

export interface MorkBorgCharacter {
  id: string;
  name: string;
  class: CharacterClass;
  description: string;
  traits: string[];
  stats: CharacterStats;
  soulMd?: string; // raw SOUL.md content
  isAlive: boolean;
  isHuman: boolean;
}

export interface Enemy {
  id: string;
  name: string;
  description: string;
  hp: number;
  maxHp: number;
  armor: number; // flat damage reduction
  attacks: { name: string; damage: string; special?: string }[];
  morale: number; // DR for morale check
  special?: string;
}

export interface Encounter {
  enemies: Enemy[];
  description: string;
  inProgress: boolean;
  round: number;
}

export type MiseryType =
  | "quake"
  | "flood"
  | "plague"
  | "war"
  | "famine"
  | "darkness"
  | "madness";

export interface Misery {
  type: MiseryType;
  psalm: string;
  description: string;
  triggered: boolean;
}

export type DifficultyLevel = "merciful" | "standard" | "brutal" | "impossible";

export interface DiceRoll {
  notation: string; // e.g. "1d20", "2d6+3"
  results: number[];
  modifier: number;
  total: number;
  purpose: string;
}

// Broken table results (when HP hits 0)
export type BrokenResult =
  | "death"
  | "unconscious"
  | "broken-limb"
  | "blinded"
  | "infected"
  | "internal-bleeding"
  | "barely-alive";

// Loot rarity
export type LootRarity = "common" | "uncommon" | "rare" | "legendary";
