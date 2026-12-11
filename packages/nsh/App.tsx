import { Text, View, mount } from "nsh";
import { Input } from "nsh/base";
import { defineCatalog, createStateStore, type Spec } from "@json-render/core";
import { z } from "zod";
import {
  JSONUIProvider,
  Renderer,
  createStreamingSpec,
  defineRegistry,
  useBoundProp,
  useFieldValidation,
  useUIStream,
  type BaseComponentProps,
} from "./src/index";
import { schema } from "./src/schema";

const catalog = defineCatalog(schema, {
  components: {
    Stack: {
      props: z.object({}),
      slots: ["default"],
      description: "Vertical stack",
    },
    Layout: {
      props: z.object({}),
      slots: ["default", "header", "footer"],
      description: "Header, body, and footer",
    },
    Text: {
      props: z.object({
        text: z.unknown(),
        prefix: z.string(),
      }),
      slots: [],
      description: "A line of text",
    },
    Heading: {
      props: z.object({
        text: z.unknown(),
        prefix: z.string(),
      }),
      slots: [],
      description: "A larger line of text",
    },
    Button: {
      props: z.object({ label: z.string() }),
      slots: [],
      description: "Pressable label",
    },
    Field: {
      props: z.object({
        value: z.unknown(),
        placeholder: z.string(),
        validate: z.boolean(),
      }),
      slots: [],
      description: "Text field bound to state",
    },
  },
  actions: {
    increment: { description: "Add 1 to /count" },
    shout: { description: "Copy the uppercase name to /shout" },
  },
});

function line(
  props: BaseComponentProps<{ text?: unknown; prefix?: unknown }>,
  mark: string,
) {
  return (
    <Text>
      {mark + String(props.props.prefix ?? "") + String(props.props.text ?? "")}
    </Text>
  );
}

const { registry } = defineRegistry(catalog, {
  components: {
    Stack: (props) => <View style={{ gap: 6 }}>{props.children}</View>,
    Layout: (props) => (
      <View style={{ gap: 6 }}>
        {props.slots?.header}
        {props.children}
        {props.slots?.footer}
      </View>
    ),
    Text: (props) => line(props, ""),
    Heading: (props) => line(props, "H:"),
    Button: (props) => (
      <View
        role="button"
        onPress={() => props.emit("press")}
        style={{ padding: 8 }}
      >
        <Text>{String(props.props.label ?? "")}</Text>
      </View>
    ),
    Field: (props) => {
      const shouldValidate = props.props.validate === true;
      const path = props.bindings?.value ?? "";
      const field = shouldValidate
        ? useFieldValidation(path, {
            checks: [{ type: "required", message: "Name is required" }],
          })
        : undefined;
      const [, setValue] = useBoundProp<string>(
        undefined,
        () => props.bindings?.value,
      );
      return (
        <View style={{ gap: 4 }}>
          <Input
            testID={String(props.props.placeholder ?? "field")}
            value={String(props.props.value ?? "")}
            placeholder={String(props.props.placeholder ?? "")}
            onChange={(event: { value: string }) => setValue(event.value)}
          />
          <If when={field !== undefined && field.errors.length > 0}>
            <Text>{field?.errors[0] ?? ""}</Text>
          </If>
        </View>
      );
    },
  },
  actions: {
    increment: async () => {},
    shout: async () => {},
  },
});

const initialState = {
  form: { name: "" },
  count: 0,
  echo: "",
  shout: "",
  confirmed: 0,
  todos: [
    { id: "1", title: "Ship renderer", tags: ["nsh", "ui"] },
    { id: "2", title: "Write tests", tags: ["docs"] },
  ],
};

