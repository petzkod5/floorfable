import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage } from "node:http";
import { text } from "node:stream/consumers";

import { exportJWK, generateKeyPair, SignJWT } from "jose";

import { requireSetting } from "../../src/server/env.ts";
import { toEventStream } from "../../src/test/claude-stream.ts";
import { oneRoom } from "../../src/test/one-room.ts";

type Reply = { type: string; body: string };
type Answer = (body: string) => Promise<Reply> | Reply;
type Imitated = { countCalls: () => number; close: () => void };
type SigningKey = { privateKey: CryptoKey; keyId: string };
type Person = { sub: string; email: string; email_verified: boolean; name: string };

const PORT = 4010;
const ALGORITHM = "RS256";

export async function imitateServices(email: string): Promise<Imitated> {
  const person = { sub: "1", email, email_verified: true, name: "Owner" };
  const keyId = randomUUID();
  const keys = await generateKeyPair(ALGORITHM);
  let calls = 0;
  const replies = new Map<string, Answer>([
    ["/.well-known/openid-configuration", () => toJson(describePocketId())],
    ["/jwks", async () => toJson({ keys: [{ ...(await exportJWK(keys.publicKey)), kid: keyId, alg: ALGORITHM }] })],
    ["/userinfo", () => toJson(person)],
    [
      "/token",
      async (body) =>
        toJson({
          access_token: "token",
          token_type: "Bearer",
          id_token: await signIn(person, body, { ...keys, keyId }),
        }),
    ],
    [
      "/v1/messages",
      () => {
        calls += 1;
        return { type: "text/event-stream", body: toEventStream({ text: JSON.stringify(oneRoom) }) };
      },
    ],
  ]);
  const server = createServer((request, response) => {
    void (async () => {
      const reply = replies.get(pathOf(request));
      if (typeof reply !== "function") {
        response.writeHead(404).end();
        return;
      }
      const { type, body } = await reply(await text(request));
      response.writeHead(200, { "content-type": type }).end(body);
    })();
  });
  await once(server.listen(PORT), "listening");
  return {
    countCalls: () => calls,
    close: () => {
      server.close();
    },
  };
}

function pathOf({ url = "" }: IncomingMessage): string {
  return url.replace(/\?.*$/u, "");
}

function toJson(value: object): Reply {
  return { type: "application/json", body: JSON.stringify(value) };
}

function describePocketId(): object {
  const issuer = requireSetting("POCKET_ID_URL");
  return {
    issuer,
    authorization_endpoint: `${issuer}/authorize`,
    token_endpoint: `${issuer}/token`,
    userinfo_endpoint: `${issuer}/userinfo`,
    jwks_uri: `${issuer}/jwks`,
    id_token_signing_alg_values_supported: [ALGORITHM],
  };
}

async function signIn(person: Person, form: string, { privateKey, keyId }: SigningKey): Promise<string> {
  const nonce = new URLSearchParams(form).get("code");
  return new SignJWT({ ...person, nonce })
    .setProtectedHeader({ alg: ALGORITHM, kid: keyId })
    .setIssuer(requireSetting("POCKET_ID_URL"))
    .setAudience(requireSetting("POCKET_ID_CLIENT_ID"))
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(privateKey);
}
