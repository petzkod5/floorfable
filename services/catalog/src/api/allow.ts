import { ApiError } from "./api-error.ts";

export function allow({ method }: Request, wanted: "GET" | "POST"): void {
  if (method !== wanted && !(wanted === "GET" && method === "HEAD")) {
    throw new ApiError(405, `Use ${wanted}.`);
  }
}
