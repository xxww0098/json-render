import { expect, open, test } from "nsh/test";

const specLine = JSON.stringify({
  op: "add",
  path: "/root",
  value: "page",
});
const usage =
  '{"__meta":"usage","promptTokens":1,"completionTokens":2,"totalTokens":3}';

test("keeps streaming when a second request replaces the first", async () => {
  let calls = 0;
  const app = await open("./stream-demo.tsx", {
    clock: {},
    network: {
      "POST https://example.test/generate": () => {
        calls += 1;
        if (calls === 1) return { body: "", open: true };
        return {
          body: specLine + "\n",
          delay: 1000,
        };
      },
    },
  });

  await app.press("Send one");
  await app.press("Send two");
  expect(app.texts()).toContain("streaming:true");
  const clock = app.clock;
  if (!clock) throw new Error("expected a manual clock");
  await clock.runFor(1000);
  expect(app.texts()).toContain("root:page");
  expect(app.texts()).toContain("streaming:false");
});

test("reads usage metadata split across response chunks", async () => {
  const split = 20;
  const app = await open("./stream-demo.tsx", {
    network: {
      "POST https://example.test/generate": {
        body: usage.slice(0, split),
        parts: [{ body: usage.slice(split) + "\n" + specLine + "\n" }],
      },
    },
  });

  await app.press("Send one");
  expect(app.texts()).toContain("usage:3");
  expect(app.texts()).toContain("root:page");
});
