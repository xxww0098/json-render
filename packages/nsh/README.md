# @json-render/nsh

Native Shell renderer for json-render. A spec constrained by a catalog becomes [Native Shell](https://nsh.dev/docs/) views, with data binding, visibility, actions, validation, and SpecStream updates.

`@json-render/nsh/catalog` is a ready-made set of components. An nsh app can render a spec without writing those components. The definitions follow the React Native standard catalog, and they also include the shadcn components Native Shell can draw (card, stack, input, select, tabs, dialog, and the rest listed below).

The package publishes TypeScript source. `nsh` compiles it with the app. Tested with nsh 0.9.0.

## Install

`@json-render/nsh` is not on npm yet, and this fork cannot publish that name: the `@json-render` scope belongs to the upstream project. Install the package from this branch with pnpm, which can take the `packages/nsh` directory of the git repository. `@json-render/core` is a normal `0.24.0` dependency and comes from npm.

```bash
curl -fsSL https://nsh.dev/install.sh | sh
pnpm add "github:xxww0098/json-render#cursor/nsh-renderer-182b&path:packages/nsh" zod
```

`zod` `^4.0.0` is a peer dependency. npm cannot install a subdirectory of a git repository, and `npm install github:xxww0098/json-render` installs the monorepo root, whose own dependencies use the `workspace:` protocol. That install fails. After a community package is published, the install can be a single package name.

## Minimal app

`App.tsx`:

```tsx
import { View, mount } from "nsh";
import { JSONUIProvider, Renderer, type Spec } from "@json-render/nsh";
import { nshActionHandlers, nshRegistry } from "@json-render/nsh/catalog";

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

`nsh.json` can require `">=0.9.0"`. Run it with `nsh run` and test it with `nsh test`.

`examples/nsh` in this repository is that pattern: a todo list, a bound field, visibility, and a SpecStream update, all drawn by `nshRegistry`.

Two-way fields use `{ "$bindState": "/path" }` or `{ "$bindItem": "field" }` on `value` or `checked`. Read the value back with `{ "$state": "/path" }` or `{ "$template": "Hello ${/path}" }`.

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
import { defineRegistry } from "@json-render/nsh";
import { schema } from "@json-render/nsh/schema";
import { nshComponentDefinitions, nshRegistry } from "@json-render/nsh/catalog";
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

For a model prompt that includes both sets, pass `{ ...nshComponentDefinitions, Note: { ... } }` to `defineCatalog`. `useBoundProp` from `@json-render/nsh` writes a `$bindState` or `$bindItem` path. Pass a function as the path when it can change, such as `$bindItem` on a row that stays mounted.

## Streaming

```tsx
import { createStreamingSpec } from "@json-render/nsh";

const stream = createStreamingSpec();
stream.push('{"op":"add","path":"/root","value":"page"}\n');
```

Pass `spec={stream.spec()}` to `Renderer`. `useUIStream({ api })` POSTs a prompt and pushes the SpecStream JSONL response the same way.

## Limits

Checked on nsh 0.9.0, headless, on Linux. macOS, Windows, iOS, Android, and the web target were not run.

- Native Shell has no `structuredClone`. Do not import `@json-render/core`'s experimental compose helpers from an nsh app.
- Native Shell has no `Intl.PluralRules`, so `$pluralize` is not usable.
- Release builds of Native Shell remove `eval`. This package does not call `eval`.
- There is no server renderer and no DOM devtools picker.

## License

Apache-2.0
