import { Text, View, mount } from "nsh";
import { createStateStore, type Spec } from "@json-render/core";
import { JSONUIProvider, Renderer, type ComponentRegistry } from "./src/index";

const registry: ComponentRegistry = {
  Stack: (props) => <View style={{ gap: 8 }}>{props.children}</View>,
  Text: (props) => <Text>{String(props.element.props.text ?? "")}</Text>,
};

const spec: Spec = {
  root: "page",
  elements: {
    page: {
      type: "Stack",
      props: {},
      children: ["name", "echo"],
      watch: {
        "/name": {
          action: "setState",
          params: { statePath: "/echo", value: { $state: "/name" } },
        },
      },
    },
    name: {
      type: "Text",
      props: { text: { $template: "name:${/name}" } },
      children: [],
    },
    echo: {
      type: "Text",
      props: { text: { $template: "echo:${/echo}" } },
      children: [],
    },
  },
};

function App() {
  const store = createStateStore({ name: "", echo: "" });
  return (
    <View style={{ gap: 8, padding: 12 }}>
      <JSONUIProvider registry={registry} store={store}>
        <Renderer spec={spec} registry={registry} />
        <View
          role="button"
          onPress={() => {
            store.set("/name", "Direct");
          }}
        >
          <Text>Set name</Text>
        </View>
      </JSONUIProvider>
    </View>
  );
}

mount(App);
