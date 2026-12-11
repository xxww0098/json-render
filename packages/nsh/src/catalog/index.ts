import { defineCatalog } from "@json-render/core";
import { schema } from "../schema";
import { nshActionDefinitions, nshComponentDefinitions } from "./definitions";

export {
  nshActionDefinitions,
  nshComponentDefinitions,
  standardComponentDefinitions,
} from "./definitions";
export { nshActionHandlers, nshComponents as nshRegistry } from "./components";

/** Catalog of the ready-made Native Shell components and actions. */
export function defineNshCatalog() {
  return defineCatalog(schema, {
    components: nshComponentDefinitions,
    actions: nshActionDefinitions,
  });
}

export const nshCatalog = defineNshCatalog();
