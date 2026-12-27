export type StreamedReply = {
  text?: string;
  stop?: string;
  declinedFirst?: { category: string; output_tokens: number };
};
type BlockEvent = { type: string; index: number; content_block?: object };

export function toEventStream({ text = "", stop = "end_turn", declinedFirst }: StreamedReply): string {
  const usage = { input_tokens: 10, output_tokens: 20 };
  const message = {
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-6",
    content: [],
    stop_reason: null,
    stop_sequence: null,
    usage,
  };
  const index = declinedFirst ? 1 : 0;
  const events = [
    { type: "message_start", message },
    ...(declinedFirst ? handOn(declinedFirst.category) : []),
    { type: "content_block_start", index, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index, delta: { type: "text_delta", text } },
    { type: "content_block_stop", index },
    {
      type: "message_delta",
      delta: { stop_reason: stop, stop_sequence: null },
      usage: { ...usage, iterations: declinedFirst ? attemptsAfter(declinedFirst.output_tokens, usage) : null },
    },
    { type: "message_stop" },
  ];
  return events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join("");
}

function handOn(category: string): BlockEvent[] {
  const block = {
    type: "fallback",
    from: { model: "claude-sonnet-5-6" },
    to: { model: "claude-opus-5-6" },
    trigger: { type: "refusal", category },
  };
  return [
    { type: "content_block_start", index: 0, content_block: block },
    { type: "content_block_stop", index: 0 },
  ];
}

function attemptsAfter(written: number, usage: object): object[] {
  return [
    { type: "message", model: "claude-sonnet-5-6", input_tokens: 1000, output_tokens: written },
    { type: "fallback_message", model: "claude-opus-5-6", ...usage },
  ];
}
