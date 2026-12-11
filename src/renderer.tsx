import { computed, context, effect, cleanup, type JSX } from "nsh";
import { ErrorBoundary } from "nsh";
import type {
  UIElement,
  Spec,
  Catalog,
  SchemaDefinition,
  StateStore,
  ComputedFunction,
  DirectiveDefinition,
  DirectiveRegistry,
} from "@json-render/core";
import {
  resolveElementProps,
  resolveBindings,
  resolveActionParam,
  resolveRepeatItemStatePath,
  resolveRepeatStatePath,
  evaluateVisibility,
  getByPath,
  createDirectiveRegistry,
  type PropResolutionContext,
} from "@json-render/core";
import type {
  Components,
  Actions,
  SetState,
  StateModel,
  CatalogHasActions,
  EventHandle,
} from "./catalog-types";
import { useVisibility } from "./contexts/visibility";
import { useActions, ConfirmDialog } from "./contexts/actions";
import { useStateStore, StateProvider } from "./contexts/state";
import { VisibilityProvider } from "./contexts/visibility";
import { ActionProvider } from "./contexts/actions";
import { ValidationProvider } from "./contexts/validation";
import { RepeatScopeProvider, useRepeatScope } from "./contexts/repeat-scope";

/**
 * Props the renderer passes to a registered component.
 * `element.props` are already resolved (`$state`, `$item`, `$cond`, ...).
 */
export interface ComponentRenderProps<P = Record<string, unknown>> {
  element: UIElement<string, P>;
  children?: JSX.Element;
  slots?: Record<string, JSX.Element>;
  emit: (event: string) => void;
  on: (event: string) => EventHandle;
  bindings?: Record<string, string>;
  loading?: boolean;
}

export type ComponentRenderer<P = Record<string, unknown>> = (
  props: ComponentRenderProps<P>,
) => JSX.Element;

export type ComponentRegistry = Record<string, ComponentRenderer<any>>;

export interface RendererProps {
  spec: Spec | null;
  registry: ComponentRegistry;
  loading?: boolean;
  fallback?: ComponentRenderer;
}

const EMPTY_FUNCTIONS: Record<string, ComputedFunction> = {};

const FunctionsContext = context<() => Record<string, ComputedFunction>>(
  () => EMPTY_FUNCTIONS,
);

const DirectivesContext = context<() => DirectiveRegistry | undefined>(
  () => undefined,
);

const registryMetadata = new WeakMap<
  ComponentRegistry,
  Record<string, { slots?: string[] }>
>();

interface TreeProps {
  spec: Spec;
  registry: ComponentRegistry;
  loading?: boolean;
  fallback?: ComponentRenderer;
}

interface ElementRendererProps extends TreeProps {
  element: UIElement;
  elementKey?: string;
}

function rawProps(element: UIElement): Record<string, unknown> {
  return (element.props as Record<string, unknown> | undefined) ?? {};
}

function ChildKeys(
  props: TreeProps & {
    element: UIElement;
    slot?: string;
    parentType: string;
  },
) {
  const keys = () => {
    const source = props.slot
      ? props.element.slots?.[props.slot]
      : props.element.children;
    return source ?? [];
  };

  effect(() => {
    if (props.loading) return;
    const missing = keys().filter((key) => !props.spec.elements[key]);
    for (const key of missing) {
      const where = props.slot
        ? `in slot "${props.slot}" of "${props.parentType}"`
        : `as child of "${props.parentType}"`;
      console.warn(
        `[json-render] Missing element "${key}" referenced ${where}. This element will not render.`,
      );
    }
  });

  return (
    <Each of={keys()} key={(key) => key}>
      {(key) => {
        const child = () => props.spec.elements[key()];
        return (
          <If when={child()}>
            {(el) => (
              <ElementRenderer
                element={el()}
                elementKey={key()}
                spec={props.spec}
                registry={props.registry}
                loading={props.loading}
                fallback={props.fallback}
              />
            )}
          </If>
        );
      }}
    </Each>
  );
}

