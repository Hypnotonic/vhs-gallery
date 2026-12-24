import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    // Other pools crash when the folder is opened as "c:\\" in lower case (VS Code).
    pool: "vmThreads",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
