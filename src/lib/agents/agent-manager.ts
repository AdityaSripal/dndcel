import { generateText, streamText, stepCountIs, type ModelMessage } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { dmTools, createPlayerTools } from "./tools";
import type { AgentConversation } from "@/types/game-state";

const MODEL = "claude-sonnet-4-20250514";

interface AgentStore {
  dm: AgentConversation | null;
  players: Map<string, AgentConversation>;
}

const agents: AgentStore = {
  dm: null,
  players: new Map(),
};

export function initializeDmAgent(systemPrompt: string): void {
  agents.dm = {
    agentId: "dm",
    role: "dm",
    messages: [],
    systemPrompt,
  };
}

export function initializePlayerAgent(
  characterId: string,
  systemPrompt: string
): void {
  agents.players.set(characterId, {
    agentId: characterId,
    role: "player",
    characterId,
    messages: [],
    systemPrompt,
  });
}

export function getDmAgent(): AgentConversation | null {
  return agents.dm;
}

export function getPlayerAgent(
  characterId: string
): AgentConversation | null {
  return agents.players.get(characterId) ?? null;
}

export function updateDmSystemPrompt(systemPrompt: string): void {
  if (agents.dm) {
    agents.dm.systemPrompt = systemPrompt;
  }
}

// Stream DM narration to the browser
export async function streamDmResponse(userMessage: string) {
  if (!agents.dm) throw new Error("DM agent not initialized");

  agents.dm.messages.push({ role: "user", content: userMessage });

  const result = streamText({
    model: anthropic(MODEL),
    system: agents.dm.systemPrompt,
    messages: agents.dm.messages as ModelMessage[],
    tools: dmTools,
    stopWhen: stepCountIs(10),
    onFinish: ({ text }) => {
      if (text) {
        agents.dm!.messages.push({ role: "assistant", content: text });
      }
    },
  });

  return result;
}

// Stream DM adjudication response
export async function streamDmAdjudication(userMessage: string) {
  if (!agents.dm) throw new Error("DM agent not initialized");

  agents.dm.messages.push({ role: "user", content: userMessage });

  const result = streamText({
    model: anthropic(MODEL),
    system: agents.dm.systemPrompt,
    messages: agents.dm.messages as ModelMessage[],
    tools: dmTools,
    stopWhen: stepCountIs(10),
    onFinish: ({ text }) => {
      if (text) {
        agents.dm!.messages.push({ role: "assistant", content: text });
      }
    },
  });

  return result;
}

// Get AI player action
export async function getPlayerAction(
  characterId: string,
  turnPrompt: string
): Promise<string> {
  const agent = agents.players.get(characterId);
  if (!agent) throw new Error(`Player agent ${characterId} not initialized`);

  agent.messages.push({ role: "user", content: turnPrompt });

  let actionText = "";

  const playerTools = createPlayerTools(characterId);

  const result = await generateText({
    model: anthropic(MODEL),
    system: agent.systemPrompt,
    messages: agent.messages as ModelMessage[],
    tools: playerTools,
    stopWhen: stepCountIs(3),
    onStepFinish: ({ toolCalls }) => {
      if (toolCalls) {
        for (const tc of toolCalls) {
          if (tc.toolName === "declare_action") {
            const input = (tc as unknown as { input: Record<string, unknown> }).input;
            actionText = input.action as string;
          }
        }
      }
    },
  });

  if (result.text) {
    agent.messages.push({ role: "assistant", content: result.text });
  }
  if (actionText) {
    agent.messages.push({
      role: "assistant",
      content: `[Action declared]: ${actionText}`,
    });
  }

  return actionText || "stands there, frozen with indecision";
}

export function resetAgents(): void {
  agents.dm = null;
  agents.players.clear();
}
