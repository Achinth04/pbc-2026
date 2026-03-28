import { runAgentCycle, type AgentStepEvent } from '@/lib/agent/core';

export const maxDuration = 500;

export async function POST(): Promise<Response> {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: AgentStepEvent) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        } catch {
          // controller may already be closed
        }
      };

      try {
        const result = await runAgentCycle(undefined, send);
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              step: 9,
              totalSteps: 9,
              label: 'Run complete',
              status: 'completed',
              detail: `${result.tradesExecuted} trades executed`,
              counts: { tradesExecuted: result.tradesExecuted },
              runId: result.runId,
            })}\n\n`
          )
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ step: -1, totalSteps: 9, label: 'Error', status: 'error', detail: msg })}\n\n`
          )
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
