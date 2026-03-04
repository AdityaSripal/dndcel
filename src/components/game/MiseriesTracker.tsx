"use client";

const PSALMS = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
];

export function MiseriesTracker({ count }: { count: number }) {
  return (
    <div className="p-3 border-2 border-blood/30 bg-blood/5">
      <div className="text-[10px] font-mono text-blood uppercase tracking-wider mb-2">
        Miseries ({count}/7)
      </div>
      <div className="flex gap-1">
        {PSALMS.map((psalm, i) => (
          <div
            key={psalm}
            className={`flex-1 h-3 text-center text-[8px] font-mono leading-3 ${
              i < count
                ? "bg-blood text-blood-foreground"
                : "bg-secondary text-muted-foreground/30"
            } ${i === count - 1 ? "animate-pulse-blood" : ""}`}
          >
            {psalm}
          </div>
        ))}
      </div>
      {count >= 7 && (
        <div className="text-xs text-blood text-glow-red font-bold text-center mt-2 font-mono">
          THE WORLD ENDS
        </div>
      )}
    </div>
  );
}
