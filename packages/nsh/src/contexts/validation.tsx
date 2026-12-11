import { context, effect, signal, type JSX } from "nsh";
import {
  runValidation,
  type ValidationConfig,
  type ValidationFunction,
  type ValidationResult,
} from "@json-render/core";
import { useStateStore } from "./state";

export interface FieldValidationState {
  touched: boolean;
  validated: boolean;
  result: ValidationResult | null;
}

export interface ValidationContextValue {
  customFunctions: Record<string, ValidationFunction>;
  fieldStates: Record<string, FieldValidationState>;
  validate: (path: string, config: ValidationConfig) => ValidationResult;
  touch: (path: string) => void;
  clear: (path: string) => void;
  validateAll: () => boolean;
  registerField: (path: string, config: ValidationConfig) => void;
}

const ValidationContext = context<ValidationContextValue | null>(null);

const EMPTY_FIELD: FieldValidationState = {
  touched: false,
  validated: false,
  result: null,
};

export interface ValidationProviderProps {
  customFunctions?: Record<string, ValidationFunction>;
  children?: JSX.Element;
}

function dynamicArgsEqual(
  a: Record<string, unknown> | undefined,
  b: Record<string, unknown> | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    const va = a[key];
    const vb = b[key];
    if (va === vb) continue;
    if (
      typeof va === "object" &&
      va !== null &&
      typeof vb === "object" &&
      vb !== null
    ) {
      const sa = (va as Record<string, unknown>).$state;
      const sb = (vb as Record<string, unknown>).$state;
      if (typeof sa === "string" && sa === sb) continue;
    }
    return false;
  }
  return true;
}

function validationConfigEqual(
  a: ValidationConfig,
  b: ValidationConfig,
): boolean {
  if (a === b) return true;
  if (a.validateOn !== b.validateOn) return false;
  const ac = a.checks ?? [];
  const bc = b.checks ?? [];
  if (ac.length !== bc.length) return false;
  for (let i = 0; i < ac.length; i++) {
    const ca = ac[i]!;
    const cb = bc[i]!;
    if (ca.type !== cb.type) return false;
    if (ca.message !== cb.message) return false;
    if (!dynamicArgsEqual(ca.args, cb.args)) return false;
  }
  return true;
}

export function ValidationProvider(props: ValidationProviderProps) {
  const { getSnapshot } = useStateStore();
  const fieldStates = signal<Record<string, FieldValidationState>>({});
  const fieldConfigs = signal<Record<string, ValidationConfig>>({});
  let fieldStatesRef: Record<string, FieldValidationState> = {};

  const registerField = (path: string, config: ValidationConfig) => {
    const prev = fieldConfigs();
    const existing = prev[path];
    if (existing && validationConfigEqual(existing, config)) return;
    fieldConfigs.set({ ...prev, [path]: config });
  };

  const validate = (
    path: string,
    config: ValidationConfig,
  ): ValidationResult => {
    const currentState = getSnapshot();
    const segments = path.split("/").filter(Boolean);
    let value: unknown = currentState;
    for (const seg of segments) {
      if (value != null && typeof value === "object") {
        value = (value as Record<string, unknown>)[seg];
      } else {
        value = undefined;
        break;
      }
    }
    const result = runValidation(config, {
      value,
      stateModel: currentState,
      customFunctions: props.customFunctions ?? {},
    });
    const next: FieldValidationState = {
      touched: fieldStatesRef[path]?.touched ?? true,
      validated: true,
      result,
    };
    fieldStatesRef = { ...fieldStatesRef, [path]: next };
    fieldStates.set(fieldStatesRef);
    return result;
  };

  const touch = (path: string) => {
    fieldStatesRef = {
      ...fieldStatesRef,
      [path]: {
        touched: true,
        validated: fieldStatesRef[path]?.validated ?? false,
        result: fieldStatesRef[path]?.result ?? null,
      },
    };
    fieldStates.set(fieldStatesRef);
  };

  const clear = (path: string) => {
    const { [path]: _removed, ...rest } = fieldStatesRef;
    fieldStatesRef = rest;
    fieldStates.set(rest);
  };

  const validateAll = () => {
    let allValid = true;
    for (const [path, config] of Object.entries(fieldConfigs())) {
      const result = validate(path, config);
      if (!result.valid) allValid = false;
    }
    return allValid;
  };

  const value: ValidationContextValue = {
    get customFunctions() {
      return props.customFunctions ?? {};
    },
    get fieldStates() {
      return fieldStates();
    },
    validate,
    touch,
    clear,
    validateAll,
    registerField,
  };

  return (
    <ValidationContext.Provider value={value}>
      {props.children}
    </ValidationContext.Provider>
  );
}

export function useValidation(): ValidationContextValue {
  const ctx = ValidationContext();
  if (!ctx) {
    throw new Error("useValidation must be used within a ValidationProvider");
  }
  return ctx;
}

export function useOptionalValidation(): ValidationContextValue | null {
  return ValidationContext();
}

/**
 * Register a field and read its validation state.
 * `state` is current whenever it is read in JSX.
 */
export function useFieldValidation(
  path: string,
  config?: ValidationConfig,
): {
  state: FieldValidationState;
  validate: () => ValidationResult;
  touch: () => void;
  clear: () => void;
  errors: string[];
  isValid: boolean;
} {
  const validation = useValidation();

  effect(() => {
    if (path && config) validation.registerField(path, config);
  });

  const readState = (): FieldValidationState =>
    validation.fieldStates[path] ?? EMPTY_FIELD;

  return {
    get state() {
      return readState();
    },
    validate: () => validation.validate(path, config ?? { checks: [] }),
    touch: () => validation.touch(path),
    clear: () => validation.clear(path),
    get errors() {
      return readState().result?.errors ?? [];
    },
    get isValid() {
      return readState().result?.valid ?? true;
    },
  };
}
