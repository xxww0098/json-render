import { context, effect, signal, type JSX } from "nsh";
import { Text, View } from "nsh";
import {
  resolveAction,
  executeAction,
  nextActionDispatchId,
  notifyActionDispatch,
  notifyActionSettle,
  type ActionBinding,
  type ActionHandler,
  type ActionConfirm,
  type ResolvedAction,
} from "@json-render/core";
import { useStateStore } from "./state";
import { useOptionalValidation } from "./validation";

let idCounter = 0;
function generateUniqueId(): string {
  idCounter += 1;
  return `${Date.now()}-${idCounter}`;
}

function deepResolveValue(
  value: unknown,
  get: (path: string) => unknown,
): unknown {
  if (value === null || value === undefined) return value;
  if (value === "$id") return generateUniqueId();

  if (typeof value === "object" && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj);
    if (keys.length === 1 && typeof obj.$state === "string") {
      return get(obj.$state);
    }
    if (keys.length === 1 && "$id" in obj) return generateUniqueId();
  }

  if (Array.isArray(value)) {
    return value.map((item) => deepResolveValue(item, get));
  }

  if (typeof value === "object") {
    const resolved: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      resolved[key] = deepResolveValue(val, get);
    }
    return resolved;
  }

  return value;
}

export interface PendingConfirmation {
  action: ResolvedAction;
  handler: ActionHandler;
  resolve: () => void;
  reject: () => void;
}

export interface ActionContextValue {
  handlers: Record<string, ActionHandler>;
  loadingActions: Set<string>;
  pendingConfirmation: PendingConfirmation | null;
  execute: (binding: ActionBinding) => Promise<void>;
  confirm: () => void;
  cancel: () => void;
  registerHandler: (name: string, handler: ActionHandler) => void;
}

const ActionContext = context<ActionContextValue | null>(null);

export interface ActionProviderProps {
  handlers?: Record<string, ActionHandler>;
  navigate?: (path: string) => void;
  children?: JSX.Element;
}

