"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useGameStore } from "@/stores/game-store";
import { GameLog } from "@/components/game/GameLog";
import { ActionInput } from "@/components/game/ActionInput";
import { CharacterCard } from "@/components/character/CharacterCard";
import { MiseriesTracker } from "@/components/game/MiseriesTracker";

export default function GamePage() {
  const router = useRouter();
  const {
    isPlaying,
    isLoading,
    turnPhase,
    characters,
    humanPlayerId,
    gameLog,
    miseryCount,
    turnNumber,
    isGameOver,
    gameOverReason,
    requestNarration,
    submitAction,
    resetGame,
  } = useGameStore();

  // Redirect if no active game
  useEffect(() => {
    if (!isPlaying && !isGameOver) {
      router.push("/setup");
    }
  }, [isPlaying, isGameOver, router]);

  // Auto-request narration only on first turn (opening scene)
  const narrationRequested = useRef(false);
  useEffect(() => {
    if (
      isPlaying &&
      turnPhase === "waiting" &&
      turnNumber === 0 &&
      !isLoading &&
      !isGameOver &&
      !narrationRequested.current
    ) {
      narrationRequested.current = true;
      requestNarration();
    }
  }, [isPlaying, turnPhase, turnNumber, isLoading, isGameOver, requestNarration]);

  const handleAction = (action: string) => {
    submitAction(action);
  };

  const handleReset = () => {
    resetGame();
    router.push("/setup");
  };

  if (!isPlaying && !isGameOver) return null;

  return (
    <div className="h-screen flex">
      {/* Sidebar — Characters */}
      <aside className="w-64 border-r border-border bg-card/50 flex flex-col overflow-y-auto p-3 gap-3">
        <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
          Turn {turnNumber}
        </div>

        <MiseriesTracker count={miseryCount} />

        <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider mt-2">
          Party
        </div>

        {characters.map((char) => (
          <CharacterCard
            key={char.id}
            character={char}
            isHuman={char.id === humanPlayerId}
          />
        ))}

        <div className="mt-auto pt-3 border-t border-border">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="w-full text-xs font-mono text-muted-foreground hover:text-blood"
          >
            ABANDON GAME
          </Button>
        </div>
      </aside>

      {/* Main area — Game log + action input */}
      <main className="flex-1 flex flex-col">
        {/* Header bar */}
        <header className="h-10 border-b border-border flex items-center px-4 bg-card/30">
          <span className="text-xs font-mono text-sickly">DNDCEL</span>
          <span className="text-xs font-mono text-muted-foreground ml-2">
            {turnPhase === "narrating"
              ? "// DM is speaking..."
              : turnPhase === "acting"
                ? "// Your turn — what do you do?"
                : turnPhase === "resolving"
                  ? "// Resolving actions..."
                  : "// Waiting..."}
          </span>
          {isGameOver && (
            <span className="text-xs font-mono text-blood ml-auto animate-pulse-blood">
              GAME OVER
            </span>
          )}
        </header>

        {/* Game log */}
        <GameLog entries={gameLog} />

        {/* Game over overlay */}
        {isGameOver && (
          <div className="p-6 border-t border-blood bg-blood/10 text-center">
            <h2 className="text-2xl font-bold text-blood text-glow-red font-mono mb-2">
              THE END
            </h2>
            <p className="text-sm text-bone/80 mb-4">{gameOverReason}</p>
            <Button
              onClick={handleReset}
              className="bg-sickly text-background hover:bg-sickly/90 font-mono"
            >
              TRY AGAIN (YOU WON&apos;T SURVIVE)
            </Button>
          </div>
        )}

        {/* Action input */}
        {!isGameOver && (
          <ActionInput
            onSubmit={handleAction}
            disabled={turnPhase !== "acting" || isLoading}
            isWaiting={turnPhase !== "acting"}
          />
        )}
      </main>
    </div>
  );
}
