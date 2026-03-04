"use client";

import { create } from "zustand";
import type { DifficultyLevel, MorkBorgCharacter } from "@/types/mork-borg";

interface GameLogEntry {
  id: string;
  type:
    | "narration"
    | "player-action"
    | "dice-roll"
    | "combat"
    | "loot"
    | "misery"
    | "death"
    | "system"
    | "resolution";
  source: string;
  content: string;
  timestamp: number;
}

interface GameStore {
  // Setup state
  difficulty: DifficultyLevel;
  storyMarkdown: string;
  characterSetups: Array<{
    isHuman: boolean;
    autoGenerate: boolean;
    soulMd?: string;
    name?: string;
    class?: string;
  }>;

  // Game state
  isPlaying: boolean;
  isLoading: boolean;
  turnPhase: "waiting" | "narrating" | "acting" | "resolving";
  characters: MorkBorgCharacter[];
  humanPlayerId: string;
  gameLog: GameLogEntry[];
  miseryCount: number;
  turnNumber: number;
  isGameOver: boolean;
  gameOverReason: string;

  // Setup actions
  setDifficulty: (d: DifficultyLevel) => void;
  setStoryMarkdown: (s: string) => void;
  addCharacterSetup: () => void;
  removeCharacterSetup: (index: number) => void;
  updateCharacterSetup: (
    index: number,
    updates: Partial<GameStore["characterSetups"][0]>
  ) => void;

  // Game actions
  startGame: () => Promise<void>;
  requestNarration: () => Promise<void>;
  submitAction: (action: string) => Promise<void>;
  addLogEntry: (entry: Omit<GameLogEntry, "id" | "timestamp">) => void;
  updateCharacters: (characters: MorkBorgCharacter[]) => void;
  setGameOver: (reason: string) => void;
  resetGame: () => void;
}

// Parse SSE lines from a raw text stream, handling chunks that split across reads
function createSSEParser(onEvent: (data: unknown) => void) {
  let buffer = "";
  return {
    feed(chunk: string) {
      buffer += chunk;
      const parts = buffer.split("\n\n");
      // Last part may be incomplete — keep it in the buffer
      buffer = parts.pop() ?? "";
      for (const part of parts) {
        for (const line of part.split("\n")) {
          if (line.startsWith("data: ")) {
            try {
              onEvent(JSON.parse(line.slice(6)));
            } catch {
              // skip malformed JSON
            }
          }
        }
      }
    },
  };
}

