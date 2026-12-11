import { describe, expect, it } from "vitest";
import { defineCatalog } from "@json-render/core";
import { z } from "zod";
import { nshComponentDefinitions } from "./src/catalog/definitions";
import { schema } from "./src/schema";

describe("nsh schema", () => {
  it("describes catalog components and built-in actions in the prompt", () => {
    const catalog = defineCatalog(schema, {
      components: {
        Card: {
          props: z.object({ title: z.string() }),
          slots: ["default", "header"],
          description: "A card container",
        },
      },
      actions: {
        save: { description: "Save the form" },
      },
    });

    const prompt = catalog.prompt();
    expect(prompt).toContain("Card");
    expect(prompt).toContain("slots: header");
    expect(prompt).toContain("save");
    expect(JSON.stringify(catalog.jsonSchema())).toContain("slots");
    expect(prompt).toContain("setState");
    expect(prompt).toContain("validateForm");
  });

  it("includes the react-native standard components and common shadcn names", () => {
    const names = Object.keys(nshComponentDefinitions);
    for (const name of [
      "Column",
      "Button",
      "TextInput",
      "Card",
      "ListItem",
      "Stack",
      "Input",
      "Select",
      "Alert",
      "Progress",
      "Tabs",
      "Dialog",
    ]) {
      expect(names).toContain(name);
    }
  });
});
