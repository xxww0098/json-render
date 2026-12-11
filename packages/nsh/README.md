# @json-render/nsh

Native Shell renderer for json-render. Turn JSON specs into [Native Shell](https://nsh.dev/docs/) components with data binding, visibility, actions, validation, and SpecStream updates.

The package uses `@json-render/core` for catalogs, prop resolution, visibility, actions, and streaming. Native Shell's reactivity is the same shape as Solid: a component function runs once, and JSX that reads a prop or signal updates on its own.

## Installation

Install Native Shell, then the packages:

```bash
curl -fsSL https://nsh.dev/install.sh | sh
npm install @json-render/core @json-render/nsh zod
```

`zod` `^4.0.0` is a peer dependency. This package publishes TypeScript source. The `nsh` compiler compiles it with your app, so there is no `dist` build.

Tested with nsh 0.9.0. `nsh.json` can require `">=0.9.0"`.

## Quick start

### 1. Create a catalog

```typescript
import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/nsh/schema";
import { z } from "zod";

export const catalog = defineCatalog(schema, {
  components: {
    Card: {
      props: z.object({
        title: z.string(),
      }),
      slots: ["default"],
      description: "A card container",
    },
    Button: {
      props: z.object({
        label: z.string(),
      }),
      description: "A pressable label that emits press",
    },
    Field: {
      props: z.object({
        value: z.string(),
        label: z.string(),
        placeholder: z.string(),
      }),
      description: "Text field with optional state binding",
    },
  },
  actions: {
    submit: { description: "Submit the form" },
  },
});
```

### 2. Define components

Read changing values in JSX. Native Shell runs the component once, so `function Field({ value })` keeps the first `value`.

`useBoundProp` returns the value it was given and a setter. Pass a function as the path when the path can change (`$bindItem` on a row that stays mounted).

```tsx
import { Input, Text, View } from "nsh";
import { defineRegistry, useBoundProp } from "@json-render/nsh";
import { catalog } from "./catalog";

export const { registry } = defineRegistry(catalog, {
  components: {
    Card: (props) => (
      <View style={{ gap: 8, padding: 12 }}>
        <Text>{String(props.props.title ?? "")}</Text>
        {props.children}
      </View>
    ),
    Button: (props) => (
      <View role="button" onPress={() => props.emit("press")}>
        <Text>{String(props.props.label ?? "")}</Text>
      </View>
    ),
    Field: (props) => {
      const [, setValue] = useBoundProp<string>(
        undefined,
        () => props.bindings?.value,
      );
      return (
        <View style={{ gap: 4 }}>
          <Text>{String(props.props.label ?? "")}</Text>
          <Input
            value={String(props.props.value ?? "")}
            placeholder={String(props.props.placeholder ?? "")}
            onChange={(event) => setValue(event.value)}
          />
        </View>
      );
    },
  },
  actions: {
    submit: async () => {},
  },
});
```

`Input` is `nsh/base`'s text field. Its `onChange` event is `{ value: string }`.

Named slots are on `props.slots`. Put default children in `props.children`, and `header` or `footer` in `props.slots.header` and `props.slots.footer`.

### 3. Render a spec

```tsx
import { mount, View } from "nsh";
import { JSONUIProvider, Renderer, type Spec } from "@json-render/nsh";
import { registry } from "./registry";

function App(props: { spec: Spec | null }) {
  return (
    <View style={{ flex: 1 }}>
      <JSONUIProvider
        registry={registry}
        initialState={{ form: { name: "" } }}
        handlers={{ submit: () => console.log("submit") }}
      >
        <Renderer spec={props.spec} registry={registry} />
      </JSONUIProvider>
    </View>
  );
}

mount(App);
```

`examples/nsh` is a small app that renders a spec, binds an input, repeats a list, toggles visibility, and applies a SpecStream patch.

## Spec format

The spec is the flat element map used by the React, Vue, and Solid renderers:

```typescript
interface Spec {
  root: string;
  elements: Record<string, UIElement>;
  state?: Record<string, unknown>;
}

interface UIElement {
  type: string;
  props: Record<string, unknown>;
  children?: string[];
  slots?: Record<string, string[]>;
  visible?: VisibilityCondition;
  repeat?: { statePath: string | { $item: string }; key?: string };
  on?: Record<string, ActionBinding | ActionBinding[]>;
  watch?: Record<string, ActionBinding | ActionBinding[]>;
}
```

Prop values can be `$state`, `$item`, `$index`, `$bindState`, `$bindItem`, `$cond`, `$computed`, and `$template`. The renderer resolves them from the state model and the current repeat item.

## Providers

| Provider              | Purpose                                         |
| --------------------- | ----------------------------------------------- |
| `StateProvider`       | State model and JSON Pointer read/write         |
| `ActionProvider`      | Action dispatch, loading, and confirmation      |
| `VisibilityProvider`  | Visibility conditions from the current state    |
| `ValidationProvider`  | Field and form validation                       |
| `RepeatScopeProvider` | Repeat context (`$item`, `$index`, `$bindItem`) |
| `JSONUIProvider`      | Those providers in one tree                     |

Pass a `StateStore` from `createStateStore` to `StateProvider` or `JSONUIProvider` to own the store yourself. `initialState` and `onStateChange` apply only when `store` is omitted.

## Built-in actions

`ActionProvider` handles these actions from the schema:

- `setState`
- `pushState`
- `removeState`
- `validateForm`

`setState`, `pushState`, and `removeState` write the state model. `pushState` resolves `$state` and `$id` inside `value`. `validateForm` runs registered field checks and writes `{ valid, errors }` to `/formValidation` unless `statePath` says otherwise.

Register a field with `useFieldValidation(path, config)` inside the component that edits it.

A binding with `confirm` shows `ConfirmDialog` until the user presses the confirm or cancel label.

## Events

`emit("press")` runs the element's `on.press` binding. `on("press")` returns `{ emit, bound, shouldPreventDefault }`. Call `on` from the event handler if you need that metadata for the current spec. A call in the component body keeps the first result.

`watch` runs its actions when the named state paths change.

## Streaming

`createStreamingSpec` compiles SpecStream JSONL into a signal:

```tsx
import { createStreamingSpec } from "@json-render/nsh";

const stream = createStreamingSpec();
stream.push('{"op":"add","path":"/root","value":"card"}\n');
```

Pass `spec={stream.spec()}` to `Renderer`. Each push clones the compiled spec, so a later patch does not mutate the tree already on screen.

`useUIStream({ api })` POSTs `{ prompt, context, currentSpec }` and pushes the response body through the same compiler. Read `spec`, `isStreaming`, `error`, and `usage` in JSX. `send(prompt)` starts a request and aborts the previous one.

## Runtime limits

These were checked on nsh 0.9.0, headless, on Linux. macOS, Windows, iOS, Android, and the web target were not run.

- Native Shell does not provide `structuredClone`. `@json-render/core` uses it in the experimental compose helpers, which this renderer does not call. Do not import those helpers from an nsh app.
- Native Shell does not provide `Intl.PluralRules`. `$pluralize` from `@json-render/directives` will throw.
- Release builds of Native Shell remove `eval`. This package does not call `eval`.
- There is no server renderer and no DOM devtools picker. `data-jr-key` is a DOM hook, and Native Shell has no DOM.

## License

Apache-2.0
