import { NextResponse } from "next/server";
import {
  executeDmNarration,
  executeAdjudication,
  getSerializedState,
  checkGameOver,
} from "@/lib/agents/orchestrator";

export const maxDuration = 120; // Allow up to 2 minutes for AI responses

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, phase } = body;

    if (phase === "narration") {
      const result = await executeDmNarration();

      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          try {
            for await (const part of result.fullStream) {
              if (part.type === "text-delta") {
                const event = `data: ${JSON.stringify({ type: "narration-chunk", data: part.text })}\n\n`;
                controller.enqueue(encoder.encode(event));
              } else if (part.type === "tool-result") {
                // Inject whitespace between tool execution and next text
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "narration-chunk", data: "\n\n" })}\n\n`));
              }
            }

            const state = getSerializedState();
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "state-update", data: state })}\n\n`));

            if (checkGameOver()) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "game-over", data: { reason: "All characters are dead or the world has ended." } })}\n\n`));
            }

            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "narration-end" })}\n\n`));
            controller.close();
          } catch (err) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "error", data: String(err) })}\n\n`));
            controller.close();
          }
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    if (phase === "action") {
      if (!action) {
        return NextResponse.json(
          { error: "Action is required" },
          { status: 400 }
        );
      }

      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          try {
            // Send a keepalive while AI agents think
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "status", data: "AI party members are deciding..." })}\n\n`));

            // executeAdjudication collects AI actions then returns a streaming DM response
            const { streamResult, aiActions, cleanup } = await executeAdjudication(action);

            // Send AI actions to client
            for (const [name, aiAction] of Object.entries(aiActions)) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "ai-action", data: { name, action: aiAction } })}\n\n`));
            }

            // Stream the DM's resolution text
            for await (const part of streamResult.fullStream) {
              if (part.type === "text-delta") {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "resolution-chunk", data: part.text })}\n\n`));
              } else if (part.type === "tool-result") {
                // Inject whitespace between tool execution and next text
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "resolution-chunk", data: "\n\n" })}\n\n`));
              }
            }

            // Cleanup state
            cleanup();

            // Send final state
            const state = getSerializedState();
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "state-update", data: state })}\n\n`));

            if (checkGameOver()) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "game-over", data: { reason: "All characters are dead or the world has ended." } })}\n\n`));
            }

            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "turn-complete" })}\n\n`));
            controller.close();
          } catch (err) {
            console.error("Action stream error:", err);
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "error", data: String(err) })}\n\n`));
            controller.close();
          }
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    return NextResponse.json(
      { error: 'Invalid phase. Use "narration" or "action".' },
      { status: 400 }
    );
  } catch (error) {
    console.error("Turn error:", error);
    return NextResponse.json(
      { error: "Failed to execute turn" },
      { status: 500 }
    );
  }
}