function RepeatChildren(props: TreeProps & { element: UIElement }) {
  const stateStore = useStateStore();
  const parent = useRepeatScope();
  const repeat = () => props.element.repeat!;
  const statePath = () => {
    const resolved = resolveRepeatStatePath(
      repeat().statePath,
      parent?.basePath,
    );
    if (resolved === undefined) {
      console.warn(
        "[json-render/nsh] $item in repeat.statePath used outside of a repeat scope",
      );
    }
    return resolved;
  };
  const items = () => {
    const path = statePath();
    if (path === undefined) return [];
    const value = getByPath(stateStore.state, path);
    return Array.isArray(value) ? value : [];
  };

  return (
    <Each
      of={items()}
      key={(item, index) => {
        const keyName = repeat().key;
        if (
          keyName &&
          item !== null &&
          typeof item === "object" &&
          keyName in (item as Record<string, unknown>)
        ) {
          const id = (item as Record<string, unknown>)[keyName];
          if (id != null) return String(id);
        }
        return index;
      }}
    >
      {(item, index) => (
        <RepeatScopeProvider
          item={item()}
          index={index()}
          basePath={resolveRepeatItemStatePath(statePath() ?? "", index())}
        >
          <ChildKeys
            element={props.element}
            parentType={props.element.type}
            spec={props.spec}
            registry={props.registry}
            loading={props.loading}
            fallback={props.fallback}
          />
        </RepeatScopeProvider>
      )}
    </Each>
  );
}

function slotOutlets(
  props: ElementRendererProps,
  element: () => UIElement,
): Record<string, JSX.Element> {
  const cache = new Map<string, JSX.Element>();
  return new Proxy({} as Record<string, JSX.Element>, {
    get(_target, prop) {
      if (typeof prop !== "string" || prop === "then") return undefined;
      let outlet = cache.get(prop);
      if (!outlet) {
        outlet = (
          <ChildKeys
            element={element()}
            slot={prop}
            parentType={element().type}
            spec={props.spec}
            registry={props.registry}
            loading={props.loading}
            fallback={props.fallback}
          />
        );
        cache.set(prop, outlet);
      }
      return outlet;
    },
    has(_target, prop) {
      return typeof prop === "string" && prop in (element().slots ?? {});
    },
    ownKeys() {
      return Object.keys(element().slots ?? {});
    },
    getOwnPropertyDescriptor(_target, prop) {
      if (typeof prop !== "string" || !(prop in (element().slots ?? {}))) {
        return undefined;
      }
      return {
        configurable: true,
        enumerable: true,
        value: cache.get(prop),
      };
    },
  });
}

function ElementBody(
  props: ElementRendererProps & {
    resolved: UIElement;
    bindings?: Record<string, string>;
    emit: (event: string) => void;
    on: (event: string) => EventHandle;
  },
) {
  const slots = slotOutlets(props, () => props.element);
  const typeName = () => props.element.type;

  return (
    <Each of={typeName() ? [typeName()] : []} key={(type) => type}>
      {(type) => {
        const Comp = props.registry[type()] ?? props.fallback;
        if (!Comp) {
          console.warn(`No renderer for component type: ${type()}`);
          return null;
        }
        return (
          <Comp
            element={props.resolved}
            emit={props.emit}
            on={props.on}
            bindings={props.bindings}
            loading={props.loading}
            slots={slots}
          >
            <If
              when={props.element.repeat}
              else={
                <ChildKeys
                  element={props.element}
                  parentType={props.element.type}
                  spec={props.spec}
                  registry={props.registry}
                  loading={props.loading}
                  fallback={props.fallback}
                />
              }
            >
              <RepeatChildren
                element={props.element}
                spec={props.spec}
                registry={props.registry}
                loading={props.loading}
                fallback={props.fallback}
              />
            </If>
          </Comp>
        );
      }}
    </Each>
  );
}

