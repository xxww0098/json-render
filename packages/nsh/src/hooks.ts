import { cleanup, signal } from "nsh";
import type { Spec } from "@json-render/core";
import { createSpecStreamCompiler } from "@json-render/core";
import { useStateStore } from "./contexts/state";

/**
 * Copy a spec so later SpecStream patches cannot mutate the value already
 * rendered. Specs are JSON, so this does not use `structuredClone`.
 */
export function cloneSpec(spec: Spec): Spec {
  const copy = JSON.parse(
    JSON.stringify({
      root: spec.root ?? "",
      elements: spec.elements ?? {},
      ...(spec.state ? { state: spec.state } : {}),
    }),
  ) as Spec;
  return copy;
}

export interface StreamingSpec {
  /** Current spec. Call it in JSX. */
  spec: () => Spec | null;
  /** Append a chunk of SpecStream JSONL. Incomplete lines stay buffered. */
  push: (chunk: string) => void;
  reset: (initial?: Partial<Spec>) => void;
}

/** Drive a spec signal from `createSpecStreamCompiler`. */
export function createStreamingSpec(initial?: Partial<Spec>): StreamingSpec {
  const seed = {
    root: "",
    elements: {},
    ...initial,
  } as Spec;
  const compiler = createSpecStreamCompiler<Spec>(seed);
  const spec = signal<Spec | null>(
    initial ? cloneSpec(compiler.getResult() as Spec) : null,
    { equals: false },
  );
  return {
    spec,
    push(chunk: string) {
      compiler.push(chunk);
      spec.set(cloneSpec(compiler.getResult() as Spec));
    },
    reset(next?: Partial<Spec>) {
      const base = { root: "", elements: {}, ...next } as Spec;
      compiler.reset(base);
      spec.set(cloneSpec(compiler.getResult() as Spec));
    },
  };
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface UseUIStreamOptions {
  api: string;
  onComplete?: (spec: Spec) => void;
  onError?: (error: Error) => void;
}

export interface UseUIStreamReturn {
  readonly spec: Spec | null;
  readonly isStreaming: boolean;
  readonly error: Error | null;
  readonly usage: TokenUsage | null;
  send: (prompt: string, context?: Record<string, unknown>) => Promise<void>;
  clear: () => void;
}

function readUsage(line: string): TokenUsage | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith("{") || !trimmed.includes("__meta")) return null;
  try {
    const parsed = JSON.parse(trimmed) as {
      __meta?: string;
      promptTokens?: number;
      completionTokens?: number;
      totalTokens?: number;
    };
    if (parsed.__meta !== "usage") return null;
    return {
      promptTokens: parsed.promptTokens ?? 0,
      completionTokens: parsed.completionTokens ?? 0,
      totalTokens: parsed.totalTokens ?? 0,
    };
  } catch {
    return null;
  }
}

/**
 * POST a prompt and build a spec from the SpecStream JSONL response.
 * Read `spec` and `isStreaming` in JSX.
 */
export function useUIStream(options: UseUIStreamOptions): UseUIStreamReturn {
  const spec = signal<Spec | null>(null, { equals: false });
  const isStreaming = signal(false);
  const error = signal<Error | null>(null);
  const usage = signal<TokenUsage | null>(null);
  let abortController: AbortController | null = null;
  const compiler = createSpecStreamCompiler<Spec>({
    root: "",
    elements: {},
  });

  const clear = () => {
    compiler.reset({ root: "", elements: {} });
    spec.set(null);
    error.set(null);
  };

  const send = async (prompt: string, context?: Record<string, unknown>) => {
    abortController?.abort();
    const controller = new AbortController();
    abortController = controller;
    isStreaming.set(true);
    error.set(null);
    usage.set(null);

    const previousSpec = context?.previousSpec as Spec | undefined;
    const seed: Spec =
      previousSpec && previousSpec.root
        ? cloneSpec(previousSpec)
        : { root: "", elements: {} };
    compiler.reset(seed);
    spec.set(cloneSpec(seed));

    try {
      const response = await fetch(options.api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, context, currentSpec: seed }),
        signal: controller.signal,
      });
      if (!response.ok) {
        let message = `HTTP error: ${response.status}`;
        try {
          const data = (await response.json()) as {
            message?: string;
            error?: string;
          };
          message = data.message ?? data.error ?? message;
        } catch {
          // The body was not JSON. Keep the status message.
        }
        throw new Error(message);
      }
      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");
      const decoder = new TextDecoder();
      let buffer = "";
      const takeUsage = (chunk: string) => {
        buffer += chunk;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const nextUsage = readUsage(line);
          if (nextUsage) usage.set(nextUsage);
        }
      };
      while (true) {
        if (controller.signal.aborted) return;
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value, { stream: true });
        compiler.push(text);
        takeUsage(text);
        spec.set(cloneSpec(compiler.getResult() as Spec));
      }
      if (buffer.trim()) {
        const nextUsage = readUsage(buffer);
        if (nextUsage) usage.set(nextUsage);
      }
      if (controller.signal.aborted) return;
      compiler.push("\n");
      spec.set(cloneSpec(compiler.getResult() as Spec));
      options.onComplete?.(compiler.getResult() as Spec);
    } catch (err) {
      if (controller.signal.aborted || (err as Error).name === "AbortError") {
        return;
      }
      const resolved = err instanceof Error ? err : new Error(String(err));
      error.set(resolved);
      options.onError?.(resolved);
    } finally {
      if (abortController === controller) isStreaming.set(false);
    }
  };

  cleanup(() => {
    abortController?.abort();
  });

  return {
    get spec() {
      return spec();
    },
    get isStreaming() {
      return isStreaming();
    },
    get error() {
      return error();
    },
    get usage() {
      return usage();
    },
    send,
    clear,
  };
}

/**
 * Two-way binding helper.
 * Pass a function for `bindingPath` when the path can change, such as
 * `$bindItem` inside a repeat row that keeps its key. A string is captured
 * for the life of the component.
 */
export function useBoundProp<T>(
  propValue: T | undefined,
  bindingPath: string | undefined | (() => string | undefined),
): [T | undefined, (value: T) => void] {
  const { set } = useStateStore();
  const setValue = (value: T) => {
    const path =
      typeof bindingPath === "function" ? bindingPath() : bindingPath;
    if (path) set(path, value);
  };
  return [propValue, setValue];
}
