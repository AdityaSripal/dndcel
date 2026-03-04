"use client";

import type { DifficultyLevel } from "@/types/mork-borg";

const DIFFICULTIES: {
  value: DifficultyLevel;
  label: string;
  description: string;
  color: string;
}[] = [
  {
    value: "merciful",
    label: "MERCIFUL",
    description: "Death is possible but unlikely. For story lovers.",
    color: "text-sickly border-sickly/30 hover:border-sickly",
  },
  {
    value: "standard",
    label: "STANDARD",
    description: "Fair but harsh. The true Mork Borg experience.",
    color: "text-bone border-bone/30 hover:border-bone",
  },
  {
    value: "brutal",
    label: "BRUTAL",
    description: "The world hates you. Expect many deaths.",
    color: "text-blood border-blood/30 hover:border-blood",
  },
  {
    value: "impossible",
    label: "IMPOSSIBLE",
    description: "A death sentence. For masochists only.",
    color: "text-bruise border-bruise/30 hover:border-bruise",
  },
];

export function DifficultyPicker({
  value,
  onChange,
}: {
  value: DifficultyLevel;
  onChange: (d: DifficultyLevel) => void;
}) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-mono text-muted-foreground uppercase tracking-wider">
        Difficulty
      </h3>
      <div className="grid grid-cols-2 gap-3">
        {DIFFICULTIES.map((d) => (
          <button
            key={d.value}
            onClick={() => onChange(d.value)}
            className={`p-4 border-2 text-left transition-all ${d.color} ${
              value === d.value
                ? "bg-secondary"
                : "bg-transparent border-border hover:bg-secondary/50"
            }`}
          >
            <div className="font-bold font-mono text-sm">{d.label}</div>
            <div className="text-xs text-muted-foreground mt-1">
              {d.description}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
