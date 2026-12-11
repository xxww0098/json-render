import { expect, open, test } from "nsh/test";

test("renders the ready-made catalog", async () => {
  const app = await open("./catalog-demo.tsx");
  const texts = app.texts();
  expect(texts).toContain("Inbox");
  expect(texts).toContain("3 new");
  expect(texts).toContain("New");
  expect(texts).toContain("Saved");
  expect(texts).toContain("All set");
  expect(texts).toContain("Upload");
  expect(texts).toContain("Alerts");
});
