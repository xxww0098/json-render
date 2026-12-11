import { expect, open, test } from "nsh/test";

test("renders grid, table, menu, pages, carousel, and loading placeholders", async () => {
  const app = await open("./catalog-extra.tsx");
  const texts = () => app.texts();
  expect(texts()).toContain("Grid A");
  expect(texts()).toContain("Grid B");
  expect(texts()).toContain("Please wait");
  expect(texts()).toContain("People");
  expect(texts()).toContain("Alice");
  expect(texts()).toContain("Admin");
  expect(texts()).toContain("Bob");
  expect(texts()).toContain("Actions");
  expect(texts()).toContain("Slide one");
  expect(texts()).toContain("First");
  await app.press("Actions");
  expect(texts()).toContain("Rename");
  expect(texts()).toContain("1");
  expect(texts()).toContain("3");
});
