import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/nsh/schema";
import { z } from "zod";

export const catalog = defineCatalog(schema, {
  components: {
    Stack: {
      props: z.object({}),
      slots: ["default"],
      description: "Vertical stack of children",
    },
    Text: {
      props: z.object({ text: z.string() }),
      slots: [],
      description: "A line of text",
    },
    Button: {
      props: z.object({ label: z.string() }),
      slots: [],
      description: "Button that emits press",
    },
    Field: {
      props: z.object({
        value: z.string(),
        placeholder: z.string(),
      }),
      slots: [],
      description: "Text field bound to state",
    },
  },
  actions: {
    addTodo: { description: "Append /draft to /todos and clear /draft" },
    toggleDone: { description: "Flip /showDone" },
  },
});
