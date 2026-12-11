---
name: nsh-json-render
description: Render json-render specs in a Native Shell app with nsh-json-render. Use when installing the package, rendering a spec with the built-in catalog, or adding a component.
---

# nsh-json-render

`nsh-json-render` renders json-render specs as Native Shell components. `nsh-json-render/catalog` exports `nshRegistry`, `nshActionHandlers`, and `defineNshCatalog()` so an app can render a spec without writing the components.

Install Native Shell, then:

```bash
pnpm add "github:xxww0098/json-render#standalone/nsh-json-render"
```

After the package is published, that becomes `pnpm add nsh-json-render`. It depends on `@json-render/core@0.24.0` and `zod`.

```tsx
import { View, mount } from "nsh";
import { JSONUIProvider, Renderer, type Spec } from "nsh-json-render";
import { nshRegistry } from "nsh-json-render/catalog";

const spec = {
  root: "page",
  elements: {
    page: {
      type: "Column",
      props: { gap: 12, padding: 16 },
      children: ["title"],
    },
    title: {
      type: "Heading",
      props: { text: "Hello", level: "h1" },
      children: [],
    },
  },
} satisfies Spec;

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
```

Read props in JSX. Native Shell runs a component function once, so a destructured parameter does not update. `useBoundProp`'s path argument should be a function for `$bindItem`.

Do not call `@json-render/core` compose helpers or `$pluralize` from an nsh app. This runtime has no `structuredClone` and no `Intl.PluralRules`.
