import type { Migration } from "./migration.ts";

export const retryRobotsRefusals: Migration = {
  version: 3,
  name: "003_retry_robots_refusals",
  sql: `
UPDATE product_images SET status = 'pending', attempts = 0, error = NULL, next_attempt_at = now() + interval '10 minutes'
WHERE status = 'failed' AND error LIKE 'robots.txt asks bots not to fetch %';
`,
};
