import Groq from "groq-sdk";
import { Message } from "../types";

export class Compressor {
  private static readonly COMPRESSION_MODEL = "llama-3.1-8b-instant";

  constructor() {}

  /**
   * Summarizes the chat messages using Groq Llama 3.1 8B.
   */
  async summarizeHistory(
    messages: Message[],
    groqApiKey: string,
    existingSummary: string
  ): Promise<string> {
    if (messages.length === 0) {
      return existingSummary;
    }

    const groq = new Groq({ apiKey: groqApiKey });

    // Format transcript for summary LLM
    let transcript = "";
    if (existingSummary) {
      transcript += `Previous Summary:\n${existingSummary}\n\n`;
    }
    transcript += "New Conversation Turns:\n";
    messages.forEach((msg) => {
      transcript += `${msg.role.toUpperCase()}: ${msg.content}\n`;
    });

    try {
      const completion = await groq.chat.completions.create({
        model: Compressor.COMPRESSION_MODEL,
        messages: [
          {
            role: "system",
            content:
              "You are an expert conversation compressor. Summarize this software engineering/coding chat history. " +
              "Identify and list: 1. Main files changed/discussed. 2. Any active error details. 3. Coding decisions or resolutions made. " +
              "Do not use filler text. Provide a dense summary in under 150 words."
          },
          {
            role: "user",
            content: transcript
          }
        ],
        temperature: 0.1
      });

      return completion.choices[0]?.message?.content?.trim() || existingSummary;
    } catch (err) {
      console.error("Relay Compressor Error:", err);
      // Fallback: return simple manual concatenation if API fails
      return existingSummary + "\n[Summary failed. Appended new turns]";
    }
  }
}
