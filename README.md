# nsh-json-render

Native Shell renderer for [json-render](https://github.com/vercel-labs/json-render). A spec constrained by a catalog becomes [Native Shell](https://nsh.dev/docs/) views, with data binding, visibility, actions, validation, and SpecStream updates.

`nsh-json-render/catalog` is a ready-made component set. An nsh app can render a spec without writing those components. The definitions follow the React Native standard catalog, and they include the shadcn components Native Shell can draw.

The package publishes TypeScript source. `nsh` compiles it with the app. Tested with nsh 0.9.0.

This package is derived from [vercel-labs/json-render](https://github.com/vercel-labs/json-render) and stays under the Apache License, Version 2.0. See `LICENSE` and `NOTICE`.

## Install

Install Native Shell, then the package.

Today, before the package is on npm, install this branch. The branch root is the package, and `@json-render/core@0.24.0` and `zod` come from npm:

```bash
curl -fsSL https://nsh.dev/install.sh | sh
pnpm add "github:xxww0098/json-render#standalone/nsh-json-render"
```

After publication, the same app uses:

```bash
pnpm add nsh-json-render
```

`zod` `^4.0.0` is a dependency and a peer dependency. `@json-render/core` is pinned to `0.24.0`.

## Minimal app

`App.tsx`:

```tsx
import { View, mount } from "nsh";
import { JSONUIProvider, Renderer, type Spec } from "nsh-json-render";
import { nshActionHandlers, nshRegistry } from "nsh-json-render/catalog";

const spec: Spec = {
  root: "page",
  elements: {
    page: {
      type: "Column",
      props: { gap: 12, padding: 16 },
      children: ["title", "save"],
    },
    title: {
      type: "Heading",
      props: { text: "Hello", level: "h1" },
      children: [],
    },
    save: {
      type: "Button",
      props: { label: "Save", variant: "primary" },
      children: [],
      on: { press: { action: "showAlert", params: { title: "Saved" } } },
    },
  },
};

function App() {
  return (
    <View style={{ flex: 1 }}>
      <JSONUIProvider
        registry={nshRegistry}
        initialState={{}}
        handlers={nshActionHandlers}
      >
        <Renderer spec={spec} registry={nshRegistry} />
      </JSONUIProvider>
    </View>
  );
}

mount(App);
```

Two-way fields use `{ "$bindState": "/path" }` or `{ "$bindItem": "field" }` on `value` or `checked`. Read a value back with `{ "$state": "/path" }` or `{ "$template": "Hello ${/path}" }`.

## Catalog

These components are in `nshRegistry` and `nshComponentDefinitions`.

Layout: `Container`, `Row`, `Column`, `Stack`, `Grid`, `ScrollContainer`, `SafeArea`, `Spacer`, `Pressable`, `Divider`, `Separator`.

Text and media: `Heading`, `Paragraph`, `Label`, `Text`, `Image`, `Avatar`, `Badge`, `Chip`, `Alert`.

Controls: `Button`, `Link`, `TextInput`, `Input`, `Textarea`, `SearchBar`, `Select`, `Checkbox`, `Radio`, `Switch`, `Slider`.

Feedback and overlays: `Spinner`, `Skeleton`, `ProgressBar`, `Progress`, `Card`, `ListItem`, `Table`, `Tabs`, `Accordion`, `Collapsible`, `Dialog`, `Modal`, `DropdownMenu`, `Pagination`, `Carousel`, `Tooltip`, `Popover`.

Actions in `nshActionHandlers`:

- `openURL` opens `params.url` with the system handler.
- `showAlert` shows the platform alert. `title` and `message` are the copy.

`setState`, `pushState`, `removeState`, and `validateForm` come from the renderer. Pass `handlers={{ ...nshActionHandlers, save: () => {} }}` to add your own.

`defineNshCatalog()` returns the catalog for `catalog.prompt()` when a model generates specs. `standardComponentDefinitions` is the React Native subset of the same definitions.

## Your own components

Read props in JSX. Native Shell runs a component function once, so a destructured parameter does not update.

```tsx
import { Text } from "nsh";
import { defineCatalog } from "@json-render/core";
import { defineRegistry } from "nsh-json-render";
import { schema } from "nsh-json-render/schema";
import { nshComponentDefinitions, nshRegistry } from "nsh-json-render/catalog";
import { z } from "zod";

const { registry: extra } = defineRegistry(
  defineCatalog(schema, {
    components: {
      Note: {
        props: z.object({ text: z.string() }),
        description: "A note",
      },
    },
    actions: {},
  }),
  {
    components: {
      Note: (props) => <Text>{String(props.props.text ?? "")}</Text>,
    },
  },
);

const registry = { ...nshRegistry, ...extra };
```

For a model prompt that includes both sets, pass `{ ...nshComponentDefinitions, Note: { ... } }` to `defineCatalog`. `useBoundProp` writes a `$bindState` or `$bindItem` path. Pass a function as the path when it can change, such as `$bindItem` on a row that stays mounted.

## Streaming

```tsx
import { createStreamingSpec } from "nsh-json-render";

const stream = createStreamingSpec();
stream.push('{"op":"add","path":"/root","value":"page"}\n');
```

Pass `spec={stream.spec()}` to `Renderer`. `useUIStream({ api })` POSTs a prompt and pushes the SpecStream JSONL response the same way.

## Limits

Checked on nsh 0.9.0, headless and with `nsh test --target web`, on Linux. macOS, Windows, iOS, and Android were not run.

- Native Shell has no `structuredClone`. Do not import `@json-render/core`'s experimental compose helpers from an nsh app.
- Native Shell has no `Intl.PluralRules`, so `$pluralize` is not usable.
- Release builds of Native Shell remove `eval`. This package does not call `eval`.
- There is no server renderer and no DOM devtools picker.
- `npm install nsh-json-render` does not work until the package is published.

## License

Apache-2.0. Copyright 2025 Vercel, Inc. and contributors. Derived from [vercel-labs/json-render](https://github.com/vercel-labs/json-render).
