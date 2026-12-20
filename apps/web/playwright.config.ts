import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: "http://127.0.0.1:8711",
    channel: process.env.IHP_EDGE ? "msedge" : undefined,
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
});
