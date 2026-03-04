"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const CLASSES = [
  { value: "fanged-deserter", label: "Fanged Deserter" },
  { value: "gutterborn-scum", label: "Gutterborn Scum" },
  { value: "esoteric-hermit", label: "Esoteric Hermit" },
  { value: "wretched-royalty", label: "Wretched Royalty" },
  { value: "heretical-priest", label: "Heretical Priest" },
  { value: "occult-herbmaster", label: "Occult Herbmaster" },
  { value: "pale-one", label: "Pale One" },
];

interface CharacterSetup {
  isHuman: boolean;
  autoGenerate: boolean;
  soulMd?: string;
  name?: string;
  class?: string;
}

export function CharacterSetupCard({
  index,
  setup,
  onUpdate,
  onRemove,
  canRemove,
}: {
  index: number;
  setup: CharacterSetup;
  onUpdate: (updates: Partial<CharacterSetup>) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onUpdate({ soulMd: text, autoGenerate: false });
  };

  return (
    <div
      className={`p-4 border-2 space-y-4 ${
        setup.isHuman
          ? "border-sickly/40 bg-sickly/5"
          : "border-border bg-card"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-muted-foreground">
            #{index + 1}
          </span>
          <button
            onClick={() => onUpdate({ isHuman: !setup.isHuman })}
            className={`px-3 py-1 text-xs font-mono border ${
              setup.isHuman
                ? "bg-sickly/20 border-sickly text-sickly"
                : "bg-secondary border-border text-muted-foreground"
            }`}
          >
            {setup.isHuman ? "YOU" : "AI"}
          </button>
        </div>
        {canRemove && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRemove}
            className="text-blood hover:text-blood/80 text-xs"
          >
            REMOVE
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs font-mono text-muted-foreground">
            Name (optional)
          </Label>
          <Input
            placeholder="Auto-generated"
            value={setup.name || ""}
            onChange={(e) => onUpdate({ name: e.target.value || undefined })}
            className="bg-background border-border"
          />
        </div>
        <div>
          <Label className="text-xs font-mono text-muted-foreground">
            Class
          </Label>
          <Select
            value={setup.class || "random"}
            onValueChange={(v) =>
              onUpdate({ class: v === "random" ? undefined : v })
            }
          >
            <SelectTrigger className="bg-background border-border">
              <SelectValue placeholder="Random" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="random">Random</SelectItem>
              {CLASSES.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* SOUL.md upload */}
      <div>
        <Label className="text-xs font-mono text-muted-foreground">
          SOUL.md (optional personality file)
        </Label>
        <div className="flex gap-2 mt-1">
          <label className="flex-1 cursor-pointer">
            <div className="border border-dashed border-border p-3 text-center text-xs text-muted-foreground hover:border-sickly/50 transition-colors">
              {setup.soulMd
                ? "SOUL.md uploaded — click to replace"
                : "Drop or click to upload SOUL.md"}
            </div>
            <input
              type="file"
              accept=".md,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
        {setup.soulMd && (
          <Textarea
            value={setup.soulMd}
            onChange={(e) => onUpdate({ soulMd: e.target.value })}
            className="mt-2 bg-background border-border text-xs h-24 font-mono"
            placeholder="SOUL.md content..."
          />
        )}
      </div>
    </div>
  );
}
