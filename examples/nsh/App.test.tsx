import { expect, open, test } from "nsh/test";

test("renders a spec with binding, visibility, repeat, and streaming", async () => {
  const app = await open("./App.tsx");
  expect(app.texts()).toContain("Native Shell");
  expect(app.texts()).toContain("todo:Render it");
  expect(app.texts()).not.toContain("todo:Read the spec");

  await app.press("Toggle done");
  expect(app.texts()).toContain("todo:Read the spec");

  await app.type("New todo", "Ship");
  expect(app.texts()).toContain("draft:Ship");
  await app.press("Add");
  expect(app.texts()).toContain("todo:Ship");

  await app.press("Stream");
  expect(app.texts()).toContain("Streamed heading");
});
