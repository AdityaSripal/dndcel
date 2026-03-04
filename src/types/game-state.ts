import type {
  MorkBorgCharacter,
  DifficultyLevel,
  Encounter,
  Misery,
  DiceRoll,
} from "./mork-borg";

export type GamePhase = "setup" | "playing" | "ended";
export type TurnPhase =
  | "dm-narration"
  | "player-actions"
  | "adjudication"
  | "resolution";

export interface GameEvent {
  id: string;
  timestamp: number;
  type:
    | "narration"
    | "player-action"
    | "dice-roll"
    | "combat"
    | "loot"
    | "misery"
    | "death"
    | "system";
  source: string; // "dm", character id, or "system"
  content: string;
  diceRolls?: DiceRoll[];
  metadata?: Record<string, unknown>;
}

export interface GameState {
  id: string;
  phase: GamePhase;
  turnPhase: TurnPhase;
  turnNumber: number;
  difficulty: DifficultyLevel;
  characters: MorkBorgCharacter[];
  humanPlayerId: string; // which character the human controls
  encounter?: Encounter;
  miseries: Misery[];
  miseryCount: number; // 0-7, at 7 the world ends
  storyContext: string; // the story seed / active narrative context
  eventLog: GameEvent[];
  pendingActions: Map<string, string>; // characterId -> action text
}

export interface AgentConversation {
  agentId: string;
  role: "dm" | "player";
  characterId?: string;
  messages: AgentMessage[];
  systemPrompt: string;
}

export interface AgentMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

// SSE event types streamed to the browser
export type SSEEventType =
  | "narration-start"
  | "narration-chunk"
  | "narration-end"
  | "player-action"
  | "dice-roll"
  | "state-update"
  | "turn-complete"
  | "error";

export interface SSEEvent {
  type: SSEEventType;
  data: unknown;
}

// Setup configuration from the UI
export interface GameSetupConfig {
  difficulty: DifficultyLevel;
  storyMarkdown?: string; // user-uploaded or selected story
  storyId?: string; // pre-made story ID
  characters: CharacterSetup[];
}

export interface CharacterSetup {
  isHuman: boolean;
  soulMd?: string; // uploaded SOUL.md content
  autoGenerate: boolean; // generate from tables
  name?: string;
  class?: string;
}

// Tool calls that DM/player agents can make
export type ToolName =
  | "request_dice_roll"
  | "apply_state_change"
  | "spawn_encounter"
  | "advance_scene"
  | "check_miseries"
  | "declare_action";

export interface ToolCall {
  name: ToolName;
  arguments: Record<string, unknown>;
}

export interface ToolResult {
  name: ToolName;
  result: unknown;
  success: boolean;
  error?: string;
}
