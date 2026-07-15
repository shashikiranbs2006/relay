import { Message } from "../types";

export abstract class BaseProvider {
  /**
   * Streams a chat response from the provider model.
   * @param systemPrompt Instructions to guide model response.
   * @param messages Conversation history including latest user prompt.
   * @param apiKey User's API key.
   * @param modelId Model ID.
   * @returns An async generator yielding text chunks.
   */
  abstract streamChat(
    systemPrompt: string,
    messages: Message[],
    apiKey: string,
    modelId: string
  ): AsyncGenerator<string, void, unknown>;
}
