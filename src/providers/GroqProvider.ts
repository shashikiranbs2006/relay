import { BaseProvider } from "./BaseProvider";
import { Message } from "../types";
import Groq from "groq-sdk";

export class GroqProvider extends BaseProvider {
  async *streamChat(
    systemPrompt: string,
    messages: Message[],
    apiKey: string,
    modelId: string
  ): AsyncGenerator<string, void, unknown> {
    const groq = new Groq({ apiKey });

    const formattedMessages = [
      { role: "system" as const, content: systemPrompt },
      ...messages.map((m) => ({
        role: (m.role === "assistant" ? "assistant" : "user") as "assistant" | "user",
        content: m.content
      }))
    ];

    try {
      const stream = await groq.chat.completions.create({
        model: modelId,
        messages: formattedMessages,
        stream: true
      });

      for await (const chunk of stream) {
        const text = chunk.choices[0]?.delta?.content || "";
        if (text) {
          yield text;
        }
      }
    } catch (e: any) {
      // Check for rate limit status (429) to bubble it up
      if (e.status === 429 || (e.message && e.message.includes("429"))) {
        throw new Error("RATE_LIMIT_EXCEEDED");
      }
      throw e;
    }
  }
}
