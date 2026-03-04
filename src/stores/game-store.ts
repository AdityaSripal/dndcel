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

      const processStream = async () => {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const text = decoder.decode(value, { stream: true });
          const lines = text.split("\n");

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const data = JSON.parse(line.slice(6));

            switch (data.type) {
              case "narration-chunk":
                narrationBuffer += data.data;
                // Update the last narration entry or create one
                set((state) => {
                  const log = [...state.gameLog];
                  const lastEntry = log[log.length - 1];
                  if (lastEntry?.type === "narration" && lastEntry.source === "dm-streaming") {
                    lastEntry.content = narrationBuffer;
                  } else {
                    log.push({
                      id: crypto.randomUUID(),
                      type: "narration",
                      source: "dm-streaming",
                      content: narrationBuffer,
                      timestamp: Date.now(),
                    });
                  }
                  return { gameLog: log };
                });
                break;

              case "narration-end":
                // Finalize the narration entry
                set((state) => {
                  const log = [...state.gameLog];
                  const lastEntry = log[log.length - 1];
                  if (lastEntry?.source === "dm-streaming") {
                    lastEntry.source = "dm";
                  }
                  return { gameLog: log, turnPhase: "acting", isLoading: false };
                });
                break;

              case "state-update":
                if (data.data) {
                  set({
                    characters: data.data.characters,
                    miseryCount: data.data.miseryCount,
                    turnNumber: data.data.turnNumber,
                  });
                }
                break;

              case "game-over":
                set({
                  isGameOver: true,
                  gameOverReason: data.data.reason,
                  isLoading: false,
                });
                break;
            }
          }
        }
      };

      await processStream();
    } catch (error) {
      console.error("Narration error:", error);
      set({ isLoading: false, turnPhase: "waiting" });
    }
  },

  submitAction: async (action: string) => {
    const { addLogEntry } = get();
    set({ turnPhase: "resolving", isLoading: true });

    // Add human action to log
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

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        const lines = text.split("\n");

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = JSON.parse(line.slice(6));

          switch (data.type) {
            case "resolution":
              addLogEntry({
                type: "resolution",
                source: "dm",
                content: data.data,
              });
              break;

            case "tool-result":
              // Log notable tool results
              if (data.data.name === "request_dice_roll") {
                addLogEntry({
                  type: "dice-roll",
                  source: "system",
                  content: JSON.stringify(data.data.result),
                });
              }
              break;

            case "state-update":
              if (data.data) {
                set({
                  characters: data.data.characters,
                  miseryCount: data.data.miseryCount,
                  turnNumber: data.data.turnNumber,
                });
              }
              break;

            case "game-over":
              set({
                isGameOver: true,
                gameOverReason: data.data.reason,
              });
              break;

            case "turn-complete":
              set({ turnPhase: "waiting", isLoading: false });
              break;
          }
        }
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
