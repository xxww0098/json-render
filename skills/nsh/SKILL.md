---
name: nsh
description: Native Shell renderer for json-render. Use when building @json-render/nsh catalogs and registries, rendering specs in an nsh app, or wiring state, visibility, actions, validation, and SpecStream.
---

# @json-render/nsh

`@json-render/nsh` renders json-render specs as Native Shell components. `@json-render/nsh/catalog` exports `nshRegistry`, `nshActionHandlers`, and `defineNshCatalog()` so an app can render a spec without writing the components. The definitions follow the React Native standard catalog and add the shadcn components Native Shell can draw. Native Shell runs each component once, then updates the JSX expressions that read signals or props.

## Quick start

```tsx
import { mount, Text, View } from "nsh";
import { JSONUIProvider, Renderer, type Spec } from "@json-render/nsh";
import { registry } from "./registry";

function App() {
  return (
    <JSONUIProvider registry={registry} initialState={{}}>
      <Renderer spec={spec} registry={registry} />
    </JSONUIProvider>
  );
}

mount(App);
```

## Catalog and registry

```tsx
import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/nsh/schema";
import { defineRegistry, useBoundProp } from "@json-render/nsh";
import { Input, Text, View } from "nsh";
import { z } from "zod";

export const catalog = defineCatalog(schema, {
  components: {
    Button: {
      props: z.object({ label: z.string() }),
      description: "Pressable label",
    },
    Field: {
      props: z.object({ value: z.string(), placeholder: z.string() }),
      description: "Text field",
    },
  },
  actions: {},
});

export const { registry } = defineRegistry(catalog, {
  components: {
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
        <Input
          value={String(props.props.value ?? "")}
          placeholder={String(props.props.placeholder ?? "")}
          onChange={(event) => setValue(event.value)}
        />
      );
    },
  },
});
```

Read `props.props`, `props.children`, `props.slots`, and `props.bindings` in JSX or in a function the JSX calls. Do not destructure them in the parameter list. That reads them once.

`useBoundProp`'s second argument can be a function. Call that form for `$bindItem`, because a kept row's state path changes when its index changes.

## SpecStream

`createStreamingSpec` pushes JSONL patches into a signal. `useUIStream` POSTs a prompt and does the same with the response body.

```tsx
const stream = createStreamingSpec();
stream.push('{"op":"add","path":"/root","value":"card"}\n');
```

Pass `spec={stream.spec()}` to `Renderer`.

## Limits

The package is TSX source. `nsh` compiles it with the app. It was tested with nsh 0.9.0, headless, on Linux.

`@json-render/core`'s experimental compose helpers call `structuredClone`, which this runtime does not provide. `$pluralize` needs `Intl.PluralRules`, which it also does not provide. Do not call either from an nsh app.
