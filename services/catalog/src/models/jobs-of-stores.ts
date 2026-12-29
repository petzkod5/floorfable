export const JOBS_OF_STORES =
  "model_jobs j JOIN products p ON p.id = j.product_id JOIN sources s ON s.id = p.source_id";
export const MAY_HAVE_MODEL = "p.published->>'category' <> 'rug'";
export const IS_ALLOWED = `s.enabled AND s.make_models AND p.state = 'published' AND ${MAY_HAVE_MODEL}`;
