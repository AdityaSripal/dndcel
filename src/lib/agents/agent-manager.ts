import { generateText, streamText, stepCountIs, type ModelMessage } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { dmTools, playerTools } from "./tools";
import { executeDmTool, executePlayerTool } from "./tool-executor";
import type { AgentConversation } from "@/types/game-state";

const MODEL = "claude-sonnet-4-20250514";

// AI SDK v6 uses 'input' instead of 'args' on tool calls
function getToolInput(tc: { input?: unknown }): Record<string, unknown> {
  return (tc.input ?? {}) as Record<string, unknown>;
}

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
    onStepFinish: ({ toolCalls }) => {
      if (toolCalls && toolCalls.length > 0) {
        for (const tc of toolCalls) {
          const toolResult = executeDmTool(tc.toolName, getToolInput(tc));
          agents.dm!.messages.push({
            role: "assistant",
            content: `[Tool: ${tc.toolName}] ${JSON.stringify(toolResult.result)}`,
          });
        }
      }
    },
  });

  return result;
}

// Get DM response (non-streaming, for adjudication)
export async function getDmResponse(
  userMessage: string
): Promise<{ text: string; toolResults: Array<{ name: string; result: unknown }> }> {
  if (!agents.dm) throw new Error("DM agent not initialized");

  agents.dm.messages.push({ role: "user", content: userMessage });

  const toolResults: Array<{ name: string; result: unknown }> = [];

  const result = await generateText({
    model: anthropic(MODEL),
    system: agents.dm.systemPrompt,
    messages: agents.dm.messages as ModelMessage[],
    tools: dmTools,
    stopWhen: stepCountIs(10),
    onStepFinish: ({ toolCalls }) => {
      if (toolCalls) {
        for (const tc of toolCalls) {
          const execResult = executeDmTool(tc.toolName, getToolInput(tc));
          toolResults.push({ name: tc.toolName, result: execResult.result });
        }
      }
    },
  });

  agents.dm.messages.push({ role: "assistant", content: result.text });

  return { text: result.text, toolResults };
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

  await generateText({
    model: anthropic(MODEL),
    system: agent.systemPrompt,
    messages: agent.messages as ModelMessage[],
    tools: playerTools,
    stopWhen: stepCountIs(3),
    onStepFinish: ({ toolCalls }) => {
      if (toolCalls) {
        for (const tc of toolCalls) {
          if (tc.toolName === "declare_action") {
            executePlayerTool(
              tc.toolName,
              getToolInput(tc),
              characterId
            );
            actionText = getToolInput(tc).action as string;
            agent.messages.push({
              role: "assistant",
              content: `[Action declared]: ${actionText}`,
            });
          }
        }
      }
    },
  });

  return actionText || "stands there, frozen with indecision";
}

export function resetAgents(): void {
  agents.dm = null;
  agents.players.clear();
}
