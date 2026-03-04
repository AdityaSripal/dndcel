"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useGameStore } from "@/stores/game-store";
import { DifficultyPicker } from "@/components/setup/DifficultyPicker";
import { CharacterSetupCard } from "@/components/setup/CharacterSetupCard";
import { StorySetup } from "@/components/setup/StorySetup";

export default function SetupPage() {
  const router = useRouter();
  const {
    difficulty,
    storyMarkdown,
    characterSetups,
    isLoading,
    setDifficulty,
    setStoryMarkdown,
    addCharacterSetup,
    removeCharacterSetup,
    updateCharacterSetup,
    startGame,
  } = useGameStore();

  const handleStart = async () => {
    await startGame();
    router.push("/game");
  };

  const hasHuman = characterSetups.some((c) => c.isHuman);

  return (
    <div className="min-h-screen p-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-sickly text-glow-yellow font-mono">
          PREPARE TO DIE
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure your party and their doom.
        </p>
      </div>

      <div className="space-y-8">
        {/* Difficulty */}
        <DifficultyPicker value={difficulty} onChange={setDifficulty} />

        {/* Story */}
        <StorySetup value={storyMarkdown} onChange={setStoryMarkdown} />

        {/* Characters */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-mono text-muted-foreground uppercase tracking-wider">
              Party ({characterSetups.length}/6)
            </h3>
            {characterSetups.length < 6 && (
              <Button
                variant="outline"
                size="sm"
                onClick={addCharacterSetup}
                className="text-xs font-mono border-border"
              >
                + ADD CHARACTER
              </Button>
            )}
          </div>

          <div className="space-y-3">
            {characterSetups.map((setup, i) => (
              <CharacterSetupCard
                key={i}
                index={i}
                setup={setup}
                onUpdate={(updates) => updateCharacterSetup(i, updates)}
                onRemove={() => removeCharacterSetup(i)}
                canRemove={characterSetups.length > 1}
              />
            ))}
          </div>

          {!hasHuman && (
            <p className="text-xs text-blood font-mono">
              Warning: No human player selected. Mark one character as
              &quot;YOU&quot;.
            </p>
          )}
        </div>

        {/* Start */}
        <div className="pt-4 border-t border-border">
          <Button
            onClick={handleStart}
            disabled={isLoading || !hasHuman || characterSetups.length === 0}
            className="w-full py-6 text-lg font-bold font-mono bg-sickly text-background hover:bg-sickly/90 disabled:opacity-30"
          >
            {isLoading ? "SUMMONING DARKNESS..." : "BEGIN THE DESCENT"}
          </Button>
        </div>
      </div>
    </div>
  );
}
