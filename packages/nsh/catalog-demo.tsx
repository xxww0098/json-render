import { View, mount } from "nsh";
import { JSONUIProvider, Renderer, type Spec } from "@json-render/nsh";
import { nshRegistry } from "@json-render/nsh/catalog";

const spec: Spec = {
  root: "page",
  elements: {
    page: {
      type: "Column",
      props: { gap: 8, padding: 12 },
      children: ["card", "badge", "alert", "progress", "switch"],
    },
    card: {
      type: "Card",
      props: { title: "Inbox", description: "3 new" },
      children: [],
    },
    badge: {
      type: "Badge",
      props: { text: "New", variant: "info" },
      children: [],
    },
    alert: {
      type: "Alert",
      props: { title: "Saved", message: "All set", type: "success" },
      children: [],
    },
    progress: {
      type: "Progress",
      props: { value: 40, max: 100, label: "Upload" },
      children: [],
    },
    switch: {
      type: "Switch",
      props: { label: "Alerts", checked: false },
      children: [],
    },
  },
};

function App() {
  return (
    <View style={{ flex: 1 }}>
      <JSONUIProvider registry={nshRegistry} initialState={{}}>
        <Renderer spec={spec} registry={nshRegistry} />
      </JSONUIProvider>
    </View>
  );
}

mount(App);
