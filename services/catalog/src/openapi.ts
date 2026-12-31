import {
  categoriesSchema,
  errorSchema,
  listQuerySchema,
  productListSchema,
  productResponseSchema,
  refreshSchema,
  sourcesSchema,
} from "./contract.ts";
import { describeModels, MODEL_SCHEMAS } from "./openapi-models.ts";
import { answer, FAILURES, toSchema } from "./openapi-parts.ts";
import type { Json } from "./openapi-parts.ts";
import { describeReviews, REVIEW_SCHEMAS } from "./openapi-reviews.ts";

const NOTHING_CHANGED = { description: "Nothing changed since the ETag you sent." };

export function buildOpenApi(): Json {
  return {
    openapi: "3.1.0",
    info: {
      title: "Floorfable furniture catalog",
      version: "1.0.0",
      description: "Published furniture with stored pictures and full sizes. Answers can be up to a few minutes old.",
    },
    security: [{ token: [] }],
    paths: {
      "/v1/products": { get: describeSearch() },
      "/v1/products/{id}": { get: describeProduct() },
      "/v1/categories": {
        get: {
          summary: "Categories and how many products each has",
          responses: { 200: answer("Categories", "Every category."), ...FAILURES },
        },
      },
      "/v1/sources": {
        get: {
          summary: "Stores, their last run and their coverage",
          responses: { 200: answer("Sources", "Every store."), ...FAILURES },
        },
      },
      "/v1/refresh": { post: describeRefresh() },
      ...describeModels(),
      ...describeReviews(),
    },
    components: {
      securitySchemes: {
        token: { type: "http", scheme: "bearer" },
        modelToken: { type: "http", scheme: "bearer", description: "Only for the worker that makes 3D models." },
      },
      schemas: {
        ProductList: toSchema(productListSchema),
        ProductResponse: toSchema(productResponseSchema),
        Categories: toSchema(categoriesSchema),
        Sources: toSchema(sourcesSchema),
        Refresh: toSchema(refreshSchema),
        ...MODEL_SCHEMAS,
        ...REVIEW_SCHEMAS,
        Error: toSchema(errorSchema),
      },
    },
  };
}

function describeSearch(): Json {
  const query = toSchema(listQuerySchema, "input");
  return {
    summary: "Search published furniture",
    description: "Size, price and stock filters are judged together, against each option by itself.",
    parameters: Object.entries(query.properties ?? {}).map(([name, property]) => {
      const { description, ...schema } = typeof property === "boolean" ? {} : property;
      return { name, in: "query", required: false, description, schema };
    }),
    responses: { 200: answer("ProductList", "Matching products."), 304: NOTHING_CHANGED, ...FAILURES },
  };
}

function describeProduct(): Json {
  return {
    summary: "One product, even after it is delisted",
    parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
    responses: {
      200: answer("ProductResponse", "The product."),
      304: NOTHING_CHANGED,
      404: answer("Error", "It was never published."),
      ...FAILURES,
    },
  };
}

function describeRefresh(): Json {
  const schema = { type: "object", properties: { source: { type: "string" } }, additionalProperties: false };
  return {
    summary: "Ask the workers to read a store soon",
    requestBody: { required: false, content: { "application/json": { schema } } },
    responses: {
      202: answer("Refresh", "The stores that were lined up."),
      404: answer("Error", "No such store."),
      ...FAILURES,
    },
  };
}
