import { expect, it } from "vitest";

import { loadApiConfig, loadWorkerConfig } from "./config.ts";

const api = { DATABASE_URL: "postgres://db/catalog", S3_PUBLIC_URL: "https://pictures.test/catalog/" };
const worker = {
  DATABASE_URL: "postgres://db/catalog",
  S3_BUCKET: "catalog",
  S3_ACCESS_KEY_ID: "id",
  S3_SECRET_ACCESS_KEY: "secret",
};

it("says what is missing", () => {
  expect(() => loadApiConfig({})).toThrow(/DATABASE_URL isn't set/u);
  expect(() => loadWorkerConfig({ ...worker, S3_BUCKET: "" })).toThrow(/S3_BUCKET isn't set/u);
});

it("won't let the worker for models have the app's token", () => {
  expect(() => loadApiConfig({ ...api, CATALOG_API_TOKEN: "same", CATALOG_MODEL_TOKEN: "same" })).toThrow(
    /must differ/u,
  );
});

it("won't listen to other computers without a token", () => {
  expect(() => loadApiConfig({ ...api, CATALOG_HOST: "0.0.0.0" })).toThrow(/CATALOG_API_TOKEN/u);
  const { host } = loadApiConfig({ ...api, CATALOG_HOST: "0.0.0.0", CATALOG_API_TOKEN: "x" });
  expect(host).toBe("0.0.0.0");
});
