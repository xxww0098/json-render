import type { Spec } from "@json-render/nsh";

export const initialState = {
  draft: "",
  showDone: false,
  todos: [
    { id: "1", title: "Read the spec", done: true },
    { id: "2", title: "Render it", done: false },
  ],
};

export const spec: Spec = {
  root: "page",
  elements: {
    page: {
      type: "Column",
      props: { gap: 12, padding: 16 },
      children: ["title", "draft", "echo", "add", "toggle", "list"],
    },
    title: {
      type: "Heading",
      props: { text: "Native Shell", level: "h1" },
      children: [],
    },
    draft: {
      type: "TextInput",
      props: {
        label: "Todo",
        placeholder: "New todo",
        value: { $bindState: "/draft" },
      },
      children: [],
    },
    echo: {
      type: "Text",
      props: { text: { $template: "draft:${/draft}" } },
      children: [],
    },
    add: {
      type: "Button",
      props: { label: "Add", variant: "primary" },
      children: [],
      on: { press: { action: "addTodo" } },
    },
    toggle: {
      type: "Button",
      props: { label: "Toggle done", variant: "secondary" },
      children: [],
      on: { press: { action: "toggleDone" } },
    },
    list: {
      type: "Column",
      props: { gap: 8 },
      repeat: { statePath: "/todos", key: "id" },
      children: ["item"],
    },
    item: {
      type: "Text",
      props: { text: { $template: "todo:${title}" } },
      children: [],
      visible: {
        $or: [{ $state: "/showDone" }, { $item: "done", eq: false }],
      },
    },
  },
};
