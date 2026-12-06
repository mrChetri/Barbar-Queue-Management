import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { config as loadEnv } from "dotenv";
import { afterEach, vi } from "vitest";

loadEnv({ path: ".env.local", quiet: true });
loadEnv({ path: ".env", quiet: true });

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