export function ActionProvider(props: ActionProviderProps) {
  const { get, set, getSnapshot } = useStateStore();
  const validation = useOptionalValidation();
  const handlers = signal<Record<string, ActionHandler>>(props.handlers ?? {});
  const loadingActions = signal<Set<string>>(new Set());
  const pendingConfirmation = signal<PendingConfirmation | null>(null);

  effect(() => {
    handlers.set(props.handlers ?? {});
  });

  const registerHandler = (name: string, handler: ActionHandler) => {
    handlers.set({ ...handlers(), [name]: handler });
  };

  const runHandler = async (
    resolved: ResolvedAction,
    handler: ActionHandler,
  ) => {
    loadingActions.set(new Set(loadingActions()).add(resolved.action));
    try {
      await executeAction({
        action: resolved,
        handler,
        setState: set,
        navigate: props.navigate,
        executeAction: async (binding) => {
          await execute(binding);
        },
      });
    } finally {
      const next = new Set(loadingActions());
      next.delete(resolved.action);
      loadingActions.set(next);
    }
  };

  const execute = async (binding: ActionBinding) => {
    const resolved = resolveAction(binding, getSnapshot());
    const dispatchId = nextActionDispatchId();
    const dispatchedAt = Date.now();
    notifyActionDispatch({
      id: dispatchId,
      name: resolved.action,
      params: resolved.params,
      at: dispatchedAt,
    });
    let ok = true;
    let error: unknown;

    try {
      if (resolved.confirm) {
        try {
          await new Promise<void>((resolve, reject) => {
            pendingConfirmation.set({
              action: resolved,
              handler: handlers()[resolved.action] ?? (async () => undefined),
              resolve: () => {
                pendingConfirmation.set(null);
                resolve();
              },
              reject: () => {
                pendingConfirmation.set(null);
                reject(new Error("Action cancelled"));
              },
            });
          });
        } catch (err) {
          if (err instanceof Error && err.message === "Action cancelled") {
            return;
          }
          throw err;
        }
      }

      if (resolved.action === "setState" && resolved.params) {
        const statePath = resolved.params.statePath as string;
        if (statePath) set(statePath, resolved.params.value);
        return;
      }

      if (resolved.action === "pushState" && resolved.params) {
        const statePath = resolved.params.statePath as string;
        if (statePath) {
          const resolvedValue = deepResolveValue(resolved.params.value, get);
          const arr = (get(statePath) as unknown[] | undefined) ?? [];
          set(statePath, [...arr, resolvedValue]);
          const clearStatePath = resolved.params.clearStatePath as
            | string
            | undefined;
          if (clearStatePath) set(clearStatePath, "");
        }
        return;
      }

      if (resolved.action === "removeState" && resolved.params) {
        const statePath = resolved.params.statePath as string;
        const index = resolved.params.index as number;
        if (statePath !== undefined && index !== undefined) {
          const arr = (get(statePath) as unknown[] | undefined) ?? [];
          set(
            statePath,
            arr.filter((_, i) => i !== index),
          );
        }
        return;
      }

      if (resolved.action === "validateForm") {
        const validateAll = validation?.validateAll;
        if (!validateAll) {
          console.warn(
            "validateForm action was dispatched but no ValidationProvider is connected. Ensure ValidationProvider is rendered inside the provider tree.",
          );
          return;
        }
        const valid = validateAll();
        const errors: Record<string, string[]> = {};
        for (const [path, field] of Object.entries(validation.fieldStates)) {
          if (field.result && !field.result.valid) {
            errors[path] = field.result.errors;
          }
        }
        const statePath =
          (resolved.params?.statePath as string) || "/formValidation";
        set(statePath, { valid, errors });
        return;
      }

      const handler = handlers()[resolved.action];
      if (!handler) {
        console.warn(`No handler registered for action: ${resolved.action}`);
        return;
      }

      await runHandler(resolved, handler);
    } catch (err) {
      ok = false;
      error = err;
      throw err;
    } finally {
      const now = Date.now();
      notifyActionSettle({
        id: dispatchId,
        name: resolved.action,
        ok,
        at: now,
        durationMs: now - dispatchedAt,
        error,
      });
    }
  };

  const confirm = () => pendingConfirmation()?.resolve();
  const cancel = () => pendingConfirmation()?.reject();

  const value: ActionContextValue = {
    get handlers() {
      return handlers();
    },
    get loadingActions() {
      return loadingActions();
    },
    get pendingConfirmation() {
      return pendingConfirmation();
    },
    execute,
    confirm,
    cancel,
    registerHandler,
  };

  return (
    <ActionContext.Provider value={value}>
      {props.children}
    </ActionContext.Provider>
  );
}

export function useActions(): ActionContextValue {
  const ctx = ActionContext();
  if (!ctx) {
    throw new Error("useActions must be used within an ActionProvider");
  }
  return ctx;
}

export function useAction(binding: ActionBinding): {
  execute: () => Promise<void>;
  isLoading: boolean;
} {
  const actions = useActions();
  return {
    execute: () => actions.execute(binding),
    get isLoading() {
      return actions.loadingActions.has(binding.action);
    },
  };
}

export interface ConfirmDialogProps {
  confirm: ActionConfirm;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirmation surface drawn with nsh views. Buttons use the catalog labels. */
export function ConfirmDialog(props: ConfirmDialogProps) {
  const danger = () => props.confirm.variant === "danger";
  return (
    <View
      testID="jr-confirm"
      style={{
        gap: 8,
        padding: 16,
        backgroundColor: "#ffffff",
        borderWidth: 1,
        borderColor: "#d0d7de",
        borderRadius: 8,
      }}
    >
      <Text style={{ fontWeight: "600" }}>{props.confirm.title}</Text>
      <Text>{props.confirm.message}</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View
          role="button"
          onPress={() => props.onCancel()}
          style={{ padding: 8 }}
        >
          <Text>{props.confirm.cancelLabel ?? "Cancel"}</Text>
        </View>
        <View
          role="button"
          onPress={() => props.onConfirm()}
          style={{
            padding: 8,
            backgroundColor: danger() ? "#cf222e" : "#0969da",
          }}
        >
          <Text style={{ color: "#ffffff" }}>
            {props.confirm.confirmLabel ?? "Confirm"}
          </Text>
        </View>
      </View>
    </View>
  );
}
