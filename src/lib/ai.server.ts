import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";

export const AI_MODEL = "openai/gpt-6-astra" as const;

export async function runModel(instructions: string, input: string): Promise<string> {
  const stream = await streamResponse({
    model: AI_MODEL,
    instructions,
    input,
  });
  let text = "";
  for await (const ev of stream) {
    if (ev.type === "response.output_text.delta") text += ev.delta;
  }
  return text.trim();
}

export function describeAiError(e: unknown): string {
  if (e instanceof GatewayError) {
    if (e.code === "payment_required" || e.httpStatus === 402) return "AI credits are exhausted for this workspace.";
    if (e.httpStatus === 429) return "AI is busy right now. Please try again in a minute.";
    return "The AI service could not complete this run.";
  }
  return "The AI run failed.";
}