function ElementRenderer(props: ElementRendererProps) {
  const repeatScope = useRepeatScope();
  const { ctx } = useVisibility();
  const { execute } = useActions();
  const stateStore = useStateStore();
  const getFunctions = FunctionsContext();
  const getDirectives = DirectivesContext();

  const fullCtx = (): PropResolutionContext => ({
    get stateModel() {
      return ctx.stateModel;
    },
    ...(repeatScope ? { repeatItem: repeatScope.item } : {}),
    ...(repeatScope ? { repeatIndex: repeatScope.index } : {}),
    ...(repeatScope ? { repeatBasePath: repeatScope.basePath } : {}),
    functions: getFunctions(),
    directives: getDirectives(),
  });

  const visible = computed(() =>
    props.element.visible === undefined
      ? true
      : evaluateVisibility(props.element.visible, fullCtx()),
  );

  const bindings = computed(() =>
    resolveBindings(rawProps(props.element), fullCtx()),
  );

  const resolved = computed(() => {
    const element = props.element;
    const resolvedProps = resolveElementProps(rawProps(element), fullCtx());
    return { ...element, props: resolvedProps };
  });

  const emit = (eventName: string) => {
    void (async () => {
      const binding = props.element.on?.[eventName];
      if (!binding) return;
      const actionBindings = Array.isArray(binding) ? binding : [binding];
      for (const action of actionBindings) {
        if (!action.params) {
          await execute(action);
          continue;
        }
        const liveCtx: PropResolutionContext = {
          ...fullCtx(),
          stateModel: stateStore.getSnapshot(),
        };
        const params: Record<string, unknown> = {};
        for (const [key, val] of Object.entries(action.params)) {
          params[key] = resolveActionParam(val, liveCtx);
        }
        await execute({ ...action, params });
      }
    })().catch((err) => {
      console.error(err);
    });
  };

  const on = (eventName: string): EventHandle => {
    const binding = props.element.on?.[eventName];
    if (!binding) {
      return { emit: () => {}, shouldPreventDefault: false, bound: false };
    }
    const actionBindings = Array.isArray(binding) ? binding : [binding];
    return {
      emit: () => emit(eventName),
      shouldPreventDefault: actionBindings.some(
        (action) => action.preventDefault,
      ),
      bound: true,
    };
  };

  effect(() => {
    const watchConfig = props.element.watch;
    if (!watchConfig || Object.keys(watchConfig).length === 0) return;
    const unsubscribe = stateStore.subscribeChanges((changes) => {
      const changed = new Set(changes.map((change) => change.path));
      void (async () => {
        for (const path of Object.keys(watchConfig)) {
          if (!changed.has(path)) continue;
          const binding = watchConfig[path];
          if (!binding) continue;
          const list = Array.isArray(binding) ? binding : [binding];
          for (const action of list) {
            if (!action.params) {
              await execute(action);
              continue;
            }
            const liveCtx: PropResolutionContext = {
              ...fullCtx(),
              stateModel: stateStore.getSnapshot(),
            };
            const params: Record<string, unknown> = {};
            for (const [key, val] of Object.entries(action.params)) {
              params[key] = resolveActionParam(val, liveCtx);
            }
            await execute({ ...action, params });
          }
        }
      })().catch((err) => {
        console.error(err);
      });
    });
    cleanup(unsubscribe);
  });

  effect(() => {
    const slots = props.element.slots;
    const meta = registryMetadata.get(props.registry)?.[props.element.type];
    if (!slots || !meta?.slots) return;
    const available = new Set(meta.slots);
    for (const slotName of Object.keys(slots)) {
      if (slotName === "default") {
        console.warn(
          `[json-render] Component "${props.element.type}" uses slots.default. Use "children" for default slot content.`,
        );
      } else if (!available.has(slotName)) {
        console.warn(
          `[json-render] Unknown slot "${slotName}" on component "${props.element.type}". Available slots: ${meta.slots.join(", ")}`,
        );
      }
    }
  });

  return (
    <If when={visible()}>
      <ErrorBoundary
        fallback={(error) => {
          console.error(
            `[json-render] Rendering error in <${props.element.type}>:`,
            error,
          );
          return null;
        }}
      >
        <ElementBody
          element={props.element}
          elementKey={props.elementKey}
          spec={props.spec}
          registry={props.registry}
          loading={props.loading}
          fallback={props.fallback}
          resolved={resolved()}
          bindings={bindings()}
          emit={emit}
          on={on}
        />
      </ErrorBoundary>
    </If>
  );
}

