"use client";

import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { ScrollArea } from "@/components/ui/scroll-area";

interface LogEntry {
  id: string;
  type: string;
  source: string;
  content: string;
  timestamp: number;
}

function LogEntry({ entry }: { entry: LogEntry }) {
  const typeStyles: Record<string, string> = {
    narration: "text-bone",
    "player-action": "text-sickly",
    "dice-roll": "text-bruise font-mono text-sm",
    combat: "text-blood",
    loot: "text-sickly",
    misery: "text-blood text-glow-red font-bold animate-pulse-blood",
    death: "text-blood text-glow-red",
    system: "text-muted-foreground text-sm",
    resolution: "text-bone",
  };

  const sourceLabel =
    entry.source === "dm" || entry.source === "dm-streaming"
      ? "DM"
      : entry.source === "human"
        ? "YOU"
        : entry.source === "system"
          ? "SYS"
          : entry.source.slice(0, 8);

  return (
    <div className={`py-3 border-b border-border/30 ${typeStyles[entry.type] || "text-bone"}`}>
      <div className="flex items-center gap-2 mb-1">
        <span
          className={`text-xs font-mono px-1.5 py-0.5 ${
            entry.source === "dm" || entry.source === "dm-streaming"
              ? "bg-blood/20 text-blood"
              : entry.source === "human"
                ? "bg-sickly/20 text-sickly"
                : "bg-secondary text-muted-foreground"
          }`}
        >
          {sourceLabel}
        </span>
        <span className="text-xs text-muted-foreground/50 font-mono">
          {entry.type === "dice-roll" ? "DICE" : entry.type.toUpperCase()}
        </span>
      </div>
      <div className="prose prose-invert prose-sm max-w-none prose-p:my-1 prose-headings:text-bone">
        <ReactMarkdown>{entry.content}</ReactMarkdown>
      </div>
    </div>
  );
}

export function GameLog({ entries }: { entries: LogEntry[] }) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries]);

  return (
    <ScrollArea className="flex-1 p-4">
      {entries.length === 0 && (
        <div className="text-center text-muted-foreground/50 font-mono text-sm py-12">
          The darkness awaits...
        </div>
      )}
      {entries.map((entry) => (
        <LogEntry key={entry.id} entry={entry} />
      ))}
      <div ref={bottomRef} />
    </ScrollArea>
  );
}
