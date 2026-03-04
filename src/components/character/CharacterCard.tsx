"use client";

import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import type { MorkBorgCharacter } from "@/types/mork-borg";

export function CharacterCard({
  character,
  isHuman,
}: {
  character: MorkBorgCharacter;
  isHuman: boolean;
}) {
  const hpPercent = (character.stats.hp / character.stats.maxHp) * 100;
  const hpColor =
    hpPercent > 50
      ? "bg-sickly"
      : hpPercent > 25
        ? "bg-orange-500"
        : "bg-blood";

  return (
    <div
      className={`p-3 border-2 space-y-2 ${
        !character.isAlive
          ? "border-blood/30 opacity-50"
          : isHuman
            ? "border-sickly/40 bg-sickly/5"
            : "border-border bg-card"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-bold text-sm text-bone truncate max-w-[120px]">
            {character.name}
          </span>
          {isHuman && (
            <Badge variant="outline" className="text-sickly border-sickly text-[10px] py-0">
              YOU
            </Badge>
          )}
        </div>
        {!character.isAlive && (
          <Badge variant="destructive" className="text-[10px] py-0">
            DEAD
          </Badge>
        )}
      </div>

      <div className="text-[10px] font-mono text-muted-foreground uppercase">
        {character.class.replace("-", " ")}
      </div>

      {/* HP Bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-[10px] font-mono">
          <span className="text-muted-foreground">HP</span>
          <span className={hpPercent <= 25 ? "text-blood" : "text-bone"}>
            {character.stats.hp}/{character.stats.maxHp}
          </span>
        </div>
        <div className="h-2 bg-secondary rounded-sm overflow-hidden">
          <div
            className={`h-full ${hpColor} transition-all duration-500`}
            style={{ width: `${hpPercent}%` }}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-1 text-[10px] font-mono">
        <div className="text-center">
          <div className="text-muted-foreground">STR</div>
          <div className="text-bone">
            {character.stats.abilities.strength >= 0 ? "+" : ""}
            {character.stats.abilities.strength}
          </div>
        </div>
        <div className="text-center">
          <div className="text-muted-foreground">AGI</div>
          <div className="text-bone">
            {character.stats.abilities.agility >= 0 ? "+" : ""}
            {character.stats.abilities.agility}
          </div>
        </div>
        <div className="text-center">
          <div className="text-muted-foreground">PRE</div>
          <div className="text-bone">
            {character.stats.abilities.presence >= 0 ? "+" : ""}
            {character.stats.abilities.presence}
          </div>
        </div>
        <div className="text-center">
          <div className="text-muted-foreground">TOU</div>
          <div className="text-bone">
            {character.stats.abilities.toughness >= 0 ? "+" : ""}
            {character.stats.abilities.toughness}
          </div>
        </div>
      </div>

      {/* Equipment summary */}
      <div className="text-[10px] text-muted-foreground space-y-0.5">
        <div>
          {character.stats.weapons.map((w) => w.name).join(", ")} |{" "}
          {character.stats.armor?.name ?? "No armor"}
        </div>
        <div>
          Omens: {character.stats.omens}/{character.stats.maxOmens} | Silver:{" "}
          {character.stats.silver}
        </div>
      </div>
    </div>
  );
}