/** Renders `spec` with `registry`, starting at `spec.root`. */
export function Renderer(props: RendererProps) {
  const rootElement = () => {
    const spec = props.spec;
    if (!spec?.root) return undefined;
    return spec.elements[spec.root];
  };

  return (
    <If when={rootElement()}>
      {(el) => (
        <ElementRenderer
          element={el()}
          elementKey={props.spec?.root}
          spec={props.spec!}
          registry={props.registry}
          loading={props.loading}
          fallback={props.fallback}
        />
      )}
    </If>
  );
}

export interface JSONUIProviderProps {
  registry: ComponentRegistry;
  store?: StateStore;
  initialState?: Record<string, unknown>;
  handlers?: Record<
    string,
    (params: Record<string, unknown>) => Promise<unknown> | unknown
  >;
  navigate?: (path: string) => void;
  validationFunctions?: Record<
    string,
    (value: unknown, args?: Record<string, unknown>) => boolean
  >;
  functions?: Record<string, ComputedFunction>;
  directives?: DirectiveDefinition[];
  onStateChange?: (changes: Array<{ path: string; value: unknown }>) => void;
  children?: JSX.Element;
}

function ConfirmationDialogManager() {
  const actions = useActions();
  return (
    <If when={actions.pendingConfirmation?.action.confirm}>
      {(config) => (
        <ConfirmDialog
          confirm={config()}
          onConfirm={() => actions.confirm()}
          onCancel={() => actions.cancel()}
        />
      )}
    </If>
  );
}

/** State, visibility, validation, and actions for a renderer tree. */
export function JSONUIProvider(props: JSONUIProviderProps) {
  const directives = () =>
    props.directives ? createDirectiveRegistry(props.directives) : undefined;
  return (
    <StateProvider
      store={props.store}
      initialState={props.initialState}
      onStateChange={props.onStateChange}
    >
      <VisibilityProvider>
        <ValidationProvider customFunctions={props.validationFunctions}>
          <ActionProvider handlers={props.handlers} navigate={props.navigate}>
            <FunctionsContext.Provider
              value={() => props.functions ?? EMPTY_FUNCTIONS}
            >
              <DirectivesContext.Provider value={directives}>
                {props.children}
                <ConfirmationDialogManager />
              </DirectivesContext.Provider>
            </FunctionsContext.Provider>
          </ActionProvider>
        </ValidationProvider>
      </VisibilityProvider>
    </StateProvider>
  );
}

export interface DefineRegistryResult {
  registry: ComponentRegistry;
  handlers: (
    getSetState: () => SetState | undefined,
    getState: () => StateModel,
  ) => Record<string, (params: Record<string, unknown>) => Promise<void>>;
  executeAction: (
    actionName: string,
    params: Record<string, unknown> | undefined,
    setState: SetState,
    state?: StateModel,
  ) => Promise<void>;
}

type DefineRegistryOptions<C extends Catalog> = {
  components?: Components<C>;
} & (CatalogHasActions<C> extends true
  ? { actions: Actions<C> }
  : { actions?: Actions<C> });

type DefineRegistryComponentFn = (ctx: {
  props: unknown;
  children?: JSX.Element;
  slots?: Record<string, JSX.Element>;
  emit: (event: string) => void;
  on: (event: string) => EventHandle;
  bindings?: Record<string, string>;
  loading?: boolean;
}) => JSX.Element;

type DefineRegistryActionFn = (
  params: Record<string, unknown> | undefined,
  setState: SetState,
  state: StateModel,
) => Promise<void>;

/**
 * Build a component registry from a catalog.
 * Component functions should read `props` in JSX. Native Shell runs them once.
 */
