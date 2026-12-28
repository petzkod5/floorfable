import { z } from "zod";

import type { DevTools } from "./devtools.ts";

export type Download = { path: string; bytes: number };

const responseSchema = z.object({ requestId: z.string(), response: z.object({ url: z.string() }) });
const finishedSchema = z.object({ requestId: z.string(), encodedDataLength: z.number() });

export class Downloads {
  private readonly addresses = new Map<string, string>();
  private readonly finished: Download[] = [];

  constructor(devTools: DevTools) {
    devTools.on("Network.responseReceived", (params, session) => {
      const { requestId, response } = responseSchema.parse(params);
      this.addresses.set(`${session} ${requestId}`, response.url);
    });
    devTools.on("Network.loadingFinished", (params, session) => {
      const { requestId, encodedDataLength } = finishedSchema.parse(params);
      const address = this.addresses.get(`${session} ${requestId}`);
      if (address !== undefined && /^https?:/u.test(address)) {
        this.finished.push({ path: new URL(address).pathname, bytes: encodedDataLength });
      }
    });
  }

  largestFirst(): Download[] {
    return this.finished.toSorted((first, second) => second.bytes - first.bytes);
  }
}
