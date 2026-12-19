import { createRequire } from "node:module";

interface JsdomInstance {
  window: Record<string, unknown> & {
    document: Document;
  };
}

interface JsdomModule {
  JSDOM: new (html: string, options?: { url?: string }) => JsdomInstance;
}

const require = createRequire(import.meta.url);
const { JSDOM } = require("jsdom") as JsdomModule;

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://127.0.0.1:7067",
});
const win = dom.window;

const domGlobals = [
  "window",
  "document",
  "navigator",
  "HTMLElement",
  "SVGElement",
  "Element",
  "Node",
  "Event",
  "CustomEvent",
  "MouseEvent",
  "KeyboardEvent",
  "MutationObserver",
  "DocumentFragment",
  "Range",
  "Selection",
  "getComputedStyle",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "matchMedia",
];

for (const key of domGlobals) {
  if (key in win) {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value: win[key as keyof typeof win],
    });
  }
}

Object.defineProperty(globalThis, "self", {
  configurable: true,
  writable: true,
  value: win,
});
Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", {
  configurable: true,
  writable: true,
  value: true,
});
Object.defineProperty(win.document, "visibilityState", {
  configurable: true,
  value: "visible",
});

class MemoryStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? (this.store.get(key) ?? null) : null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

function install(name: "localStorage" | "sessionStorage"): void {
  const storage = new MemoryStorage();
  Object.defineProperty(globalThis, name, {
    configurable: true,
    enumerable: true,
    writable: true,
    value: storage,
  });
  Object.defineProperty(win, name, {
    configurable: true,
    enumerable: true,
    writable: true,
    value: storage,
  });
}

install("localStorage");
install("sessionStorage");

class StubResizeObserver implements ResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

if (typeof globalThis.ResizeObserver === "undefined") {
  Object.defineProperty(globalThis, "ResizeObserver", {
    configurable: true,
    enumerable: true,
    writable: true,
    value: StubResizeObserver,
  });
}
