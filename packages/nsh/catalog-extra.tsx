import { View, mount } from "nsh";
import { JSONUIProvider, Renderer, type Spec } from "./src/index";
import { nshRegistry } from "./src/catalog";

const spec: Spec = {
  root: "page",
  elements: {
    page: {
      type: "Column",
      props: { gap: 8, padding: 12 },
      children: ["grid", "spin", "bone", "table", "menu", "pages", "slides"],
    },
    grid: {
      type: "Grid",
      props: { columns: 2, gap: "sm" },
      children: ["left", "right"],
    },
    left: { type: "Text", props: { text: "Grid A" }, children: [] },
    right: { type: "Text", props: { text: "Grid B" }, children: [] },
    spin: {
      type: "Spinner",
      props: { size: "sm", label: "Please wait" },
      children: [],
    },
    bone: {
      type: "Skeleton",
      props: { width: "80px", height: "12px", rounded: true },
      children: [],
    },
    table: {
      type: "Table",
      props: {
        caption: "People",
        columns: ["Name", "Role"],
        rows: [
          ["Alice", "Admin"],
          ["Bob", "User"],
        ],
      },
      children: [],
    },
    menu: {
      type: "DropdownMenu",
      props: {
        label: "Actions",
        items: [
          { label: "Rename", value: "rename" },
          { label: "Delete", value: "delete" },
        ],
      },
      children: [],
    },
    pages: {
      type: "Pagination",
      props: { totalPages: 3, page: 1 },
      children: [],
    },
    slides: {
      type: "Carousel",
      props: {
        items: [
          { title: "Slide one", description: "First" },
          { title: "Slide two", description: "Second" },
        ],
      },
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