const spec: Spec = {
  root: "page",
  elements: {
    page: {
      type: "Stack",
      props: {},
      children: [
        "layout",
        "name",
        "hello",
        "upper",
        "echo",
        "shout",
        "shoutText",
        "increment",
        "count",
        "phase",
        "visible",
        "validate",
        "valid",
        "add",
        "remove",
        "list",
        "confirm",
        "confirmed",
      ],
      watch: {
        "/form/name": {
          action: "setState",
          params: {
            statePath: "/echo",
            value: { $state: "/form/name" },
          },
        },
      },
    },
    layout: {
      type: "Layout",
      props: {},
      children: ["body"],
      slots: { header: ["header"], footer: ["footer"] },
    },
    header: {
      type: "Text",
      props: { prefix: "", text: "slot:header" },
      children: [],
    },
    body: {
      type: "Text",
      props: { prefix: "", text: "slot:body" },
      children: [],
    },
    footer: {
      type: "Text",
      props: { prefix: "", text: "slot:footer" },
      children: [],
    },
    name: {
      type: "Field",
      props: {
        value: { $bindState: "/form/name" },
        placeholder: "Your name",
        validate: true,
      },
      children: [],
    },
    hello: {
      type: "Text",
      props: { prefix: "", text: { $template: "hello:${/form/name}" } },
      children: [],
    },
    upper: {
      type: "Text",
      props: {
        prefix: "upper:",
        text: {
          $computed: "upper",
          args: { value: { $state: "/form/name" } },
        },
      },
      children: [],
    },
    echo: {
      type: "Text",
      props: { prefix: "", text: { $template: "echo:${/echo}" } },
      children: [],
    },
    shout: {
      type: "Button",
      props: { label: "Shout" },
      children: [],
      on: { press: { action: "shout" } },
    },
    shoutText: {
      type: "Text",
      props: { prefix: "", text: { $template: "shout:${/shout}" } },
      children: [],
    },
    increment: {
      type: "Button",
      props: { label: "Increment" },
      children: [],
      on: { press: { action: "increment" } },
    },
    count: {
      type: "Text",
      props: { prefix: "count:", text: { $state: "/count" } },
      children: [],
    },
    phase: {
      type: "Text",
      props: {
        prefix: "phase:",
        text: {
          $cond: { $state: "/count", gt: 0 },
          $then: "positive",
          $else: "zero",
        },
      },
      children: [],
    },
    visible: {
      type: "Text",
      props: { prefix: "", text: "shown-when-positive" },
      children: [],
      visible: { $state: "/count", gt: 0 },
    },
    validate: {
      type: "Button",
      props: { label: "Validate" },
      children: [],
      on: {
        press: {
          action: "validateForm",
          params: { statePath: "/formValidation" },
        },
      },
    },
    valid: {
      type: "Text",
      props: {
        prefix: "",
        text: { $template: "valid:${/formValidation/valid}" },
      },
      children: [],
    },
    list: {
      type: "Stack",
      props: {},
      repeat: { statePath: "/todos", key: "id" },
      children: ["todoTitle", "todoIndex", "todoField", "tags"],
    },
    todoTitle: {
      type: "Text",
      props: { prefix: "", text: { $template: "todo:${title}" } },
      children: [],
    },
    todoIndex: {
      type: "Text",
      props: { prefix: "idx:", text: { $index: true } },
      children: [],
    },
    todoField: {
      type: "Field",
      props: {
        value: { $bindItem: "title" },
        placeholder: { $template: "edit-${id}" },
        validate: false,
      },
      children: [],
    },
    tags: {
      type: "Stack",
      props: {},
      repeat: { statePath: { $item: "tags" } },
      children: ["tag"],
    },
    tag: {
      type: "Text",
      props: { prefix: "tag:", text: { $item: "" } },
      children: [],
    },
    add: {
      type: "Button",
      props: { label: "Add todo" },
      children: [],
      on: {
        press: {
          action: "pushState",
          params: {
            statePath: "/todos",
            value: { id: "3", title: "Added", tags: ["new"] },
          },
        },
      },
    },
    remove: {
      type: "Button",
      props: { label: "Remove first" },
      children: [],
      on: {
        press: {
          action: "removeState",
          params: { statePath: "/todos", index: 0 },
        },
      },
    },
    confirm: {
      type: "Button",
      props: { label: "Confirm me" },
      children: [],
      on: {
        press: {
          action: "setState",
          params: { statePath: "/confirmed", value: 1 },
          confirm: {
            title: "Really?",
            message: "Apply the change",
            confirmLabel: "Yes",
            cancelLabel: "No",
          },
        },
      },
    },
    confirmed: {
      type: "Text",
      props: { prefix: "confirmed:", text: { $state: "/confirmed" } },
      children: [],
    },
  },
};

const streamChunks = [
  [
    { op: "add", path: "/root", value: "card" },
    {
      op: "add",
      path: "/elements/card",
      value: { type: "Stack", props: {}, children: ["label"] },
    },
    {
      op: "add",
      path: "/elements/label",
      value: {
        type: "Text",
        props: { text: "Draft", prefix: "" },
        children: [],
      },
    },
  ],
  [
    {
      op: "replace",
      path: "/elements/label",
      value: {
        type: "Heading",
        props: { text: "Final", prefix: "" },
        children: [],
      },
    },
  ],
];

function jsonl(lines: unknown[]): string {
  return lines.map((line) => JSON.stringify(line)).join("\n") + "\n";
}

function App() {
  const store = createStateStore(initialState);
  const stream = createStreamingSpec();
  const generated = useUIStream({ api: "https://example.test/generate" });
  let cursor = 0;

  return (
    <View style={{ flex: 1, gap: 8, padding: 12 }}>
      <JSONUIProvider
        registry={registry}
        store={store}
        functions={{
          upper: (args) => String(args.value ?? "").toUpperCase(),
        }}
        handlers={{
          increment: () => {
            store.set("/count", Number(store.get("/count") ?? 0) + 1);
          },
          shout: () => {
            store.set(
              "/shout",
              String(store.get("/form/name") ?? "").toUpperCase(),
            );
          },
        }}
      >
        <Renderer spec={spec} registry={registry} />
      </JSONUIProvider>
      <View
        role="button"
        style={{ padding: 8 }}
        onPress={() => {
          const chunk = streamChunks[cursor];
          if (!chunk) return;
          cursor += 1;
          stream.push(jsonl(chunk));
        }}
      >
        <Text>Apply stream</Text>
      </View>
      <JSONUIProvider registry={registry} initialState={{}}>
        <Renderer spec={stream.spec()} registry={registry} loading />
      </JSONUIProvider>
      <View
        role="button"
        style={{ padding: 8 }}
        onPress={() => {
          void generated.send("card");
        }}
      >
        <Text>Generate</Text>
      </View>
      <JSONUIProvider registry={registry} initialState={{}}>
        <Renderer
          spec={generated.spec}
          registry={registry}
          loading={generated.isStreaming}
        />
      </JSONUIProvider>
    </View>
  );
}

mount(App);
