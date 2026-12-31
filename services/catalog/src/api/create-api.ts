import type { MemoryCache } from "../cache.ts";
import type { Logger } from "../log.ts";
import { message } from "../message.ts";
import type { ReadStore } from "../read/read-store.ts";
import { allow } from "./allow.ts";
import { Answers } from "./answers.ts";
import { ApiError } from "./api-error.ts";
import { authorize } from "./authorize.ts";
import { checkHealth } from "./health.ts";
import { MODELS_PATH, routeModels } from "./models.ts";
import type { ModelOptions } from "./models.ts";
import { describeCategories, describeSources } from "./overview.ts";
import { parseQuery } from "./parse-query.ts";
import { findProduct, listProducts, readProductId } from "./products.ts";
import { requestRefresh } from "./refresh.ts";
import { respond } from "./respond.ts";

export type ApiOptions = {
  store: ReadStore;
  cache: MemoryCache;
  cacheTtlMs: number;
  staleAfterMs: number;
  imageBaseUrl: string;
  token: string | null;
  loopbackOnly: boolean;
  models: ModelOptions | null;
  log: Logger;
  now?: () => number;
};

type Api = (request: Request) => Promise<Response>;

type Reader = { answers: Answers; options: ApiOptions };

const PRODUCT_PATH = "/v1/products/";

export function createApi(options: ApiOptions): Api {
  const { cache, cacheTtlMs, now = Date.now, log } = options;
  const answers = new Answers({ cache, ttlMs: cacheTtlMs, now });
  return async (request) => {
    try {
      return await route(request, { answers, options });
    } catch (error) {
      return error instanceof ApiError ? refuse(error) : reportFailure(request, error, log);
    }
  };
}

async function route(request: Request, reader: Reader): Promise<Response> {
  const { options } = reader;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/u, "");
  if (path === "/health" || path.startsWith("/health/")) {
    allow(request, "GET");
    return checkHealth(path, { ...options, now: options.now ?? Date.now });
  }
  if (!path.startsWith("/v1/")) {
    throw new ApiError(404, "Not found.");
  }
  if (path.startsWith(MODELS_PATH)) {
    return routeModels(request, path, options);
  }
  authorize(request, options);
  if (path === "/v1/refresh") {
    allow(request, "POST");
    return requestRefresh(request, options.store);
  }
  return read(request, path, reader);
}

async function read(request: Request, path: string, { answers, options }: Reader): Promise<Response> {
  if (path.startsWith(PRODUCT_PATH)) {
    allow(request, "GET");
    const id = readProductId(path.slice(PRODUCT_PATH.length));
    return answers.respond(request, `product:${id}`, async () => findProduct(id, options));
  }
  switch (path) {
    case "/v1/products": {
      allow(request, "GET");
      const query = parseQuery(new URL(request.url));
      return answers.respond(request, `products:${JSON.stringify(query)}`, async () => listProducts(query, options));
    }
    case "/v1/categories": {
      allow(request, "GET");
      return answers.respond(request, "categories", async () => describeCategories(options.store));
    }
    case "/v1/sources": {
      allow(request, "GET");
      return respond(await describeSources(options.store));
    }
    default: {
      throw new ApiError(404, "Not found.");
    }
  }
}

function refuse({ message: text, status }: ApiError): Response {
  return respond({ error: text }, status, status === 401 ? { "www-authenticate": "Bearer" } : {});
}

function reportFailure({ method, url }: Request, problem: unknown, log: Logger): Response {
  log.error(`${method} ${new URL(url).pathname}: ${message(problem)}`);
  return respond({ error: "Something went wrong. The service's log has the details." }, 500);
}
