import { expect, open, test } from "nsh/test";

const generateBody = [
  JSON.stringify({ op: "add", path: "/root", value: "card" }),
  JSON.stringify({
    op: "add",
    path: "/elements/card",
    value: { type: "Stack", props: {}, children: ["label"] },
  }),
  JSON.stringify({
    op: "add",
    path: "/elements/label",
    value: {
      type: "Text",
      props: { text: "Generated card", prefix: "" },
      children: [],
    },
  }),
].join("\n");

test("renders spec bindings, repeat, slots, and visibility", async () => {
  const app = await open("./App.tsx");
  const texts = () => app.texts();

  expect(texts()).toContain("slot:header");
  expect(texts()).toContain("slot:body");
  expect(texts()).toContain("slot:footer");
  expect(texts()).toContain("hello:");
  expect(texts()).toContain("count:0");
  expect(texts()).toContain("phase:zero");
  expect(texts()).not.toContain("shown-when-positive");
  expect(texts()).toContain("todo:Ship renderer");
  expect(texts()).toContain("todo:Write tests");
  expect(texts()).toContain("idx:0");
  expect(texts()).toContain("idx:1");
  expect(texts()).toContain("tag:nsh");
  expect(texts()).toContain("tag:ui");
  expect(texts()).toContain("tag:docs");

  await app.type("Your name", "Ada");
  expect(texts()).toContain("hello:Ada");
  expect(texts()).toContain("upper:ADA");
  expect(texts()).toContain("echo:Ada");

  await app.press("Shout");
  expect(texts()).toContain("shout:ADA");

  await app.press("Increment");
  expect(texts()).toContain("count:1");
  expect(texts()).toContain("phase:positive");
  expect(texts()).toContain("shown-when-positive");

  await app.press("Validate");
  expect(texts()).toContain("valid:true");

  await app.type("id:edit-1", "!");
  expect(texts()).toContain("todo:Ship renderer!");

  await app.press("Add todo");
  expect(texts()).toContain("todo:Added");
  expect(texts()).toContain("tag:new");
  expect(texts()).toContain("idx:2");

  await app.press("Remove first");
  expect(texts()).not.toContain("todo:Ship renderer!");
  expect(texts()).toContain("todo:Write tests");
});

test("confirms an action before writing state", async () => {
  const app = await open("./App.tsx");
  expect(app.texts()).toContain("confirmed:0");
  await app.press("Confirm me");
  expect(app.texts()).toContain("Really?");
  expect(app.texts()).toContain("confirmed:0");
  await app.press("No");
  expect(app.texts()).toContain("confirmed:0");
  await app.press("Confirm me");
  await app.press("Yes");
  expect(app.texts()).toContain("confirmed:1");
});

test("validation reports an empty required field", async () => {
  const app = await open("./App.tsx");
  await app.press("Validate");
  expect(app.texts()).toContain("valid:false");
  expect(app.texts()).toContain("Name is required");
});

test("applies SpecStream patches and replaces an element type", async () => {
  const app = await open("./App.tsx");
  expect(app.texts()).not.toContain("Draft");
  await app.press("Apply stream");
  expect(app.texts()).toContain("Draft");
  await app.press("Apply stream");
  expect(app.texts()).not.toContain("Draft");
  expect(app.texts()).toContain("H:Final");
});

test("streams a spec from useUIStream", async () => {
  const app = await open("./App.tsx", {
    network: {
      "POST https://example.test/generate": { body: generateBody },
    },
  });
  await app.press("Generate");
  await app.waitFor("Generated card");
  expect(app.texts()).toContain("Generated card");
});
