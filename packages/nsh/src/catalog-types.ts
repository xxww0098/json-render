import type { JSX } from "nsh";
import type {
  Catalog,
  InferCatalogComponents,
  InferCatalogActions,
  InferComponentProps,
  InferActionParams,
  StateModel,
} from "@json-render/core";

export type { StateModel };

/**
 * State setter passed to catalog action handlers.
 * Receives an updater and replaces the state model with its result.
 */
export type SetState = (
  updater: (prev: Record<string, unknown>) => Record<string, unknown>,
) => void;

/**
 * Handle returned by `on(event)`.
 * `bound` is false when the element has no binding for that event.
 */
export interface EventHandle {
  emit: () => void;
  shouldPreventDefault: boolean;
  bound: boolean;
}

/**
 * Arguments a catalog component receives.
 * Read `props` and `bindings` where they are rendered. Native Shell runs the
 * component function once, so a destructured prop does not update later.
 */
export interface BaseComponentProps<P = Record<string, unknown>> {
  props: P;
  children?: JSX.Element;
  /** Named slot content. Keys match the catalog `slots` list, excluding `default`. */
  slots?: Record<string, JSX.Element>;
  emit: (event: string) => void;
  on: (event: string) => EventHandle;
  /**
   * Write-back paths for props that used `$bindState` or `$bindItem`.
   * The key is the prop name and the value is an absolute state path.
   */
  bindings?: Record<string, string>;
  loading?: boolean;
}

export interface ComponentContext<
  C extends Catalog,
  K extends keyof InferCatalogComponents<C>,
> extends BaseComponentProps<InferComponentProps<C, K>> {}

export type ComponentFn<
  C extends Catalog,
  K extends keyof InferCatalogComponents<C>,
> = (ctx: ComponentContext<C, K>) => JSX.Element;

export type Components<C extends Catalog> = {
  [K in keyof InferCatalogComponents<C>]: ComponentFn<C, K>;
};

export type ActionFn<
  C extends Catalog,
  K extends keyof InferCatalogActions<C>,
> = (
  params: InferActionParams<C, K> | undefined,
  setState: SetState,
  state: StateModel,
) => Promise<void>;

export type Actions<C extends Catalog> = {
  [K in keyof InferCatalogActions<C>]: ActionFn<C, K>;
};

/** True when the catalog declares at least one action. */
export type CatalogHasActions<C extends Catalog> = [
  InferCatalogActions<C>,
] extends [never]
  ? false
  : [keyof InferCatalogActions<C>] extends [never]
    ? false
    : true;
