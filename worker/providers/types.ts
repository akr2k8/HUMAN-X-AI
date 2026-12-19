// Every AI provider implements this. The chat page never knows which one is used.
export type Msg = { role: 'system' | 'user' | 'assistant'; content: string };

export interface Provider {
  name: string;
  /** Returns a stream of plain text pieces. Throws on failure. */
  stream(messages: Msg[], signal?: AbortSignal): Promise<ReadableStream<string>>;
}
