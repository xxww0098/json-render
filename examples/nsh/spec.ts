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
      type: "Stack",
      props: {},
      children: ["title", "draft", "add", "toggle", "list", "stream"],
    },
    title: {
      type: "Text",
      props: { text: "Native Shell" },
      children: [],
    },
    draft: {
      type: "Field",
      props: {
        value: { $bindState: "/draft" },
        placeholder: "New todo",
      },
      children: [],
    },
    add: {
      type: "Button",
      props: { label: "Add" },
      children: [],
      on: { press: { action: "addTodo" } },
    },
    toggle: {
      type: "Button",
      props: { label: "Toggle done" },
      children: [],
      on: { press: { action: "toggleDone" } },
    },
    list: {
      type: "Stack",
      props: {},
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
    stream: {
      type: "Text",
      props: { text: "Stream a heading from the button below." },
      children: [],
    },
  },
};
