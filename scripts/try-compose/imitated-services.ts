import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage } from "node:http";
import { text } from "node:stream/consumers";

import { exportJWK, generateKeyPair, SignJWT } from "jose";

import { requireSetting } from "../../src/server/env.ts";
import { imitateClaude } from "./imitated-claude.ts";
import type { ImitatedClaude, Manner } from "./imitated-claude.ts";

type Reply = { type: string; body: string };
type Answer = (body: string) => Promise<Reply> | Reply;
type Imitated = Pick<ImitatedClaude, "tally"> & { close: () => void };
type SigningKey = { privateKey: CryptoKey; keyId: string };

const PORT = 4010;
const ALGORITHM = "RS256";
const AT_ONCE_AND_SURE: Manner = { answerAfterMs: 0, doubtsOneIn: Infinity };

export async function imitateServices(manner = AT_ONCE_AND_SURE): Promise<Imitated> {
  const claude = imitateClaude(manner);
  const keyId = randomUUID();
  const keys = await generateKeyPair(ALGORITHM);
  const replies = new Map<string, Answer>([
    ["/.well-known/openid-configuration", () => toJson(describePocketId())],
    ["/jwks", async () => toJson({ keys: [{ ...(await exportJWK(keys.publicKey)), kid: keyId, alg: ALGORITHM }] })],
    [
      "/token",
      async (body) =>
        toJson({ access_token: "token", token_type: "Bearer", id_token: await vouch(body, { ...keys, keyId }) }),
    ],
    ["/v1/messages", async (body) => ({ type: "text/event-stream", body: await claude.answer(body) })],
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
    tally: claude.tally,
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

async function vouch(form: string, { privateKey, keyId }: SigningKey): Promise<string> {
  const [nonce, email = ""] = (new URLSearchParams(form).get("code") ?? "").split(" ");
  return new SignJWT({ sub: email, email, email_verified: true, name: "Somebody", nonce })
    .setProtectedHeader({ alg: ALGORITHM, kid: keyId })
    .setIssuer(requireSetting("POCKET_ID_URL"))
    .setAudience(requireSetting("POCKET_ID_CLIENT_ID"))
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(privateKey);
}
