import { Text, View, mount } from "nsh";
import { JSONUIProvider, Renderer, useUIStream } from "./src/index";
import { nshRegistry } from "./src/catalog";

function App() {
  const generated = useUIStream({ api: "https://example.test/generate" });
  return (
    <View style={{ gap: 8, padding: 12 }}>
      <Text>{"streaming:" + String(generated.isStreaming)}</Text>
      <Text>{"usage:" + String(generated.usage?.totalTokens ?? "")}</Text>
      <Text>{"root:" + String(generated.spec?.root ?? "")}</Text>
      <View role="button" onPress={() => void generated.send("one")}>
        <Text>Send one</Text>
      </View>
      <View role="button" onPress={() => void generated.send("two")}>
        <Text>Send two</Text>
      </View>
      <JSONUIProvider registry={nshRegistry} initialState={{}}>
        <Renderer
          spec={generated.spec}
          registry={nshRegistry}
          loading={generated.isStreaming}
        />
      </JSONUIProvider>
    </View>
  );
}

mount(App);
