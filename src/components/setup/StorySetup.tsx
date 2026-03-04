"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const STORY_THEMES = [
  { id: "dungeon", label: "Dungeon Crawl", desc: "Descend into darkness" },
  { id: "wilderness", label: "Wilderness Horror", desc: "Lost in dying lands" },
  { id: "city", label: "Urban Decay", desc: "Galgenbeck's rotting streets" },
  { id: "cult", label: "Cult Investigation", desc: "Heresy runs deep" },
];

export function StorySetup({
  value,
  onChange,
}: {
  value: string;
  onChange: (s: string) => void;
}) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [mode, setMode] = useState<"default" | "custom" | "generate">(
    "default"
  );

  const handleGenerate = async (theme: string) => {
    setIsGenerating(true);
    try {
      const res = await fetch("/api/generate/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme }),
      });
      const data = await res.json();
      if (data.story) {
        onChange(data.story);
        setMode("custom");
      }
    } catch (err) {
      console.error("Failed to generate story:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-mono text-muted-foreground uppercase tracking-wider">
        Story
      </h3>

      <div className="flex gap-2">
        <button
          onClick={() => {
            setMode("default");
            onChange("");
          }}
          className={`px-3 py-1.5 text-xs font-mono border transition-colors ${
            mode === "default"
              ? "border-sickly text-sickly bg-sickly/10"
              : "border-border text-muted-foreground"
          }`}
        >
          DEFAULT
        </button>
        <button
          onClick={() => setMode("custom")}
          className={`px-3 py-1.5 text-xs font-mono border transition-colors ${
            mode === "custom"
              ? "border-sickly text-sickly bg-sickly/10"
              : "border-border text-muted-foreground"
          }`}
        >
          CUSTOM
        </button>
        <button
          onClick={() => setMode("generate")}
          className={`px-3 py-1.5 text-xs font-mono border transition-colors ${
            mode === "generate"
              ? "border-sickly text-sickly bg-sickly/10"
              : "border-border text-muted-foreground"
          }`}
        >
          AI GENERATE
        </button>
      </div>

      {mode === "default" && (
        <p className="text-xs text-muted-foreground">
          The DM will create a story from the ashes of the dying world.
        </p>
      )}

      {mode === "custom" && (
        <div>
          <Label className="text-xs font-mono text-muted-foreground">
            Story seed (markdown)
          </Label>
          <Textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="bg-background border-border h-32 font-mono text-xs mt-1"
            placeholder="Write your story seed here... Describe the setting, the hook, the darkness that awaits."
          />
        </div>
      )}

      {mode === "generate" && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Pick a theme and let the AI write your doom:
          </p>
          <div className="grid grid-cols-2 gap-2">
            {STORY_THEMES.map((theme) => (
              <Button
                key={theme.id}
                variant="outline"
                size="sm"
                disabled={isGenerating}
                onClick={() => handleGenerate(theme.id)}
                className="h-auto py-2 text-left justify-start border-border"
              >
                <div>
                  <div className="text-xs font-mono">{theme.label}</div>
                  <div className="text-xs text-muted-foreground">
                    {theme.desc}
                  </div>
                </div>
              </Button>
            ))}
          </div>
          {isGenerating && (
            <p className="text-xs text-sickly animate-pulse font-mono">
              The world reveals its secrets...
            </p>
          )}
        </div>
      )}
    </div>
  );
}
