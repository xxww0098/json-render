import { context, type JSX } from "nsh";

export interface RepeatScopeValue {
  item: unknown;
  index: number;
  /** Absolute state path of the current item, such as `/todos/0`. */
  basePath: string;
}

const RepeatScopeContext = context<RepeatScopeValue | null>(null);

export interface RepeatScopeProviderProps extends RepeatScopeValue {
  children?: JSX.Element;
}

/**
 * Provides the current repeat item.
 * The value object is stable; its getters read the latest props, so a row
 * kept by key still sees a new item or index.
 */
export function RepeatScopeProvider(props: RepeatScopeProviderProps) {
  const value: RepeatScopeValue = {
    get item() {
      return props.item;
    },
    get index() {
      return props.index;
    },
    get basePath() {
      return props.basePath;
    },
  };
  return (
    <RepeatScopeContext.Provider value={value}>
      {props.children}
    </RepeatScopeContext.Provider>
  );
}

export function useRepeatScope(): RepeatScopeValue | null {
  return RepeatScopeContext();
}
