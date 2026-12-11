import { expect, open, test } from "nsh/test";

test("notifies watch when the external store is updated directly", async () => {
  const app = await open("./watch-demo.tsx");
  expect(app.texts()).toContain("echo:");
  await app.press("Set name");
  expect(app.texts()).toContain("name:Direct");
  expect(app.texts()).toContain("echo:Direct");
});
