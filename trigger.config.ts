import { defineConfig } from "@trigger.dev/sdk";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

const project = process.env.TRIGGER_PROJECT_REF?.trim();
if (!project) {
  throw new Error("Set TRIGGER_PROJECT_REF in .env.local or the shell.");
}

export default defineConfig({
  project,
  runtime: "node",
  dirs: ["trigger"],
  maxDuration: 1800,
  retries: {
    enabledInDev: false,
    default: {
      maxAttempts: 3,
      minTimeoutInMs: 1000,
      maxTimeoutInMs: 10000,
      factor: 2,
    },
  },
});
