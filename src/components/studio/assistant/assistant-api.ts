import { conversationReplySchema, messageReplySchema } from "../../../lib/assistant/conversation.ts";
import type { Message, MessageReply, NewMessage, Results, Unreported } from "../../../lib/assistant/conversation.ts";
import { OWNER_HEADER } from "../../../lib/fable.ts";
import { request } from "../../request.ts";

export type Asker = { ownerId: string; signal: AbortSignal };
type Sending = { asker: Asker; method: string; body?: object; keepalive?: boolean };

const ADDRESS = "/api/assistant";
const LONGEST_ANSWER_MS = 30_000;

export async function sendMessage(message: NewMessage, asker: Asker): Promise<MessageReply> {
  return askForMessage(ADDRESS, { asker, method: "POST", body: message });
}

export async function requestMessage(id: string, asker: Asker): Promise<MessageReply> {
  return askForMessage(`${ADDRESS}/${id}`, { asker, method: "GET" });
}

export async function sendResults(id: string, results: Results, asker: Asker): Promise<MessageReply> {
  return askForMessage(`${ADDRESS}/${id}/results`, { asker, method: "POST", body: results });
}

export async function letGoOn(id: string, asker: Asker): Promise<MessageReply> {
  return askForMessage(`${ADDRESS}/${id}/go-on`, { asker, method: "POST" });
}

export async function requestStop(id: string, unreported: Unreported, asker: Asker): Promise<MessageReply> {
  return askForMessage(`${ADDRESS}/${id}/stop`, { asker, method: "POST", body: unreported, keepalive: true });
}

export async function requestConversation(fableId: string, asker: Asker): Promise<Message[]> {
  const reply = await ask(`/api/fables/${fableId}/conversation`, { asker, method: "GET" });
  return conversationReplySchema.parse(reply).messages;
}

export async function deleteConversation(fableId: string, asker: Asker): Promise<void> {
  await ask(`/api/fables/${fableId}/conversation`, { asker, method: "DELETE" });
}

async function askForMessage(address: string, sending: Sending): Promise<MessageReply> {
  return messageReplySchema.parse(await ask(address, sending));
}

async function ask(address: string, { asker, method, body, keepalive = false }: Sending): Promise<unknown> {
  return request(address, {
    method,
    keepalive,
    ...(body && { body: JSON.stringify(body) }),
    headers: { ...(body && { "content-type": "application/json" }), [OWNER_HEADER]: asker.ownerId },
    signal: AbortSignal.any([asker.signal, AbortSignal.timeout(LONGEST_ANSWER_MS)]),
  });
}
