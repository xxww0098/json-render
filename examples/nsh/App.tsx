import { Text, View, mount } from "nsh";
import { createStateStore } from "@json-render/core";
import {
  JSONUIProvider,
  Renderer,
  createStreamingSpec,
} from "@json-render/nsh";
import { nshActionHandlers, nshRegistry } from "@json-render/nsh/catalog";
import { initialState, spec } from "./spec";

const streamLines = [
  { op: "add", path: "/root", value: "heading" },
  {
    op: "add",
    path: "/elements/heading",
    value: {
      type: "Text",
      props: { text: "Streamed heading" },
      children: [],
    },
  },
];

function App() {
  const store = createStateStore(initialState);
  const stream = createStreamingSpec();

  return (
    <View style={{ flex: 1, gap: 8 }}>
      <JSONUIProvider
        registry={nshRegistry}
        store={store}
        handlers={{
          ...nshActionHandlers,
          addTodo: () => {
            const draft = String(store.get("/draft") ?? "").trim();
            if (!draft) return;
            const todos =
              (store.get("/todos") as Array<{
                id: string;
                title: string;
                done: boolean;
              }>) ?? [];
            store.set("/todos", [
              ...todos,
              { id: String(todos.length + 1), title: draft, done: false },
            ]);
            store.set("/draft", "");
          },
          toggleDone: () => {
            store.set("/showDone", store.get("/showDone") !== true);
          },
        }}
      >
        <Renderer spec={spec} registry={nshRegistry} />
      </JSONUIProvider>
      <View
        role="button"
        style={{ padding: 8 }}
        onPress={() => {
          stream.push(
            streamLines.map((line) => JSON.stringify(line)).join("\n") + "\n",
          );
        }}
      >
        <Text>Stream</Text>
      </View>
      <JSONUIProvider registry={nshRegistry} initialState={{}}>
        <Renderer spec={stream.spec()} registry={nshRegistry} loading />
      </JSONUIProvider>
    </View>
  );
}

mount(App);
