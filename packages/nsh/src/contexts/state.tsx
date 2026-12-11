import { cleanup, context, effect, signal, untracked, type JSX } from "nsh";
import {
  getByPath,
  createStateStore,
  type StateModel,
  type StateStore,
} from "@json-render/core";
import { flattenToPointers } from "@json-render/core/store-utils";

export interface StateContextValue {
  /** Current state model. Reading it in JSX or `computed` subscribes to changes. */
  state: StateModel;
  get: (path: string) => unknown;
  set: (path: string, value: unknown) => void;
  update: (updates: Record<string, unknown>) => void;
  getSnapshot: () => StateModel;
  subscribeChanges: (
    listener: (changes: Array<{ path: string; value: unknown }>) => void,
  ) => () => void;
}

const StateContext = context<StateContextValue | null>(null);

export interface StateProviderProps {
  store?: StateStore;
  initialState?: StateModel;
  onStateChange?: (changes: Array<{ path: string; value: unknown }>) => void;
  children?: JSX.Element;
}

function pointerChanges(
  prev: StateModel,
  next: StateModel,
): Array<{ path: string; value: unknown }> {
  const before = flattenToPointers(prev);
  const after = flattenToPointers(next);
  const changes: Array<{ path: string; value: unknown }> = [];
  for (const path of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (before[path] !== after[path]) {
      changes.push({ path, value: path in after ? after[path] : undefined });
    }
  }
  return changes;
}

function diffFlat(
  prev: Record<string, unknown>,
  next: Record<string, unknown>,
): Record<string, unknown> {
  const updates: Record<string, unknown> = {};
  const keys = new Set([...Object.keys(prev), ...Object.keys(next)]);
  for (const key of keys) {
    if (prev[key] !== next[key]) {
      updates[key] = key in next ? next[key] : undefined;
    }
  }
  return updates;
}

/**
 * Provides the state model to the element tree.
 * Pass `store` for a controlled store. Otherwise the provider owns one,
 * seeded from `initialState` (read again when that object changes).
 */
export function StateProvider(props: StateProviderProps) {
  const internal = untracked(() =>
    props.store ? undefined : createStateStore(props.initialState ?? {}),
  );
  const store = () => props.store ?? internal!;
  const snapshot = signal(untracked(() => store().getSnapshot()));
  const changeListeners = new Set<
    (changes: Array<{ path: string; value: unknown }>) => void
  >();

  const subscribeChanges = (
    listener: (changes: Array<{ path: string; value: unknown }>) => void,
  ) => {
    changeListeners.add(listener);
    return () => {
      changeListeners.delete(listener);
    };
  };

  const notifyChanges = (changes: Array<{ path: string; value: unknown }>) => {
    for (const listener of changeListeners) listener(changes);
  };

  let providerWrite = false;
  effect(() => {
    const current = store();
    let previous = current.getSnapshot();
    snapshot.set(previous);
    const unsubscribe = current.subscribe(() => {
      const next = current.getSnapshot();
      snapshot.set(next);
      if (providerWrite) {
        previous = next;
        return;
      }
      const changes = pointerChanges(previous, next);
      previous = next;
      if (changes.length > 0) notifyChanges(changes);
    });
    cleanup(unsubscribe);
  });

  let prevInitial = untracked(() => props.initialState);
  effect(() => {
    if (props.store) return;
    const initial = props.initialState ?? {};
    if (initial === prevInitial) return;
    const previous = prevInitial ?? {};
    prevInitial = props.initialState;
    const updates = diffFlat(
      flattenToPointers(previous),
      Object.keys(initial).length > 0 ? flattenToPointers(initial) : {},
    );
    if (Object.keys(updates).length > 0) store().update(updates);
  });

  const set = (path: string, value: unknown) => {
    const current = store();
    const prev = current.getSnapshot();
    const prevValue = getByPath(prev, path);
    providerWrite = true;
    try {
      current.set(path, value);
    } finally {
      providerWrite = false;
    }
    snapshot.set(current.getSnapshot());
    if (prevValue !== value) {
      const changes = [{ path, value }];
      notifyChanges(changes);
      if (!props.store && current.getSnapshot() !== prev) {
        props.onStateChange?.(changes);
      }
    }
  };

  const update = (updates: Record<string, unknown>) => {
    const current = store();
    const prev = current.getSnapshot();
    providerWrite = true;
    try {
      current.update(updates);
    } finally {
      providerWrite = false;
    }
    snapshot.set(current.getSnapshot());
    const changes: Array<{ path: string; value: unknown }> = [];
    for (const [path, value] of Object.entries(updates)) {
      if (getByPath(prev, path) !== value) changes.push({ path, value });
    }
    if (changes.length > 0) {
      notifyChanges(changes);
      if (!props.store && current.getSnapshot() !== prev) {
        props.onStateChange?.(changes);
      }
    }
  };

  const value: StateContextValue = {
    get state() {
      return snapshot();
    },
    get: (path) => store().get(path),
    set,
    update,
    getSnapshot: () => store().getSnapshot(),
    subscribeChanges,
  };

  return (
    <StateContext.Provider value={value}>
      {props.children}
    </StateContext.Provider>
  );
}

export function useStateStore(): StateContextValue {
  const ctx = StateContext();
  if (!ctx) {
    throw new Error("useStateStore must be used within a StateProvider");
  }
  return ctx;
}

/** Read a state path. Call the result in JSX or `computed`. */
export function useStateValue<T>(path: string): () => T | undefined {
  const store = useStateStore();
  return () => getByPath(store.state, path) as T | undefined;
}

/** Read and write one state path. Call the accessor in JSX. */
export function useStateBinding<T>(
  path: string,
): [() => T | undefined, (value: T) => void] {
  const store = useStateStore();
  return [
    () => getByPath(store.state, path) as T | undefined,
    (value) => store.set(path, value),
  ];
}