export function defineRegistry<C extends Catalog>(
  catalog: C,
  options: DefineRegistryOptions<C>,
): DefineRegistryResult {
  const registry: ComponentRegistry = {};
  if (options.components) {
    for (const [name, componentFn] of Object.entries(options.components)) {
      registry[name] = (renderProps: ComponentRenderProps) => {
        const ctx = {
          get props() {
            return renderProps.element.props;
          },
          get children() {
            return renderProps.children;
          },
          get slots() {
            return renderProps.slots;
          },
          emit: (event: string) => renderProps.emit(event),
          on: (event: string) => renderProps.on(event),
          get bindings() {
            return renderProps.bindings;
          },
          get loading() {
            return renderProps.loading;
          },
        };
        return (componentFn as DefineRegistryComponentFn)(ctx);
      };
    }
  }

  const catalogComponents = (
    catalog.data as { components?: Record<string, { slots?: string[] }> }
  ).components;
  if (catalogComponents) registryMetadata.set(registry, catalogComponents);

  const actionMap = options.actions
    ? (Object.entries(options.actions) as Array<
        [string, DefineRegistryActionFn]
      >)
    : [];

  const handlers = (
    getSetState: () => SetState | undefined,
    getState: () => StateModel,
  ) => {
    const result: Record<
      string,
      (params: Record<string, unknown>) => Promise<void>
    > = {};
    for (const [name, actionFn] of actionMap) {
      result[name] = async (params) => {
        const setState = getSetState();
        if (setState) await actionFn(params, setState, getState());
      };
    }
    return result;
  };

  const executeAction = async (
    actionName: string,
    params: Record<string, unknown> | undefined,
    setState: SetState,
    state: StateModel = {},
  ) => {
    const entry = actionMap.find(([name]) => name === actionName);
    if (entry) await entry[1](params, setState, state);
    else console.warn(`Unknown action: ${actionName}`);
  };

  return { registry, handlers, executeAction };
}

export interface CreateRendererProps {
  spec: Spec | null;
  store?: StateStore;
  state?: Record<string, unknown>;
  onAction?: (actionName: string, params?: Record<string, unknown>) => void;
  onStateChange?: (changes: Array<{ path: string; value: unknown }>) => void;
  functions?: Record<string, ComputedFunction>;
  directives?: DirectiveDefinition[];
  loading?: boolean;
  fallback?: ComponentRenderer;
}

export type ComponentMap<
  TComponents extends Record<string, { props: unknown }>,
> = {
  [K in keyof TComponents]: ComponentRenderer<
    TComponents[K]["props"] extends { _output: infer O }
      ? O
      : Record<string, unknown>
  >;
};

/** A component that renders one catalog, with providers included. */
export function createRenderer<
  TDef extends SchemaDefinition,
  TCatalog extends { components: Record<string, { props: unknown }> },
>(
  catalog: Catalog<TDef, TCatalog>,
  components: ComponentMap<TCatalog["components"]>,
): (props: CreateRendererProps) => JSX.Element {
  const registry = components as unknown as ComponentRegistry;
  const catalogComponents = (
    catalog.data as { components?: Record<string, { slots?: string[] }> }
  ).components;
  if (catalogComponents) registryMetadata.set(registry, catalogComponents);

  return function CatalogRenderer(props: CreateRendererProps) {
    const actionHandlers = () =>
      props.onAction
        ? new Proxy(
            {} as Record<
              string,
              (params: Record<string, unknown>) => void | Promise<void>
            >,
            {
              get: (_target, prop: string) => {
                return (params: Record<string, unknown>) =>
                  props.onAction!(prop, params);
              },
              has: () => true,
            },
          )
        : undefined;

    return (
      <JSONUIProvider
        registry={registry}
        store={props.store}
        initialState={props.state}
        handlers={actionHandlers()}
        onStateChange={props.onStateChange}
        functions={props.functions}
        directives={props.directives}
      >
        <Renderer
          spec={props.spec}
          registry={registry}
          loading={props.loading}
          fallback={props.fallback}
        />
      </JSONUIProvider>
    );
  };
}
