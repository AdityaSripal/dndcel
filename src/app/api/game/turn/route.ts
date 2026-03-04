import { NextResponse } from "next/server";
import {
  executeDmNarration,
  executeAdjudication,
  getSerializedState,
  checkGameOver,
} from "@/lib/agents/orchestrator";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, phase } = body;

    if (phase === "narration") {
      // Stream DM narration via SSE
      const result = await executeDmNarration();

      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          try {
            // Stream the text
            const textStream = result.textStream;
            for await (const chunk of textStream) {
              const event = `data: ${JSON.stringify({ type: "narration-chunk", data: chunk })}\n\n`;
              controller.enqueue(encoder.encode(event));
            }

            // Send state update
            const state = getSerializedState();
            const stateEvent = `data: ${JSON.stringify({ type: "state-update", data: state })}\n\n`;
            controller.enqueue(encoder.encode(stateEvent));

            // Check game over
            if (checkGameOver()) {
              const gameOverEvent = `data: ${JSON.stringify({ type: "game-over", data: { reason: "All characters are dead or the world has ended." } })}\n\n`;
              controller.enqueue(encoder.encode(gameOverEvent));
            }

            // Signal completion
            const doneEvent = `data: ${JSON.stringify({ type: "narration-end" })}\n\n`;
            controller.enqueue(encoder.encode(doneEvent));

            controller.close();
          } catch (err) {
            const errorEvent = `data: ${JSON.stringify({ type: "error", data: String(err) })}\n\n`;
            controller.enqueue(encoder.encode(errorEvent));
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

      // Execute adjudication (DM resolves all actions)
      const result = await executeAdjudication(action);

      // Stream the resolution
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        start(controller) {
          // Send resolution text
          const textEvent = `data: ${JSON.stringify({ type: "resolution", data: result.text })}\n\n`;
          controller.enqueue(encoder.encode(textEvent));

          // Send tool results
          for (const tr of result.toolResults) {
            const toolEvent = `data: ${JSON.stringify({ type: "tool-result", data: tr })}\n\n`;
            controller.enqueue(encoder.encode(toolEvent));
          }

          // Send updated state
          const state = getSerializedState();
          const stateEvent = `data: ${JSON.stringify({ type: "state-update", data: state })}\n\n`;
          controller.enqueue(encoder.encode(stateEvent));

          // Check game over
          if (checkGameOver()) {
            const gameOverEvent = `data: ${JSON.stringify({ type: "game-over", data: { reason: "All characters are dead or the world has ended." } })}\n\n`;
            controller.enqueue(encoder.encode(gameOverEvent));
          }

          const doneEvent = `data: ${JSON.stringify({ type: "turn-complete" })}\n\n`;
          controller.enqueue(encoder.encode(doneEvent));

          controller.close();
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
