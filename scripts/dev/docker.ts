import { spawnSync } from "node:child_process";
import path from "node:path";

const FILE = path.join(import.meta.dirname, "../../docker-compose.dev.yml");
const COMPOSE = ["compose", "--project-name", "floorfable-dev", "--file", FILE];

const NOT_INSTALLED =
  "Install Docker, which Floorfable needs for its database and pictures: https://docs.docker.com/get-started/get-docker/";
const NOT_ALLOWED =
  "You aren't allowed to use Docker yet: follow https://docs.docker.com/engine/install/linux-postinstall/ and sign in to your computer again.";
const NOT_RUNNING =
  'Docker is installed but not running: open Docker Desktop, or on Linux run "sudo systemctl start docker", and try again.';
const NO_COMPOSE = "Install Docker's Compose plugin: https://docs.docker.com/compose/install/";

export function checkDocker(): void {
  const { error, status, stderr } = spawnSync("docker", ["version"], { encoding: "utf8" });
  if (error) {
    throw new Error(NOT_INSTALLED, { cause: error });
  }
  if (status !== 0) {
    throw new Error(/permission denied/iu.test(stderr) ? NOT_ALLOWED : NOT_RUNNING);
  }
  if (spawnSync("docker", ["compose", "version"]).status !== 0) {
    throw new Error(NO_COMPOSE);
  }
}

export function startContainers(): void {
  const { status } = spawnSync("docker", [...COMPOSE, "up", "--detach", "--no-recreate"], { stdio: "inherit" });
  if (status !== 0) {
    throw new Error("Docker couldn't start Postgres and RustFS. What it said is above.");
  }
}
