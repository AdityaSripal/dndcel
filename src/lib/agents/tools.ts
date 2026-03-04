import { tool } from "ai";
import { z } from "zod";

// DM Tools — only the DM agent can use these

export const dmTools = {
  request_dice_roll: tool({
    description:
      "Roll dice for any purpose (attack, defense, ability check, damage, etc). Returns the result.",
    inputSchema: z.object({
      notation: z
        .string()
        .describe('Dice notation like "1d20", "2d6+3", "1d4"'),
      purpose: z
        .string()
        .describe("What this roll is for (e.g., 'attack roll for goblin')"),
      target_dr: z
        .number()
        .optional()
        .describe("Target Difficulty Rating if this is a test"),
      character_id: z
        .string()
        .optional()
        .describe("Character making the roll, if applicable"),
      ability_modifier: z
        .string()
        .optional()
        .describe(
          "Which ability modifier to add (strength/agility/presence/toughness)"
        ),
    }),
  }),

  apply_state_change: tool({
    description:
      "Apply a change to the game state: damage, healing, item changes, death, etc.",
    inputSchema: z.object({
      character_id: z.string().describe("Target character ID"),
      change_type: z
        .enum([
          "damage",
          "heal",
          "add_item",
          "remove_item",
          "add_silver",
          "remove_silver",
          "use_omen",
          "death",
          "add_scroll",
          "status_effect",
        ])
        .describe("Type of state change"),
      value: z
        .union([z.number(), z.string()])
        .describe("Amount or item name depending on change_type"),
      description: z.string().describe("Narrative description of the change"),
    }),
  }),

  spawn_encounter: tool({
    description: "Create a combat encounter with enemies.",
    inputSchema: z.object({
      enemies: z
        .array(
          z.object({
            name: z.string(),
            description: z.string(),
            hp: z.number(),
            armor: z.number(),
            attacks: z.array(
              z.object({
                name: z.string(),
                damage: z.string(),
                special: z.string().optional(),
              })
            ),
            morale: z.number(),
            special: z.string().optional(),
          })
        )
        .describe("Array of enemies in the encounter"),
      description: z.string().describe("Narrative description of the encounter"),
    }),
  }),

  advance_scene: tool({
    description:
      "Move the story forward to a new scene or location. Used between encounters or during exploration.",
    inputSchema: z.object({
      new_location: z
        .string()
        .optional()
        .describe("New location name if the party moves"),
      scene_description: z
        .string()
        .describe("Description of what happens or where the party goes"),
      time_passes: z
        .boolean()
        .optional()
        .describe("Whether significant time passes (triggers misery check)"),
    }),
  }),

  check_miseries: tool({
    description:
      "Roll on the Miseries calendar. Called when a new dawn breaks or at dramatic moments.",
    inputSchema: z.object({
      reason: z.string().describe("Why miseries are being checked"),
    }),
  }),
};

// Player Tools — AI player agents use these

export const playerTools = {
  declare_action: tool({
    description:
      "Declare what your character does this turn. Be specific and in-character.",
    inputSchema: z.object({
      action: z
        .string()
        .describe("What your character does (be specific and in-character)"),
      target: z
        .string()
        .optional()
        .describe("Target of the action if applicable"),
      use_item: z
        .string()
        .optional()
        .describe("Item to use, if any"),
      use_scroll: z
        .string()
        .optional()
        .describe("Scroll to cast, if any"),
      use_omen: z
        .boolean()
        .optional()
        .describe("Whether to use an omen to reroll"),
    }),
  }),
};
