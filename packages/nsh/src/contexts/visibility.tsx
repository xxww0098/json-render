import { context, type JSX } from "nsh";
import {
  evaluateVisibility,
  type VisibilityCondition,
  type VisibilityContext as CoreVisibilityContext,
} from "@json-render/core";
import { useStateStore } from "./state";

export interface VisibilityContextValue {
  isVisible: (condition: VisibilityCondition | undefined) => boolean;
  ctx: CoreVisibilityContext;
}

const VisibilityContext = context<VisibilityContextValue | null>(null);

export interface VisibilityProviderProps {
  children?: JSX.Element;
}

export function VisibilityProvider(props: VisibilityProviderProps) {
  const stateStore = useStateStore();
  const ctx: CoreVisibilityContext = {
    get stateModel() {
      return stateStore.state;
    },
  };
  const value: VisibilityContextValue = {
    isVisible: (condition) => evaluateVisibility(condition, ctx),
    ctx,
  };
  return (
    <VisibilityContext.Provider value={value}>
      {props.children}
    </VisibilityContext.Provider>
  );
}

export function useVisibility(): VisibilityContextValue {
  const ctx = VisibilityContext();
  if (!ctx) {
    throw new Error("useVisibility must be used within a VisibilityProvider");
  }
  return ctx;
}

/** Call the result in JSX. It re-evaluates the condition when state changes. */
export function useIsVisible(
  condition: VisibilityCondition | undefined,
): () => boolean {
  const visibility = useVisibility();
  return () => visibility.isVisible(condition);
}
