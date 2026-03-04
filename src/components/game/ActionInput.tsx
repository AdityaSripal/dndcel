"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function ActionInput({
  onSubmit,
  disabled,
  isWaiting,
}: {
  onSubmit: (action: string) => void;
  disabled: boolean;
  isWaiting: boolean;
}) {
  const [action, setAction] = useState("");

  const handleSubmit = () => {
    if (!action.trim() || disabled) return;
    onSubmit(action.trim());
    setAction("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="p-4 border-t border-border bg-card">
      {isWaiting ? (
        <div className="text-center text-muted-foreground font-mono text-sm py-3">
          <span className="animate-pulse">The DM speaks...</span>
        </div>
      ) : (
        <div className="flex gap-2">
          <Textarea
            value={action}
            onChange={(e) => setAction(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="What do you do? (Be specific...)"
            disabled={disabled}
            className="bg-background border-border min-h-[60px] max-h-[120px] resize-none font-mono text-sm"
          />
          <Button
            onClick={handleSubmit}
            disabled={disabled || !action.trim()}
            className="bg-sickly text-background hover:bg-sickly/90 font-mono font-bold px-6 self-end"
          >
            ACT
          </Button>
        </div>
      )}
    </div>
  );
}
