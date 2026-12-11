export {
  StateProvider,
  useStateStore,
  useStateValue,
  useStateBinding,
  type StateContextValue,
  type StateProviderProps,
} from "./contexts/state";

export {
  VisibilityProvider,
  useVisibility,
  useIsVisible,
  type VisibilityContextValue,
  type VisibilityProviderProps,
} from "./contexts/visibility";

export {
  ActionProvider,
  useActions,
  useAction,
  ConfirmDialog,
  type ActionContextValue,
  type ActionProviderProps,
  type PendingConfirmation,
  type ConfirmDialogProps,
} from "./contexts/actions";

export {
  ValidationProvider,
  useValidation,
  useOptionalValidation,
  useFieldValidation,
  type ValidationContextValue,
  type ValidationProviderProps,
  type FieldValidationState,
} from "./contexts/validation";

export {
  RepeatScopeProvider,
  useRepeatScope,
  type RepeatScopeValue,
} from "./contexts/repeat-scope";

export { schema, type NshSchema, type NshSpec } from "./schema";

export type { Spec, StateStore } from "@json-render/core";
export { createStateStore } from "@json-render/core";

export type {
  EventHandle,
  BaseComponentProps,
  SetState,
  StateModel,
  ComponentContext,
  ComponentFn,
  Components,
  ActionFn,
  Actions,
} from "./catalog-types";

export {
  defineRegistry,
  createRenderer,
  Renderer,
  JSONUIProvider,
  type DefineRegistryResult,
  type CreateRendererProps,
  type ComponentMap,
  type ComponentRenderProps,
  type ComponentRenderer,
  type ComponentRegistry,
  type RendererProps,
  type JSONUIProviderProps,
} from "./renderer";

export {
  useBoundProp,
  useUIStream,
  createStreamingSpec,
  cloneSpec,
  type UseUIStreamOptions,
  type UseUIStreamReturn,
  type StreamingSpec,
  type TokenUsage,
} from "./hooks";
