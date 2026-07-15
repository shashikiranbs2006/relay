import { BaseProvider } from "./BaseProvider";
import { Message } from "../types";
import { GoogleGenerativeAI } from "@google/generative-ai";

export class GeminiProvider extends BaseProvider {
  async *streamChat(
    systemPrompt: string,
    messages: Message[],
    apiKey: string,
    modelId: string
  ): AsyncGenerator<string, void, unknown> {
    const genAI = new GoogleGenerativeAI(apiKey);
    
    // Map model configurations
    const model = genAI.getGenerativeModel({
      model: modelId,
      systemInstruction: systemPrompt
    });

    // Map history to Google Generative AI formats
    const contents = messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }]
    }));

    try {
      const result = await model.generateContentStream({
        contents
      });

      for await (const chunk of result.stream) {
        const text = chunk.text();
        if (text) {
          yield text;
        }
      }
    } catch (e: any) {
      // Check for rate limit status (429) to bubble it up
      const msgStr = String(e.message || "");
      if (msgStr.includes("429") || msgStr.toLowerCase().includes("quota exceeded")) {
        throw new Error("RATE_LIMIT_EXCEEDED");
      }
      throw e;
    }
  }
}
