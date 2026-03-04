import type { DifficultyLevel } from "@/types/mork-borg";

export interface DifficultyModifiers {
  // Character bonuses
  abilityBonus: number;
  hpMultiplier: number;
  hpBonus: number;
  // Enemy scaling
  enemyHpMultiplier: number;
  enemyDamageMultiplier: number;
  // Loot
  lootQualityBonus: number;
  scrollChanceMultiplier: number;
  // Miseries
  miseriesDie: string; // die rolled each dawn
  // DM tone injection
  dmTone: string;
}

const DIFFICULTY_PRESETS: Record<DifficultyLevel, DifficultyModifiers> = {
  merciful: {
    abilityBonus: 1,
    hpMultiplier: 1.5,
    hpBonus: 2,
    enemyHpMultiplier: 0.75,
    enemyDamageMultiplier: 0.75,
    lootQualityBonus: 1,
    scrollChanceMultiplier: 1.5,
    miseriesDie: "1d10",
    dmTone: `You are a somewhat forgiving Dungeon Master. Death is still possible but give players opportunities to escape and recover. The world is dark but there is faint hope. Allow creative solutions. Be generous with loot and healing opportunities.`,
  },
  standard: {
    abilityBonus: 0,
    hpMultiplier: 1.0,
    hpBonus: 0,
    enemyHpMultiplier: 1.0,
    enemyDamageMultiplier: 1.0,
    lootQualityBonus: 0,
    scrollChanceMultiplier: 1.0,
    miseriesDie: "1d6",
    dmTone: `You are a fair but harsh Dungeon Master. The world of Mork Borg is dying and everything reflects that decay. Combat is dangerous, death is real, and the dice decide fate. Reward cleverness but punish foolishness.`,
  },
  brutal: {
    abilityBonus: -1,
    hpMultiplier: 0.8,
    hpBonus: -1,
    enemyHpMultiplier: 1.25,
    enemyDamageMultiplier: 1.25,
    lootQualityBonus: -1,
    scrollChanceMultiplier: 0.5,
    miseriesDie: "1d4",
    dmTone: `You are a cruel Dungeon Master. This world HATES the players. Traps are everywhere, enemies are relentless, and mercy is a weakness. Every victory should cost something. Describe injuries, suffering, and horror in visceral detail. The apocalypse is eager.`,
  },
  impossible: {
    abilityBonus: -2,
    hpMultiplier: 0.6,
    hpBonus: -2,
    enemyHpMultiplier: 1.5,
    enemyDamageMultiplier: 1.5,
    lootQualityBonus: -2,
    scrollChanceMultiplier: 0.25,
    miseriesDie: "1d2",
    dmTone: `You are a SADISTIC Dungeon Master. This is not a game — it is an execution. Every room is a death trap. Every NPC is treacherous. Every rest is interrupted. The Miseries come fast and without mercy. You WANT to kill these characters. The world is ending NOW and it's taking everyone with it. Describe everything with maximum horror and grotesque detail.`,
  },
};

export function getDifficultyModifiers(
  level: DifficultyLevel
): DifficultyModifiers {
  return DIFFICULTY_PRESETS[level];
}

export function getDifficultyLabel(level: DifficultyLevel): string {
  const labels: Record<DifficultyLevel, string> = {
    merciful: "Merciful",
    standard: "Standard",
    brutal: "Brutal",
    impossible: "Impossible",
  };
  return labels[level];
}

export function getDifficultyDescription(level: DifficultyLevel): string {
  const descriptions: Record<DifficultyLevel, string> = {
    merciful:
      "For those who want to experience the story. Death is possible but unlikely if you're careful.",
    standard:
      "The world is dying and so might you. Fair but harsh. This is how Mork Borg was meant to be played.",
    brutal:
      "The world hates you personally. Expect multiple character deaths. Not recommended for your first game.",
    impossible:
      "A death sentence. The DM is actively trying to kill you. For masochists only.",
  };
  return descriptions[level];
}
