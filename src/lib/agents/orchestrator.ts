import {
  initializeDmAgent,
  initializePlayerAgent,
  updateDmSystemPrompt,
  streamDmResponse,
  streamDmAdjudication,
  getPlayerAction,
  resetAgents,
} from "./agent-manager";
import { buildDmSystemPrompt, buildDmAdjudicationPrompt } from "./dm-prompt";
import { buildPlayerSystemPrompt, buildPlayerTurnPrompt } from "./player-prompt";
import {
  createGame,
  getGame,
  addEvent,
  advanceTurnPhase,
  clearPendingActions,
  getAliveCharacters,
  isGameOver,
  serializeGameState,
} from "@/lib/game/state";
import type { GameState, GameSetupConfig } from "@/types/game-state";
import type { MorkBorgCharacter } from "@/types/mork-borg";
import { generateCharacter } from "@/lib/game/character-gen";

export async function initializeGame(
  config: GameSetupConfig
): Promise<GameState> {
  resetAgents();

  // Generate or use provided characters
  const characters: MorkBorgCharacter[] = [];
  let humanPlayerId = "";

  for (const charSetup of config.characters) {
    let character: MorkBorgCharacter;

    if (charSetup.autoGenerate) {
      character = generateCharacter(
        config.difficulty,
        charSetup.isHuman,
        {
          name: charSetup.name,
          class: charSetup.class as MorkBorgCharacter["class"],
        }
      );
    } else {
      // Generate with SOUL.md applied
      character = generateCharacter(
        config.difficulty,
        charSetup.isHuman,
        {
          name: charSetup.name,
          class: charSetup.class as MorkBorgCharacter["class"],
        }
      );
      if (charSetup.soulMd) {
        character.soulMd = charSetup.soulMd;
      }
    }

    characters.push(character);
    if (charSetup.isHuman) {
      humanPlayerId = character.id;
    }
  }

  // If no human player set, use first character
  if (!humanPlayerId && characters.length > 0) {
    humanPlayerId = characters[0].id;
    characters[0].isHuman = true;
  }

  const storyContext =
    config.storyMarkdown ||
    "The dying world stretches before you. The sun is dimming. The earth cracks. Something terrible stirs in the distance. You find yourselves at a crossroads — behind you, smoke rises from a burning village. Ahead, the black towers of an ancient fortress claw at the sickly sky.";

  const game = createGame(
    config.difficulty,
    characters,
    storyContext,
    humanPlayerId
  );

  // Initialize DM agent
  const dmPrompt = buildDmSystemPrompt(game);
  initializeDmAgent(dmPrompt);

  // Initialize AI player agents
  for (const char of characters) {
    if (!char.isHuman) {
      const playerPrompt = buildPlayerSystemPrompt(char);
      initializePlayerAgent(char.id, playerPrompt);
    }
  }

  return game;
}

// Execute the DM narration phase (streamed)
export async function executeDmNarration() {
  const game = getGame();
  if (!game) throw new Error("No active game");

  // Update DM system prompt with latest state
  updateDmSystemPrompt(buildDmSystemPrompt(game));

  const prompt =
    game.turnNumber === 0
      ? `Begin the adventure. Describe the opening scene. Set the tone — this is Mork Borg, the world is dying. Introduce the setting and give the party something to react to. Address the party and end with a situation that requires their input.`
      : `Continue the adventure. It is turn ${game.turnNumber}. Describe what happens next in the story. Build on previous events and give the party something to react to.`;

  advanceTurnPhase(); // -> player-actions
  return streamDmResponse(prompt);
}

// Collect AI player actions (called in parallel)
export async function collectAiActions(): Promise<
  Record<string, string>
> {
  const game = getGame();
  if (!game) throw new Error("No active game");

  const aiCharacters = getAliveCharacters().filter((c) => !c.isHuman);
  const actions: Record<string, string> = {};

  // Run AI player agents in parallel
  const promises = aiCharacters.map(async (char) => {
    const turnPrompt = buildPlayerTurnPrompt(game.eventLog, char);
    const action = await getPlayerAction(char.id, turnPrompt);
    actions[char.name] = action;
    return { characterId: char.id, name: char.name, action };
  });

  await Promise.all(promises);
  return actions;
}

// Execute adjudication after all actions are in — returns a streaming result
export async function executeAdjudication(
  humanAction: string
) {
  const game = getGame();
  if (!game) throw new Error("No active game");

  // Add human player action
  const humanChar = game.characters.find((c) => c.id === game.humanPlayerId);
  if (humanChar) {
    addEvent("player-action", humanChar.id, humanAction);
  }

  // Collect AI actions
  const aiActions = await collectAiActions();

  // Build the full action set
  const allActions: Record<string, string> = { ...aiActions };
  if (humanChar) {
    allActions[humanChar.name] = humanAction;
  }

  // Update DM system prompt
  updateDmSystemPrompt(buildDmSystemPrompt(game));

  advanceTurnPhase(); // -> adjudication

  // Ask DM to adjudicate — stream the response
  const adjudicationPrompt = buildDmAdjudicationPrompt(allActions);
  const streamResult = await streamDmAdjudication(adjudicationPrompt);

  // Return the stream result and a cleanup function
  return {
    streamResult,
    aiActions,
    cleanup: () => {
      advanceTurnPhase(); // -> resolution
      clearPendingActions();
      advanceTurnPhase(); // -> dm-narration (next turn)
    },
  };
}

export function getSerializedState(): Record<string, unknown> | null {
  const game = getGame();
  if (!game) return null;
  return serializeGameState(game);
}

export function checkGameOver(): boolean {
  return isGameOver();
}
