import { BaseProvider } from "./BaseProvider";
import { Message } from "../types";
import { Mistral } from "@mistralai/mistralai";

export class MistralProvider extends BaseProvider {
  async *streamChat(
    systemPrompt: string,
    messages: Message[],
    apiKey: string,
    modelId: string
  ): AsyncGenerator<string, void, unknown> {
    const client = new Mistral({ apiKey });

    const formattedMessages = [
      { role: "system" as const, content: systemPrompt },
      ...messages.map((m) => ({
        role: (m.role === "assistant" ? "assistant" : "user") as "assistant" | "user",
        content: m.content
      }))
    ];

    try {
      const responseStream = await client.chat.stream({
        model: modelId,
        messages: formattedMessages
      });

      for await (const chunk of responseStream) {
        // Handle variations in SDK response shapes safely
        const choice = chunk.choices?.[0];
        const text = choice?.delta?.content || "";
        if (text) {
          yield text;
        }
      }
    } catch (e: any) {
      // Check for rate limit status (429) to bubble it up
      if (e.status === 429 || String(e.message || "").includes("429")) {
        throw new Error("RATE_LIMIT_EXCEEDED");
      }
      throw e;
    }
  }
}