export const useGameStore = create<GameStore>((set, get) => ({
  // Initial setup state
  difficulty: "standard",
  storyMarkdown: "",
  characterSetups: [
    { isHuman: true, autoGenerate: true },
    { isHuman: false, autoGenerate: true },
    { isHuman: false, autoGenerate: true },
  ],

  // Initial game state
  isPlaying: false,
  isLoading: false,
  turnPhase: "waiting",
  characters: [],
  humanPlayerId: "",
  gameLog: [],
  miseryCount: 0,
  turnNumber: 0,
  isGameOver: false,
  gameOverReason: "",

  // Setup actions
  setDifficulty: (d) => set({ difficulty: d }),
  setStoryMarkdown: (s) => set({ storyMarkdown: s }),

  addCharacterSetup: () =>
    set((state) => ({
      characterSetups: [
        ...state.characterSetups,
        { isHuman: false, autoGenerate: true },
      ],
    })),

  removeCharacterSetup: (index) =>
    set((state) => ({
      characterSetups: state.characterSetups.filter((_, i) => i !== index),
    })),

  updateCharacterSetup: (index, updates) =>
    set((state) => ({
      characterSetups: state.characterSetups.map((c, i) =>
        i === index ? { ...c, ...updates } : c
      ),
    })),

  // Game actions
  startGame: async () => {
    const { difficulty, storyMarkdown, characterSetups } = get();
    set({ isLoading: true });

    try {
      const res = await fetch("/api/game/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          difficulty,
          storyMarkdown: storyMarkdown || undefined,
          characters: characterSetups,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const state = data.state;
      set({
        isPlaying: true,
        characters: state.characters,
        humanPlayerId: state.humanPlayerId,
        turnNumber: state.turnNumber,
        miseryCount: state.miseryCount,
        gameLog: [],
        isLoading: false,
      });
    } catch (error) {
      console.error("Failed to start game:", error);
      set({ isLoading: false });
    }
  },

  requestNarration: async () => {
    set({ turnPhase: "narrating", isLoading: true });

    try {
      const res = await fetch("/api/game/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phase: "narration" }),
      });

      if (!res.ok) throw new Error("Failed to get narration");

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No reader");

      const decoder = new TextDecoder();
      let narrationBuffer = "";
      let narrationEntryId: string | null = null;

      const parser = createSSEParser((data: unknown) => {
        const event = data as { type: string; data?: unknown };

        switch (event.type) {
          case "narration-chunk":
            narrationBuffer += event.data as string;
            if (!narrationEntryId) {
              narrationEntryId = crypto.randomUUID();
              set((state) => ({
                gameLog: [
                  ...state.gameLog,
                  {
                    id: narrationEntryId!,
                    type: "narration" as const,
                    source: "dm-streaming",
                    content: narrationBuffer,
                    timestamp: Date.now(),
                  },
                ],
              }));
            } else {
              set((state) => ({
                gameLog: state.gameLog.map((entry) =>
                  entry.id === narrationEntryId
                    ? { ...entry, content: narrationBuffer }
                    : entry
                ),
              }));
            }
            break;

          case "step-boundary":
            // Tool was called between steps — just continue accumulating text
            break;

          case "narration-end":
            // Finalize: mark source as "dm" (not "dm-streaming")
            if (narrationEntryId) {
              set((state) => ({
                gameLog: state.gameLog.map((entry) =>
                  entry.id === narrationEntryId
                    ? { ...entry, source: "dm" }
                    : entry
                ),
                turnPhase: "acting" as const,
                isLoading: false,
              }));
            } else {
              set({ turnPhase: "acting", isLoading: false });
            }
            break;

          case "state-update": {
            const sd = event.data as Record<string, unknown> | null;
            if (sd) {
              set({
                characters: sd.characters as MorkBorgCharacter[],
                miseryCount: sd.miseryCount as number,
                turnNumber: sd.turnNumber as number,
              });
            }
            break;
          }

          case "game-over":
            set({
              isGameOver: true,
              gameOverReason: (event.data as { reason: string }).reason,
              isLoading: false,
            });
            break;
        }
      });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        parser.feed(decoder.decode(value, { stream: true }));
      }
    } catch (error) {
      console.error("Narration error:", error);
      set({ isLoading: false, turnPhase: "waiting" });
    }
  },

  submitAction: async (action: string) => {
    const { addLogEntry } = get();
    set({ turnPhase: "resolving", isLoading: true });

    addLogEntry({
      type: "player-action",
      source: "human",
      content: action,
    });

    try {
      const res = await fetch("/api/game/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phase: "action", action }),
      });

      if (!res.ok) throw new Error("Failed to submit action");

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No reader");

      const decoder = new TextDecoder();
      let resolutionBuffer = "";
      let resolutionEntryId: string | null = null;

      const parser = createSSEParser((data: unknown) => {
        const event = data as { type: string; data?: unknown };

        switch (event.type) {
          case "status":
            // Show status messages (e.g., "AI party members are deciding...")
            addLogEntry({
              type: "system",
              source: "system",
              content: event.data as string,
            });
            break;

          case "ai-action": {
            const aa = event.data as { name: string; action: string };
            addLogEntry({
              type: "player-action",
              source: aa.name,
              content: aa.action,
            });
            break;
          }

          case "resolution-chunk":
            resolutionBuffer += event.data as string;
            if (!resolutionEntryId) {
              resolutionEntryId = crypto.randomUUID();
              set((state) => ({
                gameLog: [
                  ...state.gameLog,
                  {
                    id: resolutionEntryId!,
                    type: "resolution" as const,
                    source: "dm",
                    content: resolutionBuffer,
                    timestamp: Date.now(),
                  },
                ],
              }));
            } else {
              set((state) => ({
                gameLog: state.gameLog.map((entry) =>
                  entry.id === resolutionEntryId
                    ? { ...entry, content: resolutionBuffer }
                    : entry
                ),
              }));
            }
            break;

          case "state-update": {
            const sd = event.data as Record<string, unknown> | null;
            if (sd) {
              set({
                characters: sd.characters as MorkBorgCharacter[],
                miseryCount: sd.miseryCount as number,
                turnNumber: sd.turnNumber as number,
              });
            }
            break;
          }

          case "game-over":
            set({
              isGameOver: true,
              gameOverReason: (event.data as { reason: string }).reason,
            });
            break;

          case "turn-complete":
            set({ turnPhase: "acting", isLoading: false });
            break;

          case "error":
            console.error("Server error:", event.data);
            set({ isLoading: false, turnPhase: "acting" });
            break;
        }
      });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        parser.feed(decoder.decode(value, { stream: true }));
      }
    } catch (error) {
      console.error("Action error:", error);
      set({ isLoading: false, turnPhase: "acting" });
    }
  },

  addLogEntry: (entry) =>
    set((state) => ({
      gameLog: [
        ...state.gameLog,
        {
          ...entry,
          id: crypto.randomUUID(),
          timestamp: Date.now(),
        },
      ],
    })),

  updateCharacters: (characters) => set({ characters }),

  setGameOver: (reason) =>
    set({ isGameOver: true, gameOverReason: reason }),

  resetGame: () =>
    set({
      isPlaying: false,
      isLoading: false,
      turnPhase: "waiting",
      characters: [],
      humanPlayerId: "",
      gameLog: [],
      miseryCount: 0,
      turnNumber: 0,
      isGameOver: false,
      gameOverReason: "",
    }),
}));
