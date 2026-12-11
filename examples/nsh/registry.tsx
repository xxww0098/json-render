import { Text, View } from "nsh";
import { Input } from "nsh/base";
import { defineRegistry, useBoundProp } from "@json-render/nsh";
import { catalog } from "./catalog";

export const { registry } = defineRegistry(catalog, {
  components: {
    Stack: (props) => (
      <View style={{ gap: 8, padding: 16 }}>{props.children}</View>
    ),
    Text: (props) => <Text>{String(props.props.text ?? "")}</Text>,
    Button: (props) => (
      <View
        role="button"
        onPress={() => props.emit("press")}
        style={{ padding: 8, backgroundColor: "#0969da", borderRadius: 6 }}
      >
        <Text style={{ color: "#ffffff" }}>
          {String(props.props.label ?? "")}
        </Text>
      </View>
    ),
    Field: (props) => {
      const [, setValue] = useBoundProp<string>(
        undefined,
        () => props.bindings?.value,
      );
      return (
        <Input
          value={String(props.props.value ?? "")}
          placeholder={String(props.props.placeholder ?? "")}
          onChange={(event: { value: string }) => setValue(event.value)}
        />
      );
    },
  },
  actions: {
    addTodo: async () => {},
    toggleDone: async () => {},
  },
});
