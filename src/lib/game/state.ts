import type { GameState, GameEvent } from "@/types/game-state";
import type {
  MorkBorgCharacter,
  DifficultyLevel,
  Encounter,
  Misery,
  DiceRoll,
} from "@/types/mork-borg";

// In-memory game state store (one game at a time for now)
let currentGame: GameState | null = null;

export function createGame(
  difficulty: DifficultyLevel,
  characters: MorkBorgCharacter[],
  storyContext: string,
  humanPlayerId: string
): GameState {
  const game: GameState = {
    id: crypto.randomUUID(),
    phase: "playing",
    turnPhase: "dm-narration",
    turnNumber: 0,
    difficulty,
    characters,
    humanPlayerId,
    miseries: [],
    miseryCount: 0,
    storyContext,
    eventLog: [],
    pendingActions: new Map(),
  };
  currentGame = game;
  return game;
}

export function getGame(): GameState | null {
  return currentGame;
}

export function addEvent(
  type: GameEvent["type"],
  source: string,
  content: string,
  diceRolls?: DiceRoll[],
  metadata?: Record<string, unknown>
): GameEvent {
  if (!currentGame) throw new Error("No active game");
  const event: GameEvent = {
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    type,
    source,
    content,
    diceRolls,
    metadata,
  };
  currentGame.eventLog.push(event);
  return event;
}

export function advanceTurnPhase(): void {
  if (!currentGame) throw new Error("No active game");
  const phases: GameState["turnPhase"][] = [
    "dm-narration",
    "player-actions",
    "adjudication",
    "resolution",
  ];
  const currentIdx = phases.indexOf(currentGame.turnPhase);
  if (currentIdx === phases.length - 1) {
    // New turn
    currentGame.turnNumber++;
    currentGame.turnPhase = "dm-narration";
  } else {
    currentGame.turnPhase = phases[currentIdx + 1];
  }
}

export function updateCharacter(
  characterId: string,
  updates: Partial<MorkBorgCharacter>
): void {
  if (!currentGame) throw new Error("No active game");
  const idx = currentGame.characters.findIndex((c) => c.id === characterId);
  if (idx === -1) throw new Error(`Character ${characterId} not found`);
  currentGame.characters[idx] = { ...currentGame.characters[idx], ...updates };
}

export function damageCharacter(characterId: string, damage: number): void {
  if (!currentGame) throw new Error("No active game");
  const char = currentGame.characters.find((c) => c.id === characterId);
  if (!char) throw new Error(`Character ${characterId} not found`);

  const newHp = Math.max(0, char.stats.hp - damage);
  char.stats.hp = newHp;

  if (newHp <= 0) {
    char.isAlive = false;
  }
}

export function healCharacter(characterId: string, amount: number): void {
  if (!currentGame) throw new Error("No active game");
  const char = currentGame.characters.find((c) => c.id === characterId);
  if (!char) throw new Error(`Character ${characterId} not found`);
  char.stats.hp = Math.min(char.stats.maxHp, char.stats.hp + amount);
}

export function setEncounter(encounter: Encounter | undefined): void {
  if (!currentGame) throw new Error("No active game");
  currentGame.encounter = encounter;
}

export function addMisery(misery: Misery): void {
  if (!currentGame) throw new Error("No active game");
  currentGame.miseries.push(misery);
  currentGame.miseryCount++;
  if (currentGame.miseryCount >= 7) {
    currentGame.phase = "ended";
    addEvent(
      "misery",
      "system",
      "THE SEVENTH MISERY. The world ends. SHE rises. HE devours. All is darkness and teeth."
    );
  }
}

export function setPendingAction(
  characterId: string,
  action: string
): void {
  if (!currentGame) throw new Error("No active game");
  currentGame.pendingActions.set(characterId, action);
}

export function clearPendingActions(): void {
  if (!currentGame) throw new Error("No active game");
  currentGame.pendingActions.clear();
}

export function getAllPendingActions(): Map<string, string> {
  if (!currentGame) throw new Error("No active game");
  return currentGame.pendingActions;
}

export function getAliveCharacters(): MorkBorgCharacter[] {
  if (!currentGame) return [];
  return currentGame.characters.filter((c) => c.isAlive);
}

export function isGameOver(): boolean {
  if (!currentGame) return true;
  if (currentGame.phase === "ended") return true;
  return currentGame.characters.filter((c) => c.isAlive).length === 0;
}

// Serialize state for sending to browser (Maps -> objects)
export function serializeGameState(game: GameState): Record<string, unknown> {
  return {
    ...game,
    pendingActions: Object.fromEntries(game.pendingActions),
  };
}

// Restore game state from serialized form
export function deserializeGameState(
  data: Record<string, unknown>
): GameState {
  const state = data as unknown as GameState;
  state.pendingActions = new Map(
    Object.entries(
      (data.pendingActions as Record<string, string>) ?? {}
    )
  );
  return state;
}
